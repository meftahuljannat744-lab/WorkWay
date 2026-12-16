# WorkWay

WorkWay is an AI-assisted job platform for job seekers in Bangladesh. It offers job matching, a CV Assistant and a learning roadmap.

**The Figma design is the only UI reference.** The old React/Vite prototype (`workway-frontend`) has been removed. A new frontend should be built from the Figma screens against the API in [`docs/API.md`](docs/API.md).

## Repository layout

```
database/workway_database_mariadb_10_4.sql   base schema (import first)
workway-backend/                             Node.js + Express API
  database/migrations/                       run in order after the base schema
  database/seeds/                            reference data (+ optional demo content)
  routes/  services/  middleware/  utils/  config/
  test/                                      node:test suites
docs/API.md                                  endpoints, mapped to the Figma screens
```

## Backend setup

Requirements: Node.js **20.16+ or 22.3+** (needed by the PDF reader) and MariaDB 10.4+ (XAMPP works).

1. Import `database/workway_database_mariadb_10_4.sql` into MariaDB (phpMyAdmin → SQL, or the `mysql` command line).
2. Run the migrations **in order**:
   - `workway-backend/database/migrations/001_create_user_career_goals.sql`
   - `workway-backend/database/migrations/002_profile_figma_alignment.sql` (language levels, district on addresses)
   - `workway-backend/database/migrations/003_learning_content.sql` (career learning units, resource progress)
3. Run `workway-backend/database/seeds/001_reference_data.sql`. It adds languages and Bangladesh's divisions and districts.
4. Optional, for local testing only: `workway-backend/database/seeds/002_demo_learning_content.sql`. It adds a skills catalogue, the 5 careers from Figma, Frontend Developer units with resources and quizzes, and one clearly fictional demo job.
5. In `workway-backend`, copy `.env.example` to `.env` and fill in the database, JWT, email and app URL values. AI settings are optional (see below).
6. Run `npm ci`, then `npm start`.

Seeds can be run more than once. Migrations must be run exactly once.

### Uploads
Profile photos (JPG/PNG, up to 2 MB) and CVs (PDF, up to 5 MB) are saved under `workway-backend/uploads/`, or under `UPLOAD_DIR` if set. This folder is git-ignored, and files are only served to their owner through authenticated endpoints. Back it up along with the database.

### AI (optional)
The CV Assistant works without AI by using rule-based feedback. To get AI-written feedback, set `AI_API_KEY` (and optionally `AI_BASE_URL` and `AI_MODEL`) for any OpenAI-compatible API. Before the CV text is sent, emails and phone numbers are removed from it. Match scores are always calculated by the backend.

## Tests

* `npm test` runs the HTTP smoke tests and the unit tests for the roadmap, quiz and CV logic. No database is needed.
* Database-backed end-to-end suites: use a separate test database with the base schema, all migrations and both seeds. Then set `WORKWAY_E2E=1`, `DB_NAME=workway` and the other `DB_*` values, plus `JWT_SECRET` and `APP_BASE_URL`, and run `npm test`. The suites create and remove their own accounts and do not send email.
  - `test/authDatabase.e2e.test.js`: password reset (link), sessions and Google sign-in
  - `test/figmaFeatures.e2e.test.js`: login with remember me, the reset code, every Set Up Your Profile feature, the CV Assistant, the Learning Roadmap, the unit quiz and admin learning content

## Open items for the team

Mobile number is optional at sign-up (the Figma Sign Up screen has no mobile field) and does not count towards profile completion.

These are differences between the Figma screens and the current backend. Each needs a team decision.

1. **Password rule:** the Figma hints say "at least 8 characters, with a number". The backend only enforces 8+ characters.
2. **Google sign-in** is still in the backend (`POST /auth/google`), but Plan v2 and the Figma login removed it. It is harmless and can be deleted later together with `google-auth-library` and `GOOGLE_CLIENT_ID`.
3. **Areas / thanas** are not seeded. Import an official list into the `areas` table. Until then, addresses store division and district, and the area is optional.
4. **Jobs:** "Compare with a job" lists published jobs from the `jobs` table. The admin job screens (Add Job, Jobs) are not part of this backend change.
