const db = require("../config/database");

// The four parts shown in the "Set Up Your Profile" banner (Figma screen 06).
// Personal information is complete when full name, professional title,
// current location and career summary are all filled in.
// Mobile number is optional at sign-up and read-only on this screen, so it does
// not count; otherwise users who registered without one could never reach 100%.
const PERSONAL_FIELDS = [
  "full_name",
  "professional_title",
  "career_summary",
  "current_location_text"
];

const isFilled = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

async function getProfileCompletion(userId, executor = db) {
  const [rows] = await executor.execute(
    `SELECT
       u.full_name,
       p.professional_title,
       p.career_summary,
       p.current_location_text,
       (SELECT COUNT(*) FROM educations e WHERE e.user_id = u.id) AS education_count,
       (SELECT COUNT(*) FROM user_skills s WHERE s.user_id = u.id) AS skill_count,
       (SELECT COUNT(*) FROM user_career_goals g WHERE g.user_id = u.id) AS career_goal_count
     FROM users u
     LEFT JOIN job_seeker_profiles p ON p.user_id = u.id
     WHERE u.id = ? AND u.deleted_at IS NULL
     LIMIT 1`,
    [userId]
  );

  if (rows.length === 0) {
    return null;
  }

  const row = rows[0];
  const missingPersonalFields = PERSONAL_FIELDS.filter((field) => !isFilled(row[field]));

  const parts = {
    personal_information: missingPersonalFields.length === 0,
    education: Number(row.education_count) > 0,
    skills: Number(row.skill_count) > 0,
    career_goal: Number(row.career_goal_count) > 0
  };

  const completed = Object.values(parts).filter(Boolean).length;

  return {
    percentage: Math.round((completed / 4) * 100),
    completed_parts: completed,
    total_parts: 4,
    parts,
    missing_personal_fields: missingPersonalFields
  };
}

// Recalculates completion and stores it in job_seeker_profiles.profile_completion.
// Returns the details object (or null when the user does not exist).
async function refreshProfileCompletionDetails(userId) {
  const details = await getProfileCompletion(userId);

  if (!details) {
    return null;
  }

  await db.execute(
    `INSERT INTO job_seeker_profiles (user_id, profile_completion)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE
       profile_completion = VALUES(profile_completion),
       updated_at = NOW()`,
    [userId, details.percentage]
  );

  return details;
}

// Backwards-compatible helper: returns only the percentage number.
async function refreshProfileCompletion(userId) {
  const details = await refreshProfileCompletionDetails(userId);
  return details ? details.percentage : 0;
}

module.exports = {
  getProfileCompletion,
  refreshProfileCompletion,
  refreshProfileCompletionDetails
};
