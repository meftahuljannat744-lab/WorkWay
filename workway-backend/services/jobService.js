// Jobs for job seekers (Figma screens 07, 08, 09, 10).
//
// Only PUBLISHED, non-deleted jobs are ever returned. The match percentage is calculated by the
// backend from the job's tagged skills and the user's skills, with the same rule the CV Assistant
// uses ("Compare with a job"): required skills count 1, preferred 0.5, optional are ignored.
// The user's skills come from the CV when a readable CV is uploaded, otherwise from the profile.

const db = require("../config/database");
const { readStoredFile } = require("../utils/fileStorage");
const { extractPdfText } = require("./cvTextExtractor");
const { loadSkillCatalog, detectSkills } = require("./skillMatcher");
const { getCurrentCv } = require("./cvAnalysisService");
const { categoryTree, preferredCategoryIds } = require("./categoryService");

const CATEGORY_ROOT = "job-category";
const INDUSTRY_ROOT = "industry";

const WORK_MODES = { ONSITE: "On-site", REMOTE: "Remote", HYBRID: "Hybrid", FIELD: "Field", NOT_SPECIFIED: null };
const WORK_MODE_INPUT = { "on-site": "ONSITE", onsite: "ONSITE", remote: "REMOTE", hybrid: "HYBRID", field: "FIELD" };

// ------------------------------------------------------------------
// Candidate skills
// ------------------------------------------------------------------

// Skills found in a CV do not change until the file changes, so keep them per document.
const cvSkillCache = new Map();
const CV_CACHE_LIMIT = 200;

async function candidateSkills(userId) {
  const cv = await getCurrentCv(userId);

  if (cv) {
    const key = Number(cv.document_id);
    if (cvSkillCache.has(key)) {
      return { ids: cvSkillCache.get(key), source: "CV" };
    }

    let text = "";
    try {
      const buffer = await readStoredFile(cv.storage_path);
      if (buffer) text = await extractPdfText(buffer);
    } catch (error) {
      console.error("Job match: CV text extraction error:", error.message);
    }

    if (text.trim().length >= 40) {
      const catalog = await loadSkillCatalog();
      const ids = new Set(detectSkills(text, catalog).map((s) => s.skill_id));
      if (cvSkillCache.size >= CV_CACHE_LIMIT) cvSkillCache.clear();
      cvSkillCache.set(key, ids);
      return { ids, source: "CV" };
    }
    // Unreadable CV (for example a scanned image): fall back to the profile.
  }

  const [rows] = await db.execute("SELECT skill_id FROM user_skills WHERE user_id = ?", [userId]);
  return { ids: new Set(rows.map((r) => Number(r.skill_id))), source: "PROFILE" };
}

// ------------------------------------------------------------------
// Match calculation (pure, unit tested)
// ------------------------------------------------------------------

const weightOf = (importance) => (importance === "REQUIRED" ? 1 : importance === "PREFERRED" ? 0.5 : 0);

// skills: [{ skill_id, importance }], have: Set of skill ids
function computeMatch(skills, have) {
  const scored = skills.filter((s) => s.importance !== "OPTIONAL");
  const totalWeight = scored.reduce((sum, s) => sum + weightOf(s.importance), 0);
  const required = scored.filter((s) => s.importance === "REQUIRED");
  const matching = scored.filter((s) => have.has(Number(s.skill_id)));
  const missing = scored.filter((s) => !have.has(Number(s.skill_id)));

  return {
    match_percentage: totalWeight
      ? Math.round((matching.reduce((sum, s) => sum + weightOf(s.importance), 0) / totalWeight) * 100)
      : null,
    required_total: required.length,
    required_found: required.filter((s) => have.has(Number(s.skill_id))).length,
    matching,
    missing
  };
}

const matchLabel = (percentage) =>
  percentage === null ? null : percentage >= 75 ? "Strong match" : percentage >= 50 ? "Good match" : "Partial match";

// ------------------------------------------------------------------
// SQL fragments
// ------------------------------------------------------------------

const inList = (ids) => (ids.length ? ids.map(() => "?").join(",") : "0");

