// Admin job management (Figma screens 21, 22).
// A job is stored across jobs + job_locations, job_salary_details, job_category_map, job_skills, ...
// so every save happens in one transaction.

const db = require("../config/database");
const { validateFields } = require("../utils/validation");
const { findInTree } = require("./categoryService");
const { loadSkillCatalog, detectSkills } = require("./skillMatcher");
const { isAiConfigured, requestJson, redactPersonalData } = require("./aiClient");

const WORK_MODES = ["ONSITE", "REMOTE", "HYBRID", "FIELD", "NOT_SPECIFIED"];
const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Internship", "Contract", "Freelance", "Temporary"];
const EXPERIENCE = { fresher: [0, 0], "1-2": [1, 2], "3+": [3, null] };

const RULES = {
  job_title: { type: "string", max: 190, required: true },
  company_name: { type: "string", max: 190, required: true },
  description: { type: "text", max: 10000 },
  requirements: { type: "text", max: 6000 },
  responsibilities: { type: "text", max: 6000 },
  benefits: { type: "text", max: 4000 },
  application_url: { type: "url", max: 900 },
  category_id: { type: "int" },
  industry_id: { type: "int" },
  work_mode: { type: "enum", values: WORK_MODES },
  location: { type: "string", max: 255 },
  salary_min: { type: "number", maxValue: 100000000 },
  salary_max: { type: "number", maxValue: 100000000 },
  deadline: { type: "date" },
  education: { type: "string", max: 190 },
  source_name: { type: "string", max: 190 }
};

class JobError extends Error {
  constructor(status, errors) {
    super(errors[0]);
    this.status = status;
    this.errors = errors;
  }
}

async function today() {
  const [[row]] = await db.execute("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today");
  return row.today;
}

// Validates a full job form. `publish` adds the rules a job needs before people can see it.
async function readJobInput(body, publish) {
  const source = body && typeof body === "object" ? body : {};
  const { errors, values } = validateFields(source, RULES);

  const employmentType = String(source.employment_type || "").trim();
  if (employmentType && !EMPLOYMENT_TYPES.includes(employmentType)) errors.push("Choose a valid employment type.");
  const experience = String(source.experience || "").trim();
  if (experience && !EXPERIENCE[experience]) errors.push("Choose a valid experience level.");

  if (values.salary_min != null && values.salary_max != null && values.salary_min > values.salary_max) {
    errors.push("Minimum salary cannot be higher than maximum salary.");
  }

  let category = null;
  if (values.category_id) {
    category = await findInTree("category", values.category_id);
    if (!category) errors.push("Choose a category from the list.");
  }
  if (values.industry_id && !(await findInTree("industry", values.industry_id))) {
    errors.push("Choose an industry from the list.");
  }

  const skills = [];
  const list = source.skills === undefined ? [] : source.skills;
  if (!Array.isArray(list) || list.length > 30) {
    errors.push("Skills must be a list (up to 30).");
  } else {
    for (const item of list) {
      const name = String((item && item.name) || "").trim().replace(/\s+/g, " ");
      const importance = String((item && item.importance) || "REQUIRED").toUpperCase();
      if (!name || name.length > 120 || !["REQUIRED", "PREFERRED", "OPTIONAL"].includes(importance)) {
        errors.push("Each skill needs a name and a valid importance.");
        break;
      }
      skills.push({ name, importance });
    }
  }

  if (publish) {
    if (!values.description) errors.push("Add a description before publishing.");
    if (!values.application_url) errors.push("Add the original application URL before publishing.");
    if (!values.category_id) errors.push("Choose a category before publishing.");
    if (!values.deadline) errors.push("Add a deadline before publishing.");
    else if (values.deadline < (await today())) errors.push("The deadline is in the past.");
  }

  if (errors.length) {
    const labels = { job_title: "Job title", company_name: "Company", application_url: "Application URL", salary_min: "Minimum salary", salary_max: "Maximum salary", deadline: "Deadline" };
    throw new JobError(400, errors.map((e) => e.replace(/^[a-z_]+/, (field) => labels[field] || field)));
  }
  return { ...values, employment_type: employmentType, experience, category, skills };
}

