# WorkWay

WorkWay is an AI-assisted job platform for job seekers in Bangladesh, in every profession (health, education, business, engineering, agriculture, law, hospitality, technology and more). A job seeker builds a profile, gets feedback on their CV, compares their CV with a job, and follows a learning roadmap with unit quizzes for the career they want. Admins manage the learning content.

This repository holds the whole app:

* **`workway-frontend/`**: the web app (React + Vite), built from the team's Figma design (WorkWay UI v2).
* **`workway-backend/`**: the REST API (Node.js + Express).
* **`database/`** and **`workway-backend/database/`**: the MariaDB schema, migrations and seed data.

The Figma design is the only UI reference. The API is documented in [`docs/API.md`](docs/API.md).

---

## 1. Project overview and features

WorkWay is designed for laptop and desktop screens (the Figma frames are 1440 px wide) and also adapts to phones.

**Job seeker**
* Sign up (mobile number not needed), verify email with a 6-digit code, log in with "Remember me", and reset a forgotten password with an emailed code.
* Set Up Your Profile: basic details, education, experience, projects, certifications, skills, career goal, profile photo, CV (PDF), languages and addresses. Profile completion is shown as a percentage.
* My Profile: everything above on one page, with edit links.
* Dashboard: greeting, profile completion with the next step, saved-job / application / interview numbers, jobs for you (with match %), upcoming interviews, deadlines this week, applications by status, and learning progress.
* Find Jobs: search, filters (location, category, industry, job type, work mode, experience, salary, deadline), sort by best match / deadline / newest, and Job Details with a match score, matching and missing skills, and an "Apply on company site" link.
* Saved Jobs, My Applications (add and update applications, status history, interview date and time) and Notifications (deadline, interview, new-job and account notices with on/off settings).
* CV Assistant: general CV feedback and "Compare with a job" (match score, missing skills, suggested wording).
* Learning Roadmap: choose a career, generate a roadmap, tick off resources, see the skill gap, and take unit quizzes that unlock the next unit.

**Admin**
* Learning Content: add and edit careers, required skills, units, resources and quizzes; publish or unpublish units; reorder units by dragging.
* Dashboard: user, job, application and learning numbers, new users in the last 7 days and jobs closing soon.
* Users: search, filter, suspend and restore.
* Jobs: add, edit, publish, unpublish, archive and delete, with "Fill in with AI".
* Categories: add, rename, hide and delete job categories, subcategories and industries, with no code change.

