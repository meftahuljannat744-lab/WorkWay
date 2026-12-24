// Admin > Learning Content (Figma screen 23). Mounted at /api/admin/learning.
// Admins manage careers, each career's required skills, its units, the units'
// resources and one quiz per unit. Only PUBLISHED units appear in learners' roadmaps.

const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const { validateFields, sendValidationError, toPositiveInt } = require("../utils/validation");
const { findInTree } = require("../services/categoryService");

const router = express.Router();
router.use(authMiddleware, adminMiddleware);

const RESOURCE_TYPES = ["ARTICLE", "VIDEO", "DOCUMENTATION", "COURSE", "BOOK", "OTHER"];
const SKILL_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];

const serverError = (res, message, error, label) => {
  console.error(`${label}:`, error.message);
  return res.status(500).json({ success: false, message });
};

const badId = (res, what) => res.status(400).json({ success: false, message: `Invalid ${what} ID.` });

const slugify = (text) =>
  String(text).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim()
    .replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 190) || "career";

const normaliseSkillName = (name) => name.trim().toLowerCase().replace(/\s+/g, " ");

async function uniqueSlug(title, exceptId = null) {
  const base = slugify(title);
  let slug = base;
  for (let i = 2; i < 100; i += 1) {
    const [rows] = await db.execute(
      `SELECT id FROM careers WHERE slug = ? ${exceptId ? "AND id <> ?" : ""} LIMIT 1`,
      exceptId ? [slug, exceptId] : [slug]
    );
    if (rows.length === 0) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

// Checks whether a unit can be shown to learners.
async function publishProblem(unitId) {
  const [[unit]] = await db.execute("SELECT skill_id FROM roadmap_units WHERE id = ?", [unitId]);
  const [[resources]] = await db.execute("SELECT COUNT(*) AS total FROM learning_resources WHERE unit_id = ?", [unitId]);
  const [[questions]] = await db.execute(
    `SELECT COUNT(qq.id) AS total FROM quizzes q LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id WHERE q.unit_id = ?`,
    [unitId]
  );
  if (!unit || !unit.skill_id) return "Choose the skill this unit teaches before publishing.";
  if (Number(resources.total) === 0) return "Add at least one resource before publishing.";
  if (Number(questions.total) === 0) return "Add the unit quiz before publishing.";
  return null;
}

async function unitCareerSkillCheck(careerId, skillId) {
  if (!skillId) return null;
  const [rows] = await db.execute(
    "SELECT 1 FROM career_required_skills WHERE career_id = ? AND skill_id = ? LIMIT 1",
    [careerId, skillId]
  );
  return rows.length ? null : "The unit's skill must be one of this career's required skills.";
}


// ==========================================
// CAREERS
// ==========================================

const CAREER_RULES = {
  title: { type: "string", max: 180, required: true },
  description: { type: "text", max: 2000 },
  category_id: { type: "int" },
  is_active: { type: "bool" }
};

router.get("/careers", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT c.id, c.title, c.slug, c.description, c.is_active, c.category_id,
              (SELECT name FROM job_categories jc WHERE jc.id = c.category_id) AS category,
              (SELECT COUNT(*) FROM roadmap_units u WHERE u.career_id = c.id) AS units_count,
              (SELECT COUNT(*) FROM roadmap_units u WHERE u.career_id = c.id AND u.publish_status = 'PUBLISHED') AS published_units_count,
              (SELECT COUNT(DISTINCT r.user_id) FROM roadmaps r WHERE r.career_id = c.id AND r.roadmap_status <> 'ARCHIVED') AS learners_count
       FROM careers c ORDER BY c.title ASC`
    );
    return res.json({ success: true, careers: rows });
  } catch (error) {
    return serverError(res, "Unable to load careers.", error, "Admin careers error");
  }
});

router.post("/careers", async (req, res) => {
  try {
    const { errors, values } = validateFields(req.body, CAREER_RULES);
    if (errors.length) return sendValidationError(res, errors);

    if (values.category_id && !(await findInTree("category", values.category_id))) {
      return sendValidationError(res, ["Choose a category from the list."]);
    }

    const slug = await uniqueSlug(values.title);
    const [result] = await db.execute(
      "INSERT INTO careers (title, slug, description, category_id, is_active) VALUES (?, ?, ?, ?, ?)",
      [values.title, slug, values.description ?? null, values.category_id ?? null, values.is_active ?? 1]
    );
    return res.status(201).json({ success: true, message: "Career added.", career: { id: result.insertId, slug } });
  } catch (error) {
    return serverError(res, "Unable to add career.", error, "Admin add career error");
  }
});

router.get("/careers/:careerId", async (req, res) => {
  try {
    const careerId = toPositiveInt(req.params.careerId);
    if (!careerId) return badId(res, "career");

    const [[career]] = await db.execute(
      "SELECT id, title, slug, description, category_id, is_active FROM careers WHERE id = ?",
      [careerId]
    );
    if (!career) return res.status(404).json({ success: false, message: "Career not found." });

    const [skills] = await db.execute(
      `SELECT s.id AS skill_id, s.name, crs.importance, crs.required_level
       FROM career_required_skills crs INNER JOIN skills s ON s.id = crs.skill_id
       WHERE crs.career_id = ? ORDER BY FIELD(crs.importance, 'REQUIRED','PREFERRED'), s.name`,
      [careerId]
    );
    const [units] = await db.execute(
      `SELECT u.id, u.unit_number, u.title, u.description, u.publish_status, u.skill_id, s.name AS skill_name,
              (SELECT COUNT(*) FROM learning_resources r WHERE r.unit_id = u.id) AS resources_count,
              (SELECT COUNT(qq.id) FROM quizzes q LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id WHERE q.unit_id = u.id) AS quiz_question_count
       FROM roadmap_units u LEFT JOIN skills s ON s.id = u.skill_id
       WHERE u.career_id = ? ORDER BY u.unit_number ASC`,
      [careerId]
    );

    return res.json({ success: true, career, required_skills: skills, units });
  } catch (error) {
    return serverError(res, "Unable to load career.", error, "Admin career detail error");
  }
});

router.put("/careers/:careerId", async (req, res) => {
  try {
    const careerId = toPositiveInt(req.params.careerId);
    if (!careerId) return badId(res, "career");

    const { errors, values } = validateFields(req.body, CAREER_RULES, { partial: true });
    if (errors.length) return sendValidationError(res, errors);
    if (!Object.keys(values).length) return res.status(400).json({ success: false, message: "No valid fields provided." });

    const updates = [];
    const params = [];
    if (values.title !== undefined) {
      updates.push("title = ?", "slug = ?");
      params.push(values.title, await uniqueSlug(values.title, careerId));
    }
    if (values.category_id && !(await findInTree("category", values.category_id))) {
      return sendValidationError(res, ["Choose a category from the list."]);
    }
    if (values.category_id !== undefined) { updates.push("category_id = ?"); params.push(values.category_id); }
    if (values.description !== undefined) { updates.push("description = ?"); params.push(values.description); }
    if (values.is_active !== undefined) { updates.push("is_active = ?"); params.push(values.is_active); }

    const [result] = await db.execute(`UPDATE careers SET ${updates.join(", ")} WHERE id = ?`, [...params, careerId]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Career not found." });

    return res.json({ success: true, message: "Career updated." });
  } catch (error) {
    return serverError(res, "Unable to update career.", error, "Admin update career error");
  }
});

// PUT /careers/:careerId/skills
// { skills: [{ skill_id | name, importance: REQUIRED|PREFERRED, required_level }] }
// Replaces the list. A name that is not in the catalogue is added to it.
router.put("/careers/:careerId/skills", async (req, res) => {
  const careerId = toPositiveInt(req.params.careerId);
  if (!careerId) return badId(res, "career");

  const list = req.body && req.body.skills;
  if (!Array.isArray(list) || list.length > 50) {
    return res.status(400).json({ success: false, message: "skills must be a list (up to 50)." });
  }

  const connection = await db.getConnection();
  try {
    const [[career]] = await connection.execute("SELECT id FROM careers WHERE id = ?", [careerId]);
    if (!career) return res.status(404).json({ success: false, message: "Career not found." });

    await connection.beginTransaction();
    const chosen = new Map();

    for (const item of list) {
      const importance = String((item && item.importance) || "REQUIRED").toUpperCase();
      const level = String((item && item.required_level) || "BEGINNER").toUpperCase();
      if (!["REQUIRED", "PREFERRED"].includes(importance) || !SKILL_LEVELS.includes(level)) {
        await connection.rollback();
        return res.status(400).json({ success: false, message: "Invalid importance or required_level." });
      }

      let skillId = toPositiveInt(item && item.skill_id);
      if (skillId) {
        const [[skill]] = await connection.execute("SELECT id FROM skills WHERE id = ?", [skillId]);
        if (!skill) {
          await connection.rollback();
          return res.status(404).json({ success: false, message: `Skill ${skillId} not found.` });
        }
      } else if (item && typeof item.name === "string" && item.name.trim() && item.name.trim().length <= 120) {
        const name = item.name.trim();
        await connection.execute(
          "INSERT IGNORE INTO skills (name, normalized_name) VALUES (?, ?)",
          [name, normaliseSkillName(name)]
        );
        const [[skill]] = await connection.execute("SELECT id FROM skills WHERE normalized_name = ?", [normaliseSkillName(name)]);
        skillId = Number(skill.id);
      } else {
        await connection.rollback();
        return res.status(400).json({ success: false, message: "Each skill needs a skill_id or a name." });
      }

      chosen.set(skillId, { importance, level });
    }

    // Units must keep teaching one of the career's skills.
    const [unitSkills] = await connection.execute(
      "SELECT DISTINCT skill_id FROM roadmap_units WHERE career_id = ? AND skill_id IS NOT NULL",
      [careerId]
    );
    const orphaned = unitSkills.filter((u) => !chosen.has(Number(u.skill_id)));
    if (orphaned.length) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "Some units teach a skill you are removing. Change or delete those units first."
      });
    }

    await connection.execute("DELETE FROM career_required_skills WHERE career_id = ?", [careerId]);
    for (const [skillId, info] of chosen) {
      await connection.execute(
        "INSERT INTO career_required_skills (career_id, skill_id, required_level, importance) VALUES (?, ?, ?, ?)",
        [careerId, skillId, info.level, info.importance]
      );
    }
    await connection.commit();

    return res.json({ success: true, message: "Required skills saved.", skills_count: chosen.size });
  } catch (error) {
    try { await connection.rollback(); } catch { /* not in a transaction */ }
    return serverError(res, "Unable to save required skills.", error, "Admin career skills error");
  } finally {
    connection.release();
  }
});


// ==========================================
// UNITS
// ==========================================

const UNIT_RULES = {
  title: { type: "string", max: 190, required: true },
  description: { type: "text", max: 3000 },
  learning_objectives: { type: "text", max: 3000 },
  skill_id: { type: "int" },
  publish_status: { type: "enum", values: ["DRAFT", "PUBLISHED"] }
};

router.post("/careers/:careerId/units", async (req, res) => {
  try {
    const careerId = toPositiveInt(req.params.careerId);
    if (!careerId) return badId(res, "career");

    const { errors, values } = validateFields(req.body, UNIT_RULES);
    if (errors.length) return sendValidationError(res, errors);
    if (values.publish_status === "PUBLISHED") {
      return res.status(400).json({ success: false, message: "Add resources and a quiz, then publish the unit." });
    }

    const [[career]] = await db.execute("SELECT id FROM careers WHERE id = ?", [careerId]);
    if (!career) return res.status(404).json({ success: false, message: "Career not found." });

    const skillProblem = await unitCareerSkillCheck(careerId, values.skill_id);
    if (skillProblem) return res.status(400).json({ success: false, message: skillProblem });

    const [[last]] = await db.execute(
      "SELECT COALESCE(MAX(unit_number), 0) AS last_number FROM roadmap_units WHERE career_id = ?",
      [careerId]
    );
    const [result] = await db.execute(
      `INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, learning_objectives, unlock_rule, publish_status)
       VALUES (?, ?, ?, ?, ?, ?, 'CHECKPOINT_PASS', 'DRAFT')`,
      [careerId, values.skill_id ?? null, Number(last.last_number) + 1, values.title, values.description ?? null, values.learning_objectives ?? null]
    );

    return res.status(201).json({ success: true, message: "Unit added as a draft.", unit: { id: result.insertId } });
  } catch (error) {
    return serverError(res, "Unable to add unit.", error, "Admin add unit error");
  }
});

router.get("/units/:unitId", async (req, res) => {
  try {
    const unitId = toPositiveInt(req.params.unitId);
    if (!unitId) return badId(res, "unit");

    const [[unit]] = await db.execute(
      `SELECT u.id, u.career_id, u.unit_number, u.title, u.description, u.learning_objectives, u.publish_status,
              u.skill_id, s.name AS skill_name
       FROM roadmap_units u LEFT JOIN skills s ON s.id = u.skill_id
       WHERE u.id = ? AND u.career_id IS NOT NULL`,
      [unitId]
    );
    if (!unit) return res.status(404).json({ success: false, message: "Unit not found." });

    const [resources] = await db.execute(
      "SELECT id, resource_type, title, resource_url, description, resource_order FROM learning_resources WHERE unit_id = ? ORDER BY resource_order, id",
      [unitId]
    );
    const [[quiz]] = await db.execute(
      "SELECT id, title, passing_percentage, max_attempts FROM quizzes WHERE unit_id = ?",
      [unitId]
    );
    let questions = [];
    if (quiz) {
      const [qRows] = await db.execute(
        "SELECT id, question_text, question_type, points, question_order, explanation FROM quiz_questions WHERE quiz_id = ? ORDER BY question_order",
        [quiz.id]
      );
      const [oRows] = qRows.length
        ? await db.execute(
          `SELECT id, question_id, option_text, is_correct, option_order FROM quiz_options
           WHERE question_id IN (${qRows.map(() => "?").join(",")}) ORDER BY option_order`,
          qRows.map((q) => q.id)
        )
        : [[]];
      questions = qRows.map((q) => ({
        ...q,
        options: oRows.filter((o) => Number(o.question_id) === Number(q.id))
          .map((o) => ({ id: o.id, option_text: o.option_text, is_correct: Number(o.is_correct) === 1 }))
      }));
    }

    return res.json({ success: true, unit, resources, quiz: quiz ? { ...quiz, questions } : null });
  } catch (error) {
    return serverError(res, "Unable to load unit.", error, "Admin unit detail error");
  }
});

router.put("/units/:unitId", async (req, res) => {
  try {
    const unitId = toPositiveInt(req.params.unitId);
    if (!unitId) return badId(res, "unit");

    const { errors, values } = validateFields(req.body, UNIT_RULES, { partial: true });
    if (errors.length) return sendValidationError(res, errors);
    if (!Object.keys(values).length) return res.status(400).json({ success: false, message: "No valid fields provided." });

    const [[unit]] = await db.execute("SELECT id, career_id, publish_status FROM roadmap_units WHERE id = ? AND career_id IS NOT NULL", [unitId]);
    if (!unit) return res.status(404).json({ success: false, message: "Unit not found." });

    if (values.skill_id !== undefined) {
      const skillProblem = await unitCareerSkillCheck(unit.career_id, values.skill_id);
      if (skillProblem) return res.status(400).json({ success: false, message: skillProblem });
      if (values.skill_id === null && (values.publish_status || unit.publish_status) === "PUBLISHED") {
        return res.status(400).json({ success: false, message: "A published unit needs a skill." });
      }
    }

    const fields = ["title", "description", "learning_objectives", "skill_id"].filter((f) => values[f] !== undefined);
    if (fields.length) {
      await db.execute(
        `UPDATE roadmap_units SET ${fields.map((f) => `${f} = ?`).join(", ")} WHERE id = ?`,
        [...fields.map((f) => values[f]), unitId]
      );
    }

    if (values.publish_status) {
      if (values.publish_status === "PUBLISHED") {
        const problem = await publishProblem(unitId);
        if (problem) return res.status(400).json({ success: false, message: problem });
      }
      await db.execute("UPDATE roadmap_units SET publish_status = ? WHERE id = ?", [values.publish_status, unitId]);
    }

    return res.json({ success: true, message: "Unit updated." });
  } catch (error) {
    return serverError(res, "Unable to update unit.", error, "Admin update unit error");
  }
});

router.delete("/units/:unitId", async (req, res) => {
  try {
    const unitId = toPositiveInt(req.params.unitId);
    if (!unitId) return badId(res, "unit");

    const [[unit]] = await db.execute("SELECT career_id FROM roadmap_units WHERE id = ? AND career_id IS NOT NULL", [unitId]);
    if (!unit) return res.status(404).json({ success: false, message: "Unit not found." });

    await db.execute("DELETE FROM roadmap_units WHERE id = ?", [unitId]);
    await renumberUnits(unit.career_id);
    return res.json({ success: true, message: "Unit deleted." });
  } catch (error) {
    return serverError(res, "Unable to delete unit.", error, "Admin delete unit error");
  }
});

async function renumberUnits(careerId, orderedIds = null, connection = db) {
  const [rows] = await connection.execute(
    "SELECT id FROM roadmap_units WHERE career_id = ? ORDER BY unit_number, id",
    [careerId]
  );
  const ids = orderedIds || rows.map((r) => Number(r.id));
  // Two passes avoid clashing with the unique (career_id, unit_number) key.
  await connection.execute("UPDATE roadmap_units SET unit_number = unit_number + 100000 WHERE career_id = ?", [careerId]);
  for (let i = 0; i < ids.length; i += 1) {
    await connection.execute("UPDATE roadmap_units SET unit_number = ? WHERE id = ? AND career_id = ?", [i + 1, ids[i], careerId]);
  }
}

// PUT /careers/:careerId/units/order { unit_ids: [..all unit ids in the new order..] }  (drag handle)
router.put("/careers/:careerId/units/order", async (req, res) => {
  const careerId = toPositiveInt(req.params.careerId);
  if (!careerId) return badId(res, "career");

  const ids = Array.isArray(req.body && req.body.unit_ids) ? req.body.unit_ids.map(Number) : null;
  const connection = await db.getConnection();
  try {
    const [rows] = await connection.execute("SELECT id FROM roadmap_units WHERE career_id = ?", [careerId]);
    const existing = rows.map((r) => Number(r.id)).sort((a, b) => a - b);
    if (!ids || ids.length !== existing.length || [...ids].sort((a, b) => a - b).some((id, i) => id !== existing[i])) {
      return res.status(400).json({ success: false, message: "unit_ids must list every unit of this career exactly once." });
    }

    await connection.beginTransaction();
    await renumberUnits(careerId, ids, connection);
    await connection.commit();
    return res.json({ success: true, message: "Unit order saved." });
  } catch (error) {
    try { await connection.rollback(); } catch { /* not in a transaction */ }
    return serverError(res, "Unable to reorder units.", error, "Admin reorder units error");
  } finally {
    connection.release();
  }
});


// ==========================================
// RESOURCES
// ==========================================

const RESOURCE_RULES = {
  resource_type: { type: "enum", values: RESOURCE_TYPES, required: true },
  title: { type: "string", max: 255, required: true },
  resource_url: { type: "url", max: 1000, required: true },
  description: { type: "text", max: 2000 }
};

router.post("/units/:unitId/resources", async (req, res) => {
  try {
    const unitId = toPositiveInt(req.params.unitId);
    if (!unitId) return badId(res, "unit");

    const { errors, values } = validateFields(req.body, RESOURCE_RULES);
    if (errors.length) return sendValidationError(res, errors);

    const [[unit]] = await db.execute("SELECT id FROM roadmap_units WHERE id = ? AND career_id IS NOT NULL", [unitId]);
    if (!unit) return res.status(404).json({ success: false, message: "Unit not found." });

    const [[last]] = await db.execute("SELECT COALESCE(MAX(resource_order), 0) AS last_order FROM learning_resources WHERE unit_id = ?", [unitId]);
    const [result] = await db.execute(
      `INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [unitId, Number(last.last_order) + 1, values.resource_type, values.title, values.resource_url, values.description ?? null]
    );
    return res.status(201).json({ success: true, message: "Resource added.", resource: { id: result.insertId } });
  } catch (error) {
    return serverError(res, "Unable to add resource.", error, "Admin add resource error");
  }
});

