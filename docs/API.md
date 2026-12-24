# WorkWay backend API

The Figma design is the only UI reference. This document lists every endpoint the Figma screens need, with request and response shapes.

The web app in `workway-frontend/` calls these endpoints through `src/api/services.ts` (via the Vite proxy at `/api`). Screens whose API is not built yet (admin statistics, admin users and admin jobs) are listed with suggested endpoints in `workway-frontend/src/api/pending.ts` and in the README.

* Base URL: `http://localhost:5000/api`
* All endpoints except `/auth/*` and `/otp/*` need `Authorization: Bearer <token>` (the token comes from login).
* Every JSON response has `success: true|false`. On errors the body also has `message`. Validation errors add `errors: [...]`.
* Status codes: `400` invalid input, `401` not logged in or session expired, `403` not allowed (for example a locked unit, or a non-admin), `404` not found, `409` conflict, `429` too many requests, `500` server error.

## Figma screen → endpoints

| Figma screen | Endpoints |
|---|---|
| 01 Login | `POST /auth/login` |
| 02 Sign Up | `POST /auth/register` |
| 03 Verify Email (OTP) | `POST /otp/verify-email`, `POST /otp/resend` |
| 04 Forgot Password | `POST /auth/forgot-password` |
| 05 Reset Password | `POST /auth/reset-password` with `{ email, code, new_password }` |
| 06 Set Up Your Profile | `GET/PUT /profile`, `/educations`, `/experiences`, `/projects`, `/certifications`, `/skills`, `/skills/catalog`, `/careers`, `/career-goal`, `/profile/photo`, `/profile/cv`, `/languages`, `/addresses`, `/locations/*`, `/employment-types` |
| 13 CV Assistant | `GET /cv-assistant`, `POST /cv-assistant/analyze`, `GET /cv-assistant/jobs`, `POST /cv-assistant/compare`, `GET /cv-assistant/compare/:jobId`, plus `/profile/cv` for View / Replace |
| 14 Learning Roadmap – Choose Career | `GET /learning/careers`, `GET /learning/careers/:id/preview`, `POST /learning/roadmap` |
| 15 Learning Roadmap | `GET /learning/roadmap`, `PUT|DELETE /learning/resources/:id/done`, `POST /learning/roadmap` (Change career) |
| 16 Unit Quiz | `GET /learning/units/:id/quiz`, `POST /learning/units/:id/quiz/submit` |
| 07 Dashboard | `GET /dashboard`, `GET /jobs?sort=match\|new&page_size=5` |
| 08 Find Jobs | `GET /jobs`, `GET /jobs/filters`, `POST/DELETE /saved-jobs` |
| 09 Job Details | `GET /jobs/:id`, `POST/DELETE /saved-jobs`, `POST /applications` |
| 10 Saved Jobs | `GET /saved-jobs`, `DELETE /saved-jobs/:jobId` |
| 11–12 My Applications, Add / Update application | `/applications`, `/applications/:id`, `/applications/:id/history` |
| 17 Notifications | `/notifications`, `/notification-preferences` |
| 23 Admin – Learning Content | `/admin/learning/*` |

---

## 1. Login and password reset

### POST /auth/login
```json
{ "email": "rina@example.com", "password": "secret123", "remember_me": true }
```
`remember_me` is optional. `true` gives a 30-day session; otherwise the session lasts 7 days, as before. Admins use the same page; check `user.role`.

Response:
```json
{
  "success": true, "token": "…", "expiresAt": "2027-01-15T10:00:00.000Z",
  "user": { "id": 7, "full_name": "Rina Akter", "email": "…", "mobile": "…", "role": "USER", "profile_completion": 50 }
}
```
`profile_completion` is a number for job seekers and `null` for admins. When it is below 100, the app can open "Set Up Your Profile".

Errors: `401` wrong email or password, `403` with `code` set to `EMAIL_NOT_VERIFIED`, `ACCOUNT_SUSPENDED` or `ACCOUNT_NOT_ACTIVE`, `429` after 5 attempts in 15 minutes.

