// Notifications (Figma screen 17).
//
// There is no background scheduler in this project, so time-based notifications are created
// lazily and safely: syncNotifications() runs whenever the user opens the list (or the unread
// badge refreshes) and adds only what is missing. Each notification is tied to a target, so
// running it again never creates a duplicate. Event notifications (account verified, password
// changed) are created by notify() at the moment they happen.

const db = require("../config/database");
const { matchJoin, candidateSkills, VISIBLE } = require("./jobService");

const FILTERS = {
  jobs: ["JOB_ALERT", "CV_SUGGESTION", "FAKE_JOB_WARNING"],
  deadlines: ["JOB_DEADLINE"],
  interviews: ["INTERVIEW"],
  account: ["ACCOUNT_VERIFICATION", "APPLICATION_UPDATE", "ADMIN_ANNOUNCEMENT"]
};

// Which preference switch controls which notification type.
const PREFERENCE_FOR_TYPE = {
  JOB_ALERT: "job_alerts",
  JOB_DEADLINE: "deadline_reminders",
  INTERVIEW: "interview_reminders",
  ACCOUNT_VERIFICATION: "security_alerts",
  APPLICATION_UPDATE: "security_alerts"
};

const PREFERENCE_FIELDS = ["job_alerts", "deadline_reminders", "interview_reminders", "security_alerts"];

const DEADLINE_WINDOW_DAYS = 5;
const JOB_ALERT_MIN_MATCH = 60;
const JOB_ALERT_MAX_PER_SYNC = 5;
const JOB_ALERT_RECENT_DAYS = 14;

async function preferencesFor(userId) {
  const [rows] = await db.execute(
    "SELECT job_alerts, deadline_reminders, interview_reminders, security_alerts FROM notification_preferences WHERE user_id = ?",
    [userId]
  );
  const row = rows[0];
  const prefs = {};
  PREFERENCE_FIELDS.forEach((f) => { prefs[f] = row ? Boolean(row[f]) : true; });
  return prefs;
}

async function updatePreferences(userId, input) {
  const changes = {};
  for (const field of PREFERENCE_FIELDS) {
    if (input && Object.prototype.hasOwnProperty.call(input, field)) {
      if (typeof input[field] !== "boolean") return { error: `${field} must be true or false.` };
      changes[field] = input[field] ? 1 : 0;
    }
  }
  if (!Object.keys(changes).length) return { error: "No preference to update." };

  const columns = Object.keys(changes);
  await db.execute(
    `INSERT INTO notification_preferences (user_id, ${columns.join(", ")}) VALUES (?, ${columns.map(() => "?").join(", ")})
     ON DUPLICATE KEY UPDATE ${columns.map((c) => `${c} = VALUES(${c})`).join(", ")}`,
    [userId, ...columns.map((c) => changes[c])]
  );
  return { preferences: await preferencesFor(userId) };
}