// Joins the weighted skill totals per job. Needs the user's skill ids twice.
function matchJoin(ids) {
  const list = inList(ids);
  return {
    sql: `LEFT JOIN (
            SELECT job_id,
                   SUM(w) AS total_w,
                   SUM(CASE WHEN skill_id IN (${list}) THEN w ELSE 0 END) AS match_w,
                   SUM(CASE WHEN w = 1 THEN 1 ELSE 0 END) AS req_total,
                   SUM(CASE WHEN w = 1 AND skill_id IN (${list}) THEN 1 ELSE 0 END) AS req_found
            FROM (SELECT job_id, skill_id,
                         CASE importance WHEN 'REQUIRED' THEN 1 WHEN 'PREFERRED' THEN 0.5 ELSE 0 END AS w
                  FROM job_skills) weighted
            GROUP BY job_id
          ) jm ON jm.job_id = j.id`,
    params: [...ids, ...ids]
  };
}

const categoryOf = (rootSlug) =>
  `(SELECT c.name FROM job_category_map m
      INNER JOIN job_categories c ON c.id = m.category_id
      INNER JOIN job_categories p ON p.id = c.parent_id
    WHERE m.job_id = j.id AND p.slug = '${rootSlug}'
    ORDER BY m.is_primary DESC, c.id LIMIT 1)`;

const categoryIdOf = (rootSlug) =>
  `(SELECT c.id FROM job_category_map m
      INNER JOIN job_categories c ON c.id = m.category_id
      INNER JOIN job_categories p ON p.id = c.parent_id
    WHERE m.job_id = j.id AND p.slug = '${rootSlug}'
    ORDER BY m.is_primary DESC, c.id LIMIT 1)`;

// Columns shared by the list, saved jobs and dashboard.
const JOB_COLUMNS = `
  j.id, j.job_title, j.company_name, j.company_logo_url, j.published_at, j.deadline_at, j.is_featured,
  j.application_method,
  (SELECT jl.location_text FROM job_locations jl WHERE jl.job_id = j.id ORDER BY jl.id LIMIT 1) AS location_text,
  (SELECT jl.work_mode FROM job_locations jl WHERE jl.job_id = j.id ORDER BY jl.id LIMIT 1) AS work_mode,
  (SELECT GROUP_CONCAT(et.name ORDER BY et.id SEPARATOR '|')
     FROM job_employment_type_map em INNER JOIN employment_types et ON et.id = em.employment_type_id
    WHERE em.job_id = j.id) AS employment_types,
  sd.salary_min, sd.salary_max, sd.currency, sd.salary_period, sd.salary_text,
  ${categoryOf(CATEGORY_ROOT)} AS category,
  ${categoryOf(INDUSTRY_ROOT)} AS industry,
  CASE WHEN j.deadline_at IS NULL THEN NULL ELSE DATEDIFF(DATE(j.deadline_at), CURDATE()) END AS days_left,
  CASE WHEN j.published_at IS NULL THEN NULL ELSE DATEDIFF(CURDATE(), DATE(j.published_at)) END AS posted_days_ago,
  CASE WHEN jm.total_w > 0 THEN ROUND(jm.match_w / jm.total_w * 100) ELSE NULL END AS match_percentage,
  jm.req_total, jm.req_found`;

const NOT_EXPIRED = "(j.deadline_at IS NULL OR DATE(j.deadline_at) >= CURDATE())";
const VISIBLE = "j.job_status = 'PUBLISHED' AND j.deleted_at IS NULL";

// ------------------------------------------------------------------
// Row shaping
// ------------------------------------------------------------------

const asNumber = (value) => (value === null || value === undefined ? null : Number(value));

function salaryLabel(row) {
  if (row.salary_text) return row.salary_text;
  const min = asNumber(row.salary_min);
  const max = asNumber(row.salary_max);
  const money = (n) => n.toLocaleString("en-US");
  if (min && max) return min === max ? `${row.currency} ${money(min)}` : `${row.currency} ${money(min)}–${money(max)}`;
  if (min) return `${row.currency} ${money(min)}+`;
  if (max) return `Up to ${row.currency} ${money(max)}`;
  return null;
}