async function findOrCreateSkill(connection, name) {
  const normalized = name.toLowerCase();
  await connection.execute("INSERT IGNORE INTO skills (name, normalized_name) VALUES (?, ?)", [name, normalized]);
  const [[skill]] = await connection.execute("SELECT id FROM skills WHERE normalized_name = ?", [normalized]);
  return Number(skill.id);
}

async function writeDetails(connection, jobId, input, adminId) {
  const run = (sql, params) => connection.execute(sql, params);

  await run("DELETE FROM job_locations WHERE job_id = ?", [jobId]);
  if (input.location || (input.work_mode && input.work_mode !== "NOT_SPECIFIED")) {
    await run("INSERT INTO job_locations (job_id, location_text, work_mode) VALUES (?, ?, ?)",
      [jobId, input.location ?? null, input.work_mode ?? "NOT_SPECIFIED"]);
  }

  await run("DELETE FROM job_salary_details WHERE job_id = ?", [jobId]);
  if (input.salary_min != null || input.salary_max != null) {
    await run("INSERT INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period) VALUES (?, ?, ?, 'BDT', 'MONTHLY')",
      [jobId, input.salary_min ?? null, input.salary_max ?? null]);
  }

  await run("DELETE FROM job_employment_type_map WHERE job_id = ?", [jobId]);
  if (input.employment_type) {
    await run("INSERT IGNORE INTO employment_types (name) VALUES (?)", [input.employment_type]);
    await run("INSERT INTO job_employment_type_map (job_id, employment_type_id) SELECT ?, id FROM employment_types WHERE name = ? LIMIT 1",
      [jobId, input.employment_type]);
  }

  await run("DELETE FROM job_experience_requirements WHERE job_id = ?", [jobId]);
  if (input.experience) {
    const [min, max] = EXPERIENCE[input.experience];
    await run("INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, is_fresher_eligible) VALUES (?, ?, ?, ?)",
      [jobId, min, max, input.experience === "fresher" ? 1 : 0]);
  }

  await run("DELETE FROM job_education_requirements WHERE job_id = ?", [jobId]);
  if (input.education) {
    await run("INSERT INTO job_education_requirements (job_id, qualification) VALUES (?, ?)", [jobId, input.education]);
  }

  // A subcategory job is filed under the subcategory and its parent, so both filters find it.
  await run("DELETE FROM job_category_map WHERE job_id = ?", [jobId]);
  if (input.category) {
    const primary = input.category.parent_id || input.category.id;
    await run("INSERT INTO job_category_map (job_id, category_id, is_primary) VALUES (?, ?, 1)", [jobId, primary]);
    if (input.category.parent_id) {
      await run("INSERT INTO job_category_map (job_id, category_id, is_primary) VALUES (?, ?, 0)", [jobId, input.category.id]);
    }
  }
  if (input.industry_id) {
    await run("INSERT INTO job_category_map (job_id, category_id, is_primary) VALUES (?, ?, 0)", [jobId, input.industry_id]);
  }

  await run("DELETE FROM job_skills WHERE job_id = ?", [jobId]);
  const seen = new Set();
  for (const skill of input.skills) {
    const skillId = await findOrCreateSkill(connection, skill.name);
    if (seen.has(skillId)) continue;
    seen.add(skillId);
    await run("INSERT INTO job_skills (job_id, skill_id, importance) VALUES (?, ?, ?)", [jobId, skillId, skill.importance]);
  }

  await run("DELETE FROM job_source_links WHERE job_id = ?", [jobId]);
  if (input.source_name) {
    const [[found]] = await run("SELECT id FROM job_sources WHERE source_name = ? LIMIT 1", [input.source_name]);
    let sourceId = found && found.id;
    if (!sourceId) {
      const [created] = await run("INSERT INTO job_sources (source_name, source_type, created_by_admin_id) VALUES (?, 'MANUAL', ?)",
        [input.source_name, adminId]);
      sourceId = created.insertId;
    }
    await run("INSERT INTO job_source_links (job_id, source_id, source_url, first_seen_at, last_seen_at) VALUES (?, ?, ?, NOW(), NOW())",
      [jobId, sourceId, input.application_url || ""]);
  }
}

