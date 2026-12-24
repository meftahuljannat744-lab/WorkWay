// Typed wrappers around the endpoints that exist in workway-backend (see docs/API.md).
import { api, request } from "./client";

// ======================= Auth (screens 01–05) =======================
export type User = {
  id: number;
  full_name: string;
  email: string;
  mobile: string | null;
  role: "USER" | "ADMIN";
  profile_completion?: number | null;
};

export const authApi = {
  config: () => request<{ google_client_id: string | null }>("/auth/config", { auth: false }),
  google: (credential: string) =>
    request<{ token: string; expiresAt: string; user: User }>("/auth/google", { method: "POST", body: { credential }, auth: false }),
  login: (email: string, password: string, remember_me: boolean) =>
    request<{ token: string; expiresAt: string; user: User }>("/auth/login", {
      method: "POST",
      body: { email, password, remember_me },
      auth: false
    }),
  register: (full_name: string, email: string, password: string) =>
    request<{ message: string }>("/auth/register", { method: "POST", body: { full_name, email, password }, auth: false }),
  verifyEmail: (email: string, otp: string) =>
    request<{ message: string }>("/otp/verify-email", { method: "POST", body: { email, otp }, auth: false }),
  resendOtp: (email: string) =>
    request<{ message: string }>("/otp/resend", { method: "POST", body: { email }, auth: false }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/auth/forgot-password", { method: "POST", body: { email }, auth: false }),
  resetWithCode: (email: string, code: string, new_password: string) =>
    request<{ message: string }>("/auth/reset-password", { method: "POST", body: { email, code, new_password }, auth: false }),
  resetWithToken: (token: string, new_password: string) =>
    request<{ message: string }>("/auth/reset-password", { method: "POST", body: { token, new_password }, auth: false }),
  logout: () => api.post("/auth/logout"),
  me: () => api.get<{ user: User & { account_status: string } }>("/auth/profile")
};

// ======================= Profile (screens 06, 06b, 18) =======================
export type CompletionParts = {
  personal_information: boolean;
  education: boolean;
  skills: boolean;
  career_goal: boolean;
};

export type Profile = {
  id: number;
  full_name: string;
  email: string;
  mobile: string | null;
  role: string;
  date_of_birth: string | null;
  gender: string | null;
  professional_title: string | null;
  career_summary: string | null;
  current_location_text: string | null;
  expected_salary_min: string | null;
  expected_salary_max: string | null;
  availability: string | null;
  profile_completion: number;
  profile_completion_parts: CompletionParts | null;
  missing_personal_fields: string[];
  has_profile_photo: boolean;
};

export type Education = { id: number; institution: string; degree: string | null; field_of_study: string | null; result_text: string | null; start_date: string | null; end_date: string | null; is_current: number; description: string | null };
export type Experience = { id: number; organization_name: string; job_title: string; employment_type: string | null; location_text: string | null; start_date: string | null; end_date: string | null; is_current: number; description: string | null };
export type Project = { id: number; title: string; description: string | null; project_url: string | null; repository_url: string | null; start_date: string | null; end_date: string | null };
export type Certification = { id: number; name: string; issuing_organization: string | null; issue_date: string | null; expiry_date: string | null; credential_id: string | null; credential_url: string | null };
export type UserSkill = { skill_id: number; skill_name: string; proficiency: string | null; years_experience: string | null; category_name: string | null };
export type CatalogSkill = { id: number; name: string; category_name: string | null };
export type Career = { id: number; title: string; slug: string; description: string | null; category_id?: number | null; category?: string | null };
export type CvMeta = { document_id: number; cv_version_id: number | null; version_number?: number; file_name: string; mime_type?: string; file_size: number; uploaded_at: string };
export type UserLanguage = { language_id: number; name: string; proficiency: string | null };
export type Address = {
  id: number; address_type: "CURRENT" | "PERMANENT"; address_line: string | null; postal_code: string | null; is_primary: number;
  area_id: number | null; area_name: string | null; district_id: number | null; district_name: string | null; division_id: number | null; division_name: string | null;
};
export type Option = { id: number; name: string };

const crud = <T,>(path: string) => ({
  list: () => api.get<{ data: T[] }>(path).then((r) => r.data),
  create: (body: Partial<T>) => api.post<{ id: number; profile_completion: number }>(path, body),
  update: (id: number, body: Partial<T>) => api.put<{ profile_completion: number }>(`${path}/${id}`, body),
  remove: (id: number) => api.del<{ profile_completion: number }>(`${path}/${id}`)
});

export const profileApi = {
  get: () => api.get<{ profile: Profile }>("/profile").then((r) => r.profile),
  update: (body: Record<string, unknown>) => api.put<{ profile_completion: number }>("/profile", body),

  educations: crud<Education>("/educations"),
  experiences: crud<Experience>("/experiences"),
  projects: crud<Project>("/projects"),
  certifications: crud<Certification>("/certifications"),

  skillCatalog: (q = "") => api.get<{ skills: CatalogSkill[] }>(`/skills/catalog${q ? `?q=${encodeURIComponent(q)}` : ""}`).then((r) => r.skills),
  skills: () => api.get<{ skills: UserSkill[] }>("/skills").then((r) => r.skills),
  addSkill: (skill_id: number, proficiency: string | null, years_experience: number | null) =>
    api.post<{ profile_completion: number }>("/skills", { skill_id, proficiency, years_experience }),
  removeSkill: (skillId: number) => api.del<{ profile_completion: number }>(`/skills/${skillId}`),

  careers: () => api.get<{ careers: Career[] }>("/careers").then((r) => r.careers),
  careerGoal: () => api.get<{ career_goal: (Career & { career_id: number }) | null }>("/career-goal").then((r) => r.career_goal),
  setCareerGoal: (career_id: number) => api.put<{ profile_completion: number }>("/career-goal", { career_id }),

  uploadPhoto: (file: File) => api.upload("/profile/photo", "photo", file),
  photo: () => api.blob("/profile/photo"),

  cv: () => api.get<{ cv: CvMeta | null }>("/profile/cv").then((r) => r.cv),
  uploadCv: (file: File) => api.upload<{ cv: CvMeta; message: string }>("/profile/cv", "cv", file),
  cvFile: () => api.blob("/profile/cv/file"),
  deleteCv: () => api.del<{ message: string }>("/profile/cv"),

  languageCatalog: () => api.get<{ languages: Option[]; proficiency_levels: string[] }>("/languages/catalog"),
  languages: () => api.get<{ languages: UserLanguage[] }>("/languages").then((r) => r.languages),
  addLanguage: (language_id: number, proficiency: string) => api.post("/languages", { language_id, proficiency }),
  removeLanguage: (languageId: number) => api.del(`/languages/${languageId}`),

  addresses: () => api.get<{ addresses: Address[] }>("/addresses").then((r) => r.addresses),
  addAddress: (body: Record<string, unknown>) => api.post<{ address: Address }>("/addresses", body),
  updateAddress: (id: number, body: Record<string, unknown>) => api.put<{ address: Address }>(`/addresses/${id}`, body),
  removeAddress: (id: number) => api.del(`/addresses/${id}`),

  divisions: () => api.get<{ divisions: Option[] }>("/locations/divisions").then((r) => r.divisions),
  districts: (divisionId: number) => api.get<{ districts: Option[] }>(`/locations/districts?division_id=${divisionId}`).then((r) => r.districts),
  areas: (districtId: number) => api.get<{ areas: Option[] }>(`/locations/areas?district_id=${districtId}`).then((r) => r.areas),
  employmentTypes: () => api.get<{ employment_types: Option[] }>("/employment-types").then((r) => r.employment_types)
};

// ======================= CV Assistant (screen 13) =======================
export type SkillRef = { skill_id: number; name: string; importance?: string };
export type CvAnalysis = {
  analysis_id: number;
  cv_version_id: number | null;
  checked_at: string;
  source: "CV" | "PROFILE";
  engine: "AI" | "RULES";
  ai_message?: string | null;
  note: string | null;
  missing_information: string[];
  weak_sections: { section: string; reason: string }[];
  better_wording: { before: string; after: string }[];
  suggested_summary: string;
  skills_to_add: string[];
  detected_skills: SkillRef[];
};
export type CvComparison = {
  job: { id: number; job_title: string; company_name: string };
  match_percentage: number | null;
  required_skills_total: number;
  required_skills_found: number;
  matching_skills: SkillRef[];
  missing_skills: SkillRef[];
  recommended_changes: string[];
  tailored_summary: string;
  source: "CV" | "PROFILE";
  engine: "AI" | "RULES";
  ai_message?: string | null;
  other_matching?: string[];
  other_missing?: string[];
  note: string | null;
  checked_at: string;
};
export type JobOption = { id: number; job_title: string; company_name: string; deadline_at: string | null };

export const cvApi = {
  overview: () =>
    api.get<{ cv: CvMeta | null; source: "CV" | "PROFILE"; analysis: CvAnalysis | null; is_outdated: boolean }>("/cv-assistant"),
  analyze: () => api.post<{ analysis: CvAnalysis }>("/cv-assistant/analyze").then((r) => r.analysis),
  jobs: (q = "") => api.get<{ jobs: JobOption[] }>(`/cv-assistant/jobs${q ? `?q=${encodeURIComponent(q)}` : ""}`).then((r) => r.jobs),
  compare: (job_id: number) => api.post<{ comparison: CvComparison }>("/cv-assistant/compare", { job_id }).then((r) => r.comparison),
  savedComparison: (jobId: number) => api.get<{ comparison: CvComparison | null }>(`/cv-assistant/compare/${jobId}`).then((r) => r.comparison)
};

// ======================= Learning Roadmap (screens 14–16) =======================
export type LearningCareer = Career & {
  units_count: number;
  skills_count: number;
  has_roadmap_content: boolean;
  is_career_goal: boolean;
  is_current_roadmap: boolean;
};
export type GapSkill = { skill_id: number; name: string; importance: string; required_level: string; found_in?: string };
export type SkillGap = { skills_you_have: GapSkill[]; skills_to_learn: GapSkill[]; required_skills_total: number; required_skills_have: number };
export type Resource = { id: number; type: string; type_label: string; title: string; url: string; description: string | null; done: boolean };
export type RoadmapUnit = {
  id: number;
  label: string;
  title: string;
  description: string | null;
  learning_objectives: string | null;
  skill: { id: number; name: string } | null;
  status: "SKIPPED" | "PASSED" | "IN_PROGRESS" | "AVAILABLE" | "LOCKED";
  status_text: string;
  resources_done: number;
  resources_total: number;
  resources: Resource[];
  quiz: { id: number; question_count: number; passing_percentage: number; max_attempts: number | null; attempts: number; best_percentage: number | null; passed: boolean } | null;
};
export type Roadmap = {
  roadmap: { id: number; title: string; status: string; created_at: string; career: Career };
  progress: { percentage: number; units_passed: number; units_total: number; units_skipped: number; quiz_average: number | null };
  skill_gap: SkillGap;
  current_unit_id: number | null;
  units: RoadmapUnit[];
};
export type Quiz = {
  id: number;
  title: string;
  unit: { id: number; label: string; title: string };
  next_unit: { id: number; label: string; title: string } | null;
  passing_percentage: number;
  total_points: number;
  points_needed: number;
  question_count: number;
  max_attempts: number | null;
  attempts_used: number;
  best_percentage: number | null;
  passed: boolean;
  questions: { id: number; number: number; text: string; type: string; options: { id: number; text: string }[] }[];
};
export type QuizResult = {
  attempt_number: number;
  score: number;
  total_points: number;
  percentage: number;
  passing_percentage: number;
  passed: boolean;
  correct_count: number;
  question_count: number;
  answered_count: number;
  questions: { question_id: number; is_correct: boolean; explanation: string | null }[];
  unlocked_unit: { id: number; label: string; title: string } | null;
  roadmap_completed: boolean;
};

export const learningApi = {
  careers: (q = "") => api.get<{ careers: LearningCareer[] }>(`/learning/careers${q ? `?q=${encodeURIComponent(q)}` : ""}`).then((r) => r.careers),
  preview: (careerId: number) =>
    api.get<{ career: Career; skill_gap: SkillGap; units_count: number; can_generate: boolean }>(`/learning/careers/${careerId}/preview`),
  roadmap: () => api.get<(Roadmap & { success: boolean }) | { roadmap: null; suggested_career_id: number | null }>("/learning/roadmap"),
  generate: (career_id: number) => api.post<Roadmap>("/learning/roadmap", { career_id }),
  setResourceDone: (resourceId: number, done: boolean) =>
    done ? api.put(`/learning/resources/${resourceId}/done`) : api.del(`/learning/resources/${resourceId}/done`),
  quiz: (unitId: number) => api.get<{ quiz: Quiz }>(`/learning/units/${unitId}/quiz`).then((r) => r.quiz),
  submitQuiz: (unitId: number, answers: { question_id: number; option_id?: number; option_ids?: number[] }[]) =>
    api.post<{ result: QuizResult; progress: Roadmap["progress"] }>(`/learning/units/${unitId}/quiz/submit`, { answers })
};

// ======================= Admin – Learning Content (screen 23) =======================
export type AdminCareer = Career & { is_active: number; units_count: number; published_units_count: number; learners_count: number };
export type AdminUnitRow = {
  id: number; unit_number: number; title: string; description: string | null; publish_status: "DRAFT" | "PUBLISHED";
  skill_id: number | null; skill_name: string | null; resources_count: number; quiz_question_count: number;
};
export type AdminResource = { id: number; resource_type: string; title: string; resource_url: string; description: string | null; resource_order: number };
export type AdminQuestion = { id?: number; question_text: string; question_type?: string; points?: number; explanation?: string | null; options: { id?: number; option_text: string; is_correct: boolean }[] };
export type AdminUnitDetail = {
  unit: { id: number; career_id: number; unit_number: number; title: string; description: string | null; learning_objectives: string | null; publish_status: string; skill_id: number | null; skill_name: string | null };
  resources: AdminResource[];
  quiz: { id: number; title: string; passing_percentage: string; max_attempts: number | null; questions: AdminQuestion[] } | null;
};

export const adminLearningApi = {
  careers: () => api.get<{ careers: AdminCareer[] }>("/admin/learning/careers").then((r) => r.careers),
  createCareer: (body: { title: string; description?: string; category_id?: number | null; is_active?: boolean }) => api.post<{ career: { id: number } }>("/admin/learning/careers", body),
  updateCareer: (id: number, body: Record<string, unknown>) => api.put(`/admin/learning/careers/${id}`, body),
  career: (id: number) =>
    api.get<{ career: AdminCareer; required_skills: GapSkill[]; units: AdminUnitRow[] }>(`/admin/learning/careers/${id}`),
  setSkills: (id: number, skills: { skill_id?: number; name?: string; importance: string; required_level?: string }[]) =>
    api.put(`/admin/learning/careers/${id}/skills`, { skills }),
  createUnit: (careerId: number, body: Record<string, unknown>) => api.post<{ unit: { id: number } }>(`/admin/learning/careers/${careerId}/units`, body),
  unit: (id: number) => api.get<AdminUnitDetail>(`/admin/learning/units/${id}`),
  updateUnit: (id: number, body: Record<string, unknown>) => api.put(`/admin/learning/units/${id}`, body),
  deleteUnit: (id: number) => api.del(`/admin/learning/units/${id}`),
  reorderUnits: (careerId: number, unit_ids: number[]) => api.put(`/admin/learning/careers/${careerId}/units/order`, { unit_ids }),
  addResource: (unitId: number, body: Record<string, unknown>) => api.post(`/admin/learning/units/${unitId}/resources`, body),
  updateResource: (id: number, body: Record<string, unknown>) => api.put(`/admin/learning/resources/${id}`, body),
  deleteResource: (id: number) => api.del(`/admin/learning/resources/${id}`),
  saveQuiz: (unitId: number, body: { title?: string; passing_percentage: number; max_attempts: number | null; questions: AdminQuestion[] }) =>
    api.put(`/admin/learning/units/${unitId}/quiz`, body)
};


// ======================= Jobs, saved jobs (screens 07–10) =======================
export type JobSkillChip = { skill_id: number; name: string; importance: string; matched: boolean };
export type JobItem = {
  id: number;
  job_title: string;
  company_name: string;
  company_logo_url: string | null;
  location: string | null;
  work_mode: "ONSITE" | "REMOTE" | "HYBRID" | "FIELD" | null;
  work_mode_label: string | null;
  employment_types: string[];
  salary: string | null;
  category: string | null;
  industry: string | null;
  published_at: string | null;
  posted_days_ago: number | null;
  deadline_at: string | null;
  days_left: number | null;
  is_expired: boolean;
  match_percentage: number | null;
  required_skills_total: number;
  required_skills_found: number;
  skills: JobSkillChip[];
  is_saved: boolean;
  application_id: number | null;
  application_status: string | null;
  saved_at?: string | null;
};
export type JobList = { jobs: JobItem[]; total: number; page: number; page_size: number; match_source: "CV" | "PROFILE" };
export type JobQuery = {
  q?: string; location?: string; category?: string; industry?: string; type?: string[]; mode?: string[];
  experience?: string; salary_min?: string; salary_max?: string; deadline?: string; sort?: string; page?: number; page_size?: number;
};
export type JobDetails = {
  job: JobItem & {
    description: string; responsibilities: string[]; requirements: string[]; benefits: string[];
    application_url: string | null; company_website: string | null; application_method: string;
    added_at: string; experience: string | null; education: string | null;
    skills: { skill_id: number; name: string; importance: string }[];
  };
  match: {
    source: "CV" | "PROFILE"; match_percentage: number | null; label: string | null;
    required_skills_total: number; required_skills_found: number;
    matching_skills: { skill_id: number; name: string }[]; missing_skills: { skill_id: number; name: string }[];
    tips: string[]; note: string | null;
  };
};
export type JobFilters = { categories: (Option & { children?: Option[] })[]; industries: Option[]; employment_types: Option[] };
export type SavedJobs = { jobs: JobItem[]; total: number; page: number; page_size: number; counts: { all: number; soon: number; expired: number } };

const qs = (params: Record<string, string | number | string[] | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || (Array.isArray(value) && !value.length)) continue;
    search.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const jobsApi = {
  list: (query: JobQuery) => api.get<JobList>(`/jobs${qs(query)}`),
  filters: () => api.get<JobFilters>("/jobs/filters"),
  details: (id: number) => api.get<JobDetails>(`/jobs/${id}`)
};

export const savedJobsApi = {
  list: (filter: string, page: number, page_size = 7) => api.get<SavedJobs>(`/saved-jobs${qs({ filter, page, page_size })}`),
  save: (job_id: number) => api.post<{ message: string }>("/saved-jobs", { job_id }),
  remove: (jobId: number) => api.del<{ message: string }>(`/saved-jobs/${jobId}`)
};

// ======================= Application tracker (screens 11, 12) =======================
export type AppStatus = "APPLIED" | "UNDER_REVIEW" | "SHORTLISTED" | "INTERVIEW" | "OFFERED" | "REJECTED" | "WITHDRAWN";
export type Interview = { id: number; scheduled_at: string; date: string; time: string | null; days_until: number | null; is_past: boolean; status: string };
export type Application = {
  id: number;
  job_id: number | null;
  job_title: string;
  company_name: string;
  applied_via: string | null;
  applied_at: string | null;
  status: AppStatus;
  application_url: string | null;
  notes: string | null;
  interview: Interview | null;
};
export type HistoryEntry = { id: number; old_status: string | null; new_status: string; note: string | null; changed_at: string };
export type ApplicationList = { applications: Application[]; total: number; page: number; page_size: number; counts: Record<string, number> };
export type ApplicationInput = {
  job_id?: number | null; job_title?: string; company_name?: string; applied_via?: string | null; applied_at?: string | null;
  application_url?: string | null; status?: AppStatus; interview_date?: string | null; interview_time?: string | null;
  interview_undecided?: boolean; notes?: string | null;
};

export const applicationsApi = {
  list: (status: string, page: number, page_size = 10) => api.get<ApplicationList>(`/applications${qs({ status: status === "ALL" ? undefined : status, page, page_size })}`),
  get: (id: number) => api.get<{ application: Application; history: HistoryEntry[] }>(`/applications/${id}`),
  create: (body: ApplicationInput) => api.post<{ application: Application }>("/applications", body),
  update: (id: number, body: ApplicationInput) => api.put<{ application: Application; history: HistoryEntry[] }>(`/applications/${id}`, body),
  remove: (id: number) => api.del<{ message: string }>(`/applications/${id}`)
};

// ======================= Notifications (screen 17) =======================
export type NotificationItem = {
  id: number; type: string | null; title: string; message: string; is_read: boolean; is_today: boolean; is_yesterday: boolean; age_minutes: number;
  created_at: string; target_type: string | null; target_id: number | null;
};
export type NotificationPrefs = { job_alerts: boolean; deadline_reminders: boolean; interview_reminders: boolean; security_alerts: boolean };
export type NotificationList = {
  notifications: NotificationItem[]; total: number; page: number; page_size: number;
  counts: { all: number; unread: number; jobs: number; deadlines: number; interviews: number; account: number };
  preferences: NotificationPrefs;
};

export const notificationsApi = {
  list: (filter: string, page: number) => api.get<NotificationList>(`/notifications${qs({ filter, page, page_size: 20 })}`),
  unread: () => api.get<{ unread: number }>("/notifications/unread-count").then((r) => r.unread),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put("/notifications/read-all"),
  remove: (id: number) => api.del(`/notifications/${id}`),
  preferences: () => api.get<{ preferences: NotificationPrefs }>("/notification-preferences").then((r) => r.preferences),
  setPreference: (body: Partial<NotificationPrefs>) => api.put<{ preferences: NotificationPrefs }>("/notification-preferences", body).then((r) => r.preferences)
};

// ======================= Dashboard (screen 07) =======================
export type DashboardData = {
  saved_jobs: { total: number; added_this_week: number };
  applications: { total: number; updated_today: number; by_status: Record<AppStatus, number> };
  interviews: {
    upcoming_total: number; next_in_days: number | null; this_week: number;
    upcoming: { application_id: number; job_title: string; company_name: string; scheduled_at: string; date: string; time: string; days_until: number }[];
    needs_date: { application_id: number; job_title: string; company_name: string }[];
  };
  deadlines: { this_week: number; items: { job_id: number; job_title: string; company_name: string; deadline_at: string; days_left: number }[] };
};

export const dashboardApi = {
  get: () => api.get<DashboardData>("/dashboard")
};

// ======================= Categories and interests =======================
export type CategoryOption = { id: number; name: string };
export const categoriesApi = {
  tree: () => api.get<{ categories: (CategoryOption & { children: CategoryOption[] })[]; industries: CategoryOption[] }>("/categories"),
  interests: () => api.get<{ interests: CategoryOption[] }>("/interest-categories").then((r) => r.interests),
  setInterests: (category_ids: number[]) => api.put<{ interests: CategoryOption[] }>("/interest-categories", { category_ids }).then((r) => r.interests)
};

// ======================= Admin (screens 19–22 and categories) =======================
export type AdminStats = {
  users: { total: number; active: number; new_this_week: number };
  jobs: { published: number; drafts: number; expiring_soon: number };
  applications: { total: number; by_status: Record<string, number> };
  learning: { careers: number; published_units: number; learners: number };
  expiring_jobs: { id: number; job_title: string; company_name: string; deadline_at: string; days_left: number; saved_by: number }[];
  new_users: { date: string; total: number }[];
};
export type AdminUser = {
  id: number; full_name: string; email: string; role: "USER" | "ADMIN"; account_status: "PENDING" | "ACTIVE" | "SUSPENDED";
  email_verified: boolean; created_at: string; last_login_at: string | null; career_goal: string | null;
};
export type AdminJobRow = { id: number; job_title: string; company_name: string; category: string | null; deadline_at: string | null; created_at: string; status: "DRAFT" | "PUBLISHED" | "EXPIRED" | "ARCHIVED" | string };
export type JobSkillInput = { name: string; importance: string };
export type AdminJobForm = {
  job_title: string; company_name: string; description: string; requirements: string; responsibilities: string; benefits: string;
  application_url: string; category_id: number | null; industry_id: number | null; employment_type: string; work_mode: string;
  experience: string; location: string; salary_min: string | number | null; salary_max: string | number | null;
  deadline: string; education: string; source_name: string; skills: JobSkillInput[]; job_status?: string;
};
export type AdminCategory = { id: number; name: string; is_active: boolean; jobs_count: number; children: AdminCategory[] };
type Paged = { total: number; page: number; page_size: number; counts: Record<string, number> };

export const adminApi = {
  stats: () => api.get<AdminStats>("/admin/stats"),
  users: (query: { status?: string; q?: string; page?: number }) => api.get<Paged & { users: AdminUser[] }>(`/admin/users${qs(query)}`),
  setUserStatus: (id: number, account_status: "ACTIVE" | "SUSPENDED") => api.put<{ message: string }>(`/admin/users/${id}/status`, { account_status }),
  jobs: (query: { status?: string; q?: string; page?: number }) => api.get<Paged & { jobs: AdminJobRow[] }>(`/admin/jobs${qs(query)}`),
  job: (id: number) => api.get<{ job: AdminJobForm }>(`/admin/jobs/${id}`).then((r) => r.job),
  createJob: (body: Record<string, unknown>) => api.post<{ job: { id: number } }>("/admin/jobs", body),
  updateJob: (id: number, body: Record<string, unknown>) => api.put<{ job: { id: number } }>(`/admin/jobs/${id}`, body),
  setJobStatus: (id: number, status: string) => api.put(`/admin/jobs/${id}/status`, { status }),
  deleteJob: (id: number) => api.del(`/admin/jobs/${id}`),
  suggest: (description: string) =>
    api.post<{ suggestions: Partial<AdminJobForm>; source: "AI" | "RULES" }>("/admin/jobs/ai-suggest", { description }),
  categories: () => api.get<{ categories: AdminCategory[]; industries: AdminCategory[] }>("/admin/categories"),
  addCategory: (body: { name: string; kind: "category" | "industry"; parent_id?: number }) => api.post("/admin/categories", body),
  updateCategory: (id: number, body: { name?: string; is_active?: boolean }) => api.put(`/admin/categories/${id}`, body),
  deleteCategory: (id: number) => api.del(`/admin/categories/${id}`)
};