function shapeJob(row) {
  const daysLeft = asNumber(row.days_left);
  return {
    id: Number(row.id),
    job_title: row.job_title,
    company_name: row.company_name,
    company_logo_url: row.company_logo_url || null,
    location: row.location_text || null,
    work_mode: row.work_mode && row.work_mode !== "NOT_SPECIFIED" ? row.work_mode : null,
    work_mode_label: WORK_MODES[row.work_mode] || null,
    employment_types: row.employment_types ? String(row.employment_types).split("|") : [],
    salary: salaryLabel(row),
    category: row.category || null,
    industry: row.industry || null,
    published_at: row.published_at || null,
    posted_days_ago: asNumber(row.posted_days_ago),
    deadline_at: row.deadline_at || null,
    days_left: daysLeft,
    is_expired: daysLeft !== null && daysLeft < 0,
    match_percentage: asNumber(row.match_percentage),
    required_skills_total: asNumber(row.req_total) ?? 0,
    required_skills_found: asNumber(row.req_found) ?? 0
  };
}

// Adds up to three skill chips (matched first) and the saved / application flags.
async function attachSkillsAndFlags(userId, jobs, rawRows, have) {
  if (!jobs.length) return jobs;
  const ids = jobs.map((j) => j.id);
  const [skillRows] = await db.execute(
    `SELECT js.job_id, s.id AS skill_id, s.name, js.importance
     FROM job_skills js INNER JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id IN (${inList(ids)}) AND js.importance <> 'OPTIONAL'
     ORDER BY js.job_id, FIELD(js.importance, 'REQUIRED','PREFERRED'), s.name`,
    ids
  );

  const byJob = new Map();
  for (const row of skillRows) {
    const list = byJob.get(Number(row.job_id)) || [];
    list.push({ skill_id: Number(row.skill_id), name: row.name, importance: row.importance, matched: have.has(Number(row.skill_id)) });
    byJob.set(Number(row.job_id), list);
  }

  const rawById = new Map(rawRows.map((r) => [Number(r.id), r]));
  return jobs.map((job) => {
    const skills = byJob.get(job.id) || [];
    const raw = rawById.get(job.id) || {};
    return {
      ...job,
      skills: [...skills.filter((s) => s.matched), ...skills.filter((s) => !s.matched)].slice(0, 3),
      is_saved: Boolean(raw.saved_id),
      application_id: raw.application_id ? Number(raw.application_id) : null,
      application_status: raw.application_status || null
    };
  });
}

// ------------------------------------------------------------------
// Find Jobs
// ------------------------------------------------------------------

const SORTS = {
  match: "(match_percentage IS NULL), match_percentage DESC, j.published_at DESC, j.id DESC",
  deadline: "(j.deadline_at IS NULL), j.deadline_at ASC, j.id DESC",
  new: "j.published_at DESC, j.id DESC"
};

const clampInt = (value, fallback, min, max) => {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(number, min), max);
};

const toList = (value) =>
  (Array.isArray(value) ? value : String(value || "").split(","))
    .map((v) => String(v).trim())
    .filter(Boolean);

const toMoney = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

