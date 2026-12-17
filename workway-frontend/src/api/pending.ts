// Screens whose backend API does not exist yet.
//
// The frontend for these screens is complete (layout, forms, filters, empty states),
// but it does not show any data and does not pretend to save anything.
// When a teammate builds the API, implement the function in the matching service
// below, then replace the <PendingNote> and empty state on the screen with real data.
// The suggested endpoints follow the conventions used in docs/API.md.

export type PendingFeature = {
  title: string;
  screens: string[];
  endpoints: string[];
  tables: string[];
};

export const PENDING: Record<string, PendingFeature> = {
  jobs: {
    title: "Job search and job details",
    screens: ["07 Dashboard – Jobs for you", "08 Find Jobs", "09 Job Details"],
    endpoints: ["GET /api/jobs?q=&category=&type=&mode=&experience=&salary_min=&salary_max=&deadline=&industry=&sort=", "GET /api/jobs/:id"],
    tables: ["jobs", "job_skills", "job_categories", "job_locations", "job_match_results"]
  },
  savedJobs: {
    title: "Saved jobs",
    screens: ["07 Dashboard – Saved jobs", "10 Saved Jobs"],
    endpoints: ["GET /api/saved-jobs", "POST /api/saved-jobs { job_id }", "DELETE /api/saved-jobs/:jobId"],
    tables: ["saved_jobs"]
  },
  applications: {
    title: "Application tracker",
    screens: ["07 Dashboard – Applications, interviews, deadlines", "11 My Applications", "12 Update Application"],
    endpoints: ["GET /api/applications", "POST /api/applications", "PUT /api/applications/:id", "DELETE /api/applications/:id", "GET /api/applications/:id/history"],
    tables: ["applications", "application_status_history", "interviews", "application_reminders"]
  },
  notifications: {
    title: "Notifications",
    screens: ["17 Notifications", "Top bar bell"],
    endpoints: ["GET /api/notifications", "PUT /api/notifications/:id/read", "PUT /api/notifications/read-all", "DELETE /api/notifications/:id", "GET/PUT /api/notification-preferences"],
    tables: ["notifications", "notification_types", "notification_preferences"]
  },
  cvDelete: {
    title: "Delete CV",
    screens: ["18 My Profile – CV card"],
    endpoints: ["DELETE /api/profile/cv"],
    tables: ["user_documents", "cv_versions"]
  },
  adminOverview: {
    title: "Admin dashboard statistics",
    screens: ["19 Admin – Dashboard"],
    endpoints: ["GET /api/admin/stats"],
    // returns counts of users, jobs and applications, new users per day and learning stats
    tables: ["users", "jobs", "applications", "quiz_attempts", "roadmaps"]
  },
  adminUsers: {
    title: "Admin user management",
    screens: ["20 Admin – Users"],
    endpoints: ["GET /api/admin/users?status=&q=&page=", "PUT /api/admin/users/:id/status { account_status }"],
    tables: ["users", "user_status_history"]
  },
  adminJobs: {
    title: "Admin job management",
    screens: ["21 Admin – Jobs", "22 Admin – Add Job"],
    endpoints: [
      "GET /api/admin/jobs?status=&q=&page=",
      "POST /api/admin/jobs",
      "PUT /api/admin/jobs/:id",
      "PUT /api/admin/jobs/:id/status",
      "DELETE /api/admin/jobs/:id",
      "POST /api/admin/jobs/ai-suggest { description }"
    ],
    tables: ["jobs", "job_skills", "job_ai_analysis", "job_status_history"]
  }
};

export class NotImplementedError extends Error {
  constructor(feature: keyof typeof PENDING) {
    super(`${PENDING[feature].title} is not connected to the backend yet.`);
  }
}
