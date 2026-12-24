// Learning Roadmap logic (Figma screens 14 Choose Career, 15 Learning Roadmap, 16 Unit Quiz).
//
// Rules taken from the design:
//   * A career has ordered units; each unit teaches one required skill and has
//     resources and one quiz (managed in Admin > Learning Content).
//   * "Skills you already have are skipped" - skills in the profile or found in the CV.
//   * "Pass the quiz to unlock the next unit"; units after the current one are locked.
//   * "Your progress is saved automatically" - resource check marks and quiz attempts.
//
// Unit states are computed from stored facts (known skills, resource check marks,
// quiz attempts) every time, then mirrored into user_unit_progress. Adding a skill
// to the profile later therefore skips its units automatically.

const db = require("../config/database");

const RESOURCE_LABELS = {
  ARTICLE: "Article",
  VIDEO: "Video",
  DOCUMENTATION: "Docs",
  COURSE: "Course",
  BOOK: "Book",
  OTHER: "Link"
};

// ------------------------------------------------------------------
// Skills the user already has
// ------------------------------------------------------------------

async function getKnownSkills(userId) {
  const known = new Map();

  const [profileSkills] = await db.execute(
    `SELECT s.id, s.name FROM user_skills us INNER JOIN skills s ON s.id = us.skill_id WHERE us.user_id = ?`,
    [userId]
  );
  profileSkills.forEach((s) => known.set(Number(s.id), { name: s.name, from: "PROFILE" }));

  // Skills detected in the latest CV check ("Compared with the skills in your profile and CV").
  const [analysisRows] = await db.execute(
    `SELECT analysis_result FROM cv_analysis
     WHERE user_id = ? AND analysis_status = 'COMPLETED'
     ORDER BY id DESC LIMIT 1`,
    [userId]
  );
  if (analysisRows[0]) {
    try {
      const result = JSON.parse(analysisRows[0].analysis_result);
      if (result.source === "CV" && Array.isArray(result.detected_skills)) {
        result.detected_skills.forEach((s) => {
          const id = Number(s.skill_id);
          if (id && !known.has(id)) known.set(id, { name: s.name, from: "CV" });
        });
      }
    } catch {
      // Ignore a malformed stored analysis.
    }
  }

  return known;
}

// ------------------------------------------------------------------
// Careers
// ------------------------------------------------------------------

async function getCareer(careerId) {
  const [rows] = await db.execute(
    "SELECT id, title, slug, description, is_active FROM careers WHERE id = ? LIMIT 1",
    [careerId]
  );
  return rows[0] || null;
}

async function getSkillGap(userId, careerId, knownSkills) {
  const known = knownSkills || await getKnownSkills(userId);
  const [rows] = await db.execute(
    `SELECT s.id AS skill_id, s.name, crs.importance, crs.required_level
     FROM career_required_skills crs INNER JOIN skills s ON s.id = crs.skill_id
     WHERE crs.career_id = ?
     ORDER BY FIELD(crs.importance, 'REQUIRED','PREFERRED'), s.name`,
    [careerId]
  );

  const skills = rows.map((r) => ({
    skill_id: Number(r.skill_id),
    name: r.name,
    importance: r.importance,
    required_level: r.required_level
  }));
  const have = skills.filter((s) => known.has(s.skill_id)).map((s) => ({ ...s, found_in: known.get(s.skill_id).from }));
  const toLearn = skills.filter((s) => !known.has(s.skill_id));
  const required = skills.filter((s) => s.importance === "REQUIRED");

  return {
    skills_you_have: have,
    skills_to_learn: toLearn,
    required_skills_total: required.length,
    required_skills_have: required.filter((s) => known.has(s.skill_id)).length
  };
}