router.put("/resources/:resourceId", async (req, res) => {
  try {
    const resourceId = toPositiveInt(req.params.resourceId);
    if (!resourceId) return badId(res, "resource");

    const { errors, values } = validateFields(req.body, RESOURCE_RULES, { partial: true });
    if (errors.length) return sendValidationError(res, errors);
    const fields = Object.keys(values);
    if (!fields.length) return res.status(400).json({ success: false, message: "No valid fields provided." });

    const [result] = await db.execute(
      `UPDATE learning_resources SET ${fields.map((f) => `${f} = ?`).join(", ")} WHERE id = ? AND unit_id IS NOT NULL`,
      [...fields.map((f) => values[f]), resourceId]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Resource not found." });
    return res.json({ success: true, message: "Resource updated." });
  } catch (error) {
    return serverError(res, "Unable to update resource.", error, "Admin update resource error");
  }
});

router.delete("/resources/:resourceId", async (req, res) => {
  try {
    const resourceId = toPositiveInt(req.params.resourceId);
    if (!resourceId) return badId(res, "resource");

    const [[resource]] = await db.execute(
      `SELECT r.unit_id, u.publish_status,
              (SELECT COUNT(*) FROM learning_resources x WHERE x.unit_id = r.unit_id) AS total
       FROM learning_resources r INNER JOIN roadmap_units u ON u.id = r.unit_id
       WHERE r.id = ?`,
      [resourceId]
    );
    if (!resource) return res.status(404).json({ success: false, message: "Resource not found." });
    if (resource.publish_status === "PUBLISHED" && Number(resource.total) <= 1) {
      return res.status(409).json({ success: false, message: "A published unit needs at least one resource. Unpublish it first." });
    }

    await db.execute("DELETE FROM learning_resources WHERE id = ?", [resourceId]);
    return res.json({ success: true, message: "Resource deleted." });
  } catch (error) {
    return serverError(res, "Unable to delete resource.", error, "Admin delete resource error");
  }
});


// ==========================================
// UNIT QUIZ (one per unit)
// ==========================================

// PUT /units/:unitId/quiz
// { title?, passing_percentage?: 70, max_attempts?: null,
//   questions: [{ question_text, explanation?, points?, question_type?: SINGLE_CHOICE|TRUE_FALSE|MULTIPLE_CHOICE,
//                 options: [{ option_text, is_correct }] }] }
// Replaces the quiz's questions. Learners' past attempts and scores are kept.
router.put("/units/:unitId/quiz", async (req, res) => {
  const unitId = toPositiveInt(req.params.unitId);
  if (!unitId) return badId(res, "unit");

  const body = req.body || {};
  const passing = body.passing_percentage === undefined ? 70 : Number(body.passing_percentage);
  const maxAttempts = body.max_attempts === undefined || body.max_attempts === null ? null : Number(body.max_attempts);
  const questions = body.questions;

  if (!Number.isFinite(passing) || passing <= 0 || passing > 100) {
    return res.status(400).json({ success: false, message: "passing_percentage must be between 1 and 100." });
  }
  if (maxAttempts !== null && (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100)) {
    return res.status(400).json({ success: false, message: "max_attempts must be empty (unlimited) or 1-100." });
  }
  if (!Array.isArray(questions) || questions.length === 0 || questions.length > 50) {
    return res.status(400).json({ success: false, message: "A quiz needs 1 to 50 questions." });
  }

  for (const [i, q] of questions.entries()) {
    const type = String((q && q.question_type) || "SINGLE_CHOICE").toUpperCase();
    const options = q && Array.isArray(q.options) ? q.options : [];
    const correct = options.filter((o) => o && o.is_correct === true).length;
    if (!q || typeof q.question_text !== "string" || !q.question_text.trim() || q.question_text.length > 2000) {
      return res.status(400).json({ success: false, message: `Question ${i + 1} needs text.` });
    }
    if (!["SINGLE_CHOICE", "TRUE_FALSE", "MULTIPLE_CHOICE"].includes(type)) {
      return res.status(400).json({ success: false, message: `Question ${i + 1} has an unsupported type.` });
    }
    if (options.length < 2 || options.length > 8 || options.some((o) => !o || typeof o.option_text !== "string" || !o.option_text.trim() || o.option_text.length > 1000)) {
      return res.status(400).json({ success: false, message: `Question ${i + 1} needs 2 to 8 options with text.` });
    }
    if (type === "MULTIPLE_CHOICE" ? correct < 1 : correct !== 1) {
      return res.status(400).json({ success: false, message: `Question ${i + 1} must have ${type === "MULTIPLE_CHOICE" ? "at least one" : "exactly one"} correct option.` });
    }
    if (q.points !== undefined && (!Number.isFinite(Number(q.points)) || Number(q.points) <= 0 || Number(q.points) > 100)) {
      return res.status(400).json({ success: false, message: `Question ${i + 1} has invalid points.` });
    }
  }

  const connection = await db.getConnection();
  try {
    const [[unit]] = await connection.execute(
      "SELECT id, title FROM roadmap_units WHERE id = ? AND career_id IS NOT NULL",
      [unitId]
    );
    if (!unit) return res.status(404).json({ success: false, message: "Unit not found." });

    const title = typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 190)
      : `${unit.title} quiz`;

    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO quizzes (unit_id, title, passing_percentage, max_attempts) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE title = VALUES(title), passing_percentage = VALUES(passing_percentage), max_attempts = VALUES(max_attempts)`,
      [unitId, title, passing, maxAttempts]
    );
    const [[quiz]] = await connection.execute("SELECT id FROM quizzes WHERE unit_id = ?", [unitId]);
    await connection.execute("DELETE FROM quiz_questions WHERE quiz_id = ?", [quiz.id]);

    for (const [i, q] of questions.entries()) {
      const [qResult] = await connection.execute(
        `INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order, explanation)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [quiz.id, q.question_text.trim(), String(q.question_type || "SINGLE_CHOICE").toUpperCase(),
          q.points === undefined ? 1 : Number(q.points), i + 1,
          typeof q.explanation === "string" && q.explanation.trim() ? q.explanation.trim().slice(0, 2000) : null]
      );
      for (const [j, o] of q.options.entries()) {
        await connection.execute(
          "INSERT INTO quiz_options (question_id, option_text, is_correct, option_order) VALUES (?, ?, ?, ?)",
          [qResult.insertId, o.option_text.trim(), o.is_correct === true ? 1 : 0, j + 1]
        );
      }
    }
    await connection.commit();

    return res.json({ success: true, message: "Quiz saved.", quiz: { id: quiz.id, question_count: questions.length } });
  } catch (error) {
    try { await connection.rollback(); } catch { /* not in a transaction */ }
    return serverError(res, "Unable to save quiz.", error, "Admin save quiz error");
  } finally {
    connection.release();
  }
});

module.exports = router;
