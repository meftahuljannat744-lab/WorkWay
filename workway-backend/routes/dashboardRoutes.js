// GET /api/dashboard - the numbers and short lists behind the Dashboard (Figma screen 07).
// "Jobs for you" uses GET /api/jobs (sort=match or sort=new, page_size=5); learning uses /api/learning.

const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const { STATUSES } = require("../services/applicationService");
const { VISIBLE } = require("../services/jobService");

const router = express.Router();
router.use(authMiddleware);

async function dashboardSummary(userId) {
  const [[saved]] = await db.execute(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN sj.saved_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS this_week
     FROM saved_jobs sj INNER JOIN jobs j ON j.id = sj.job_id
     WHERE sj.user_id = ? AND j.deleted_at IS NULL AND j.job_status IN ('PUBLISHED','EXPIRED')`,
    [userId]
  );

  const statuses = {};
  STATUSES.forEach((s) => { statuses[s] = 0; });
  const [statusRows] = await db.execute(
    `SELECT status, COUNT(*) AS total FROM applications WHERE user_id = ? AND status IN (${STATUSES.map(() => "?").join(",")}) GROUP BY status`,
    [userId, ...STATUSES]
  );
  statusRows.forEach((r) => { statuses[r.status] = Number(r.total); });
  const applicationsTotal = Object.values(statuses).reduce((a, b) => a + b, 0);

  const [[updated]] = await db.execute(
    `SELECT COUNT(*) AS total FROM applications
     WHERE user_id = ? AND DATE(last_status_update_at) = CURDATE() AND DATE(created_at) < CURDATE()`,
    [userId]
  );

  const [interviews] = await db.execute(
    `SELECT a.id AS application_id, COALESCE(a.job_title, j.job_title) AS job_title, COALESCE(a.company_name, j.company_name) AS company_name,
            i.scheduled_at, DATE_FORMAT(i.scheduled_at, '%Y-%m-%d') AS date, DATE_FORMAT(i.scheduled_at, '%H:%i') AS time,
            DATEDIFF(DATE(i.scheduled_at), CURDATE()) AS days_until
     FROM interviews i
     INNER JOIN applications a ON a.id = i.application_id
     LEFT JOIN jobs j ON j.id = a.job_id
     WHERE a.user_id = ? AND i.interview_status IN ('SCHEDULED','RESCHEDULED') AND i.scheduled_at >= NOW()
     ORDER BY i.scheduled_at ASC LIMIT 20`,
    [userId]
  );

  // Applications in the Interview stage that still have no date.
  const [undated] = await db.execute(
    `SELECT a.id AS application_id, COALESCE(a.job_title, j.job_title) AS job_title, COALESCE(a.company_name, j.company_name) AS company_name
     FROM applications a LEFT JOIN jobs j ON j.id = a.job_id
     WHERE a.user_id = ? AND a.status = 'INTERVIEW'
       AND NOT EXISTS (SELECT 1 FROM interviews i WHERE i.application_id = a.id AND i.interview_status <> 'CANCELLED')
     ORDER BY a.updated_at DESC LIMIT 3`,
    [userId]
  );

  const [deadlines] = await db.execute(
    `SELECT j.id AS job_id, j.job_title, j.company_name, j.deadline_at, DATEDIFF(DATE(j.deadline_at), CURDATE()) AS days_left
     FROM saved_jobs sj INNER JOIN jobs j ON j.id = sj.job_id
     WHERE sj.user_id = ? AND ${VISIBLE} AND j.deadline_at IS NOT NULL
       AND DATE(j.deadline_at) BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)
     ORDER BY j.deadline_at ASC LIMIT 20`,
    [userId]
  );

  const weekInterviews = interviews.filter((i) => Number(i.days_until) <= 7).length;
  const toInterview = (i) => ({ ...i, application_id: Number(i.application_id), days_until: Number(i.days_until) });

  return {
    saved_jobs: { total: Number(saved.total || 0), added_this_week: Number(saved.this_week || 0) },
    applications: { total: applicationsTotal, updated_today: Number(updated.total || 0), by_status: statuses },
    interviews: {
      upcoming_total: interviews.length,
      next_in_days: interviews.length ? Number(interviews[0].days_until) : null,
      this_week: weekInterviews,
      upcoming: interviews.slice(0, 3).map(toInterview),
      needs_date: undated.map((u) => ({ ...u, application_id: Number(u.application_id) }))
    },
    deadlines: {
      this_week: deadlines.length,
      items: deadlines.slice(0, 4).map((d) => ({ ...d, job_id: Number(d.job_id), days_left: Number(d.days_left) }))
    }
  };
}

router.get("/", async (req, res) => {
  try {
    return res.json({ success: true, ...(await dashboardSummary(req.user.id)) });
  } catch (error) {
    console.error("Dashboard error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load your dashboard." });
  }
});

module.exports = router;