async function listCareers(userId, search) {
  const like = `%${String(search || "").replace(/[%_\\]/g, "\\$&")}%`;
  const [rows] = await db.execute(
    `SELECT c.id, c.title, c.slug, c.description, c.category_id,
            (SELECT name FROM job_categories jc WHERE jc.id = c.category_id) AS category,
            (SELECT COUNT(*) FROM roadmap_units u
              WHERE u.career_id = c.id AND u.publish_status = 'PUBLISHED') AS units_count,
            (SELECT COUNT(*) FROM career_required_skills crs WHERE crs.career_id = c.id) AS skills_count
     FROM careers c
     WHERE c.is_active = 1 ${search ? "AND (c.title LIKE ? OR c.category_id IN (SELECT id FROM job_categories WHERE name LIKE ?))" : ""}
     ORDER BY c.title ASC`,
    search ? [like, like] : []
  );

  const [[goal]] = await db.execute("SELECT career_id FROM user_career_goals WHERE user_id = ? LIMIT 1", [userId]);
  const active = await getActiveRoadmapRow(userId);

  return rows.map((c) => ({
    id: Number(c.id),
    title: c.title,
    slug: c.slug,
    description: c.description,
    category_id: c.category_id ? Number(c.category_id) : null,
    category: c.category || null,
    units_count: Number(c.units_count),
    skills_count: Number(c.skills_count),
    has_roadmap_content: Number(c.units_count) > 0,
    is_career_goal: Boolean(goal && Number(goal.career_id) === Number(c.id)),
    is_current_roadmap: Boolean(active && Number(active.career_id) === Number(c.id))
  }));
}

async function getCareerPreview(userId, careerId) {
  const career = await getCareer(careerId);
  if (!career || !career.is_active) return null;

  const gap = await getSkillGap(userId, careerId);
  const [[count]] = await db.execute(
    "SELECT COUNT(*) AS total FROM roadmap_units WHERE career_id = ? AND publish_status = 'PUBLISHED'",
    [careerId]
  );

  return {
    career: { id: Number(career.id), title: career.title, slug: career.slug, description: career.description },
    skill_gap: gap,
    units_count: Number(count.total),
    can_generate: Number(count.total) > 0
  };
}

// ------------------------------------------------------------------
// Roadmap
// ------------------------------------------------------------------

