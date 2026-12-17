// Application tracker (Figma screens 11 and 12).
// A user records where they applied, follows the status and keeps one interview date per application.
// Applications can point to a WorkWay job (job_id) or be typed in by hand for jobs found elsewhere.

const db = require("../config/database");
const { isHttpUrl, isValidDateString } = require("../utils/validation");

// Statuses the tracker offers. "Accepted" in the interface is OFFERED in the database.
const STATUSES = ["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "OFFERED", "REJECTED", "WITHDRAWN"];
const APPLIED_VIA = ["Company website", "Job portal", "Email", "Newspaper", "Social media"];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

class ApplicationError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

const clampInt = (value, fallback, min, max) => {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(Math.max(number, min), max) : fallback;
};

// ------------------------------------------------------------------
// Validation (pure, unit tested)
// ------------------------------------------------------------------

const trimmed = (value) => (typeof value === "string" ? value.trim() : value);

// Returns { errors, values }. With partial = true only the fields present are checked.
function validateApplicationInput(body, { partial = false, today = null } = {}) {
  const errors = [];
  const values = {};
  const source = body && typeof body === "object" ? body : {};
  const has = (field) => Object.prototype.hasOwnProperty.call(source, field);

  if (has("job_id")) {
    if (source.job_id === null || source.job_id === "") {
      values.job_id = null;
    } else {
      const id = Number(source.job_id);
      if (Number.isInteger(id) && id > 0) values.job_id = id;
      else errors.push("job_id must be a valid job.");
    }
  }

  for (const [field, label, max] of [["job_title", "Job title", 255], ["company_name", "Company", 190]]) {
    if (has(field)) {
      const value = trimmed(source[field]);
      if (typeof value !== "string" || !value) errors.push(`${label} is required.`);
      else if (value.length > max) errors.push(`${label} must be ${max} characters or fewer.`);
      else values[field] = value;
    }
  }

  if (has("applied_via")) {
    const value = trimmed(source.applied_via);
    if (value === null || value === "") values.applied_via = null;
    else if (!APPLIED_VIA.includes(value)) errors.push(`Applied via must be one of: ${APPLIED_VIA.join(", ")}.`);
    else values.applied_via = value;
  }

  if (has("applied_at")) {
    const value = trimmed(source.applied_at);
    if (value === null || value === "") values.applied_at = null;
    else if (!isValidDateString(value)) errors.push("Applied on must be a valid date (YYYY-MM-DD).");
    else if (today && value > today) errors.push("Applied on can't be in the future.");
    else values.applied_at = value;
  }

  if (has("application_url")) {
    const value = trimmed(source.application_url);
    if (value === null || value === "") values.application_url = null;
    else if (!isHttpUrl(value) || value.length > 1000) errors.push("Application link must be a valid http(s) URL.");
    else values.application_url = value;
  }

  if (has("status")) {
    if (!STATUSES.includes(source.status)) errors.push(`Status must be one of: ${STATUSES.join(", ")}.`);
    else values.status = source.status;
  }

  if (has("notes")) {
    const value = source.notes === null ? "" : trimmed(source.notes);
    if (typeof value !== "string") errors.push("Notes must be text.");
    else if (value.length > 2000) errors.push("Notes must be 2000 characters or fewer.");
    else values.notes = value || null;
  }

  const undecided = has("interview_undecided") ? source.interview_undecided === true || source.interview_undecided === "true" : false;
  if (has("interview_undecided")) values.interview_undecided = undecided;

  if (has("interview_date")) {
    const value = trimmed(source.interview_date);
    if (value === null || value === "") values.interview_date = null;
    else if (!isValidDateString(value)) errors.push("Interview date must be a valid date (YYYY-MM-DD).");
    else values.interview_date = value;
  }
  if (has("interview_time")) {
    const value = trimmed(source.interview_time);
    if (value === null || value === "") values.interview_time = null;
    else if (!TIME_PATTERN.test(value)) errors.push("Interview time must be in HH:MM (24-hour) format.");
    else values.interview_time = value;
  }

  if (values.interview_date && !values.interview_undecided && !values.interview_time) {
    errors.push("Add an interview time, or tick \"not decided yet\".");
  }
  if (values.interview_time && !values.interview_date && has("interview_date")) {
    errors.push("Add an interview date for that time.");
  }

  if (!partial) {
    if (!values.job_id && !values.job_title) errors.push("Job title is required.");
    if (!values.job_id && !values.company_name) errors.push("Company is required.");
  }

  return { errors, values };
}

// ------------------------------------------------------------------
// Shaping
// ------------------------------------------------------------------

const SELECT_APPLICATION = `
  SELECT a.id, a.job_id, COALESCE(a.job_title, j.job_title) AS job_title, COALESCE(a.company_name, j.company_name) AS company_name,
         a.applied_via, a.application_type, a.status, a.external_application_url, a.notes,
         DATE(a.applied_at) AS applied_on, a.last_status_update_at, a.created_at, a.updated_at,
         i.id AS interview_id, i.scheduled_at, i.interview_status,
         CASE WHEN i.id IS NULL THEN NULL ELSE DATEDIFF(DATE(i.scheduled_at), CURDATE()) END AS interview_days,
         CASE WHEN i.id IS NULL THEN NULL ELSE (i.scheduled_at < NOW()) END AS interview_past
  FROM applications a
  LEFT JOIN jobs j ON j.id = a.job_id
  LEFT JOIN interviews i ON i.id = (SELECT MAX(i2.id) FROM interviews i2 WHERE i2.application_id = a.id AND i2.interview_status <> 'CANCELLED')`;

function shapeApplication(row) {
  let interview = null;
  if (row.interview_id) {
    const [date, time] = String(row.scheduled_at).split(" ");
    interview = {
      id: Number(row.interview_id),
      scheduled_at: row.scheduled_at,
      date,
      time: time ? time.slice(0, 5) : null,
      days_until: row.interview_days === null ? null : Number(row.interview_days),
      is_past: Number(row.interview_past) === 1,
      status: row.interview_status
    };
  }

  return {
    id: Number(row.id),
    job_id: row.job_id ? Number(row.job_id) : null,
    job_title: row.job_title,
    company_name: row.company_name,
    applied_via: row.applied_via || null,
    applied_at: row.applied_on || null,
    status: row.status,
    application_url: row.external_application_url || null,
    notes: row.notes || null,
    interview,
    last_status_update_at: row.last_status_update_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

// ------------------------------------------------------------------
// Reads
// ------------------------------------------------------------------

async function listApplications(userId, query = {}) {
  const page = clampInt(query.page, 1, 1, 100000);
  const pageSize = clampInt(query.page_size, 10, 1, 50);
  const status = STATUSES.includes(query.status) ? query.status : null;

  const [countRows] = await db.execute(
    "SELECT status, COUNT(*) AS total FROM applications WHERE user_id = ? AND status IN (?,?,?,?,?,?,?) GROUP BY status",
    [userId, ...STATUSES]
  );
  const counts = { all: 0 };
  STATUSES.forEach((s) => { counts[s] = 0; });
  countRows.forEach((r) => { counts[r.status] = Number(r.total); counts.all += Number(r.total); });

  const where = ["a.user_id = ?", `a.status IN (${STATUSES.map(() => "?").join(",")})`];
  const params = [userId, ...STATUSES];
  if (status) { where.push("a.status = ?"); params.push(status); }

  const [rows] = await db.execute(
    `${SELECT_APPLICATION}
     WHERE ${where.join(" AND ")}
     ORDER BY a.applied_at DESC, a.id DESC
     LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
    params
  );

  return {
    applications: rows.map(shapeApplication),
    total: status ? counts[status] : counts.all,
    page,
    page_size: pageSize,
    counts
  };
}

async function getApplication(userId, id) {
  const [rows] = await db.execute(`${SELECT_APPLICATION} WHERE a.user_id = ? AND a.id = ? LIMIT 1`, [userId, id]);
  return rows[0] ? shapeApplication(rows[0]) : null;
}

async function getHistory(userId, id) {
  const [owner] = await db.execute("SELECT id FROM applications WHERE id = ? AND user_id = ?", [id, userId]);
  if (!owner.length) return null;
  const [rows] = await db.execute(
    "SELECT id, old_status, new_status, note, changed_at FROM application_status_history WHERE application_id = ? ORDER BY changed_at DESC, id DESC",
    [id]
  );
  return rows.map((r) => ({ id: Number(r.id), old_status: r.old_status, new_status: r.new_status, note: r.note, changed_at: r.changed_at }));
}

// ------------------------------------------------------------------
// Writes
// ------------------------------------------------------------------

const formatDay = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};
const interviewNote = (date, time) => `Interview set for ${formatDay(date)}${time ? `, ${time}` : ""}`;

async function addHistory(conn, applicationId, userId, oldStatus, newStatus, note) {
  await conn.execute(
    "INSERT INTO application_status_history (application_id, old_status, new_status, changed_by_user_id, note) VALUES (?,?,?,?,?)",
    [applicationId, oldStatus, newStatus, userId, note]
  );
}

// Keeps one interview row per application in step with the form.
// Returns a history note when the interview changed, otherwise null.
async function syncInterview(conn, applicationId, values, current) {
  const touched = ["interview_date", "interview_time", "interview_undecided"].some((f) => f in values);
  if (!touched) return null;

  const [existing] = await conn.execute(
    "SELECT id, scheduled_at FROM interviews WHERE application_id = ? AND interview_status <> 'CANCELLED' ORDER BY id DESC LIMIT 1",
    [applicationId]
  );

  const date = "interview_date" in values ? values.interview_date : current ? current.date : null;
  const time = "interview_time" in values ? values.interview_time : current ? current.time : null;
  // "Not decided yet" means there is no interview date to keep.
  const clear = values.interview_undecided === true || !date;

  if (clear) {
    if (existing.length) {
      await conn.execute("DELETE FROM interviews WHERE application_id = ?", [applicationId]);
      return "Interview date removed";
    }
    return null;
  }

  const scheduledAt = `${date} ${time || "09:00"}:00`;
  if (existing.length) {
    if (String(existing[0].scheduled_at) === scheduledAt) return null;
    await conn.execute(
      "UPDATE interviews SET scheduled_at = ?, interview_status = 'SCHEDULED' WHERE id = ?",
      [scheduledAt, existing[0].id]
    );
  } else {
    await conn.execute(
      "INSERT INTO interviews (application_id, scheduled_at, interview_status) VALUES (?, ?, 'SCHEDULED')",
      [applicationId, scheduledAt]
    );
  }
  return interviewNote(date, time);
}

async function today() {
  const [[row]] = await db.execute("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS d");
  return row.d;
}

async function createApplication(userId, body) {
  const { errors, values } = validateApplicationInput(body, { today: await today() });
  if (errors.length) throw new ApplicationError(400, errors[0], errors);

  let jobTitle = values.job_title;
  let companyName = values.company_name;
  let applicationUrl = values.application_url ?? null;

  if (values.job_id) {
    const [jobs] = await db.execute(
      "SELECT id, job_title, company_name, application_url FROM jobs WHERE id = ? AND deleted_at IS NULL AND job_status IN ('PUBLISHED','EXPIRED')",
      [values.job_id]
    );
    if (!jobs.length) throw new ApplicationError(404, "This job is not available.");
    const [dup] = await db.execute("SELECT id FROM applications WHERE user_id = ? AND job_id = ?", [userId, values.job_id]);
    if (dup.length) throw new ApplicationError(409, "You are already tracking an application for this job.");
    jobTitle = jobTitle || jobs[0].job_title;
    companyName = companyName || jobs[0].company_name;
    if (!applicationUrl && jobs[0].application_url && isHttpUrl(jobs[0].application_url)) applicationUrl = jobs[0].application_url;
  }

  const status = values.status || "APPLIED";
  const appliedAt = values.applied_at ? `${values.applied_at} 00:00:00` : null;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute(
      `INSERT INTO applications
         (user_id, job_id, job_title, company_name, application_type, applied_via, status, external_application_url, applied_at, last_status_update_at, notes)
       VALUES (?, ?, ?, ?, 'EXTERNAL', ?, ?, ?, COALESCE(?, NOW()), NOW(), ?)`,
      [userId, values.job_id || null, jobTitle, companyName, values.applied_via ?? null, status, applicationUrl, appliedAt, values.notes ?? null]
    );
    const id = Number(result.insertId);
    await addHistory(conn, id, userId, null, status, "Application added");
    const note = await syncInterview(conn, id, values, null);
    if (note) await addHistory(conn, id, userId, status, status, note);
    await conn.commit();
    return getApplication(userId, id);
  } catch (error) {
    await conn.rollback();
    if (error.code === "ER_DUP_ENTRY") throw new ApplicationError(409, "You are already tracking an application for this job.");
    throw error;
  } finally {
    conn.release();
  }
}

async function updateApplication(userId, id, body) {
  const { errors, values } = validateApplicationInput(body, { partial: true, today: await today() });
  if (errors.length) throw new ApplicationError(400, errors[0], errors);
  // A tracked application can't be re-pointed to another WorkWay job.
  delete values.job_id;

  const current = await getApplication(userId, id);
  if (!current) throw new ApplicationError(404, "Application not found.");

  const sets = [];
  const params = [];
  const map = {
    job_title: "job_title", company_name: "company_name", applied_via: "applied_via",
    application_url: "external_application_url", notes: "notes", status: "status"
  };
  for (const [field, column] of Object.entries(map)) {
    if (field in values) { sets.push(`${column} = ?`); params.push(values[field]); }
  }
  if ("applied_at" in values && values.applied_at) { sets.push("applied_at = ?"); params.push(`${values.applied_at} 00:00:00`); }
  const statusChanged = "status" in values && values.status !== current.status;
  if (statusChanged) sets.push("last_status_update_at = NOW()");

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    if (sets.length) {
      await conn.execute(`UPDATE applications SET ${sets.join(", ")} WHERE id = ? AND user_id = ?`, [...params, id, userId]);
    }
    if (statusChanged) await addHistory(conn, id, userId, current.status, values.status, "Status updated");
    const note = await syncInterview(conn, id, values, current.interview);
    if (note) await addHistory(conn, id, userId, values.status || current.status, values.status || current.status, note);
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
  return getApplication(userId, id);
}

async function deleteApplication(userId, id) {
  const [result] = await db.execute("DELETE FROM applications WHERE id = ? AND user_id = ?", [id, userId]);
  return result.affectedRows > 0;
}

module.exports = {
  STATUSES,
  APPLIED_VIA,
  ApplicationError,
  validateApplicationInput,
  listApplications,
  getApplication,
  getHistory,
  createApplication,
  updateApplication,
  deleteApplication,
  shapeApplication
};