// Creates one notification. Never throws: a failed notification must not break the action behind it.
// When targetId is given, the same target is only notified once per type.
async function notify(userId, typeCode, title, message, target = {}) {
  try {
    const prefKey = PREFERENCE_FOR_TYPE[typeCode];
    if (prefKey) {
      const prefs = await preferencesFor(userId);
      if (!prefs[prefKey]) return false;
    }
    const targetType = target.type || null;
    const targetId = target.id || null;
    const [result] = await db.execute(
      `INSERT INTO notifications (user_id, notification_type_id, title, message, target_type, target_id)
       SELECT ?, t.id, ?, ?, ?, ? FROM notification_types t
       WHERE t.code = ?
         AND (? IS NULL OR NOT EXISTS (
               SELECT 1 FROM notifications n
               WHERE n.user_id = ? AND n.notification_type_id = t.id AND n.target_type = ? AND n.target_id = ?))`,
      [userId, title, message, targetType, targetId, typeCode, targetId, userId, targetType, targetId]
    );
    return result.affectedRows > 0;
  } catch (error) {
    console.error("Notification error:", error.message);
    return false;
  }
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

async function syncDeadlines(userId, prefs) {
  if (!prefs.deadline_reminders) return;
  const [rows] = await db.execute(
    `SELECT j.id, j.job_title, j.company_name, DATEDIFF(DATE(j.deadline_at), CURDATE()) AS days_left
     FROM saved_jobs sj INNER JOIN jobs j ON j.id = sj.job_id
     WHERE sj.user_id = ? AND ${VISIBLE} AND j.deadline_at IS NOT NULL
       AND DATE(j.deadline_at) BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL ${DEADLINE_WINDOW_DAYS} DAY)`,
    [userId]
  );
  for (const job of rows) {
    const days = Number(job.days_left);
    const when = days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${plural(days, "day")}`;
    await notify(
      userId, "JOB_DEADLINE", "Deadline coming up",
      `${job.job_title} at ${job.company_name} closes ${when}.`,
      { type: "job", id: Number(job.id) }
    );
  }
}

async function syncInterviews(userId, prefs) {
  if (!prefs.interview_reminders) return;
  const [rows] = await db.execute(
    `SELECT i.id, a.job_title AS app_title, a.company_name AS app_company, j.job_title, j.company_name,
            DATE_FORMAT(i.scheduled_at, '%H:%i') AS at_time, DATE(i.scheduled_at) = CURDATE() AS is_today
     FROM interviews i
     INNER JOIN applications a ON a.id = i.application_id
     LEFT JOIN jobs j ON j.id = a.job_id
     WHERE a.user_id = ? AND i.interview_status IN ('SCHEDULED','RESCHEDULED')
       AND i.scheduled_at >= NOW() AND i.scheduled_at <= DATE_ADD(NOW(), INTERVAL 24 HOUR)`,
    [userId]
  );
  for (const row of rows) {
    const title = row.app_title || row.job_title;
    const company = row.app_company || row.company_name;
    await notify(
      userId, "INTERVIEW", "Interview reminder",
      `Your interview for ${title} at ${company} is ${Number(row.is_today) ? "today" : "tomorrow"} at ${row.at_time}.`,
      { type: "interview", id: Number(row.id) }
    );
  }
}

async function syncJobAlerts(userId, prefs) {
  if (!prefs.job_alerts) return;
  const { ids } = await candidateSkills(userId);
  const haveList = [...ids];
  if (!haveList.length) return;

  const join = matchJoin(haveList);
  const [rows] = await db.execute(
    `SELECT j.id, j.job_title, j.company_name, ROUND(jm.match_w / jm.total_w * 100) AS match_percentage
     FROM jobs j
     ${join.sql}
     WHERE ${VISIBLE} AND (j.deadline_at IS NULL OR DATE(j.deadline_at) >= CURDATE())
       AND j.published_at >= DATE_SUB(NOW(), INTERVAL ${JOB_ALERT_RECENT_DAYS} DAY)
       AND jm.total_w > 0 AND jm.match_w / jm.total_w * 100 >= ${JOB_ALERT_MIN_MATCH}
       AND NOT EXISTS (
         SELECT 1 FROM notifications n INNER JOIN notification_types t ON t.id = n.notification_type_id
         WHERE n.user_id = ? AND t.code = 'JOB_ALERT' AND n.target_type = 'job' AND n.target_id = j.id)
     ORDER BY match_percentage DESC, j.published_at DESC
     LIMIT ${JOB_ALERT_MAX_PER_SYNC}`,
    [...join.params, userId]
  );
  for (const job of rows) {
    await notify(
      userId, "JOB_ALERT", "New job that matches your skills",
      `${job.job_title} at ${job.company_name} is a ${Number(job.match_percentage)}% match.`,
      { type: "job", id: Number(job.id) }
    );
  }
}

async function syncNotifications(userId) {
  try {
    const prefs = await preferencesFor(userId);
    await syncDeadlines(userId, prefs);
    await syncInterviews(userId, prefs);
    await syncJobAlerts(userId, prefs);
  } catch (error) {
    console.error("Notification sync error:", error.message);
  }
}

// ------------------------------------------------------------------
// Reads and updates
// ------------------------------------------------------------------

const clampInt = (value, fallback, min, max) => {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(Math.max(number, min), max) : fallback;
};

const SELECT = `
  SELECT n.id, n.title, n.message, n.is_read, n.read_at, n.created_at, n.target_type, n.target_id,
         t.code AS type, (DATE(n.created_at) = CURDATE()) AS is_today,
         (DATE(n.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)) AS is_yesterday,
         TIMESTAMPDIFF(MINUTE, n.created_at, NOW()) AS age_minutes
  FROM notifications n
  LEFT JOIN notification_types t ON t.id = n.notification_type_id
  WHERE n.user_id = ? AND n.dismissed_at IS NULL`;

const shape = (row) => ({
  id: Number(row.id),
  type: row.type || null,
  title: row.title,
  message: row.message,
  is_read: Boolean(row.is_read),
  is_today: Number(row.is_today) === 1,
  is_yesterday: Number(row.is_yesterday) === 1,
  // Measured by the database clock, so it is right even if the browser is in another time zone.
  age_minutes: Math.max(0, Number(row.age_minutes) || 0),
  created_at: row.created_at,
  target_type: row.target_type || null,
  target_id: row.target_id ? Number(row.target_id) : null
});

async function listNotifications(userId, query = {}) {
  await syncNotifications(userId);

  const page = clampInt(query.page, 1, 1, 100000);
  const pageSize = clampInt(query.page_size, 20, 1, 50);
  const filter = String(query.filter || "all");

  const [countRows] = await db.execute(
    `SELECT t.code AS type, n.is_read, COUNT(*) AS total
     FROM notifications n LEFT JOIN notification_types t ON t.id = n.notification_type_id
     WHERE n.user_id = ? AND n.dismissed_at IS NULL GROUP BY t.code, n.is_read`,
    [userId]
  );
  const counts = { all: 0, unread: 0, jobs: 0, deadlines: 0, interviews: 0, account: 0 };
  for (const row of countRows) {
    const total = Number(row.total);
    counts.all += total;
    if (!row.is_read) counts.unread += total;
    for (const [group, types] of Object.entries(FILTERS)) {
      if (types.includes(row.type)) counts[group] += total;
    }
  }

  let where = "";
  const params = [userId];
  if (filter === "unread") {
    where = " AND n.is_read = 0";
  } else if (FILTERS[filter]) {
    where = ` AND t.code IN (${FILTERS[filter].map(() => "?").join(",")})`;
    params.push(...FILTERS[filter]);
  }

  const [rows] = await db.execute(
    `${SELECT}${where} ORDER BY n.created_at DESC, n.id DESC LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
    params
  );

  const total = FILTERS[filter] || filter === "unread" ? counts[filter] : counts.all;
  return { notifications: rows.map(shape), total, page, page_size: pageSize, counts, preferences: await preferencesFor(userId) };
}

async function unreadCount(userId) {
  const [[row]] = await db.execute("SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0 AND dismissed_at IS NULL", [userId]);
  return Number(row.total);
}

async function markRead(userId, id) {
  const [result] = await db.execute(
    "UPDATE notifications SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return result.affectedRows > 0;
}

async function markAllRead(userId) {
  const [result] = await db.execute(
    "UPDATE notifications SET is_read = 1, read_at = NOW() WHERE user_id = ? AND is_read = 0",
    [userId]
  );
  return result.affectedRows;
}

async function deleteNotification(userId, id) {
  // Hidden, not erased: the automatic reminders must not create the same notification again.
  const [result] = await db.execute(
    "UPDATE notifications SET dismissed_at = NOW(), is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE id = ? AND user_id = ? AND dismissed_at IS NULL",
    [id, userId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  FILTERS,
  PREFERENCE_FIELDS,
  notify,
  syncNotifications,
  listNotifications,
  unreadCount,
  markRead,
  markAllRead,
  deleteNotification,
  preferencesFor,
  updatePreferences
};