// Builds the WHERE conditions for the Find Jobs filters. Exported for tests.
function buildFilters(query) {
  const where = [VISIBLE, NOT_EXPIRED];
  const params = [];

  const q = String(query.q || "").trim().slice(0, 100);
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    where.push(`(j.job_title LIKE ? OR j.company_name LIKE ? OR EXISTS (
      SELECT 1 FROM job_skills qs INNER JOIN skills qk ON qk.id = qs.skill_id WHERE qs.job_id = j.id AND qk.name LIKE ?))`);
    params.push(like, like, like);
  }

  const location = String(query.location || "").trim().slice(0, 100);
  if (location) {
    where.push("EXISTS (SELECT 1 FROM job_locations fl WHERE fl.job_id = j.id AND fl.location_text LIKE ?)");
    params.push(`%${location.replace(/[%_\\]/g, "\\$&")}%`);
  }

  for (const field of ["category", "industry"]) {
    const id = Number.parseInt(query[field], 10);
    if (Number.isInteger(id) && id > 0) {
      where.push("EXISTS (SELECT 1 FROM job_category_map fm WHERE fm.job_id = j.id AND fm.category_id = ?)");
      params.push(id);
    }
  }

  const types = toList(query.type);
  if (types.length) {
    where.push(`EXISTS (SELECT 1 FROM job_employment_type_map ft INNER JOIN employment_types fe ON fe.id = ft.employment_type_id
                        WHERE ft.job_id = j.id AND fe.name IN (${inList(types)}))`);
    params.push(...types);
  }

  const modes = toList(query.mode).map((m) => WORK_MODE_INPUT[m.toLowerCase()] || m.toUpperCase()).filter((m) => WORK_MODES[m]);
  if (modes.length) {
    where.push(`EXISTS (SELECT 1 FROM job_locations fw WHERE fw.job_id = j.id AND fw.work_mode IN (${inList(modes)}))`);
    params.push(...modes);
  }

  const experience = String(query.experience || "");
  if (experience === "fresher") {
    where.push("EXISTS (SELECT 1 FROM job_experience_requirements fx WHERE fx.job_id = j.id AND (fx.is_fresher_eligible = 1 OR fx.minimum_years = 0))");
  } else if (experience === "1-2") {
    where.push("EXISTS (SELECT 1 FROM job_experience_requirements fx WHERE fx.job_id = j.id AND fx.minimum_years >= 1 AND fx.minimum_years <= 2)");
  } else if (experience === "3+") {
    where.push("EXISTS (SELECT 1 FROM job_experience_requirements fx WHERE fx.job_id = j.id AND fx.minimum_years >= 3)");
  }

  // A job matches when its salary range overlaps the range typed in.
  const salaryMin = toMoney(query.salary_min);
  const salaryMax = toMoney(query.salary_max);
  if (salaryMin !== null) {
    where.push("COALESCE(sd.salary_max, sd.salary_min) >= ?");
    params.push(salaryMin);
  }
  if (salaryMax !== null) {
    where.push("COALESCE(sd.salary_min, sd.salary_max) <= ?");
    params.push(salaryMax);
  }

  const deadline = String(query.deadline || "");
  if (deadline === "week") {
    where.push("j.deadline_at IS NOT NULL AND DATE(j.deadline_at) <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)");
  } else if (deadline === "month") {
    where.push("j.deadline_at IS NOT NULL AND DATE(j.deadline_at) <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)");
  }

  return { where, params };
}

async function listJobs(userId, query = {}) {
  const { ids, source } = await candidateSkills(userId);
  const have = ids;
  const haveList = [...ids];
  const join = matchJoin(haveList);
  const { where, params } = buildFilters(query);

  const page = clampInt(query.page, 1, 1, 100000);
  const pageSize = clampInt(query.page_size, 10, 1, 50);
  let sort = SORTS[query.sort] || SORTS.match;
  // "Best match" also lifts jobs from the fields the person follows or has as a career goal.
  if (sort === SORTS.match) {
    const preferred = (await preferredCategoryIds(userId)).filter(Number.isInteger);
    if (preferred.length) {
      sort = `(COALESCE(match_percentage, 0) + IF(EXISTS (SELECT 1 FROM job_category_map pm
                 WHERE pm.job_id = j.id AND pm.category_id IN (${preferred.join(",")})), 25, 0)) DESC, ${SORTS.match}`;
    }
  }
  const whereSql = where.join(" AND ");

  const baseFrom = `FROM jobs j
    LEFT JOIN job_salary_details sd ON sd.job_id = j.id
    ${join.sql}
    LEFT JOIN saved_jobs sj ON sj.job_id = j.id AND sj.user_id = ?
    LEFT JOIN applications ap ON ap.job_id = j.id AND ap.user_id = ?`;
  const baseParams = [...join.params, userId, userId];

  const [[countRow]] = await db.execute(
    `SELECT COUNT(*) AS total ${baseFrom} WHERE ${whereSql}`,
    [...baseParams, ...params]
  );

  const offset = (page - 1) * pageSize;
  const [rows] = await db.execute(
    `SELECT ${JOB_COLUMNS}, sj.id AS saved_id, ap.id AS application_id, ap.status AS application_status
     ${baseFrom}
     WHERE ${whereSql}
     ORDER BY ${sort}
     LIMIT ${pageSize} OFFSET ${offset}`,
    [...baseParams, ...params]
  );

  const jobs = await attachSkillsAndFlags(userId, rows.map(shapeJob), rows, have);
  return {
    jobs,
    total: Number(countRow.total),
    page,
    page_size: pageSize,
    match_source: source
  };
}