### POST /auth/forgot-password
`{ "email": "…" }`. Always returns `200` and never reveals whether the account exists. The email contains a **6-digit reset code** (Figma screen 05) and also a reset link (the older flow). Both expire in 30 minutes.

### POST /auth/reset-password
* Figma flow: `{ "email": "…", "code": "482913", "new_password": "…" }`. The code works once and allows 5 wrong tries. A successful reset logs the user out everywhere.
* Link flow (unchanged): `{ "token": "…", "new_password": "…" }`.

### POST /auth/register
```json
{ "full_name": "Rina Akter", "email": "rina@example.com", "password": "secret123" }
```
`mobile` is **optional** (the Figma Sign Up screen doesn't ask for it). If sent, it must look like a phone number, and it must not belong to another account (`409`). Sending `""` or leaving it out stores no number. A 6-digit email OTP is sent next (screen 03).

Other auth endpoints are unchanged: `POST /auth/logout`, `GET /auth/profile`, `POST /otp/verify-email`, `POST /otp/resend`, `POST /auth/google`.

---

## 2. Set Up Your Profile

### GET /profile
```json
{
  "success": true,
  "profile": {
    "id": 7, "full_name": "Rina Akter", "email": "…", "mobile": "…", "role": "USER",
    "date_of_birth": "2002-05-14", "gender": "FEMALE", "professional_title": "CSE Student",
    "career_summary": "…", "current_location_text": "Dhaka, Bangladesh",
    "expected_salary_min": "25000.00", "expected_salary_max": "40000.00", "availability": "IMMEDIATE",
    "profile_completion": 50,
    "profile_completion_parts": { "personal_information": true, "education": true, "skills": false, "career_goal": false },
    "missing_personal_fields": [],
    "has_profile_photo": true,
    "updated_at": "…"
  }
}
```
`profile_completion_parts` drives the 4-item checklist in the banner. Personal information is complete when full name, professional title, current location and career summary are filled in. Mobile number is optional and does not count, because users may sign up without one.

### PUT /profile
Send only the fields that changed: `full_name`, `date_of_birth` (`YYYY-MM-DD`, not in the future), `gender`, `professional_title`, `career_summary`, `current_location_text`, `expected_salary_min`, `expected_salary_max`, `availability`. Send `null` or `""` to clear a field.
* `gender`: `MALE`, `FEMALE`, `OTHER`, `PREFER_NOT_TO_SAY`
* `availability`: `IMMEDIATE`, `WITHIN_15_DAYS`, `WITHIN_30_DAYS`, `WITHIN_60_DAYS`, `NOT_LOOKING`
* Salary: non-negative, and minimum ≤ maximum. This is checked against the stored value when only one bound is sent.
* Email and mobile are read-only here; sending them returns `400`.

Returns `{ "profile_completion": 75 }`.

### Education, experience, projects, certifications
`GET /educations` · `POST /educations` · `PUT /educations/:id` · `DELETE /educations/:id`, and the same pattern for `/experiences`, `/projects` and `/certifications`. Write calls return `profile_completion`.

| Form (Figma 06b) | Fields (* required) |
|---|---|
| Education | `institution`*, `degree`, `field_of_study`, `result_text` (Result/CGPA), `start_date`, `end_date`, `is_current` (Currently studying), `description` |
| Work experience | `organization_name`*, `job_title`*, `employment_type`, `location_text`, `start_date`, `end_date`, `is_current` (I currently work here), `description` |
| Project | `title`*, `project_url`, `repository_url`, `start_date`, `end_date`, `description` |
| Certification | `name`*, `issuing_organization`, `credential_id`, `issue_date`, `expiry_date`, `credential_url` |

Dates use `YYYY-MM-DD`, and the end date cannot be before the start date. When `is_current` is true, `end_date` is cleared. URLs must start with `http(s)://`.

### Skills
* `GET /skills/catalog?q=rea` returns the options for "Search skills…".
* `GET /skills` returns the user's skills.
* `POST /skills` with `{ "skill_id": 3, "proficiency": "INTERMEDIATE", "years_experience": 1.5 }` adds a skill or updates an existing one. `proficiency` is one of `BEGINNER`, `INTERMEDIATE`, `ADVANCED`, `EXPERT`, and `years_experience` is 0–60.
* `DELETE /skills/:skillId` removes a skill.

### Career goal
`GET /careers` (list) · `GET /career-goal` · `PUT /career-goal` with `{ "career_id": 2 }`.

### Profile photo
* `POST /profile/photo` takes `multipart/form-data` with the file in the field `photo`. Allowed: JPG or PNG, up to 2 MB. The file's content is checked, not just its name. The new photo replaces the old one.
* `GET /profile/photo` returns the image bytes, or `404` if there is none. Because it needs the token, load it with `fetch` and show it from a blob URL.

### CV / Resume (shared with the CV Assistant)
* `GET /profile/cv` returns `{ "cv": { document_id, cv_version_id, version_number, file_name, mime_type, file_size, uploaded_at } }`, or `{ "cv": null }`.
* `POST /profile/cv` takes `multipart/form-data` with the file in the field `cv`. Allowed: PDF, up to 5 MB. Use it to **upload or replace**: each upload records a new version, and the previous file is removed.
* `GET /profile/cv/file` returns the PDF inline (the **View** button).
* `DELETE /profile/cv` removes the CV (the file is deleted and the record is hidden). `404` if there is no CV. Job matching then uses the profile skills instead of the CV.

### Languages
* `GET /languages/catalog` returns `{ languages: [{ id, name }], proficiency_levels: ["BEGINNER","INTERMEDIATE","ADVANCED","FLUENT","NATIVE"] }`.
* `GET /languages` returns `[{ language_id, name, proficiency }]`.
* `POST /languages` with `{ "language_id": 1, "proficiency": "NATIVE" }` adds a language or updates it if already added.
* `PUT /languages/:languageId` with `{ "proficiency": "FLUENT" }`.
* `DELETE /languages/:languageId`.

### Addresses (one Current, one Permanent)
* `GET /addresses` returns `[{ id, address_type, address_line, postal_code, is_primary, area_id, area_name, district_id, district_name, division_id, division_name }]`.
* `POST /addresses` with `{ "address_type": "CURRENT", "address_line": "House 12, Road 5", "division_id": 3, "district_id": 18, "area_id": null, "postal_code": "1216", "is_primary": true }`. Returns `409` if that type already exists.
* `PUT /addresses/:id` changes only the fields sent.
* `DELETE /addresses/:id`.

The first address becomes primary automatically, and only one address is primary at a time. If the primary address is deleted, the remaining one becomes primary. The backend checks that the area, district and division belong together.

Dropdown data:
* `GET /locations/divisions`
* `GET /locations/districts?division_id=`
* `GET /locations/areas?district_id=`
* `GET /employment-types`

---

## 3. CV Assistant

When there is no CV (or the PDF has no readable text, such as a scanned image), the user's profile is analysed instead and `source` is `"PROFILE"`.

### GET /cv-assistant
```json
{
  "cv": { "document_id": 4, "cv_version_id": 2, "file_name": "Rina_Akter_CV.pdf", "file_size": 245760, "uploaded_at": "…" },
  "source": "CV",
  "analysis": { "…": "same shape as below, or null if never checked" },
  "is_outdated": false
}
```
`is_outdated` is `true` when the CV was replaced after the last check. Use it to suggest **Check again**.

### POST /cv-assistant/analyze  (Check again)
```json
{
  "analysis": {
    "analysis_id": 12, "cv_version_id": 2, "checked_at": "…", "source": "CV", "engine": "RULES", "note": null,
    "missing_information": ["No professional summary at the top", "No work experience or internship section"],
    "weak_sections": [{ "section": "Skills", "reason": "Only a list of tools, no level or context" }],
    "better_wording": [{ "before": "Made an expense tracker app.", "after": "Built …" }],
    "suggested_summary": "…",
    "skills_to_add": ["TypeScript", "REST APIs"],
    "detected_skills": [{ "skill_id": 2, "name": "JavaScript" }]
  }
}
```
`engine` is `"AI"` when an AI provider is configured and its answer passed validation; otherwise it is `"RULES"`. Each user can make 20 analyse/compare calls per 15 minutes.

### GET /cv-assistant/jobs?q=
Lists published, open jobs for the **Job** dropdown: `[{ id, job_title, company_name, deadline_at }]`.

### POST /cv-assistant/compare  `{ "job_id": 5 }`
```json
{
  "comparison": {
    "job": { "id": 5, "job_title": "Junior Frontend Developer", "company_name": "…" },
    "match_percentage": 67,
    "required_skills_total": 6, "required_skills_found": 4,
    "matching_skills": [{ "skill_id": 1, "name": "React", "importance": "REQUIRED" }],
    "missing_skills": [{ "skill_id": 4, "name": "TypeScript", "importance": "REQUIRED" }],
    "recommended_changes": ["Mention any TypeScript you've used, or learn it first", "…"],
    "tailored_summary": "…",
    "source": "CV", "engine": "RULES", "note": null, "checked_at": "…"
  }
}
```
Required skills count fully and preferred skills count half. If the job has no tagged skills, skills found in the job text are used. `match_percentage` is `null` when the job lists no skills. The result is saved, and `GET /cv-assistant/compare/:jobId` returns the last saved comparison.

---

## 4. Learning Roadmap

### GET /learning/careers?q=
`[{ id, title, slug, description, units_count, skills_count, has_roadmap_content, is_career_goal, is_current_roadmap }]`. The Figma icons are chosen in the frontend by `slug`.

### GET /learning/careers/:careerId/preview
```json
{
  "career": { "id": 2, "title": "Frontend Developer", "slug": "frontend-developer", "description": "…" },
  "skill_gap": {
    "skills_you_have": [{ "skill_id": 1, "name": "HTML & CSS", "importance": "REQUIRED", "found_in": "PROFILE" }],
    "skills_to_learn": [{ "skill_id": 3, "name": "React", "importance": "REQUIRED" }],
    "required_skills_total": 6, "required_skills_have": 2
  },
  "units_count": 6, "can_generate": true
}
```
"Skills you have" combines profile skills with skills found in the latest CV check.

### POST /learning/roadmap  `{ "career_id": 2 }`
Use this for **Generate my roadmap** and **Change career**. The previous roadmap is archived, but quiz results and resource ticks are kept. Returns `409` if the career has no published units yet. The response has the same shape as `GET /learning/roadmap`.

### GET /learning/roadmap
If the user has no roadmap, the response is `{ "roadmap": null, "suggested_career_id": 2 }`, where the suggestion is the profile's career goal. Otherwise:
```json
{
  "roadmap": { "id": 3, "title": "Frontend Developer roadmap", "status": "ACTIVE", "career": { "id": 2, "title": "Frontend Developer" } },
  "progress": { "percentage": 30, "units_passed": 1, "units_total": 5, "units_skipped": 2, "quiz_average": 85 },
  "skill_gap": { "…": "same as preview" },
  "current_unit_id": 14,
  "units": [
    { "id": 11, "label": "Skipped", "title": "HTML & CSS Basics", "status": "SKIPPED", "status_text": "You already have this", "…": "…" },
    { "id": 13, "label": "Unit 1", "title": "React Fundamentals", "status": "PASSED", "status_text": "Quiz passed · 85%" },
    {
      "id": 14, "label": "Unit 2", "title": "React Hooks & State", "status": "IN_PROGRESS", "status_text": "In progress",
      "skill": { "id": 3, "name": "React" },
      "resources_done": 2, "resources_total": 4,
      "resources": [{ "id": 40, "type": "ARTICLE", "type_label": "Article", "title": "…", "url": "https://…", "done": true }],
      "quiz": { "id": 9, "question_count": 10, "passing_percentage": 70, "max_attempts": null, "attempts": 0, "best_percentage": null, "passed": false }
    },
    { "id": 15, "label": "Unit 3", "title": "TypeScript Basics", "status": "LOCKED", "status_text": "Locked", "resources": [] }
  ]
}
```
* Unit `status` is one of `SKIPPED`, `PASSED`, `IN_PROGRESS`, `AVAILABLE` or `LOCKED`. Locked units return no resources.
* Overall progress counts passed units. In the current unit, resources make up half of the unit and the quiz the other half.
* States are recalculated on every read, so a skill added to the profile skips its units straight away.

### PUT /learning/resources/:resourceId/done  ·  DELETE /learning/resources/:resourceId/done
Ticks or unticks a resource. Returns `403` for locked units. Response: `{ resource_id, done, unit: { id, status, resources_done, resources_total }, progress }`.

### GET /learning/units/:unitId/quiz
Returns the questions and options **without the answers**, plus `passing_percentage`, `points_needed` ("7 of 10"), `max_attempts` (`null` = Unlimited), `attempts_used`, `unit` and `next_unit` ("Passing unlocks Unit 3"). Returns `403` if the unit is locked.

### POST /learning/units/:unitId/quiz/submit
```json
{ "answers": [{ "question_id": 31, "option_id": 120 }, { "question_id": 32, "option_id": 125 }] }
```
For multiple-choice questions, send `option_ids: [...]` instead of `option_id`. Unanswered questions count as wrong. Response:
```json
{
  "result": {
    "attempt_number": 2, "score": 8, "total_points": 10, "percentage": 80, "passing_percentage": 70, "passed": true,
    "correct_count": 8, "question_count": 10, "answered_count": 10,
    "questions": [{ "question_id": 31, "is_correct": true, "explanation": "…" }],
    "unlocked_unit": { "id": 15, "label": "Unit 3", "title": "TypeScript Basics" },
    "roadmap_completed": false
  },
  "progress": { "…": "…" }
}
```
Correct options are never sent, so retakes stay fair. Explanations are shown only after a pass.

---

## 5. Admin – Learning Content (role ADMIN)

All `/admin/learning/*` routes return `403` for non-admins.

| Action | Endpoint |
|---|---|
| Careers list (units, learners) | `GET /admin/learning/careers` |
| Add / edit career | `POST /admin/learning/careers`, `PUT /admin/learning/careers/:id` with `{ title, description, is_active }` |
| Career detail (skills + units) | `GET /admin/learning/careers/:id` |
| Required skills (replace list) | `PUT /admin/learning/careers/:id/skills` with `{ skills: [{ skill_id \| name, importance: REQUIRED\|PREFERRED, required_level }] }`. Unknown names are added to the skills catalogue. |
| Add unit (as Draft) | `POST /admin/learning/careers/:id/units` with `{ title, description, learning_objectives, skill_id }` |
| Unit detail (resources + quiz with answers) | `GET /admin/learning/units/:id` |
| Edit / publish / unpublish unit | `PUT /admin/learning/units/:id` with `{ …, publish_status: DRAFT\|PUBLISHED }` |
| Delete unit | `DELETE /admin/learning/units/:id` |
| Reorder units (drag handle) | `PUT /admin/learning/careers/:id/units/order` with `{ unit_ids: [...] }` |
| Resources | `POST /admin/learning/units/:id/resources` with `{ resource_type, title, resource_url, description }`, `PUT /admin/learning/resources/:id`, `DELETE /admin/learning/resources/:id` |
| Edit quiz (replace questions) | `PUT /admin/learning/units/:id/quiz` with `{ title, passing_percentage, max_attempts, questions: [{ question_text, explanation, points, question_type, options: [{ option_text, is_correct }] }] }` |

Rules:
* A unit's skill must be one of the career's required skills.
* A unit can be published only if it has a skill, at least one resource and a quiz.
* `resource_type` is one of `ARTICLE`, `VIDEO`, `DOCUMENTATION`, `COURSE`, `BOOK` or `OTHER`.

---

## 6. Jobs, saved jobs, applications, notifications, dashboard (job seeker)

All of these need the job seeker's token and only ever return the logged-in user's own data. Someone else's record gives `404`. Only **published, not deleted** jobs are visible.

### Match percentage
`match_percentage` = weighted share of the job's skills found in the candidate: REQUIRED skills count 1, PREFERRED 0.5, OPTIONAL are ignored. The candidate's skills come from the uploaded CV when one can be read (`match_source: "CV"`), otherwise from the profile skills (`"PROFILE"`). A job with no skills is `null` ("—" in the app). The CV Assistant uses the same rule, so the number is the same on every screen. Labels: 75+ "Strong match", 50+ "Good match", otherwise "Partial match".

### GET /jobs
Query (all optional): `q` (title, company or skill), `location`, `category` (id), `industry` (id), `type` (repeat or comma list: `Full-time`, `Part-time`, `Contract`, `Internship`, `Freelance`, `Temporary`), `mode` (`remote`, `onsite`, `hybrid`), `experience` (`fresher`, `1-2`, `3+`), `salary_min`, `salary_max` (a job matches when its salary range overlaps), `deadline` (`week`, `month`), `sort` (`match` default, `deadline`, `new`), `page`, `page_size` (default 10, max 50). Expired jobs are not listed.

Returns `{ jobs: [...], total, page, page_size, match_source }`. Each job has `id, job_title, company_name, location, work_mode_label, employment_types[], salary, category, industry, published_at, posted_days_ago, deadline_at, days_left, is_expired, match_percentage, skills[{name, importance, matched}], is_saved, application_id, application_status`.

### GET /jobs/filters
`{ categories: [{id, name}], industries: [...], employment_types: [...] }` for the filter controls.

### GET /jobs/:id
`{ job: { ...list fields, description, responsibilities[], requirements[], benefits[], application_url, application_method, experience, education, added_at, is_saved }, match: { source, match_percentage, label, matching_skills[], missing_skills[], tips[] } }`. An expired job can still be opened (the app disables Apply); a missing, draft or deleted job gives `404`.

### Saved jobs
* `GET /saved-jobs?filter=all|soon|expired&page=` returns `{ jobs, total, page, page_size, counts: { all, soon, expired } }` ("soon" = closes within 7 days).
* `POST /saved-jobs` `{ "job_id": 5 }` saves a job (`404` if not published; saving twice is harmless).
* `DELETE /saved-jobs/:jobId` removes it.

### Applications (the tracker)
WorkWay does not send applications to employers. The job seeker applies on the job's own site and records it here.

* `GET /applications?status=&page=&page_size=` returns `{ applications, total, page, page_size, counts: { all, APPLIED, UNDER_REVIEW, SHORTLISTED, INTERVIEW, OFFERED, REJECTED, WITHDRAWN } }`. Each item has `job_id` (null for a typed-in job), `job_title`, `company_name`, `applied_via`, `applied_at`, `status`, `application_url`, `notes`, `interview: { date, time, status } | null`. In the app, `OFFERED` is shown as "Accepted".
* `POST /applications` and `PUT /applications/:id`: `job_id` (optional, links a WorkWay job), `job_title`\*, `company_name`\*, `applied_via` (`Company website`, `Job portal`, `Email`, `Newspaper`, `Social media`), `applied_at` (`YYYY-MM-DD`, not in the future), `application_url` (http or https only), `status`, `notes` (up to 2000 characters), `interview_date` (`YYYY-MM-DD`), `interview_time` (`HH:MM`), `interview_undecided` (`true` clears the interview). A date needs a time unless `interview_undecided` is true. Only one application per user and job (`409`). `400` with `errors: [...]` for invalid input.
* `GET /applications/:id` and `GET /applications/:id/history` (added, status changes and interview changes, newest first).
* `DELETE /applications/:id`.

### Notifications
There is no background scheduler. `GET /notifications` (and, at most once a minute, `GET /notifications/unread-count`) first creates any due reminders, once per job: a deadline reminder (saved job closing within 5 days), an interview reminder (interview within 24 hours) and a job alert (match 60% or more, published in the last 14 days, up to 5 per check). "Account activated" and "Password changed" notices are created when those events happen. The switches below turn each kind off.

* `GET /notifications?filter=all|unread|jobs|deadlines|interviews|account&page=&page_size=` returns `{ notifications, total, page, page_size, counts }`. Each item has `id, type, title, message, is_read, is_today, is_yesterday, age_minutes, created_at, target_type, target_id`. `age_minutes` comes from the database clock so the app shows the right "5m ago" in any time zone.
* `GET /notifications/unread-count` returns `{ unread }` (the badge).
* `PUT /notifications/:id/read`, `PUT /notifications/read-all`.
* `DELETE /notifications/:id` hides it for good (it is not created again).
* `GET /notification-preferences`, `PUT /notification-preferences` with any of `job_alerts`, `deadline_reminders`, `interview_reminders`, `security_alerts` (booleans).

### GET /dashboard
`{ saved_jobs: { total, added_this_week }, applications: { total, updated_today, by_status }, interviews: { upcoming_total, next_in_days, this_week, upcoming: [...], needs_date: [...] }, deadlines: { this_week, items: [...] } }`. The "Jobs for you" table uses `GET /jobs?sort=match&page_size=5` (Recommended) or `sort=new` (Recently published).

---

## 7. AI configuration (optional)

Set `AI_API_KEY`, and optionally `AI_BASE_URL` and `AI_MODEL`, in `.env`. Any OpenAI-compatible Chat Completions API works (OpenAI, Groq, OpenRouter, Gemini's OpenAI-compatible endpoint, or a local Ollama).

* Emails and phone numbers are removed from the CV text before it is sent.
* Skill matching and match percentages always come from the backend, never from the AI.
* The AI's wording is checked: a "before" sentence that is not really in the CV is dropped. If the AI fails, rule-based feedback is used.
* Every AI call is recorded in `ai_processing_logs`.
* The key is read only by the backend. It is never returned by any endpoint or included in the frontend.
* If the provider fails, times out (`AI_TIMEOUT_MS`), is rate limited or returns invalid JSON, the response is still `200` with rule-based feedback (`engine: "RULES"`).

---

## Categories and interests (signed in)

* `GET /categories` – `{ categories: [{ id, name, children: [...] }], industries: [...] }` (active only).
* `GET /interest-categories`, `PUT /interest-categories { category_ids }` (up to 10).
* `GET /jobs/filters` now returns subcategories as `categories[].children`.
* `GET /learning/careers` and `GET /careers` include `category_id` and `category`.

## Admin (role ADMIN)

* `GET /admin/stats`
* `GET /admin/users?status=&q=&page=`, `PUT /admin/users/:id/status { account_status: "ACTIVE" | "SUSPENDED", reason? }`
* `GET /admin/jobs?status=&q=&page=`, `GET /admin/jobs/:id`
* `POST /admin/jobs`, `PUT /admin/jobs/:id` – `job_title`, `company_name`, `description`, `requirements`, `responsibilities`, `benefits`, `application_url`, `category_id`, `industry_id`, `employment_type`, `work_mode`, `experience` (`fresher`, `1-2`, `3+`), `location`, `salary_min`, `salary_max`, `deadline`, `education`, `source_name`, `skills: [{ name, importance }]`, `status` (`DRAFT` or `PUBLISHED`). Publishing needs a description, category, application URL and a deadline that has not passed.
* `PUT /admin/jobs/:id/status { status: "DRAFT" | "PUBLISHED" | "ARCHIVED" }`, `DELETE /admin/jobs/:id` (soft delete)
* `POST /admin/jobs/ai-suggest { description }` – `{ source: "AI" | "RULES", suggestions }`
* `GET /admin/categories`, `POST /admin/categories { name, kind: "category" | "industry", parent_id? }`, `PUT /admin/categories/:id { name?, is_active? }`, `DELETE /admin/categories/:id` (only when unused)
* `POST` and `PUT /admin/learning/careers` accept `category_id`.

## Sign-in settings and job recommendations
- `GET /api/auth/config` (public): `{ google_client_id }`, `null` when Google sign-in is not configured.
- `POST /api/jobs/recommendations` (signed in): `{ engine: "AI" | "RULES", recommendations: [...] }`, at most 5 jobs.
  The AI receives skills and followed fields only, and any job ID it returns that was not offered is dropped.