async function transaction(work) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const makeSlug = (title, company) =>
  `${title}-${company}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 150) || "job";

// Saves a new job (jobId null) or replaces an existing one. status: DRAFT | PUBLISHED | null (keep).
async function saveJob(adminId, jobId, body, status) {
  let current = null;
  if (jobId) {
    const [[row]] = await db.execute("SELECT job_status FROM jobs WHERE id = ? AND deleted_at IS NULL", [jobId]);
    if (!row) throw new JobError(404, ["Job not found."]);
    current = row.job_status;
  }
  const next = status || current || "DRAFT";
  const input = await readJobInput(body, next === "PUBLISHED");
  const columns = [
    input.company_name, input.job_title, input.description || "", input.requirements ?? null,
    input.responsibilities ?? null, input.benefits ?? null, input.application_url ?? null,
    "EXTERNAL", input.deadline ? `${input.deadline} 23:59:59` : null, next
  ];

  return transaction(async (connection) => {
    let id = jobId;
    if (id) {
      await connection.execute(
        `UPDATE jobs SET company_name = ?, job_title = ?, description = ?, requirements = ?, responsibilities = ?, benefits = ?,
           application_url = ?, application_method = ?, deadline_at = ?, job_status = ?,
           published_at = IF(job_status = 'PUBLISHED', COALESCE(published_at, NOW()), published_at)
         WHERE id = ?`,
        [...columns, id]
      );
    } else {
      const [result] = await connection.execute(
        `INSERT INTO jobs (company_name, job_title, description, requirements, responsibilities, benefits,
           application_url, application_method, deadline_at, job_status, slug, created_by_admin_id, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, IF(? = 'PUBLISHED', NOW(), NULL))`,
        [...columns, `${makeSlug(input.job_title, input.company_name)}-${Date.now().toString(36)}`, adminId, next]
      );
      id = result.insertId;
    }
    await connection.execute("UPDATE jobs SET published_at = NOW() WHERE id = ? AND job_status = 'PUBLISHED' AND published_at IS NULL", [id]);
    await writeDetails(connection, id, input, adminId);
    if (current !== next) {
      await connection.execute(
        "INSERT INTO job_status_history (job_id, changed_by_user_id, old_status, new_status) VALUES (?, ?, ?, ?)",
        [id, adminId, current, next]
      );
    }
    return Number(id);
  });
}

// Returns the job in the same shape the form sends.
async function getJobForEdit(jobId) {
  const [[job]] = await db.execute(
    `SELECT id, job_title, company_name, description, requirements, responsibilities, benefits, application_url,
            job_status, DATE_FORMAT(deadline_at, '%Y-%m-%d') AS deadline
     FROM jobs WHERE id = ? AND deleted_at IS NULL`,
    [jobId]
  );
  if (!job) throw new JobError(404, ["Job not found."]);
  const one = async (sql) => (await db.execute(sql, [jobId]))[0][0] || {};
  const location = await one("SELECT location_text, work_mode FROM job_locations WHERE job_id = ? ORDER BY id LIMIT 1");
  const salary = await one("SELECT salary_min, salary_max FROM job_salary_details WHERE job_id = ?");
  const type = await one(`SELECT t.name FROM job_employment_type_map m INNER JOIN employment_types t ON t.id = m.employment_type_id
                          WHERE m.job_id = ? ORDER BY t.id LIMIT 1`);
  const exp = await one("SELECT minimum_years, is_fresher_eligible FROM job_experience_requirements WHERE job_id = ? ORDER BY id LIMIT 1");
  const education = await one("SELECT qualification FROM job_education_requirements WHERE job_id = ? ORDER BY id LIMIT 1");
  const source = await one(`SELECT s.source_name FROM job_source_links l INNER JOIN job_sources s ON s.id = l.source_id
                            WHERE l.job_id = ? ORDER BY l.id LIMIT 1`);
  const [categories] = await db.execute(
    `SELECT c.id, p.slug AS parent_slug, gp.slug AS grandparent_slug
     FROM job_category_map m INNER JOIN job_categories c ON c.id = m.category_id
     INNER JOIN job_categories p ON p.id = c.parent_id LEFT JOIN job_categories gp ON gp.id = p.parent_id
     WHERE m.job_id = ? ORDER BY m.is_primary DESC, c.id`,
    [jobId]
  );
  const [skills] = await db.execute(
    "SELECT s.name, js.importance FROM job_skills js INNER JOIN skills s ON s.id = js.skill_id WHERE js.job_id = ? ORDER BY s.name",
    [jobId]
  );
  const sub = categories.find((c) => c.grandparent_slug === "job-category");
  const top = categories.find((c) => c.parent_slug === "job-category");
  const industry = categories.find((c) => c.parent_slug === "industry");
  let experience = "";
  if (exp.minimum_years !== undefined) {
    experience = exp.is_fresher_eligible || Number(exp.minimum_years) === 0 ? "fresher" : Number(exp.minimum_years) >= 3 ? "3+" : "1-2";
  }

  return {
    ...job,
    id: Number(job.id),
    deadline: job.deadline || "",
    location: location.location_text || "",
    work_mode: location.work_mode || "NOT_SPECIFIED",
    salary_min: salary.salary_min != null ? Number(salary.salary_min) : null,
    salary_max: salary.salary_max != null ? Number(salary.salary_max) : null,
    employment_type: type.name || "",
    experience,
    education: education.qualification || "",
    source_name: source.source_name || "",
    category_id: sub ? Number(sub.id) : top ? Number(top.id) : null,
    industry_id: industry ? Number(industry.id) : null,
    skills
  };
}

// ------------------------------------------------------------------
// "Fill in with AI": suggestions from a pasted job description.
// ------------------------------------------------------------------

const has = (text, pattern) => pattern.test(text);

function ruleSuggestions(text) {
  const out = {};
  if (has(text, /\bintern(ship)?\b/i)) out.employment_type = "Internship";
  else if (has(text, /\bpart[- ]time\b/i)) out.employment_type = "Part-time";
  else if (has(text, /\bcontract(ual)?\b/i)) out.employment_type = "Contract";
  else if (has(text, /\bfull[- ]time\b/i)) out.employment_type = "Full-time";

  if (has(text, /\bhybrid\b/i)) out.work_mode = "HYBRID";
  else if (has(text, /\bremote\b|work from home/i)) out.work_mode = "REMOTE";
  else if (has(text, /\bfield (work|visits?|based)\b/i)) out.work_mode = "FIELD";
  else if (has(text, /\bon[- ]?site\b|\bin[- ]office\b/i)) out.work_mode = "ONSITE";

  const years = text.match(/(\d{1,2})\s*(?:\+|-\s*\d{1,2}|to\s*\d{1,2})?\s*years?[^.\n]{0,40}experience/i);
  if (has(text, /\bfresh(er| graduate)s?\b|no experience/i)) out.experience = "fresher";
  else if (years) out.experience = Number(years[1]) >= 3 ? "3+" : Number(years[1]) === 0 ? "fresher" : "1-2";

  const education = text.match(/\b(bachelor|master|bsc|msc|bba|mba|mbbs|llb|diploma|hsc|ssc|b\.ed|phd)\b[^.\n]{0,100}/i);
  if (education) out.education = education[0].trim().slice(0, 190);
  return out;
}

async function categoryChoices() {
  const [rows] = await db.execute(
    `SELECT c.id, c.name, p.slug AS parent_slug, gp.slug AS grandparent_slug
     FROM job_categories c INNER JOIN job_categories p ON p.id = c.parent_id
     LEFT JOIN job_categories gp ON gp.id = p.parent_id WHERE c.is_active = 1`
  );
  return rows.filter((r) => r.parent_slug === "job-category" || r.grandparent_slug === "job-category");
}

// The category whose name, or whose field's skills, the text mentions most.
async function guessCategory(text, skillIds) {
  const choices = await categoryChoices();
  const scores = new Map();
  const lower = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  for (const c of choices) {
    const words = c.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    const hits = words.filter((w) => lower.includes(` ${w}`)).length;
    if (hits) scores.set(Number(c.id), hits);
  }
  if (skillIds.length) {
    const [rows] = await db.execute(
      `SELECT sc.name, COUNT(*) AS n FROM skills s INNER JOIN skill_categories sc ON sc.id = s.category_id
       WHERE s.id IN (${skillIds.map(() => "?").join(",")}) GROUP BY sc.name`,
      skillIds
    );
    for (const row of rows) {
      const match = choices.find((c) => c.name === row.name && c.parent_slug === "job-category");
      if (match) scores.set(Number(match.id), (scores.get(Number(match.id)) || 0) + Number(row.n) * 2);
    }
  }
  const best = [...scores.entries()].sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

async function suggestFromDescription(description) {
  const text = String(description || "").trim().slice(0, 10000);
  if (text.length < 40) throw new JobError(400, ["Paste the job description first (at least 40 characters)."]);

  const catalog = await loadSkillCatalog();
  const detected = detectSkills(text, catalog);
  const rules = ruleSuggestions(text);
  let suggestions = {
    ...rules,
    skills: detected.slice(0, 12).map((s) => ({ name: s.name, importance: "REQUIRED" })),
    category_id: await guessCategory(text, detected.map((s) => s.skill_id))
  };
  let source = "RULES";

  if (isAiConfigured()) {
    try {
      const choices = await categoryChoices();
      const output = await requestJson({
        system: [
          "You extract structured data from job advertisements in any profession (health, education, trades, business, technology and so on).",
          "Only use facts written in the advertisement. Return only JSON with keys:",
          '{"job_title": string|null, "company_name": string|null, "category": one name from the list or null,',
          '"education": string|null, "location": string|null, "skills": [{"name": string, "importance": "REQUIRED"|"PREFERRED"}] (max 12)}'
        ].join(" "),
        user: `Categories: ${choices.map((c) => c.name).join("; ")}\nAdvertisement:\n${redactPersonalData(text)}`,
        maxTokens: 700
      });
      const clean = (v, max = 190) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
      const chosen = choices.find((c) => c.name === output.category);
      const skills = (Array.isArray(output.skills) ? output.skills : [])
        .map((s) => ({ name: clean(s && s.name, 120), importance: s && s.importance === "PREFERRED" ? "PREFERRED" : "REQUIRED" }))
        .filter((s) => s.name)
        .slice(0, 12);
      for (const key of ["job_title", "company_name", "education", "location"]) {
        const value = clean(output[key]);
        if (value) suggestions[key] = value;
      }
      if (chosen) suggestions.category_id = Number(chosen.id);
      if (skills.length) suggestions.skills = skills;
      source = "AI";
    } catch (error) {
      console.error("Job suggestion AI error:", error.message);
    }
  }

  return { suggestions, source };
}

module.exports = { saveJob, getJobForEdit, suggestFromDescription, ruleSuggestions, readJobInput, JobError };
