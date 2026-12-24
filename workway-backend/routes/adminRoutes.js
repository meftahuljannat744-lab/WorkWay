// Admin: dashboard numbers, users, jobs and categories (Figma screens 19–22). Mounted at /api/admin.

const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const { toPositiveInt } = require("../utils/validation");
const { categoryTree, findInTree, rootId } = require("../services/categoryService");
const jobs = require("../services/adminJobService");

const router = express.Router();
router.use(authMiddleware, adminMiddleware);

const PAGE_SIZE = 10;

const handle = (label, work) => async (req, res) => {
  try {
    await work(req, res);
  } catch (error) {
    if (error instanceof jobs.JobError) {
      return res.status(error.status).json({ success: false, message: error.message, errors: error.errors });
    }
    console.error(`${label}:`, error.message);
    return res.status(500).json({ success: false, message: `${label} failed.` });
  }
};

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const audit = (req, action, targetType, targetId, description = null) =>
  db.execute(
    "INSERT INTO admin_activity_logs (admin_user_id, action_code, target_type, target_id, description, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
    [req.user.id, action, targetType, targetId, description, req.ip || null]
  );

const paging = (query) => {
  const page = Math.max(1, Math.min(100000, Number.parseInt(query.page, 10) || 1));
  return { page, offset: (page - 1) * PAGE_SIZE };
};
const likeOf = (q) => `%${String(q || "").trim().slice(0, 100).replace(/[%_\\]/g, "\\$&")}%`;
const numbers = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Number(v || 0)]));