// Filter options for the Find Jobs screen.
async function jobFilters() {
  const [categories, industries] = await Promise.all([categoryTree("category"), categoryTree("industry")]);
  const [types] = await db.execute("SELECT id, name FROM employment_types ORDER BY id");
  const option = (c) => ({ id: c.id, name: c.name });
  return {
    categories: categories.map((c) => ({ ...option(c), children: c.children.map(option) })),
    industries: industries.map(option),
    employment_types: types.map((t) => ({ id: Number(t.id), name: t.name }))
  };
}

// ------------------------------------------------------------------
// Job details
// ------------------------------------------------------------------

const splitLines = (text) =>
  String(text || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]\s+)/, "").trim())
    .filter(Boolean);

const safeUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
};

function improvementTips(match, jobTitle) {
  const tips = [];
  match.missing.slice(0, 2).forEach((s) => tips.push(`Learn ${s.name} basics, then add a small project that uses it`));
  if (match.matching.length) {
    tips.push(`Show your ${match.matching.slice(0, 2).map((s) => s.name).join(" and ")} work first in your CV`);
  }
  if (match.missing.length > 2) {
    tips.push(`Mention any ${match.missing[2].name} you have already used`);
  }
  if (!tips.length) tips.push(`Add a short summary that names the ${jobTitle} role`);
  return tips.slice(0, 3);
}

async function getJobDetails(userId, jobId) {
  const { ids, source } = await candidateSkills(userId);
  const haveList = [...ids];
  const join = matchJoin(haveList);

  const [rows] = await db.execute(
    `SELECT ${JOB_COLUMNS},
            j.description, j.responsibilities, j.requirements, j.benefits, j.application_url, j.company_website,
            j.vacancies, j.created_at AS added_at,
            sj.id AS saved_id, sj.saved_at, ap.id AS application_id, ap.status AS application_status
     FROM jobs j
     LEFT JOIN job_salary_details sd ON sd.job_id = j.id
     ${join.sql}
     LEFT JOIN saved_jobs sj ON sj.job_id = j.id AND sj.user_id = ?
     LEFT JOIN applications ap ON ap.job_id = j.id AND ap.user_id = ?
     WHERE j.id = ? AND ${VISIBLE}
     LIMIT 1`,
    [...join.params, userId, userId, jobId]
  );
  const row = rows[0];
  if (!row) return null;

  const [skillRows] = await db.execute(
    `SELECT s.id AS skill_id, s.name, js.importance
     FROM job_skills js INNER JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ? ORDER BY FIELD(js.importance, 'REQUIRED','PREFERRED','OPTIONAL'), s.name`,
    [jobId]
  );
  const skills = skillRows.map((s) => ({ skill_id: Number(s.skill_id), name: s.name, importance: s.importance }));
  const match = computeMatch(skills, ids);

  const [experienceRows] = await db.execute(
    "SELECT minimum_years, maximum_years, experience_text, is_fresher_eligible FROM job_experience_requirements WHERE job_id = ? ORDER BY id LIMIT 1",
    [jobId]
  );
  const experience = experienceRows[0];
  const [education] = await db.execute(
    "SELECT qualification, field_of_study FROM job_education_requirements WHERE job_id = ? ORDER BY id LIMIT 1",
    [jobId]
  );

  let experienceLabel = null;
  if (experience) {
    experienceLabel = experience.experience_text
      || (experience.is_fresher_eligible ? "Fresher" : null)
      || (experience.minimum_years !== null ? `${Number(experience.minimum_years)}${experience.maximum_years ? `–${Number(experience.maximum_years)}` : "+"} years` : null);
  }
  const educationLabel = education[0]
    ? [education[0].qualification, education[0].field_of_study].filter(Boolean).join(" · ")
    : null;

  const job = shapeJob(row);
  const applicationUrl = safeUrl(row.application_url);

  return {
    job: {
      ...job,
      is_saved: Boolean(row.saved_id),
      saved_at: row.saved_at || null,
      application_id: row.application_id ? Number(row.application_id) : null,
      application_status: row.application_status || null,
      description: row.description,
      responsibilities: splitLines(row.responsibilities),
      requirements: splitLines(row.requirements),
      benefits: splitLines(row.benefits),
      application_url: applicationUrl,
      company_website: safeUrl(row.company_website),
      application_method: row.application_method,
      vacancies: asNumber(row.vacancies),
      added_at: row.added_at,
      experience: experienceLabel,
      education: educationLabel,
      skills
    },
    match: {
      source,
      match_percentage: match.match_percentage,
      label: matchLabel(match.match_percentage),
      required_skills_total: match.required_total,
      required_skills_found: match.required_found,
      matching_skills: match.matching.map((s) => ({ skill_id: s.skill_id, name: s.name })),
      missing_skills: match.missing.map((s) => ({ skill_id: s.skill_id, name: s.name })),
      tips: match.match_percentage === null ? [] : improvementTips(match, row.job_title),
      note: match.match_percentage === null ? "This job has no listed skills yet, so a match score can't be calculated." : null
    }
  };
}