async function getActiveRoadmapRow(userId) {
  const [rows] = await db.execute(
    `SELECT id, career_id, title, roadmap_status, created_at, updated_at
     FROM roadmaps
     WHERE user_id = ? AND roadmap_status IN ('ACTIVE','COMPLETED','PAUSED')
     ORDER BY id DESC LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

async function loadCareerUnits(careerId) {
  const [units] = await db.execute(
    `SELECT u.id, u.unit_number, u.title, u.description, u.learning_objectives, u.skill_id, s.name AS skill_name
     FROM roadmap_units u LEFT JOIN skills s ON s.id = u.skill_id
     WHERE u.career_id = ? AND u.publish_status = 'PUBLISHED'
     ORDER BY u.unit_number ASC, u.id ASC`,
    [careerId]
  );
  if (units.length === 0) return [];

  const unitIds = units.map((u) => u.id);
  const marks = unitIds.map(() => "?").join(",");

  const [resources] = await db.execute(
    `SELECT id, unit_id, resource_type, title, resource_url, description
     FROM learning_resources WHERE unit_id IN (${marks})
     ORDER BY resource_order ASC, id ASC`,
    unitIds
  );
  const [quizzes] = await db.execute(
    `SELECT q.id, q.unit_id, q.title, q.passing_percentage, q.max_attempts,
            (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count
     FROM quizzes q WHERE q.unit_id IN (${marks})`,
    unitIds
  );

  return units.map((u) => ({
    ...u,
    id: Number(u.id),
    skill_id: u.skill_id ? Number(u.skill_id) : null,
    resources: resources.filter((r) => Number(r.unit_id) === Number(u.id)),
    quiz: quizzes.find((q) => Number(q.unit_id) === Number(u.id)) || null
  }));
}

async function loadUserLearningFacts(userId, units) {
  const resourceIds = units.flatMap((u) => u.resources.map((r) => r.id));
  const quizIds = units.filter((u) => u.quiz).map((u) => u.quiz.id);

  const done = new Set();
  if (resourceIds.length) {
    const [rows] = await db.execute(
      `SELECT resource_id FROM user_resource_progress
       WHERE user_id = ? AND resource_id IN (${resourceIds.map(() => "?").join(",")})`,
      [userId, ...resourceIds]
    );
    rows.forEach((r) => done.add(Number(r.resource_id)));
  }

  const attempts = new Map();
  if (quizIds.length) {
    const [rows] = await db.execute(
      `SELECT quiz_id, COUNT(*) AS attempts, MAX(percentage) AS best_percentage, MAX(passed) AS passed
       FROM quiz_attempts
       WHERE user_id = ? AND submitted_at IS NOT NULL AND quiz_id IN (${quizIds.map(() => "?").join(",")})
       GROUP BY quiz_id`,
      [userId, ...quizIds]
    );
    rows.forEach((r) => attempts.set(Number(r.quiz_id), {
      attempts: Number(r.attempts),
      best_percentage: r.best_percentage === null ? null : Number(r.best_percentage),
      passed: Number(r.passed) === 1
    }));
  }

  return { done, attempts };
}

// Pure function: works out each unit's state. Exported for unit tests.
function computeUnitStates(units, knownSkillIds, facts) {
  let accessible = true; // all previous non-skipped units passed
  let number = 0;
  let currentUnitId = null;

  return {
    units: units.map((unit) => {
      const resourcesTotal = unit.resources.length;
      const resourcesDone = unit.resources.filter((r) => facts.done.has(Number(r.id))).length;
      const quizFacts = unit.quiz ? facts.attempts.get(Number(unit.quiz.id)) : null;
      const skipped = Boolean(unit.skill_id && knownSkillIds.has(unit.skill_id));
      const passed = unit.quiz
        ? Boolean(quizFacts && quizFacts.passed)
        : resourcesTotal > 0 && resourcesDone === resourcesTotal;

      let status;
      let label;

      if (skipped) {
        status = "SKIPPED";
        label = "Skipped";
      } else {
        number += 1;
        label = `Unit ${number}`;
        if (passed) {
          status = "PASSED";
        } else if (accessible) {
          status = resourcesDone > 0 || (quizFacts && quizFacts.attempts > 0) ? "IN_PROGRESS" : "AVAILABLE";
          currentUnitId = currentUnitId || unit.id;
          accessible = false;
        } else {
          status = "LOCKED";
        }
      }

      return {
        ...unit,
        label,
        status,
        resources_done: resourcesDone,
        resources_total: resourcesTotal,
        quiz_facts: quizFacts || { attempts: 0, best_percentage: null, passed: false }
      };
    }),
    currentUnitId
  };
}

function statusText(unit) {
  switch (unit.status) {
    case "SKIPPED": return "You already have this";
    case "PASSED":
      return unit.quiz && unit.quiz_facts.best_percentage !== null
        ? `Quiz passed · ${Math.round(unit.quiz_facts.best_percentage)}%`
        : "Completed";
    case "IN_PROGRESS": return "In progress";
    case "AVAILABLE": return "Ready to start";
    default: return "Locked";
  }
}

async function syncUnitProgress(userId, units) {
  for (const unit of units) {
    const progressStatus = {
      SKIPPED: "COMPLETED",
      PASSED: "COMPLETED",
      IN_PROGRESS: "IN_PROGRESS",
      AVAILABLE: "UNLOCKED",
      LOCKED: "LOCKED"
    }[unit.status];
    const reason = unit.status === "SKIPPED"
      ? "SKILL_ALREADY_KNOWN"
      : unit.status === "PASSED"
        ? (unit.quiz ? "QUIZ_PASSED" : "RESOURCES_COMPLETED")
        : unit.status === "LOCKED" ? null : "PREVIOUS_UNIT_PASSED";
    const unlocked = progressStatus !== "LOCKED";
    const completed = progressStatus === "COMPLETED";

    await db.execute(
      `INSERT INTO user_unit_progress (user_id, unit_id, progress_status, unlocked_at, completed_at, unlock_reason)
       VALUES (?, ?, ?, ${unlocked ? "NOW()" : "NULL"}, ${completed ? "NOW()" : "NULL"}, ?)
       ON DUPLICATE KEY UPDATE
         progress_status = VALUES(progress_status),
         unlocked_at = IF(VALUES(progress_status) = 'LOCKED', unlocked_at, COALESCE(unlocked_at, NOW())),
         completed_at = IF(VALUES(progress_status) = 'COMPLETED', COALESCE(completed_at, NOW()), NULL),
         unlock_reason = VALUES(unlock_reason)`,
      [userId, unit.id, progressStatus, reason]
    );
  }
}

// Full roadmap view for the Learning Roadmap screen.
async function buildRoadmapView(userId, roadmapRow) {
  const career = await getCareer(roadmapRow.career_id);
  const known = await getKnownSkills(userId);
  const knownIds = new Set(known.keys());
  const units = await loadCareerUnits(roadmapRow.career_id);
  const facts = await loadUserLearningFacts(userId, units);
  const { units: stated, currentUnitId } = computeUnitStates(units, knownIds, facts);

  await syncUnitProgress(userId, stated);

  const learnUnits = stated.filter((u) => u.status !== "SKIPPED");
  const passedCount = learnUnits.filter((u) => u.status === "PASSED").length;
  const current = stated.find((u) => u.id === currentUnitId);
  // Resources count for half of a unit and its quiz for the other half.
  const partial = current && current.resources_total
    ? 0.5 * (current.resources_done / current.resources_total)
    : 0;
  const percentage = learnUnits.length
    ? Math.round(((passedCount + partial) / learnUnits.length) * 100)
    : 100;

  const scored = stated.filter((u) => u.quiz_facts.best_percentage !== null);
  const quizAverage = scored.length
    ? Math.round(scored.reduce((sum, u) => sum + u.quiz_facts.best_percentage, 0) / scored.length)
    : null;

  const allDone = learnUnits.length > 0 && passedCount === learnUnits.length;
  let status = roadmapRow.roadmap_status;
  if (allDone && status === "ACTIVE") status = "COMPLETED";
  if (!allDone && status === "COMPLETED") status = "ACTIVE";
  if (status !== roadmapRow.roadmap_status) {
    await db.execute("UPDATE roadmaps SET roadmap_status = ? WHERE id = ?", [status, roadmapRow.id]);
  }

  return {
    roadmap: {
      id: Number(roadmapRow.id),
      title: roadmapRow.title,
      status,
      created_at: roadmapRow.created_at,
      career: { id: Number(career.id), title: career.title, slug: career.slug, description: career.description }
    },
    progress: {
      percentage,
      units_passed: passedCount,
      units_total: learnUnits.length,
      units_skipped: stated.length - learnUnits.length,
      quiz_average: quizAverage
    },
    skill_gap: await getSkillGap(userId, roadmapRow.career_id, known),
    current_unit_id: currentUnitId,
    units: stated.map((u) => {
      const open = u.status !== "LOCKED";
      return {
        id: u.id,
        label: u.label,
        title: u.title,
        description: u.description,
        learning_objectives: u.learning_objectives,
        skill: u.skill_id ? { id: u.skill_id, name: u.skill_name } : null,
        status: u.status,
        status_text: statusText(u),
        resources_done: u.resources_done,
        resources_total: u.resources_total,
        // Locked units only show counts, like the collapsed rows in Figma.
        resources: open
          ? u.resources.map((r) => ({
            id: Number(r.id),
            type: r.resource_type,
            type_label: RESOURCE_LABELS[r.resource_type] || "Link",
            title: r.title,
            url: r.resource_url,
            description: r.description,
            done: facts.done.has(Number(r.id))
          }))
          : [],
        quiz: u.quiz
          ? {
            id: Number(u.quiz.id),
            question_count: Number(u.quiz.question_count),
            passing_percentage: Number(u.quiz.passing_percentage),
            max_attempts: u.quiz.max_attempts === null ? null : Number(u.quiz.max_attempts),
            attempts: u.quiz_facts.attempts,
            best_percentage: u.quiz_facts.best_percentage,
            passed: u.quiz_facts.passed
          }
          : null
      };
    })
  };
}

async function getRoadmap(userId) {
  const row = await getActiveRoadmapRow(userId);
  if (!row) return null;
  return buildRoadmapView(userId, row);
}

async function generateRoadmap(userId, careerId) {
  const career = await getCareer(careerId);
  if (!career || !career.is_active) return { error: "Career not found or inactive.", status: 404 };

  const [[count]] = await db.execute(
    "SELECT COUNT(*) AS total FROM roadmap_units WHERE career_id = ? AND publish_status = 'PUBLISHED'",
    [careerId]
  );
  if (Number(count.total) === 0) {
    return { error: "Learning units for this career are not ready yet.", status: 409 };
  }

  const gap = await getSkillGap(userId, careerId);
  const [[analysis]] = await db.execute(
    "SELECT id FROM cv_analysis WHERE user_id = ? AND analysis_status = 'COMPLETED' ORDER BY id DESC LIMIT 1",
    [userId]
  );

  const connection = await db.getConnection();
  let roadmapId;
  try {
    await connection.beginTransaction();
    // "Change career": the previous roadmap is archived; quiz results and resource
    // check marks stay with the units, so nothing already learned is lost.
    await connection.execute(
      `UPDATE roadmaps SET roadmap_status = 'ARCHIVED'
       WHERE user_id = ? AND roadmap_status IN ('ACTIVE','COMPLETED','PAUSED')`,
      [userId]
    );
    const [result] = await connection.execute(
      `INSERT INTO roadmaps (user_id, career_id, cv_analysis_id, title, roadmap_status, ai_generation_result)
       VALUES (?, ?, ?, ?, 'ACTIVE', ?)`,
      [
        userId,
        careerId,
        analysis ? analysis.id : null,
        `${career.title} roadmap`,
        JSON.stringify({ generated_from: "skill_gap", skill_gap: gap })
      ]
    );
    roadmapId = result.insertId;
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const [[row]] = await db.execute(
    "SELECT id, career_id, title, roadmap_status, created_at, updated_at FROM roadmaps WHERE id = ?",
    [roadmapId]
  );
  return { view: await buildRoadmapView(userId, row) };
}

// Finds a unit in the user's current roadmap and its computed state.
async function getUnitContext(userId, unitId) {
  const row = await getActiveRoadmapRow(userId);
  if (!row) return { error: "Generate a roadmap first.", status: 404 };

  const units = await loadCareerUnits(row.career_id);
  const known = await getKnownSkills(userId);
  const facts = await loadUserLearningFacts(userId, units);
  const { units: stated } = computeUnitStates(units, new Set(known.keys()), facts);
  const index = stated.findIndex((u) => u.id === Number(unitId));

  if (index === -1) return { error: "Unit not found in your roadmap.", status: 404 };

  const unit = stated[index];
  const nextUnit = stated.slice(index + 1).find((u) => u.status !== "SKIPPED") || null;
  return { roadmap: row, unit, nextUnit, units: stated };
}

async function setResourceDone(userId, resourceId, done) {
  const [rows] = await db.execute(
    "SELECT id, unit_id FROM learning_resources WHERE id = ? LIMIT 1",
    [resourceId]
  );
  if (!rows[0] || !rows[0].unit_id) return { error: "Resource not found.", status: 404 };

  const context = await getUnitContext(userId, rows[0].unit_id);
  if (context.error) return context;
  if (context.unit.status === "LOCKED") {
    return { error: "This unit is locked. Pass the previous unit's quiz first.", status: 403 };
  }

  if (done) {
    await db.execute(
      "INSERT IGNORE INTO user_resource_progress (user_id, resource_id) VALUES (?, ?)",
      [userId, resourceId]
    );
  } else {
    await db.execute(
      "DELETE FROM user_resource_progress WHERE user_id = ? AND resource_id = ?",
      [userId, resourceId]
    );
  }

  const roadmap = await getRoadmap(userId);
  const unit = roadmap.units.find((u) => u.id === Number(rows[0].unit_id));
  return {
    resource_id: Number(resourceId),
    done,
    unit: { id: unit.id, status: unit.status, resources_done: unit.resources_done, resources_total: unit.resources_total },
    progress: roadmap.progress
  };
}

// ------------------------------------------------------------------
// Quiz
// ------------------------------------------------------------------

async function loadQuiz(unitId, includeAnswers) {
  const [[quiz]] = await db.execute(
    "SELECT id, unit_id, title, passing_percentage, max_attempts FROM quizzes WHERE unit_id = ? LIMIT 1",
    [unitId]
  );
  if (!quiz) return null;

  const [questions] = await db.execute(
    `SELECT id, question_text, question_type, points, question_order, explanation
     FROM quiz_questions WHERE quiz_id = ? ORDER BY question_order ASC, id ASC`,
    [quiz.id]
  );
  const [options] = questions.length
    ? await db.execute(
      `SELECT id, question_id, option_text, is_correct, option_order FROM quiz_options
       WHERE question_id IN (${questions.map(() => "?").join(",")})
       ORDER BY option_order ASC, id ASC`,
      questions.map((q) => q.id)
    )
    : [[]];

  return {
    ...quiz,
    questions: questions.map((q) => ({
      ...q,
      options: options
        .filter((o) => Number(o.question_id) === Number(q.id))
        .map((o) => (includeAnswers
          ? { id: Number(o.id), text: o.option_text, is_correct: Number(o.is_correct) === 1 }
          : { id: Number(o.id), text: o.option_text }))
    }))
  };
}

const passMark = (questions, percentage) => {
  const total = questions.reduce((sum, q) => sum + Number(q.points), 0);
  return { total_points: total, points_needed: Math.ceil((total * Number(percentage)) / 100 - 1e-9) };
};

async function getQuizForUser(userId, unitId) {
  const context = await getUnitContext(userId, unitId);
  if (context.error) return context;
  if (context.unit.status === "LOCKED") {
    return { error: "This unit is locked. Pass the previous unit's quiz first.", status: 403 };
  }

  const quiz = await loadQuiz(context.unit.id, false);
  if (!quiz || quiz.questions.length === 0) return { error: "This unit has no quiz yet.", status: 404 };

  const mark = passMark(quiz.questions, quiz.passing_percentage);

  return {
    quiz: {
      id: Number(quiz.id),
      title: quiz.title,
      unit: { id: context.unit.id, label: context.unit.label, title: context.unit.title },
      next_unit: context.nextUnit ? { id: context.nextUnit.id, label: context.nextUnit.label, title: context.nextUnit.title } : null,
      passing_percentage: Number(quiz.passing_percentage),
      total_points: mark.total_points,
      points_needed: mark.points_needed,
      question_count: quiz.questions.length,
      max_attempts: quiz.max_attempts === null ? null : Number(quiz.max_attempts),
      attempts_used: context.unit.quiz_facts.attempts,
      best_percentage: context.unit.quiz_facts.best_percentage,
      passed: context.unit.quiz_facts.passed,
      questions: quiz.questions.map((q, index) => ({
        id: Number(q.id),
        number: index + 1,
        text: q.question_text,
        type: q.question_type,
        options: q.options
      }))
    }
  };
}

function gradeQuestion(question, selectedIds) {
  const correct = question.options.filter((o) => o.is_correct).map((o) => o.id).sort((a, b) => a - b);
  const chosen = [...new Set(selectedIds)].sort((a, b) => a - b);
  if (question.question_type === "SHORT_TEXT" || correct.length === 0) return false;
  return correct.length === chosen.length && correct.every((id, i) => id === chosen[i]);
}

async function submitQuiz(userId, unitId, answers) {
  const context = await getUnitContext(userId, unitId);
  if (context.error) return context;
  if (context.unit.status === "LOCKED") {
    return { error: "This unit is locked. Pass the previous unit's quiz first.", status: 403 };
  }

  const quiz = await loadQuiz(context.unit.id, true);
  if (!quiz || quiz.questions.length === 0) return { error: "This unit has no quiz yet.", status: 404 };

  if (!Array.isArray(answers)) {
    return { error: "answers must be a list of { question_id, option_id }.", status: 400 };
  }

  const byQuestion = new Map(quiz.questions.map((q) => [Number(q.id), q]));
  const selections = new Map();
  for (const answer of answers) {
    const questionId = Number(answer && answer.question_id);
    const question = byQuestion.get(questionId);
    if (!question) return { error: "An answer refers to a question that is not in this quiz.", status: 400 };

    const ids = Array.isArray(answer.option_ids) ? answer.option_ids : [answer.option_id];
    const optionIds = ids.map(Number).filter((id) => Number.isInteger(id) && id > 0);
    const validIds = new Set(question.options.map((o) => o.id));
    if (optionIds.length === 0 || optionIds.some((id) => !validIds.has(id))) {
      return { error: "An answer has an option that does not belong to its question.", status: 400 };
    }
    if (question.question_type !== "MULTIPLE_CHOICE" && optionIds.length > 1) {
      return { error: "Choose one option for each question.", status: 400 };
    }
    selections.set(questionId, optionIds);
  }

  const connection = await db.getConnection();
  let outcome;
  try {
    await connection.beginTransaction();

    const [[last]] = await connection.execute(
      "SELECT COALESCE(MAX(attempt_number), 0) AS last_attempt FROM quiz_attempts WHERE quiz_id = ? AND user_id = ? FOR UPDATE",
      [quiz.id, userId]
    );
    const attemptNumber = Number(last.last_attempt) + 1;
    if (quiz.max_attempts !== null && attemptNumber > Number(quiz.max_attempts)) {
      await connection.rollback();
      return { error: "You have used all attempts for this quiz.", status: 409 };
    }

    let score = 0;
    const results = quiz.questions.map((q) => {
      const selected = selections.get(Number(q.id)) || [];
      const isCorrect = selected.length > 0 && gradeQuestion(q, selected);
      const points = isCorrect ? Number(q.points) : 0;
      score += points;
      return { question: q, selected, isCorrect, points };
    });

    const { total_points: totalPoints } = passMark(quiz.questions, quiz.passing_percentage);
    const percentage = totalPoints ? Math.round((score / totalPoints) * 10000) / 100 : 0;
    const passed = percentage + 1e-9 >= Number(quiz.passing_percentage);

    const [attempt] = await connection.execute(
      `INSERT INTO quiz_attempts
         (quiz_id, user_id, attempt_number, score, total_points, percentage, passed, started_at, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [quiz.id, userId, attemptNumber, score, totalPoints, percentage, passed ? 1 : 0]
    );

    for (const r of results) {
      await connection.execute(
        `INSERT INTO quiz_answers (attempt_id, question_id, selected_option_ids, is_correct, points_awarded)
         VALUES (?, ?, ?, ?, ?)`,
        [attempt.insertId, r.question.id, JSON.stringify(r.selected), r.isCorrect ? 1 : 0, r.points]
      );
    }

    await connection.commit();
    outcome = { attemptNumber, score, totalPoints, percentage, passed, results };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const roadmap = await getRoadmap(userId);
  const nextUnit = context.nextUnit ? roadmap.units.find((u) => u.id === context.nextUnit.id) : null;

  return {
    result: {
      attempt_number: outcome.attemptNumber,
      score: outcome.score,
      total_points: outcome.totalPoints,
      percentage: outcome.percentage,
      passing_percentage: Number(quiz.passing_percentage),
      passed: outcome.passed,
      correct_count: outcome.results.filter((r) => r.isCorrect).length,
      question_count: quiz.questions.length,
      answered_count: selections.size,
      // Correct options are not revealed, so the quiz can be retaken fairly.
      // Explanations are shown once the quiz is passed.
      questions: outcome.results.map((r) => ({
        question_id: Number(r.question.id),
        is_correct: r.isCorrect,
        explanation: outcome.passed ? r.question.explanation : null
      })),
      unlocked_unit: outcome.passed && nextUnit && nextUnit.status !== "LOCKED"
        ? { id: nextUnit.id, label: nextUnit.label, title: nextUnit.title }
        : null,
      roadmap_completed: roadmap.roadmap.status === "COMPLETED"
    },
    progress: roadmap.progress
  };
}

module.exports = {
  RESOURCE_LABELS,
  listCareers,
  getCareerPreview,
  getRoadmap,
  generateRoadmap,
  setResourceDone,
  getQuizForUser,
  submitQuiz,
  computeUnitStates,
  gradeQuestion
};