**All professions:** 27 job categories with subcategories, industries and skills come with the app. Job seekers can follow up to 10 fields; "Best match" ranks jobs from those fields (and from the career goal's field) higher.

## 2. Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, React Router 7, react-icons (Lucide icon set, the same as in Figma), Inter font, plain CSS |
| Backend | Node.js, Express 5, mysql2, JSON Web Tokens, bcrypt, multer (uploads), pdf-parse (reads CVs), nodemailer (Gmail), express-rate-limit |
| Database | MariaDB 10.4 or newer (XAMPP includes it) |
| Optional AI | Any OpenAI-compatible Chat Completions API, for CV feedback wording |

## 3. Folder structure

```
WorkWay/
├─ README.md
├─ docs/
│  └─ API.md                        every endpoint, mapped to the Figma screens
├─ database/
│  └─ workway_database_mariadb_10_4.sql   base tables (created automatically on an empty database)
├─ workway-backend/
│  ├─ server.js                     starts the API on PORT (default 5000)
│  ├─ .env.example                  copy to .env
│  ├─ config/  middleware/  routes/  services/  utils/
│  ├─ database/
│  │  ├─ migrate.js                 automatic migration runner (runs on `npm start`)
│  │  ├─ migrations/                001 … 005, table changes (run once each, in order)
│  │  └─ seeds/                     001, 003 reference data; 002, 004 optional demo data
│  └─ test/                         node:test suites
└─ workway-frontend/
   ├─ index.html
   ├─ vite.config.ts                dev server + /api proxy to the backend
   ├─ .env.example                  copy to .env
   └─ src/
      ├─ api/          client.ts (fetch + token), services.ts (all endpoints)
      ├─ context/      AuthContext (login session), ToastContext (messages)
      ├─ components/   ui/ (buttons, inputs, cards…), layout/ (sidebar, top bar, route guards)
      ├─ pages/        auth/, profile/, dashboard/, cv/, learning/, jobs/, admin/
      ├─ lib/          date and text helpers, hooks, icon and colour maps
      └─ styles/       tokens.css (Figma colours, sizes), base, components, layout, pages
```

## 4. Prerequisites

Install these on your Windows PC:

* **Node.js 22.12 or newer** (24 is fine). Check with `node -v`. The frontend (Vite 8) needs at least 20.19 or 22.12, and the backend needs 20.16+ or 22.3+.
* **XAMPP** (for MariaDB and phpMyAdmin), or any MariaDB 10.4+ server.
* **Git** and **VS Code**.
* Optional: the **REST Client** extension in VS Code, to try API requests.

## 5. Clone the project

In PowerShell (or the VS Code terminal):

```powershell
cd "$HOME\Documents"
git clone https://github.com/meftahuljannat744-lab/WorkWay.git
cd WorkWay
code .
```

If you already have the folder, update it instead:

```powershell
cd "$HOME\Documents\WorkWay"
git checkout main
git pull
```

## 6. Install dependencies

The backend and the frontend each have their own `package.json`. Install both:

```powershell
cd workway-backend
npm install
cd ..\workway-frontend
npm install
cd ..
```

## 7. Environment variables

### Backend: `workway-backend/.env`

```powershell
Copy-Item workway-backend\.env.example workway-backend\.env
```

Then open `workway-backend/.env` and set:

| Variable | What to put |
|---|---|
| `PORT` | `5000` (the frontend expects this) |
| `NODE_ENV` | `development` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | XAMPP default: `localhost`, `3306`, `root`, empty, `workway` |
| `JWT_SECRET` | any random text of at least 32 characters |
| `APP_BASE_URL` | `http://localhost:5173` (the frontend; used in password-reset links) |
| `EMAIL_USER`, `EMAIL_APP_PASSWORD` | a Gmail address and a Google App Password. **For local testing, leave both empty**: then the email code is printed in the backend terminal instead of being emailed. |
| `GOOGLE_CLIENT_ID` | optional. Set a Google OAuth web client ID (authorised origin `http://localhost:5173`) to show "Sign in with Google". |
| `UPLOAD_DIR` | leave empty to use `workway-backend/uploads` |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `AI_TIMEOUT_MS` | optional. Leave `AI_API_KEY` empty to use the built-in rules. The default model `gpt-4o-mini` is retired by OpenAI on 2027-01-14: set `AI_MODEL=gpt-6-luna` before then. Test with `npm run check:services`. |

### Frontend: `workway-frontend/.env`

```powershell
Copy-Item workway-frontend\.env.example workway-frontend\.env
```

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Where the app sends API requests. Keep `/api` for local work. |
| `VITE_BACKEND_URL` | `http://localhost:5000` | Where the Vite dev server forwards `/api` requests. |
| `VITE_PORT` | `5173` | Port of the frontend dev server. |

The frontend never contains passwords, keys or database details. Both `.env` files are git-ignored: **never commit them**.

## 8. Database setup

1. Open the **XAMPP Control Panel** and click **Start** next to **MySQL**.
2. Check that `workway-backend/.env` has `DB_NAME=workway` and your MySQL user and password (the XAMPP default is user `root` with an empty password).
3. That's all. The first `npm start` (section 10) creates the `workway` database and every table and loads the reference data by itself. You do **not** need to import anything in phpMyAdmin.

If you already imported the SQL files by hand earlier, nothing changes: the backend recognises what is already there and keeps all your data.

## 9. Database migrations (automatic)

Every time the backend starts (`npm start` or `npm run dev`) it brings the database up to date **before** the server begins listening:

1. If the database is empty, it creates the tables from `database/workway_database_mariadb_10_4.sql`.
2. It runs every file in `workway-backend/database/migrations/` and then `workway-backend/database/seeds/` that has not been run yet, in number order.
3. It remembers each file in a table called `schema_migrations`, so a file never runs twice.

So after `git pull`, **just run `npm start` again**. A new migration from a teammate is applied automatically.

| File | What it does | Kind |
|---|---|---|
| `migrations/001_create_user_career_goals.sql` | career goal table | table change |
| `migrations/002_profile_figma_alignment.sql` | language levels, address district | table change |
| `migrations/003_learning_content.sql` | learning content per career | table change |
| `migrations/004_application_tracker.sql` | applications can be typed in, not only linked to a WorkWay job | table change |
| `migrations/005_notification_dismissed.sql` | a deleted notification stays deleted | table change |
| `seeds/001_reference_data.sql` | languages, divisions, districts | reference data |
| `seeds/002_demo_learning_content.sql` | skills, 5 careers, Frontend Developer units and quizzes, one fictional job | **demo data** |
| `seeds/003_job_reference_data.sql` | job categories and industries for the Find Jobs filters | reference data |
| `seeds/004_demo_jobs.sql` | 8 fictional jobs (company names end with "(demo)") | **demo data** |

**What you will see in the terminal:** `[migrate] Running migrations/004_… ` for each new file, then `Database is up to date`. When nothing is new it prints one line and starts normally.

**Safe by design**

* It never drops or resets anything. Files that contain `DROP TABLE`, `DROP DATABASE` or `TRUNCATE` are refused. Your tables and rows are kept.
* A database you set up by hand (phpMyAdmin) is recognised: files whose changes are already there are only *recorded*, not run again.
* If a migration fails, the backend prints the file and the error, **does not start the server**, and exits. Nothing is deleted. Fix the problem and run `npm start` again: files that already succeeded are not repeated, and the failed one is retried.
* A `USE workway;` line inside a file is ignored, so a file can never change a different database than `DB_NAME`.
* If two people start the backend at once, one waits for the other.

**Demo data.** Seeds 002 and 004 add fictional data for testing. They load by default, but not when `NODE_ENV=production`. Set `SEED_DEMO_DATA=false` in `.env` to leave them out, or `true` to load them. If you turn it on later, they are added then.

**Commands** (in `workway-backend`)

```powershell
npm run migrate          # update the database without starting the server
npm run migrate:status   # list which files are applied and which are waiting
```

Set `AUTO_MIGRATE=false` in `.env` to turn the automatic step off.

**Adding a migration (for developers)**

1. Create the next numbered file, for example `workway-backend/database/migrations/007_add_company_logo.sql`. Write plain SQL statements (no `DELIMITER` blocks).
2. Prefer repeatable statements (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`).
3. Run `npm run migrate` and check it worked, then commit the file with your code.
4. **Never edit a migration that is already on `main`.** The backend warns if a recorded file changed and will not run it again; put the change in a new numbered file. Two files with the same number stop the backend with a message, so pull before choosing a number.

Why migration 004 exists: the Figma "Add application" screen lets a job seeker track a job they applied for on a company site, a job portal or a newspaper by typing the title and company. Those jobs are not in the `jobs` table, so `applications.job_id` had to become optional. Admins add real jobs in Admin > Jobs. Seeds 004 and 006 add fictional demo jobs (set `SEED_DEMO_DATA=false` to skip them on a new database).

**Make an admin account:** sign up in the app as usual, then run this in phpMyAdmin → SQL (select the `workway` database first, and use your own email):

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your.email@example.com';
```

Log out and log in again to open the admin pages.

## 10. Run the backend

Open a terminal in VS Code (**Terminal → New Terminal**):

```powershell
cd workway-backend
npm start
```

The first lines are `[migrate] …` (the database is brought up to date, section 9). Then you should see `WorkWay Backend running at http://localhost:5000`. Leave this terminal open. (`npm run dev` also works and restarts the server when you save a file.)

## 11. Run the frontend

Open a **second** terminal (the **+** button in the terminal panel):

```powershell
cd workway-frontend
npm run dev
```

Open the address it prints, normally <http://localhost:5173>. Leave this terminal open too.

Other frontend commands:

| Command | What it does |
|---|---|
| `npm run typecheck` | checks the TypeScript code |
| `npm run build` | type-checks and builds the production files into `workway-frontend/dist` |
| `npm run preview` | serves the built files to check the production build |

## 12. Run the complete app

1. XAMPP: **MySQL** started.
2. Terminal 1: `cd workway-backend` then `npm start`.
3. Terminal 2: `cd workway-frontend` then `npm run dev`.
4. Open <http://localhost:5173>, click **Sign up**, and create an account. With `EMAIL_USER` empty, the 6-digit code appears in terminal 1 under `WORKWAY EMAIL VERIFICATION OTP`.
5. Log in. A new account goes to **Set Up Your Profile** until the profile is 100% complete, then to the **Dashboard**.

The frontend sends all API calls to `/api/...`; the Vite dev server forwards them to the backend, so no CORS setup is needed.

## 13. API integrations used by the frontend

Every call is in `workway-frontend/src/api/services.ts`. Full request and response shapes are in [`docs/API.md`](docs/API.md).

| Screen | Endpoints |
|---|---|
| Login | `POST /auth/login` |
| Sign Up | `POST /auth/register` |
| Verify Email | `POST /otp/verify-email`, `POST /otp/resend` |
| Forgot / Reset Password | `POST /auth/forgot-password`, `POST /auth/reset-password` (code or link) |
| Session | `GET /auth/profile`, `POST /auth/logout` |
| Set Up Your Profile, My Profile | `GET/PUT /profile`; `/profile/educations`, `/experiences`, `/projects`, `/certifications` (list, add, edit, delete); `/profile/skills`, `/skills/catalog`; `/profile/careers`, `/career-goal`; `/profile/photo`; `/profile/cv` (upload, replace, delete); `/profile/languages`; `/profile/addresses`; `/profile/locations/*`; `/profile/employment-types` |
| Dashboard | `GET /dashboard`, `GET /jobs`, `GET /profile`, `GET /learning/roadmap` |
| Find Jobs, Job Details | `GET /jobs`, `GET /jobs/filters`, `GET /jobs/:id` |
| Saved Jobs | `GET/POST /saved-jobs`, `DELETE /saved-jobs/:jobId` |
| My Applications | `GET/POST /applications`, `GET/PUT/DELETE /applications/:id`, `GET /applications/:id/history` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id`, `GET/PUT /notification-preferences` |
| CV Assistant | `GET /cv-assistant`, `POST /cv-assistant/analyze`, `GET /cv-assistant/jobs`, `POST /cv-assistant/compare`, `GET /cv-assistant/compare/:jobId` |
| Learning Roadmap | `GET /learning/careers`, `GET /learning/careers/:id/preview`, `POST /learning/roadmap`, `GET /learning/roadmap`, `PUT/DELETE /learning/resources/:id/done` |
| Unit Quiz | `GET /learning/units/:id/quiz`, `POST /learning/units/:id/quiz/submit` |
| Admin – Learning Content | `/admin/learning/*` (careers, skills, units, resources, quizzes, reorder) |
| Admin – Dashboard (learning card) | `GET /admin/learning/careers` |

## 14. Completed features

Built and connected to the real backend (tested end to end):

* Sign up, email verification (with paste and resend timer), login with "Remember me", wrong-password and unverified-account messages, logout.
* Forgot password and reset with the 6-digit code; the reset link from the email also works.
* Route protection: logged-out users go to Login; job seekers cannot open admin pages; incomplete profiles go to Set Up Your Profile.
* Set Up Your Profile and My Profile: every section, add/edit/delete, skill search, career goal, photo upload (JPG/PNG up to 2 MB), CV upload (PDF up to 5 MB), languages with levels, addresses with division and district.
* Dashboard: greeting, profile completion and next step, learning progress, and your real saved-job, application and interview numbers, jobs for you, upcoming interviews and deadlines.
* Find Jobs (all filters, sort, paging), Job Details, Save / Unsave, and the match score (same rule as the CV Assistant: REQUIRED skills count 1, PREFERRED 0.5, using your CV skills, or your profile skills if you have no CV).
* My Applications: add, update and delete applications, status history, interview date and time ("not decided yet" supported).
* Notifications: deadline reminders (saved jobs closing within 5 days), interview reminders (within 24 hours), new matching jobs (60% or more) and account notices, with unread badge, mark as read, delete and four on/off settings. There is no background scheduler: reminders are created when you open the app or the Notifications page.
* My Profile: Delete CV.
* CV Assistant: general feedback, compare with a job, view and replace the CV.
* Learning Roadmap: choose career, preview, generate, tick resources, skill gap, unit quiz with result and unlock.
* Admin Learning Content: careers, skills, units, resources, quizzes, publish, drag-to-reorder.
* Admin Dashboard, Users, Jobs, Add/Edit Job and Categories.

## 15. All-profession support

* `job_categories` holds two levels (category, subcategory) plus industries; admins manage them in Admin > Categories.
* A career belongs to a category (`careers.category_id`); job seekers' followed fields are in `user_interest_categories`.
* Demo careers, learning units and jobs for non-IT professions are in seed 006. Their learning content is only a starting example: replace it with real content in Admin > Learning Content.

## 16. Known limits

* Match scores are calculated by rules. "Recommend jobs for me" uses AI only when `AI_API_KEY` is set.
* Roadmaps and skill gaps come from the content admins add.
* Areas (thanas) are not seeded, so the Area field in addresses is optional.
* Google sign-in, real email and AI need your own keys. Check them with `npm run check:services` in `workway-backend`.
* To put the app online, see `docs/DEPLOY.md`.
* Real emails need `EMAIL_USER` and `EMAIL_APP_PASSWORD`; without them, development mode prints codes in the backend terminal.

### AI features

The CV Assistant (general feedback and "Compare with a job" tailoring) and the admin "Fill in with AI" button call a real AI model when `AI_API_KEY` is set in `workway-backend/.env`; the key stays on the server and is never sent to the browser. If the key is empty, or the provider fails, times out, is rate limited or returns invalid output, the screen still works with the built-in rule-based results, and every AI call is logged in `ai_processing_logs`. Job matching is rule-based by design (it must give the same number on every screen).

## 17. Instructions for team members

### Daily Git workflow

Always start from the latest `main` and work on your own branch:

```powershell
git checkout main
git pull
git checkout -b feature/your-feature-name
```

Save your work:

```powershell
git status
git add .
git commit -m "Short description of what you changed"
git push -u origin feature/your-feature-name
```

Then open a Pull Request on GitHub, ask a teammate to review it, and merge it into `main`. Do not push straight to `main`.

### Adding a new API

1. Build the endpoint in `workway-backend/routes/` and add it to `docs/API.md`.
2. Add a typed function for it in `workway-frontend/src/api/services.ts`.
3. Use it on the screen.

### Rules

* Follow the Figma design: use the colours and sizes in `src/styles/tokens.css` instead of new values.
* Do not show made-up data for a real feature.
* Never commit `.env`, `node_modules`, `dist` or `workway-backend/uploads`.
* Run `npm test` in `workway-backend` and `npm run build` in `workway-frontend` before opening a Pull Request.

### Tests

* `npm test` (in `workway-backend`) runs the API smoke tests and unit tests. No database is needed.
* Database end-to-end tests run only when the database is named `workway` (a safety check), so use a throw-away copy, never one with real data. Build it with `npm run migrate`. Set `WORKWAY_E2E=1`, `DB_NAME=workway`, the other `DB_*` values, `JWT_SECRET` and `APP_BASE_URL`, then run `npm test`. They create and remove their own accounts and send no email.
* Migration tests: `WORKWAY_MIGRATION_TEST=1 npm test` also runs the database part of `test/migrator.test.js`. It needs a MySQL user that may create databases, and it creates and removes its own scratch databases named `workway_migtest_*`. Without the flag only the tests that need no database run.

## 18. Common errors and fixes

| Problem | Fix |
|---|---|
| `npm : File ... npm.ps1 cannot be loaded because running scripts is disabled` | Run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then reopen the terminal. |
| `You are using Node.js ... Vite requires Node.js version 20.19+ or 22.12+` | Install a newer Node.js from nodejs.org, then reopen VS Code. |
| The app says "Can't reach the WorkWay server" and the frontend terminal shows `http proxy error` … `ECONNREFUSED` | The backend is not running. Start it with `npm start` in `workway-backend`. |
| `Found another Vite dev process for this project` | The frontend is already running in another terminal. Use that one, or stop it with **Ctrl + C**. |
| Backend error `ECONNREFUSED 127.0.0.1:3306` or `Access denied for user` | Start MySQL in XAMPP, and check the `DB_*` values in `workway-backend/.env`. |
| `Table 'workway.xxx' doesn't exist` | Stop the backend and run `npm start` again; missing migrations are applied automatically (section 9). |
| `Port 5000 (or 5173) is already in use` | Another copy is running. Close the other terminal, or change `PORT` / `VITE_PORT` (if you change `PORT`, also change `VITE_BACKEND_URL`). |
| No verification email arrives | For local testing, leave `EMAIL_USER` and `EMAIL_APP_PASSWORD` empty and read the code in the backend terminal. For real email, use a Google App Password, not your Gmail password. |
| "Too many login attempts" | Login allows 5 tries per 15 minutes. Wait, or restart the backend while testing. |
| Logged out suddenly after changing `.env` | Changing `JWT_SECRET` ends all sessions. Log in again. |
| The CV upload is refused | CVs must be PDF files up to 5 MB; photos must be JPG or PNG up to 2 MB. |
| Admin menu not shown | Set `role = 'ADMIN'` for your account (section 9), then log out and in again. |
| "Compare with a job" or Find Jobs has no jobs | There are no published jobs yet. Seeds 002 and 004 add demo jobs for testing. |
| The category or industry filters are empty | Restart the backend; seed 003 is applied automatically (section 9). |
| `DATABASE MIGRATION FAILED - the server was not started` | Read the file name and error printed under it. Nothing was deleted. Fix the cause (for example MySQL not running, or an error in the new SQL file) and run `npm start` again. `npm run migrate:status` shows what is applied. |
| `Cannot connect to the database` during the `[migrate]` step | Start MySQL in XAMPP and check `DB_HOST`, `DB_USER`, `DB_PASSWORD` in `.env`. |
| `Two migration files use the number 006` | Two branches added the same number. Rename one of the files to the next free number. |
| Everything worked, then after `git pull` the app says "Something went wrong" | Stop the frontend (**Ctrl + C**) and run `npm run dev` again in `workway-frontend`. A server that was running during the pull can lose its `/api` connection. |