// ------------------------------------------------------------------
// Saved jobs
// ------------------------------------------------------------------

async function listSavedJobs(userId, query = {}) {
  const { ids } = await candidateSkills(userId);
  const haveList = [...ids];
  const join = matchJoin(haveList);
  const page = clampInt(query.page, 1, 1, 100000);
  const pageSize = clampInt(query.page_size, 7, 1, 50);

  const base = `FROM saved_jobs sj
    INNER JOIN jobs j ON j.id = sj.job_id AND j.deleted_at IS NULL AND j.job_status IN ('PUBLISHED','EXPIRED')
    LEFT JOIN job_salary_details sd ON sd.job_id = j.id
    ${join.sql}
    LEFT JOIN applications ap ON ap.job_id = j.id AND ap.user_id = sj.user_id
    WHERE sj.user_id = ?`;
  const baseParams = [...join.params, userId];

  const EXPIRED_SQL = "j.deadline_at IS NOT NULL AND DATE(j.deadline_at) < CURDATE()";
  const SOON_SQL = "j.deadline_at IS NOT NULL AND DATE(j.deadline_at) >= CURDATE() AND DATE(j.deadline_at) <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)";

  const [[counts]] = await db.execute(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN ${SOON_SQL} THEN 1 ELSE 0 END) AS soon,
            SUM(CASE WHEN ${EXPIRED_SQL} THEN 1 ELSE 0 END) AS expired
     ${base}`,
    baseParams
  );

  const filter = String(query.filter || "all");
  const extra = filter === "soon" ? ` AND (${SOON_SQL})` : filter === "expired" ? ` AND (${EXPIRED_SQL})` : "";
  const total = filter === "soon" ? Number(counts.soon || 0) : filter === "expired" ? Number(counts.expired || 0) : Number(counts.total || 0);

  const [rows] = await db.execute(
    `SELECT ${JOB_COLUMNS}, sj.id AS saved_id, sj.saved_at, ap.id AS application_id, ap.status AS application_status
     ${base}${extra}
     ORDER BY sj.saved_at DESC, sj.id DESC
     LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
    baseParams
  );

  const savedAt = new Map(rows.map((r) => [Number(r.id), r.saved_at]));
  const jobs = (await attachSkillsAndFlags(userId, rows.map(shapeJob), rows, ids)).map((job) => ({
    ...job,
    saved_at: savedAt.get(job.id) || null
  }));

  return {
    jobs,
    total,
    page,
    page_size: pageSize,
    counts: { all: Number(counts.total || 0), soon: Number(counts.soon || 0), expired: Number(counts.expired || 0) }
  };
}

// Returns "saved" or "already_saved"; null when the job is not available.
async function saveJob(userId, jobId) {
  const [jobs] = await db.execute(
    `SELECT id FROM jobs j WHERE j.id = ? AND ${VISIBLE} LIMIT 1`,
    [jobId]
  );
  if (!jobs.length) return null;

  const [result] = await db.execute(
    "INSERT IGNORE INTO saved_jobs (user_id, job_id) VALUES (?, ?)",
    [userId, jobId]
  );
  return result.affectedRows ? "saved" : "already_saved";
}

async function unsaveJob(userId, jobId) {
  const [result] = await db.execute("DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?", [userId, jobId]);
  return result.affectedRows > 0;
}

module.exports = {
  candidateSkills,
  computeMatch,
  matchJoin,
  matchLabel,
  buildFilters,
  listJobs,
  jobFilters,
  getJobDetails,
  listSavedJobs,
  saveJob,
  unsaveJob,
  shapeJob,
  attachSkillsAndFlags,
  JOB_COLUMNS,
  VISIBLE,
  NOT_EXPIRED,
  splitLines,
  safeUrl,
  clampInt
};
