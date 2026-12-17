// Screens whose backend API does not exist yet (only the Admin screens are left).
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
