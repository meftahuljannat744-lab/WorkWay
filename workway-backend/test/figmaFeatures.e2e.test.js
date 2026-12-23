// End-to-end checks against a real MariaDB for the Figma-aligned features:
// login (remember me, reset code), Set Up Your Profile, CV Assistant,
// Learning Roadmap and Admin Learning Content.
//
// Needs: WORKWAY_E2E=1, DB_NAME=workway, migrations 001-003 and seeds 001-002 applied.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const enabled = process.env.WORKWAY_E2E === "1" && process.env.DB_NAME === "workway";

test("Figma features work end to end against MariaDB", { skip: !enabled }, async (t) => {
  process.env.JWT_SECRET ||= "test-only-secret-with-more-than-32-characters";
  process.env.UPLOAD_DIR ||= fs.mkdtempSync(path.join(os.tmpdir(), "workway-uploads-"));
  delete process.env.AI_API_KEY; // rule-based analysis, no network

  const bcrypt = require("bcrypt");
  const emailService = require("../config/emailService");
  const sentResets = [];
  emailService.sendPasswordResetLink = async (email, url, code) => sentResets.push({ email, url, code });

  const db = require("../config/database");
  const app = require("../server");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const prefix = `figma-e2e-${crypto.randomUUID()}`;
  const userEmail = `${prefix}-user@example.test`;
  const adminEmail = `${prefix}-admin@example.test`;
  const careerSlugPrefix = `e2e-career-${crypto.randomUUID().slice(0, 8)}`;

  const call = async (method, url, { token, body, form } = {}) => {
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    let payload;
    if (form) payload = form;
    else if (body !== undefined) {
      headers["content-type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const response = await fetch(`${baseUrl}${url}`, { method, headers, body: payload });
    const type = response.headers.get("content-type") || "";
    const data = type.includes("application/json") ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, data, type };
  };

  let restoreDeadline = null;
  try {
    const hash = await bcrypt.hash("password-123", 10);
    // ---------------- Sign up: mobile number is optional ----------------
    const signUp = (body) => call("POST", "/api/auth/register", { body });
    assert.equal((await signUp({ full_name: "No Mobile", email: `${prefix}-a@example.test`, password: "password-123" })).status, 201);
    assert.equal((await signUp({ full_name: "Empty Mobile", email: `${prefix}-b@example.test`, mobile: "", password: "password-123" })).status, 201);
    assert.equal((await signUp({ full_name: "Bad Mobile", email: `${prefix}-c@example.test`, mobile: "call me", password: "password-123" })).status, 400);
    const phone = `01${crypto.randomInt(300000000, 999999999)}`;
    assert.equal((await signUp({ full_name: "With Mobile", email: `${prefix}-d@example.test`, mobile: phone, password: "password-123" })).status, 201);
    assert.equal((await signUp({ full_name: "Same Mobile", email: `${prefix}-e@example.test`, mobile: phone, password: "password-123" })).status, 409);
    assert.equal((await signUp({ full_name: "Same Email", email: `${prefix}-a@example.test`, password: "password-123" })).status, 409);
    const [signedUp] = await db.execute("SELECT email, mobile, account_status FROM users WHERE email IN (?, ?) ORDER BY email", [`${prefix}-a@example.test`, `${prefix}-b@example.test`]);
    assert.deepEqual(signedUp.map((u) => [u.mobile, u.account_status]), [[null, "PENDING"], [null, "PENDING"]]);

    // Main test user has no mobile number and must still reach 100% completion.
    const [userInsert] = await db.execute(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES (?, ?, ?, 'USER', 'ACTIVE', NOW())`,
      ["Rina Akter", userEmail, hash]
    );
    const userId = userInsert.insertId;
    await db.execute(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES (?, ?, ?, 'ADMIN', 'ACTIVE', NOW())`,
      ["E2E Admin", adminEmail, hash]
    );

    // ---------------- Login ----------------
    assert.equal((await call("POST", "/api/auth/login", { body: { email: userEmail, password: "password-123", remember_me: "yes" } })).status, 400);
    const login = await call("POST", "/api/auth/login", { body: { email: userEmail, password: "password-123", remember_me: true } });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.role, "USER");
    assert.equal(login.data.user.profile_completion, 0);
    const days = (new Date(login.data.expiresAt) - Date.now()) / 86400000;
    assert.ok(days > 29 && days <= 30, "remember me gives a 30-day session");
    const token = login.data.token;

    // ---------------- Set Up Your Profile ----------------
    let profile = await call("GET", "/api/profile", { token });
    assert.equal(profile.status, 200);
    assert.deepEqual(profile.data.profile.profile_completion_parts, {
      personal_information: false, education: false, skills: false, career_goal: false
    });
    assert.equal(profile.data.profile.profile_photo_path, undefined);

    assert.equal((await call("PUT", "/api/profile", { token, body: { availability: "WITHIN_2_WEEKS" } })).status, 400);
    assert.equal((await call("PUT", "/api/profile", { token, body: { gender: "unknown" } })).status, 400);
    assert.equal((await call("PUT", "/api/profile", { token, body: { date_of_birth: "2001-02-30" } })).status, 400);
    assert.equal((await call("PUT", "/api/profile", { token, body: { expected_salary_min: 50000, expected_salary_max: 30000 } })).status, 400);
    assert.equal((await call("PUT", "/api/profile", { token, body: { mobile: "01700000000" } })).status, 400, "mobile is read-only");

    const saved = await call("PUT", "/api/profile", {
      token,
      body: {
        full_name: "Rina Akter",
        professional_title: "CSE Student",
        current_location_text: "Dhaka, Bangladesh",
        career_summary: "Final-year CSE student who builds web apps with React and enjoys turning designs into pages.",
        gender: "female",
        date_of_birth: "2002-05-14",
        expected_salary_min: 25000,
        expected_salary_max: 40000,
        availability: "IMMEDIATE"
      }
    });
    assert.equal(saved.status, 200);
    assert.equal(saved.data.profile_completion, 25);
    assert.equal((await call("PUT", "/api/profile", { token, body: { expected_salary_min: 50000 } })).status, 400, "min compared with stored max");

    // Education with "Currently studying": end date is cleared.
    assert.equal((await call("POST", "/api/educations", { token, body: { degree: "BSc" } })).status, 400);
    const edu = await call("POST", "/api/educations", {
      token,
      body: { institution: "Example University", degree: "BSc", field_of_study: "CSE", start_date: "2022-01-01", end_date: "2026-01-01", is_current: true, result_text: "3.50" }
    });
    assert.equal(edu.status, 201);
    assert.equal(edu.data.profile_completion, 50);
    const [[eduRow]] = await db.execute("SELECT end_date, is_current FROM educations WHERE id = ?", [edu.data.id]);
    assert.equal(eduRow.end_date, null);
    assert.equal(eduRow.is_current, 1);
    assert.equal((await call("PUT", `/api/educations/${edu.data.id}`, { token, body: { is_current: false, end_date: "2021-01-01" } })).status, 400, "end before start");
    assert.equal((await call("PUT", `/api/educations/${edu.data.id}`, { token, body: { institution: "" } })).status, 400);
    assert.equal((await call("POST", "/api/projects", { token, body: { title: "Expense tracker", project_url: "javascript:alert(1)" } })).status, 400);
    const project = await call("POST", "/api/projects", { token, body: { title: "Expense tracker", repository_url: "https://github.com/example/expense" } });
    assert.equal(project.status, 201);
    assert.equal((await call("POST", "/api/experiences", { token, body: { organization_name: "Shop" } })).status, 400);
    assert.equal((await call("POST", "/api/certifications", { token, body: { name: "Cert", issue_date: "2025-05-01", expiry_date: "2024-01-01" } })).status, 400);

    // Skills (catalog search) and career goal.
    const catalog = await call("GET", "/api/skills/catalog?q=java", { token });
    assert.ok(catalog.data.skills.some((s) => s.name === "JavaScript"));
    const allSkills = (await call("GET", "/api/skills/catalog", { token })).data.skills;
    const skillId = (name) => allSkills.find((s) => s.name === name).id;
    assert.equal((await call("POST", "/api/skills", { token, body: { skill_id: skillId("HTML & CSS"), proficiency: "ADVANCED", years_experience: 2 } })).status, 201);
    const careers = (await call("GET", "/api/careers", { token })).data.careers;
    const frontend = careers.find((c) => c.slug === "frontend-developer");
    const goal = await call("PUT", "/api/career-goal", { token, body: { career_id: frontend.id } });
    assert.equal(goal.data.profile_completion, 100);

    // Profile photo.
    const png = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000" + "1f15c4890000000d49444154789c6360000000000200015e2a0b0b0000000049454e44ae426082", "hex");
    let form = new FormData();
    form.append("photo", new Blob([Buffer.from("not an image at all")], { type: "image/png" }), "fake.png");
    assert.equal((await call("POST", "/api/profile/photo", { token, form })).status, 400, "content is checked, not the name");
    form = new FormData();
    form.append("photo", new Blob([Buffer.alloc(2 * 1024 * 1024 + 10, 1)], { type: "image/png" }), "big.png");
    assert.equal((await call("POST", "/api/profile/photo", { token, form })).status, 400, "2 MB limit");
    form = new FormData();
    form.append("photo", new Blob([png], { type: "image/png" }), "me.png");
    assert.equal((await call("POST", "/api/profile/photo", { token, form })).status, 200);
    const photo = await call("GET", "/api/profile/photo", { token });
    assert.equal(photo.status, 200);
    assert.equal(photo.type, "image/png");
    assert.equal((await call("GET", "/api/profile/photo")).status, 401);
    profile = await call("GET", "/api/profile", { token });
    assert.equal(profile.data.profile.has_profile_photo, true);

    // CV upload / view / replace.
    assert.equal((await call("GET", "/api/profile/cv", { token })).data.cv, null);
    form = new FormData();
    form.append("cv", new Blob([png], { type: "application/pdf" }), "cv.pdf");
    assert.equal((await call("POST", "/api/profile/cv", { token, form })).status, 400, "PNG renamed to .pdf is refused");
    const cvPdf = fs.readFileSync(path.join(__dirname, "fixtures", "sample_cv.pdf"));
    form = new FormData();
    form.append("cv", new Blob([cvPdf], { type: "application/pdf" }), "Rina_Akter_CV.pdf");
    const upload = await call("POST", "/api/profile/cv", { token, form });
    assert.equal(upload.status, 201);
    assert.equal(upload.data.cv.version_number, 1);
    form = new FormData();
    form.append("cv", new Blob([cvPdf], { type: "application/pdf" }), "Rina_Akter_CV_v2.pdf");
    const replaced = await call("POST", "/api/profile/cv", { token, form });
    assert.equal(replaced.data.cv.version_number, 2);
    assert.equal(replaced.data.cv.file_name, "Rina_Akter_CV_v2.pdf");
    const viewed = await call("GET", "/api/profile/cv/file", { token });
    assert.equal(viewed.status, 200);
    assert.equal(viewed.type, "application/pdf");
    const [docs] = await db.execute("SELECT deleted_at FROM user_documents WHERE user_id = ? ORDER BY id", [userId]);
    assert.equal(docs.length, 2);
    assert.ok(docs[0].deleted_at && !docs[1].deleted_at);

    // Languages.
    const langCatalog = (await call("GET", "/api/languages/catalog", { token })).data;
    assert.deepEqual(langCatalog.proficiency_levels, ["BEGINNER", "INTERMEDIATE", "ADVANCED", "FLUENT", "NATIVE"]);
    const bangla = langCatalog.languages.find((l) => l.name === "Bangla").id;
    const english = langCatalog.languages.find((l) => l.name === "English").id;
    assert.equal((await call("POST", "/api/languages", { token, body: { language_id: bangla, proficiency: "CONVERSATIONAL" } })).status, 400);
    assert.equal((await call("POST", "/api/languages", { token, body: { language_id: bangla, proficiency: "NATIVE" } })).status, 201);
    assert.equal((await call("POST", "/api/languages", { token, body: { language_id: english, proficiency: "Advanced" } })).status, 201);
    assert.equal((await call("PUT", `/api/languages/${english}`, { token, body: { proficiency: "FLUENT" } })).status, 200);
    const myLanguages = (await call("GET", "/api/languages", { token })).data.languages;
    assert.deepEqual(myLanguages.map((l) => [l.name, l.proficiency]), [["Bangla", "NATIVE"], ["English", "FLUENT"]]);
    assert.equal((await call("DELETE", `/api/languages/${english}`, { token })).status, 200);

    // Addresses: Division -> District -> Area.
    const divisions = (await call("GET", "/api/locations/divisions", { token })).data.divisions;
    const dhakaDivision = divisions.find((d) => d.name === "Dhaka");
    const chattogramDivision = divisions.find((d) => d.name === "Chattogram");
    const dhakaDistricts = (await call("GET", `/api/locations/districts?division_id=${dhakaDivision.id}`, { token })).data.districts;
    assert.equal(dhakaDistricts.length, 13);
    const dhaka = dhakaDistricts.find((d) => d.name === "Dhaka");
    assert.equal((await call("POST", "/api/addresses", { token, body: { address_type: "CURRENT", district_id: dhaka.id, division_id: chattogramDivision.id } })).status, 400);
    const current = await call("POST", "/api/addresses", {
      token, body: { address_type: "CURRENT", address_line: "House 12, Road 5, Mirpur 10", division_id: dhakaDivision.id, district_id: dhaka.id, postal_code: "1216" }
    });
    assert.equal(current.status, 201);
    assert.equal(current.data.address.is_primary, 1, "first address becomes primary");
    assert.equal(current.data.address.division_name, "Dhaka");
    assert.equal((await call("POST", "/api/addresses", { token, body: { address_type: "CURRENT", address_line: "Again" } })).status, 409);
    const cumilla = (await call("GET", `/api/locations/districts?division_id=${chattogramDivision.id}`, { token })).data.districts.find((d) => d.name === "Cumilla");
    const permanent = await call("POST", "/api/addresses", {
      token, body: { address_type: "PERMANENT", address_line: "Village Road, Sadar", district_id: cumilla.id, is_primary: true }
    });
    assert.equal(permanent.status, 201);
    let addresses = (await call("GET", "/api/addresses", { token })).data.addresses;
    assert.equal(addresses.find((a) => a.is_primary === 1).address_type, "PERMANENT");
    assert.equal((await call("PUT", `/api/addresses/${current.data.address.id}`, { token, body: { postal_code: "1207", is_primary: true } })).status, 200);
    assert.equal((await call("DELETE", `/api/addresses/${current.data.address.id}`, { token })).status, 200);
    addresses = (await call("GET", "/api/addresses", { token })).data.addresses;
    assert.equal(addresses.length, 1);
    assert.equal(addresses[0].is_primary, 1, "remaining address becomes primary");
    assert.equal((await call("GET", "/api/employment-types", { token })).data.employment_types.length >= 1, true);

    // ---------------- CV Assistant ----------------
    let overview = await call("GET", "/api/cv-assistant", { token });
    assert.equal(overview.data.source, "CV");
    assert.equal(overview.data.analysis, null);
    const analyzed = await call("POST", "/api/cv-assistant/analyze", { token });
    assert.equal(analyzed.status, 200);
    const analysis = analyzed.data.analysis;
    assert.equal(analysis.source, "CV");
    assert.equal(analysis.engine, "RULES");
    assert.ok(analysis.missing_information.includes("No professional summary at the top"));
    assert.ok(analysis.missing_information.includes("No work experience or internship section"));
    assert.ok(analysis.missing_information.includes("Project links (GitHub / live demo) missing"));
    assert.ok(analysis.weak_sections.some((w) => w.section === "Skills"));
    assert.ok(analysis.better_wording.some((w) => w.before === "Made an expense tracker app."));
    assert.ok(analysis.suggested_summary.length > 20);
    assert.ok(analysis.skills_to_add.includes("TypeScript"));
    assert.deepEqual(analysis.detected_skills.map((s) => s.name).sort(), ["Git", "HTML & CSS", "JavaScript", "React"]);
    overview = await call("GET", "/api/cv-assistant", { token });
    assert.equal(overview.data.is_outdated, false);

    // The sample job expires over time; open it for this test and put its date back after.
    const sample = "demo-junior-frontend-developer-technova";
    const [[before]] = await db.execute("SELECT deadline_at FROM jobs WHERE slug = ?", [sample]);
    restoreDeadline = () => db.execute("UPDATE jobs SET deadline_at = ? WHERE slug = ?", [before.deadline_at, sample]);
    await db.execute("UPDATE jobs SET deadline_at = DATE_ADD(NOW(), INTERVAL 30 DAY) WHERE slug = ?", [sample]);
    const jobs = (await call("GET", "/api/cv-assistant/jobs?q=frontend", { token })).data.jobs;
    const demoJob = jobs.find((j) => j.job_title === "Junior Frontend Developer");
    assert.ok(demoJob);
    assert.equal((await call("POST", "/api/cv-assistant/compare", { token, body: { job_id: 99999999 } })).status, 404);
    const compared = await call("POST", "/api/cv-assistant/compare", { token, body: { job_id: demoJob.id } });
    assert.equal(compared.status, 200);
    const comparison = compared.data.comparison;
    assert.equal(comparison.required_skills_total, 6);
    assert.equal(comparison.required_skills_found, 4);
    assert.equal(comparison.match_percentage, 67);
    assert.deepEqual(comparison.missing_skills.map((s) => s.name).sort(), ["Figma", "TypeScript"]);
    assert.ok(comparison.recommended_changes.length >= 3);
    assert.ok(comparison.tailored_summary.includes("Junior Frontend Developer"));
    const savedComparison = await call("GET", `/api/cv-assistant/compare/${demoJob.id}`, { token });
    assert.equal(savedComparison.data.comparison.match_percentage, 67);

    // ---------------- Learning Roadmap ----------------
    const learningCareers = (await call("GET", "/api/learning/careers", { token })).data.careers;
    const fe = learningCareers.find((c) => c.slug === "frontend-developer");
    assert.equal(fe.is_career_goal, true);
    assert.equal(fe.units_count, 6, "draft unit is hidden");
    const preview = await call("GET", `/api/learning/careers/${fe.id}/preview`, { token });
    // HTML & CSS from the profile; JavaScript, React and Git from the CV check.
    assert.deepEqual(preview.data.skill_gap.skills_you_have.map((s) => s.name).sort(), ["Git", "HTML & CSS", "JavaScript", "React"]);
    assert.equal(preview.data.skill_gap.required_skills_total, 6);
    assert.equal(preview.data.skill_gap.required_skills_have, 3);

    // Remove React so the roadmap matches the Figma example (React still to learn).
    const [[latest]] = await db.execute("SELECT id, analysis_result FROM cv_analysis WHERE user_id = ? ORDER BY id DESC LIMIT 1", [userId]);
    const edited = JSON.parse(latest.analysis_result);
    edited.detected_skills = edited.detected_skills.filter((s) => s.name !== "React");
    await db.execute("UPDATE cv_analysis SET analysis_result = ? WHERE id = ?", [JSON.stringify(edited), latest.id]);

    assert.equal((await call("GET", "/api/learning/roadmap", { token })).data.suggested_career_id, fe.id);
    const generated = await call("POST", "/api/learning/roadmap", { token, body: { career_id: fe.id } });
    assert.equal(generated.status, 201);
    let roadmap = generated.data;
    assert.deepEqual(roadmap.units.map((u) => [u.label, u.title, u.status]), [
      ["Skipped", "HTML & CSS Basics", "SKIPPED"],
      ["Skipped", "JavaScript Essentials", "SKIPPED"],
      ["Unit 1", "React Fundamentals", "AVAILABLE"],
      ["Unit 2", "React Hooks & State", "LOCKED"],
      ["Unit 3", "TypeScript Basics", "LOCKED"],
      ["Unit 4", "REST APIs", "LOCKED"]
    ]);
    assert.equal(roadmap.units[0].status_text, "You already have this");
    assert.equal(roadmap.units[3].resources.length, 0, "locked units hide resources");
    assert.equal(roadmap.progress.units_total, 4);
    assert.equal(roadmap.progress.percentage, 0);

    const unit1 = roadmap.units[2];
    const unit2 = roadmap.units[3];
    assert.equal((await call("GET", `/api/learning/units/${unit2.id}/quiz`, { token })).status, 403);
    assert.equal((await call("PUT", `/api/learning/resources/${unit1.resources[0].id}/done`, { token })).status, 200);
    const ticked = await call("PUT", `/api/learning/resources/${unit1.resources[1].id}/done`, { token });
    assert.equal(ticked.data.unit.status, "IN_PROGRESS");
    assert.equal(ticked.data.unit.resources_done, 2);

    const quizView = await call("GET", `/api/learning/units/${unit1.id}/quiz`, { token });
    assert.equal(quizView.status, 200);
    const quiz = quizView.data.quiz;
    assert.equal(quiz.question_count, 5);
    assert.equal(quiz.points_needed, 4);
    assert.equal(quiz.next_unit.label, "Unit 2");
    assert.ok(quiz.questions.every((q) => q.options.every((o) => o.is_correct === undefined)), "answers are not sent");

    const [answerRows] = await db.execute(
      `SELECT qq.id AS question_id, qo.id AS option_id, qo.is_correct
       FROM quizzes q JOIN quiz_questions qq ON qq.quiz_id = q.id JOIN quiz_options qo ON qo.question_id = qq.id
       WHERE q.unit_id = ? ORDER BY qq.question_order, qo.option_order`,
      [unit1.id]
    );
    const correct = quiz.questions.map((q) => ({ question_id: q.id, option_id: answerRows.find((a) => a.question_id === q.id && a.is_correct === 1).option_id }));
    const wrong = quiz.questions.map((q) => ({ question_id: q.id, option_id: answerRows.find((a) => a.question_id === q.id && a.is_correct === 0).option_id }));

    assert.equal((await call("POST", `/api/learning/units/${unit1.id}/quiz/submit`, { token, body: { answers: [{ question_id: 1, option_id: 1 }] } })).status, 400);
    const failed = await call("POST", `/api/learning/units/${unit1.id}/quiz/submit`, { token, body: { answers: [...correct.slice(0, 3), ...wrong.slice(3)] } });
    assert.equal(failed.status, 200);
    assert.equal(failed.data.result.passed, false);
    assert.equal(failed.data.result.percentage, 60);
    assert.equal(failed.data.result.unlocked_unit, null);
    assert.ok(failed.data.result.questions.every((q) => q.explanation === null));

    const passed = await call("POST", `/api/learning/units/${unit1.id}/quiz/submit`, { token, body: { answers: [...correct.slice(0, 4), wrong[4]] } });
    assert.equal(passed.data.result.passed, true);
    assert.equal(passed.data.result.attempt_number, 2);
    assert.equal(passed.data.result.unlocked_unit.title, "React Hooks & State");

    roadmap = (await call("GET", "/api/learning/roadmap", { token })).data;
    assert.equal(roadmap.units[2].status, "PASSED");
    assert.equal(roadmap.units[2].status_text, "Quiz passed · 80%");
    assert.equal(roadmap.units[3].status, "AVAILABLE");
    assert.equal(roadmap.units[3].resources.length, 4);
    assert.equal(roadmap.progress.units_passed, 1);
    assert.equal(roadmap.progress.percentage, 25);
    assert.equal(roadmap.progress.quiz_average, 80);
    const [progressRows] = await db.execute(
      "SELECT unit_id, progress_status, unlock_reason FROM user_unit_progress WHERE user_id = ?",
      [userId]
    );
    assert.equal(progressRows.find((p) => Number(p.unit_id) === unit1.id).unlock_reason, "QUIZ_PASSED");

    // Adding a skill to the profile skips its units automatically.
    await call("POST", "/api/skills", { token, body: { skill_id: skillId("TypeScript"), proficiency: "BEGINNER" } });
    roadmap = (await call("GET", "/api/learning/roadmap", { token })).data;
    assert.equal(roadmap.units.find((u) => u.title === "TypeScript Basics").status, "SKIPPED");
    assert.equal(roadmap.units.find((u) => u.title === "REST APIs").label, "Unit 3");

    // Change career keeps learned progress.
    const backend = learningCareers.find((c) => c.slug === "backend-developer");
    assert.equal((await call("POST", "/api/learning/roadmap", { token, body: { career_id: backend.id } })).status, 409, "no units yet");
    const regenerated = await call("POST", "/api/learning/roadmap", { token, body: { career_id: fe.id } });
    assert.equal(regenerated.data.units.find((u) => u.id === unit1.id).status, "PASSED");
    const [roadmapRows] = await db.execute("SELECT roadmap_status FROM roadmaps WHERE user_id = ? ORDER BY id", [userId]);
    assert.deepEqual(roadmapRows.map((r) => r.roadmap_status), ["ARCHIVED", "ACTIVE"]);

    // ---------------- Admin Learning Content ----------------
    assert.equal((await call("GET", "/api/admin/learning/careers", { token })).status, 403, "job seekers are refused");
    const adminLogin = await call("POST", "/api/auth/login", { body: { email: adminEmail, password: "password-123" } });
    assert.equal(adminLogin.data.user.role, "ADMIN");
    assert.equal(adminLogin.data.user.profile_completion, null);
    const adminToken = adminLogin.data.token;

    const newCareer = await call("POST", "/api/admin/learning/careers", { token: adminToken, body: { title: `${careerSlugPrefix} Mobile App Developer`, description: "Builds mobile apps." } });
    assert.equal(newCareer.status, 201);
    const careerId = newCareer.data.career.id;
    assert.equal((await call("PUT", `/api/admin/learning/careers/${careerId}/skills`, {
      token: adminToken, body: { skills: [{ name: `${careerSlugPrefix} Flutter` }, { skill_id: skillId("Git"), importance: "PREFERRED" }] }
    })).status, 200);
    const detail = await call("GET", `/api/admin/learning/careers/${careerId}`, { token: adminToken });
    const flutterId = detail.data.required_skills.find((s) => s.name.endsWith("Flutter")).skill_id;
    assert.equal((await call("POST", `/api/admin/learning/careers/${careerId}/units`, { token: adminToken, body: { title: "Wrong skill", skill_id: skillId("React") } })).status, 400);
    const unitA = await call("POST", `/api/admin/learning/careers/${careerId}/units`, { token: adminToken, body: { title: "Flutter basics", skill_id: flutterId } });
    const unitB = await call("POST", `/api/admin/learning/careers/${careerId}/units`, { token: adminToken, body: { title: "Git for teams", skill_id: skillId("Git") } });
    assert.equal(unitA.status, 201);
    const aId = unitA.data.unit.id;
    assert.equal((await call("PUT", `/api/admin/learning/units/${aId}`, { token: adminToken, body: { publish_status: "PUBLISHED" } })).status, 400, "needs resources and quiz");
    assert.equal((await call("POST", `/api/admin/learning/units/${aId}/resources`, { token: adminToken, body: { resource_type: "DOCUMENTATION", title: "Flutter docs", resource_url: "ftp://x" } })).status, 400);
    const resource = await call("POST", `/api/admin/learning/units/${aId}/resources`, { token: adminToken, body: { resource_type: "DOCUMENTATION", title: "Flutter docs", resource_url: "https://docs.flutter.dev/" } });
    assert.equal(resource.status, 201);
    assert.equal((await call("PUT", `/api/admin/learning/units/${aId}/quiz`, { token: adminToken, body: { questions: [{ question_text: "Two correct?", options: [{ option_text: "a", is_correct: true }, { option_text: "b", is_correct: true }] }] } })).status, 400);
    const quizSaved = await call("PUT", `/api/admin/learning/units/${aId}/quiz`, {
      token: adminToken,
      body: { passing_percentage: 50, questions: [
        { question_text: "Flutter apps are written in which language?", explanation: "Flutter uses Dart.", options: [{ option_text: "Dart", is_correct: true }, { option_text: "Swift", is_correct: false }] },
        { question_text: "Is Flutter open source?", question_type: "TRUE_FALSE", options: [{ option_text: "True", is_correct: true }, { option_text: "False", is_correct: false }] }
      ] }
    });
    assert.equal(quizSaved.status, 200);
    assert.equal((await call("PUT", `/api/admin/learning/units/${aId}`, { token: adminToken, body: { publish_status: "PUBLISHED" } })).status, 200);
    assert.equal((await call("DELETE", `/api/admin/learning/resources/${resource.data.resource.id}`, { token: adminToken })).status, 409);
    assert.equal((await call("PUT", `/api/admin/learning/careers/${careerId}/units/order`, { token: adminToken, body: { unit_ids: [unitB.data.unit.id, aId] } })).status, 200);
    const reordered = await call("GET", `/api/admin/learning/careers/${careerId}`, { token: adminToken });
    assert.deepEqual(reordered.data.units.map((u) => u.title), ["Git for teams", "Flutter basics"]);
    assert.equal((await call("PUT", `/api/admin/learning/careers/${careerId}/skills`, { token: adminToken, body: { skills: [{ skill_id: skillId("Git") }] } })).status, 409, "unit still teaches Flutter");

    // ---------------- Reset password with the 6-digit code ----------------
    assert.equal((await call("POST", "/api/auth/forgot-password", { body: { email: userEmail } })).status, 200);
    const resetMail = sentResets.find((m) => m.email === userEmail);
    assert.match(resetMail.code, /^\d{6}$/);
    const wrongCode = resetMail.code === "000000" ? "111111" : "000000";
    assert.equal((await call("POST", "/api/auth/reset-password", { body: { email: userEmail, code: wrongCode, new_password: "new-password-456" } })).status, 400);
    assert.equal((await call("POST", "/api/auth/reset-password", { body: { email: userEmail, code: resetMail.code, new_password: "new-password-456" } })).status, 200);
    assert.equal((await call("POST", "/api/auth/reset-password", { body: { email: userEmail, code: resetMail.code, new_password: "again-password-789" } })).status, 400, "code is single-use");
    assert.equal((await call("GET", "/api/profile", { token })).status, 401, "sessions revoked after reset");

    t.diagnostic("Login, profile, photo/CV, languages, addresses, CV Assistant, roadmap, quiz, admin content and reset-code flows passed.");
  } finally {
    if (restoreDeadline) await restoreDeadline();
    await new Promise((resolve) => server.close(resolve));
    await db.execute("DELETE FROM careers WHERE slug LIKE ?", [`${careerSlugPrefix}%`]);
    await db.execute("DELETE FROM skills WHERE normalized_name LIKE ?", [`${careerSlugPrefix}%`]);
    const [users] = await db.execute("SELECT id FROM users WHERE email LIKE ?", [`${prefix}%`]);
    for (const user of users) {
      await db.execute("DELETE FROM cv_analysis WHERE user_id = ?", [user.id]);
      await db.execute("DELETE FROM roadmaps WHERE user_id = ?", [user.id]);
      await db.execute("DELETE FROM cv_versions WHERE user_id = ?", [user.id]);
      await db.execute("DELETE FROM user_documents WHERE user_id = ?", [user.id]);
    }
    await db.execute("DELETE FROM users WHERE email LIKE ?", [`${prefix}%`]);
    await db.end();
  }
});