// ---------------- Dashboard ----------------
router.get("/stats", handle("Loading statistics", async (req, res) => {
  const [[users]] = await db.execute(
    `SELECT COUNT(*) AS total, SUM(account_status = 'ACTIVE') AS active,
            SUM(created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS new_this_week
     FROM users WHERE role = 'USER' AND account_status <> 'DELETED'`
  );
  const [[jobTotals]] = await db.execute(
    `SELECT SUM(job_status = 'PUBLISHED' AND (deadline_at IS NULL OR DATE(deadline_at) >= CURDATE())) AS published,
            SUM(job_status = 'DRAFT') AS drafts,
            SUM(job_status = 'PUBLISHED' AND DATE(deadline_at) BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)) AS expiring_soon
     FROM jobs WHERE deleted_at IS NULL`
  );
  const [[applications]] = await db.execute("SELECT COUNT(*) AS total FROM applications");
  const [byStatus] = await db.execute("SELECT status, COUNT(*) AS total FROM applications GROUP BY status");
  const [[learning]] = await db.execute(
    `SELECT (SELECT COUNT(*) FROM careers WHERE is_active = 1) AS careers,
            (SELECT COUNT(*) FROM roadmap_units WHERE publish_status = 'PUBLISHED') AS published_units,
            (SELECT COUNT(DISTINCT user_id) FROM roadmaps WHERE roadmap_status <> 'ARCHIVED') AS learners`
  );
  const [expiring] = await db.execute(
    `SELECT j.id, j.job_title, j.company_name, j.deadline_at, DATEDIFF(DATE(j.deadline_at), CURDATE()) AS days_left,
            (SELECT COUNT(*) FROM saved_jobs s WHERE s.job_id = j.id) AS saved_by
     FROM jobs j
     WHERE j.deleted_at IS NULL AND j.job_status = 'PUBLISHED'
       AND DATE(j.deadline_at) BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)
     ORDER BY j.deadline_at ASC LIMIT 5`
  );
  const [newUsers] = await db.execute(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date, COUNT(*) AS total FROM users
     WHERE role = 'USER' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY date`
  );
  const [days] = await db.execute(
    `SELECT DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL n DAY), '%Y-%m-%d') AS date
     FROM (SELECT 0 n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) d ORDER BY n DESC`
  );
  const perDay = new Map(newUsers.map((r) => [r.date, Number(r.total)]));

  res.json({
    success: true,
    users: numbers(users),
    jobs: numbers(jobTotals),
    applications: { total: Number(applications.total), by_status: Object.fromEntries(byStatus.map((r) => [r.status, Number(r.total)])) },
    learning: numbers(learning),
    expiring_jobs: expiring.map((r) => ({ ...r, id: Number(r.id), days_left: Number(r.days_left), saved_by: Number(r.saved_by) })),
    new_users: days.map((d) => ({ date: d.date, total: perDay.get(d.date) || 0 }))
  });
}));

// ---------------- Users ----------------
const USER_STATUSES = ["PENDING", "ACTIVE", "SUSPENDED"];

router.get("/users", handle("Loading users", async (req, res) => {
  const { page, offset } = paging(req.query);
  const where = ["u.account_status <> 'DELETED'"];
  const params = [];
  const status = String(req.query.status || "").toUpperCase();
  if (USER_STATUSES.includes(status)) { where.push("u.account_status = ?"); params.push(status); }
  if (String(req.query.q || "").trim()) {
    where.push("(u.full_name LIKE ? OR u.email LIKE ?)");
    params.push(likeOf(req.query.q), likeOf(req.query.q));
  }
  const [[{ total }]] = await db.execute(`SELECT COUNT(*) AS total FROM users u WHERE ${where.join(" AND ")}`, params);
  const [rows] = await db.execute(
    `SELECT u.id, u.full_name, u.email, u.role, u.account_status, u.email_verified_at, u.created_at, u.last_login_at,
            (SELECT c.title FROM user_career_goals g INNER JOIN careers c ON c.id = g.career_id WHERE g.user_id = u.id) AS career_goal
     FROM users u WHERE ${where.join(" AND ")} ORDER BY u.created_at DESC, u.id DESC LIMIT ${PAGE_SIZE} OFFSET ${offset}`,
    params
  );
  const [counts] = await db.execute(
    "SELECT account_status, COUNT(*) AS n FROM users WHERE account_status <> 'DELETED' GROUP BY account_status"
  );
  const byStatus = Object.fromEntries(counts.map((c) => [c.account_status, Number(c.n)]));
  res.json({
    success: true,
    users: rows.map((r) => ({ ...r, id: Number(r.id), email_verified: Boolean(r.email_verified_at), email_verified_at: undefined })),
    total: Number(total),
    page,
    page_size: PAGE_SIZE,
    counts: { ALL: Object.values(byStatus).reduce((a, b) => a + b, 0), ...byStatus }
  });
}));

// Suspend or restore a job seeker. Administrators cannot be changed here.
router.put("/users/:id/status", handle("Updating the user", async (req, res) => {
  const id = toPositiveInt(req.params.id);
  const wanted = String((req.body && req.body.account_status) || "").toUpperCase();
  if (!id) return fail(res, 400, "Invalid user ID.");
  if (!["ACTIVE", "SUSPENDED"].includes(wanted)) return fail(res, 400, "account_status must be ACTIVE or SUSPENDED.");
  const [[user]] = await db.execute("SELECT id, role, account_status, email_verified_at FROM users WHERE id = ?", [id]);
  if (!user || user.account_status === "DELETED") return fail(res, 404, "User not found.");
  if (user.role === "ADMIN") return fail(res, 403, "Administrator accounts cannot be changed here.");
  if (wanted === "ACTIVE" && user.account_status !== "SUSPENDED") return fail(res, 409, "Only a suspended user can be restored.");

  // Restoring must not skip email verification.
  const next = wanted === "ACTIVE" && !user.email_verified_at ? "PENDING" : wanted;
  if (next !== user.account_status) {
    const reason = String((req.body && req.body.reason) || "").trim().slice(0, 255) || null;
    await db.execute("UPDATE users SET account_status = ? WHERE id = ?", [next, id]);
    await db.execute(
      "INSERT INTO user_status_history (user_id, changed_by_admin_id, old_status, new_status, reason) VALUES (?, ?, ?, ?, ?)",
      [id, req.user.id, user.account_status, next, reason]
    );
    if (next === "SUSPENDED") await db.execute("DELETE FROM user_sessions WHERE user_id = ?", [id]);
    await audit(req, `USER_${next}`, "USER", id, reason);
  }
  res.json({ success: true, message: next === "SUSPENDED" ? "User suspended." : "User restored.", account_status: next });
}));

// ---------------- Jobs ----------------
const JOB_STATE = `CASE WHEN j.job_status = 'PUBLISHED' AND j.deadline_at IS NOT NULL AND DATE(j.deadline_at) < CURDATE()
                        THEN 'EXPIRED' ELSE j.job_status END`;

router.get("/jobs", handle("Loading jobs", async (req, res) => {
  const { page, offset } = paging(req.query);
  const where = ["j.deleted_at IS NULL"];
  const params = [];
  if (String(req.query.q || "").trim()) {
    where.push("(j.job_title LIKE ? OR j.company_name LIKE ?)");
    params.push(likeOf(req.query.q), likeOf(req.query.q));
  }
  const [counts] = await db.execute(
    `SELECT ${JOB_STATE} AS state, COUNT(*) AS n FROM jobs j WHERE ${where.join(" AND ")} GROUP BY state`, params
  );
  const status = String(req.query.status || "").toUpperCase();
  if (["DRAFT", "PUBLISHED", "EXPIRED", "ARCHIVED"].includes(status)) { where.push(`${JOB_STATE} = ?`); params.push(status); }
  const [[{ total }]] = await db.execute(`SELECT COUNT(*) AS total FROM jobs j WHERE ${where.join(" AND ")}`, params);
  const [rows] = await db.execute(
    `SELECT j.id, j.job_title, j.company_name, j.deadline_at, j.created_at, ${JOB_STATE} AS status,
            (SELECT c.name FROM job_category_map m INNER JOIN job_categories c ON c.id = m.category_id
              INNER JOIN job_categories p ON p.id = c.parent_id
              WHERE m.job_id = j.id AND p.slug = 'job-category' ORDER BY m.is_primary DESC, c.id LIMIT 1) AS category
     FROM jobs j WHERE ${where.join(" AND ")} ORDER BY j.created_at DESC, j.id DESC LIMIT ${PAGE_SIZE} OFFSET ${offset}`,
    params
  );
  const byState = Object.fromEntries(counts.map((c) => [c.state, Number(c.n)]));
  res.json({
    success: true,
    jobs: rows.map((r) => ({ ...r, id: Number(r.id) })),
    total: Number(total),
    page,
    page_size: PAGE_SIZE,
    counts: { ALL: Object.values(byState).reduce((a, b) => a + b, 0), ...byState }
  });
}));

router.post("/jobs/ai-suggest", handle("Suggesting job details", async (req, res) => {
  res.json({ success: true, ...(await jobs.suggestFromDescription(req.body && req.body.description)) });
}));

router.get("/jobs/:id", handle("Loading the job", async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return fail(res, 400, "Invalid job ID.");
  res.json({ success: true, job: await jobs.getJobForEdit(id) });
}));

const wantedStatus = (value) => {
  const status = String(value || "").toUpperCase();
  return ["DRAFT", "PUBLISHED"].includes(status) ? status : null;
};

router.post("/jobs", handle("Saving the job", async (req, res) => {
  const id = await jobs.saveJob(req.user.id, null, req.body, wantedStatus(req.body && req.body.status) || "DRAFT");
  await audit(req, "JOB_CREATED", "JOB", id);
  res.status(201).json({ success: true, message: "Job saved.", job: { id } });
}));

router.put("/jobs/:id", handle("Saving the job", async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return fail(res, 400, "Invalid job ID.");
  await jobs.saveJob(req.user.id, id, req.body, wantedStatus(req.body && req.body.status));
  await audit(req, "JOB_UPDATED", "JOB", id);
  res.json({ success: true, message: "Job saved.", job: { id } });
}));

router.put("/jobs/:id/status", handle("Changing the job status", async (req, res) => {
  const id = toPositiveInt(req.params.id);
  const status = String((req.body && req.body.status) || "").toUpperCase();
  if (!id) return fail(res, 400, "Invalid job ID.");
  if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status)) return fail(res, 400, "status must be DRAFT, PUBLISHED or ARCHIVED.");
  // Publishing checks the same rules as the form, without rewriting the job.
  if (status === "PUBLISHED") await jobs.readJobInput(await jobs.getJobForEdit(id), true);
  const [[job]] = await db.execute("SELECT job_status FROM jobs WHERE id = ? AND deleted_at IS NULL", [id]);
  if (!job) return fail(res, 404, "Job not found.");
  if (job.job_status !== status) {
    await db.execute(
      "UPDATE jobs SET job_status = ?, published_at = IF(? = 'PUBLISHED', COALESCE(published_at, NOW()), published_at) WHERE id = ?",
      [status, status, id]
    );
    await db.execute("INSERT INTO job_status_history (job_id, changed_by_user_id, old_status, new_status) VALUES (?, ?, ?, ?)",
      [id, req.user.id, job.job_status, status]);
  }
  await audit(req, `JOB_${status}`, "JOB", id);
  res.json({ success: true, message: "Job status changed." });
}));

// Soft delete: applications that point at the job keep their history.
router.delete("/jobs/:id", handle("Deleting the job", async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return fail(res, 400, "Invalid job ID.");
  const [result] = await db.execute("UPDATE jobs SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL", [id]);
  if (!result.affectedRows) return fail(res, 404, "Job not found.");
  await audit(req, "JOB_DELETED", "JOB", id);
  res.json({ success: true, message: "Job deleted." });
}));

// ---------------- Categories, subcategories and industries ----------------
const cleanName = (value) => String(value || "").trim().replace(/\s+/g, " ");

const kindOf = async (id) => {
  for (const kind of ["category", "industry"]) {
    const found = await findInTree(kind, id);
    if (found) return { kind, ...found };
  }
  return null;
};

async function nameTaken(parentId, name, exceptId = 0) {
  const [rows] = await db.execute(
    "SELECT 1 FROM job_categories WHERE parent_id = ? AND LOWER(name) = LOWER(?) AND id <> ? LIMIT 1",
    [parentId, name, exceptId]
  );
  return rows.length > 0;
}

router.get("/categories", handle("Loading categories", async (req, res) => {
  const [categories, industries] = await Promise.all([
    categoryTree("category", { includeInactive: true }),
    categoryTree("industry", { includeInactive: true })
  ]);
  res.json({ success: true, categories, industries });
}));

router.post("/categories", handle("Adding the category", async (req, res) => {
  const kind = req.body && req.body.kind === "industry" ? "industry" : "category";
  const name = cleanName(req.body && req.body.name);
  if (name.length < 2 || name.length > 120) return fail(res, 400, "Enter a name between 2 and 120 characters.");

  let parentId = await rootId(kind);
  if (req.body.parent_id) {
    const parent = await findInTree("category", toPositiveInt(req.body.parent_id) || 0);
    if (kind !== "category" || !parent || parent.parent_id) return fail(res, 400, "Choose a main category as the parent.");
    parentId = parent.id;
  }
  if (await nameTaken(parentId, name)) return fail(res, 409, "That name already exists here.");

  const base = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "item";
  const [result] = await db.execute(
    "INSERT INTO job_categories (parent_id, name, slug) VALUES (?, ?, ?)",
    [parentId, name, `${kind === "industry" ? "ind" : "cat"}-${base}-${Date.now().toString(36)}`]
  );
  await audit(req, "CATEGORY_CREATED", "CATEGORY", result.insertId, name);
  res.status(201).json({ success: true, message: "Added.", category: { id: result.insertId, name } });
}));

router.put("/categories/:id", handle("Updating the category", async (req, res) => {
  const id = toPositiveInt(req.params.id);
  const found = id && (await kindOf(id));
  if (!found) return fail(res, 404, "Category not found.");
  const body = req.body || {};

  if (body.name !== undefined) {
    const name = cleanName(body.name);
    if (name.length < 2 || name.length > 120) return fail(res, 400, "Enter a name between 2 and 120 characters.");
    const [[row]] = await db.execute("SELECT parent_id FROM job_categories WHERE id = ?", [id]);
    if (await nameTaken(row.parent_id, name, id)) return fail(res, 409, "That name already exists here.");
    await db.execute("UPDATE job_categories SET name = ? WHERE id = ?", [name, id]);
  }
  if (body.is_active !== undefined) {
    await db.execute("UPDATE job_categories SET is_active = ? WHERE id = ?", [body.is_active ? 1 : 0, id]);
  }
  await audit(req, "CATEGORY_UPDATED", "CATEGORY", id);
  res.json({ success: true, message: "Saved." });
}));

// Only an unused category can be deleted; a used one can be hidden instead.
router.delete("/categories/:id", handle("Deleting the category", async (req, res) => {
  const id = toPositiveInt(req.params.id);
  const found = id && (await kindOf(id));
  if (!found) return fail(res, 404, "Category not found.");
  const [[used]] = await db.execute(
    `SELECT (SELECT COUNT(*) FROM job_categories WHERE parent_id = ?) AS children,
            (SELECT COUNT(*) FROM job_category_map WHERE category_id = ?) AS jobs,
            (SELECT COUNT(*) FROM careers WHERE category_id = ?) AS careers,
            (SELECT COUNT(*) FROM user_interest_categories WHERE category_id = ?) AS followers`,
    [id, id, id, id]
  );
  if (Object.values(numbers(used)).some(Boolean)) {
    return fail(res, 409, "This is in use (subcategories, jobs, careers or interested users). Hide it instead.");
  }
  await db.execute("DELETE FROM job_categories WHERE id = ?", [id]);
  await audit(req, "CATEGORY_DELETED", "CATEGORY", id, found.name);
  res.json({ success: true, message: "Deleted." });
}));

module.exports = router;
