// End-to-end checks against a real MariaDB for the user-side job features:
// Find Jobs, Job Details, Saved Jobs, Application tracker, Notifications, Dashboard and Delete CV.
//
// Needs: WORKWAY_E2E=1, DB_NAME=workway, migrations 001-004 and seeds 001-003 applied.
// The test creates its own users and jobs (all names start with a random prefix) and removes them at the end.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const enabled = process.env.WORKWAY_E2E === "1" && process.env.DB_NAME === "workway";

test("User-side job features work end to end against MariaDB", { skip: !enabled }, async () => {
  process.env.JWT_SECRET ||= "test-only-secret-with-more-than-32-characters";
  process.env.UPLOAD_DIR ||= fs.mkdtempSync(path.join(os.tmpdir(), "workway-uploads-"));
  delete process.env.AI_API_KEY;

  const bcrypt = require("bcrypt");
  const db = require("../config/database");
  const app = require("../server");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const prefix = `jobs-e2e-${crypto.randomUUID().slice(0, 8)}`;
  const company = `Zed ${prefix}`;
  const userIds = [];
  const jobIds = [];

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
    return { status: response.status, data };
  };

  const hash = await bcrypt.hash("password-123", 10);
  const makeUser = async (label, skills = []) => {
    const email = `${prefix}-${label}@example.test`;
    const [result] = await db.execute(
      "INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at) VALUES (?, ?, ?, 'USER', 'ACTIVE', NOW())",
      [`Jobs ${label}`, email, hash]
    );
    userIds.push(result.insertId);
    for (const name of skills) {
      await db.execute("INSERT INTO user_skills (user_id, skill_id) SELECT ?, id FROM skills WHERE normalized_name = ?", [result.insertId, name]);
    }
    const login = await call("POST", "/api/auth/login", { body: { email, password: "password-123" } });
    assert.equal(login.status, 200, "login");
    return { id: result.insertId, token: login.data.token };
  };

  // title, status, deadline offset (days), published offset (days ago), skills, location, mode, type, salary
  const makeJob = async (key, o) => {
    const slug = `${prefix}-${key}`;
    const [r] = await db.execute(
      `INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, published_at, deadline_at, job_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? DAY), ${o.deadline === null ? "NULL" : "DATE_ADD(NOW(), INTERVAL ? DAY)"}, ?)`,
      [company, o.title, slug, `About ${o.title}`, "- Do the work\n- Report back", "- Be good", o.url ?? "https://example.com/apply",
        o.pub ?? 1, ...(o.deadline === null ? [] : [o.deadline]), o.status ?? "PUBLISHED"]
    );
    jobIds.push(r.insertId);
    for (const [name, importance] of o.skills || []) {
      await db.execute("INSERT INTO job_skills (job_id, skill_id, importance) SELECT ?, id, ? FROM skills WHERE normalized_name = ?", [r.insertId, importance, name]);
    }
    await db.execute("INSERT INTO job_locations (job_id, location_text, work_mode) VALUES (?, ?, ?)", [r.insertId, o.location || "Dhaka", o.mode || "ONSITE"]);
    await db.execute("INSERT INTO job_employment_type_map (job_id, employment_type_id) SELECT ?, id FROM employment_types WHERE name = ?", [r.insertId, o.type || "Full-time"]);
    if (o.salary) {
      await db.execute("INSERT INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period) VALUES (?, ?, ?, 'BDT', 'MONTHLY')", [r.insertId, o.salary[0], o.salary[1]]);
    }
    await db.execute("INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, is_fresher_eligible) VALUES (?, ?, ?, ?)", [r.insertId, o.exp?.[0] ?? 0, o.exp?.[1] ?? 1, o.exp ? 0 : 1]);
    await db.execute("INSERT INTO job_category_map (job_id, category_id, is_primary) SELECT ?, id, 1 FROM job_categories WHERE slug = 'cat-it-software'", [r.insertId]);
    await db.execute("INSERT INTO job_category_map (job_id, category_id, is_primary) SELECT ?, id, 0 FROM job_categories WHERE slug = 'ind-software-services'", [r.insertId]);
    return r.insertId;
  };

  try {
    const user = await makeUser("user", ["html & css", "javascript"]);
    const other = await makeUser("other");

    // Skills: user has HTML & CSS and JavaScript.
    const strong = await makeJob("strong", { title: `Strong Web ${prefix}`, deadline: 20, skills: [["html & css", "REQUIRED"], ["javascript", "REQUIRED"], ["react", "PREFERRED"], ["testing", "OPTIONAL"]], salary: [20000, 30000], pub: 1 });
    const weak = await makeJob("weak", { title: `Weak Match ${prefix}`, deadline: 10, skills: [["react", "REQUIRED"], ["node.js", "REQUIRED"]], location: "Chattogram", mode: "REMOTE", type: "Internship", salary: [10000, 12000], pub: 3 });
    const noSkills = await makeJob("noskills", { title: `No Skills ${prefix}`, deadline: null, location: "Sylhet", mode: "HYBRID", type: "Part-time", pub: 5 });
    const soon = await makeJob("soon", { title: `Closing Soon ${prefix}`, deadline: 3, skills: [["javascript", "REQUIRED"]], exp: [3, 5], pub: 2 });
    const draft = await makeJob("draft", { title: `Draft ${prefix}`, status: "DRAFT", deadline: 10, skills: [["javascript", "REQUIRED"]] });
    const expired = await makeJob("expired", { title: `Expired ${prefix}`, deadline: -3, skills: [["javascript", "REQUIRED"]], pub: 30 });

    // ---------------- Auth ----------------
    for (const url of ["/api/jobs", "/api/jobs/filters", `/api/jobs/${strong}`, "/api/saved-jobs", "/api/applications", "/api/notifications", "/api/notifications/unread-count", "/api/notification-preferences", "/api/dashboard"]) {
      assert.equal((await call("GET", url)).status, 401, `${url} needs a token`);
    }

    // ---------------- Find Jobs ----------------
    let list = await call("GET", `/api/jobs?q=${encodeURIComponent(prefix)}&page_size=50`, { token: user.token });
    assert.equal(list.status, 200);
    const titles = list.data.jobs.map((j) => j.id);
    assert.deepEqual([...titles].sort(), [strong, weak, noSkills, soon].sort(), "draft and expired jobs are hidden");
    assert.equal(list.data.total, 4);

    const byId = Object.fromEntries(list.data.jobs.map((j) => [j.id, j]));
    assert.equal(byId[strong].match_percentage, 80, "2 required + 0.5 preferred missing = 2/2.5");
    assert.equal(byId[weak].match_percentage, 0);
    assert.equal(byId[noSkills].match_percentage, null, "no skills listed means no score");
    assert.equal(byId[soon].match_percentage, 100);
    assert.equal(byId[strong].required_skills_total, 2);
    assert.equal(byId[strong].required_skills_found, 2);
    assert.equal(byId[strong].salary, "BDT 20,000–30,000");
    assert.equal(byId[strong].category, "IT & Software");
    assert.equal(byId[strong].industry, "Software services");
    assert.equal(byId[strong].days_left, 20);
    assert.equal(byId[strong].posted_days_ago, 1);
    assert.deepEqual(byId[strong].employment_types, ["Full-time"]);
    assert.equal(byId[strong].skills.length, 3, "optional skills are not shown");
    assert.ok(byId[strong].skills[0].matched, "matched chips come first");
    assert.equal(byId[weak].skills[0].matched, false);

    // Sorting
    list = await call("GET", `/api/jobs?q=${prefix}&sort=match`, { token: user.token });
    assert.deepEqual(list.data.jobs.map((j) => j.id), [soon, strong, weak, noSkills], "best match first, unscored last");
    list = await call("GET", `/api/jobs?q=${prefix}&sort=deadline`, { token: user.token });
    assert.deepEqual(list.data.jobs.map((j) => j.id), [soon, weak, strong, noSkills], "soonest deadline first, no deadline last");
    list = await call("GET", `/api/jobs?q=${prefix}&sort=new`, { token: user.token });
    assert.deepEqual(list.data.jobs.map((j) => j.id), [strong, soon, weak, noSkills], "newest first");

    // Filters
    const find = async (query) => (await call("GET", `/api/jobs?q=${prefix}&${query}`, { token: user.token })).data.jobs.map((j) => j.id).sort((a, b) => a - b);
    const sorted = (...ids) => ids.sort((a, b) => a - b);
    assert.deepEqual(await find("location=chitta"), [], "location is a plain text match");
    assert.deepEqual(await find("location=Chattogram"), [weak]);
    assert.deepEqual(await find("type=Internship"), [weak]);
    assert.deepEqual(await find("type=Internship,Part-time"), sorted(weak, noSkills));
    assert.deepEqual(await find("mode=remote"), [weak]);
    assert.deepEqual(await find("mode=on-site"), sorted(strong, soon));
    assert.deepEqual(await find("experience=fresher"), sorted(strong, weak, noSkills));
    assert.deepEqual(await find("experience=3%2B"), [soon]);
    assert.deepEqual(await find("salary_min=25000"), [strong], "salary ranges overlap");
    assert.deepEqual(await find("salary_max=11000"), [weak]);
    assert.deepEqual(await find("deadline=week"), [soon]);
    assert.deepEqual(await find("deadline=month"), sorted(strong, weak, soon));
    assert.deepEqual(await find("sort=bogus&experience=nonsense"), sorted(strong, weak, noSkills, soon), "bad values are ignored");
    assert.deepEqual((await call("GET", `/api/jobs?q=${encodeURIComponent("100%")}`, { token: user.token })).data.jobs, [], "% is not a wildcard");
    assert.deepEqual((await call("GET", `/api/jobs?q=${encodeURIComponent("' OR 1=1 --")}`, { token: user.token })).data.jobs, [], "SQL injection text is just text");

    const filters = await call("GET", "/api/jobs/filters", { token: user.token });
    assert.ok(filters.data.categories.some((c) => c.name === "IT & Software"));
    assert.ok(filters.data.industries.some((c) => c.name === "Banking & finance"));
    assert.ok(filters.data.employment_types.some((t) => t.name === "Internship"));
    const itId = filters.data.categories.find((c) => c.name === "IT & Software").id;
    const designId = filters.data.categories.find((c) => c.name === "Design").id;
    assert.equal((await find(`category=${itId}`)).length, 4);
    assert.equal((await find(`category=${designId}`)).length, 0);

    // Pagination
    const page1 = await call("GET", `/api/jobs?q=${prefix}&page_size=3&page=1&sort=new`, { token: user.token });
    const page2 = await call("GET", `/api/jobs?q=${prefix}&page_size=3&page=2&sort=new`, { token: user.token });
    assert.equal(page1.data.jobs.length, 3);
    assert.equal(page2.data.jobs.length, 1);
    assert.equal(page1.data.total, 4);
    assert.equal((await call("GET", `/api/jobs?q=${prefix}&page_size=9999&page=-4`, { token: user.token })).status, 200);

    // ---------------- Job details ----------------
    const details = await call("GET", `/api/jobs/${strong}`, { token: user.token });
    assert.equal(details.status, 200);
    assert.equal(details.data.match.match_percentage, 80);
    assert.equal(details.data.match.label, "Strong match");
    assert.deepEqual(details.data.match.matching_skills.map((s) => s.name).sort(), ["HTML & CSS", "JavaScript"]);
    assert.deepEqual(details.data.match.missing_skills.map((s) => s.name), ["React"]);
    assert.ok(details.data.match.tips.length >= 1 && details.data.match.tips.length <= 3);
    assert.deepEqual(details.data.job.responsibilities, ["Do the work", "Report back"]);
    assert.equal(details.data.job.application_url, "https://example.com/apply");
    assert.equal(details.data.job.is_saved, false);

    const weakDetails = await call("GET", `/api/jobs/${weak}`, { token: user.token });
    assert.equal(weakDetails.data.match.label, "Partial match");
    const noSkillDetails = await call("GET", `/api/jobs/${noSkills}`, { token: user.token });
    assert.equal(noSkillDetails.data.match.match_percentage, null);
    assert.ok(noSkillDetails.data.match.note);
    const expiredDetails = await call("GET", `/api/jobs/${expired}`, { token: user.token });
    assert.equal(expiredDetails.status, 200, "an expired job can still be opened");
    assert.equal(expiredDetails.data.job.is_expired, true);
    assert.equal((await call("GET", `/api/jobs/${draft}`, { token: user.token })).status, 404, "unpublished jobs are never shown");
    assert.equal((await call("GET", "/api/jobs/999999999", { token: user.token })).status, 404);
    assert.equal((await call("GET", "/api/jobs/abc", { token: user.token })).status, 400);

    await db.execute("UPDATE jobs SET application_url = 'javascript:alert(1)' WHERE id = ?", [noSkills]);
    assert.equal((await call("GET", `/api/jobs/${noSkills}`, { token: user.token })).data.job.application_url, null, "only http(s) links are returned");

    // ---------------- Saved jobs ----------------
    assert.equal((await call("POST", "/api/saved-jobs", { token: user.token, body: {} })).status, 400);
    assert.equal((await call("POST", "/api/saved-jobs", { token: user.token, body: { job_id: draft } })).status, 404, "cannot save an unpublished job");
    assert.equal((await call("POST", "/api/saved-jobs", { token: user.token, body: { job_id: strong } })).status, 201);
    assert.equal((await call("POST", "/api/saved-jobs", { token: user.token, body: { job_id: strong } })).status, 200, "saving twice is harmless");
    assert.equal((await call("POST", "/api/saved-jobs", { token: user.token, body: { job_id: soon } })).status, 201);
    assert.equal((await call("POST", "/api/saved-jobs", { token: user.token, body: { job_id: expired } })).status, 201);

    // The job expired after being saved, so it must still be listed under "Expired".
    let saved = await call("GET", "/api/saved-jobs", { token: user.token });
    assert.equal(saved.data.total, 3);
    assert.deepEqual(saved.data.counts, { all: 3, soon: 1, expired: 1 });
    assert.equal((await call("GET", "/api/saved-jobs?filter=soon", { token: user.token })).data.jobs[0].id, soon);
    const expiredTab = await call("GET", "/api/saved-jobs?filter=expired", { token: user.token });
    assert.equal(expiredTab.data.jobs.length, 1);
    assert.equal(expiredTab.data.jobs[0].is_expired, true);
    assert.equal(saved.data.jobs[0].is_saved, true);
    assert.equal((await call("GET", `/api/jobs/${strong}`, { token: user.token })).data.job.is_saved, true);
    assert.equal((await call("GET", "/api/saved-jobs", { token: other.token })).data.total, 0, "saved jobs are private");
    assert.equal((await call("GET", "/api/saved-jobs?page_size=2&page=2", { token: user.token })).data.jobs.length, 1);

    assert.equal((await call("DELETE", `/api/saved-jobs/${expired}`, { token: user.token })).status, 200);
    assert.equal((await call("DELETE", `/api/saved-jobs/${expired}`, { token: user.token })).status, 404);
    assert.equal((await call("DELETE", `/api/saved-jobs/${strong}`, { token: other.token })).status, 404, "cannot remove someone else's save");

    // ---------------- Applications ----------------
    const post = (body, token = user.token) => call("POST", "/api/applications", { token, body });
    assert.equal((await post({})).status, 400);
    assert.equal((await post({ job_title: "Only title" })).status, 400);
    assert.equal((await post({ job_title: "T", company_name: "C", status: "NOPE" })).status, 400);
    assert.equal((await post({ job_title: "T", company_name: "C", applied_via: "Carrier pigeon" })).status, 400);
    assert.equal((await post({ job_title: "T", company_name: "C", application_url: "javascript:alert(1)" })).status, 400);
    assert.equal((await post({ job_title: "T", company_name: "C", applied_at: "2099-01-01" })).status, 400, "future date");
    assert.equal((await post({ job_title: "T", company_name: "C", applied_at: "31/12/2026" })).status, 400);
    assert.equal((await post({ job_title: "T", company_name: "C", interview_date: "2030-05-05" })).status, 400, "date needs a time");
    assert.equal((await post({ job_title: "T", company_name: "C", interview_date: "2030-05-05", interview_time: "25:00" })).status, 400);
    assert.equal((await post({ job_id: draft })).status, 404);
    assert.equal((await post({ job_title: "x".repeat(300), company_name: "C" })).status, 400);

    const linked = await post({ job_id: strong, applied_via: "Company website", notes: "Sent my CV" });
    assert.equal(linked.status, 201);
    assert.equal(linked.data.application.job_title, `Strong Web ${prefix}`, "title and company come from the job");
    assert.equal(linked.data.application.company_name, company);
    assert.equal(linked.data.application.status, "APPLIED");
    assert.equal(linked.data.application.application_url, "https://example.com/apply");
    assert.equal((await post({ job_id: strong })).status, 409, "one application per job");

    const manual = await post({ job_title: "Manual Role", company_name: "Offline Ltd", applied_via: "Newspaper", applied_at: "2026-11-02", status: "SHORTLISTED", interview_date: "2030-05-05", interview_time: "10:30" });
    assert.equal(manual.status, 201);
    const manualId = manual.data.application.id;
    assert.equal(manual.data.application.job_id, null);
    assert.equal(manual.data.application.applied_at, "2026-11-02");
    assert.equal(manual.data.application.interview.date, "2030-05-05");
    assert.equal(manual.data.application.interview.time, "10:30");
    assert.equal(manual.data.application.interview.is_past, false);
    const second = await post({ job_title: "Manual Role", company_name: "Offline Ltd" });
    assert.equal(second.status, 201, "manual entries are not limited to one per title");
    const secondId = second.data.application.id;

    let apps = await call("GET", "/api/applications", { token: user.token });
    assert.equal(apps.data.total, 3);
    assert.equal(apps.data.counts.all, 3);
    assert.equal(apps.data.counts.APPLIED, 2);
    assert.equal(apps.data.counts.SHORTLISTED, 1);
    apps = await call("GET", "/api/applications?status=SHORTLISTED", { token: user.token });
    assert.deepEqual(apps.data.applications.map((a) => a.id), [manualId]);
    assert.equal(apps.data.total, 1);
    assert.equal((await call("GET", "/api/applications?page_size=2&page=2", { token: user.token })).data.applications.length, 1);
    assert.equal((await call("GET", "/api/applications", { token: other.token })).data.total, 0);

    // The job list and details know about the application.
    assert.equal((await call("GET", `/api/jobs/${strong}`, { token: user.token })).data.job.application_status, "APPLIED");

    // Update + history
    const put = (id, body, token = user.token) => call("PUT", `/api/applications/${id}`, { token, body });
    let updated = await put(manualId, { status: "INTERVIEW", notes: "Round 2" });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.application.status, "INTERVIEW");
    assert.equal(updated.data.application.notes, "Round 2");
    assert.equal(updated.data.application.interview.date, "2030-05-05", "an untouched interview is kept");
    assert.equal(updated.data.history[0].old_status, "SHORTLISTED", "history is newest first");
    assert.equal(updated.data.history[0].new_status, "INTERVIEW");

    updated = await put(manualId, { interview_date: "2030-06-01", interview_time: "14:00" });
    assert.equal(updated.data.application.interview.date, "2030-06-01");
    assert.equal(updated.data.application.interview.time, "14:00");
    const [interviewRows] = await db.execute("SELECT COUNT(*) AS n FROM interviews WHERE application_id = ?", [manualId]);
    assert.equal(Number(interviewRows[0].n), 1, "one interview row per application");
    assert.ok(updated.data.history.some((h) => /Interview set for 1 Jun 2030, 14:00/.test(h.note)));

    assert.equal((await put(manualId, { interview_date: "2030-06-01" })).status, 400, "time needed again");
    updated = await put(manualId, { interview_undecided: true });
    assert.equal(updated.data.application.interview, null, "not decided clears the date");
    assert.ok(updated.data.history.some((h) => h.note === "Interview date removed"));

    assert.equal((await put(manualId, { status: "BAD" })).status, 400);
    assert.equal((await put(manualId, { company_name: "" })).status, 400);
    assert.equal((await put(manualId, { notes: "y".repeat(2500) })).status, 400);
    assert.equal((await put(manualId, { job_id: strong })).status, 200, "job_id cannot be changed");
    assert.equal((await call("GET", `/api/applications/${manualId}`, { token: user.token })).data.application.job_id, null);
    assert.equal((await put(manualId, { status: "OFFERED" })).data.application.status, "OFFERED");

    const history = await call("GET", `/api/applications/${manualId}/history`, { token: user.token });
    assert.equal(history.status, 200);
    assert.equal(history.data.history[history.data.history.length - 1].note, "Application added");

    // Ownership
    assert.equal((await call("GET", `/api/applications/${manualId}`, { token: other.token })).status, 404);
    assert.equal((await call("GET", `/api/applications/${manualId}/history`, { token: other.token })).status, 404);
    assert.equal((await put(manualId, { status: "REJECTED" }, other.token)).status, 404);
    assert.equal((await call("DELETE", `/api/applications/${manualId}`, { token: other.token })).status, 404);
    assert.equal((await call("GET", "/api/applications/abc", { token: user.token })).status, 400);

    // Delete
    assert.equal((await call("DELETE", `/api/applications/${secondId}`, { token: user.token })).status, 200);
    assert.equal((await call("DELETE", `/api/applications/${secondId}`, { token: user.token })).status, 404);
    const [orphans] = await db.execute("SELECT COUNT(*) AS n FROM application_status_history WHERE application_id = ?", [secondId]);
    assert.equal(Number(orphans[0].n), 0, "history is removed with the application");

    // ---------------- Notifications ----------------
    // Closing-soon job is saved (deadline in 3 days); a strong match was published yesterday.
    let notes = await call("GET", "/api/notifications", { token: user.token });
    assert.equal(notes.status, 200);
    const types = notes.data.notifications.map((n) => n.type);
    assert.ok(types.includes("JOB_DEADLINE"), "deadline reminder for a saved job");
    assert.ok(types.includes("JOB_ALERT"), "job alert for a strong match");
    const deadlineNote = notes.data.notifications.find((n) => n.type === "JOB_DEADLINE");
    assert.match(deadlineNote.message, /Closing Soon .* closes in 3 days/);
    assert.equal(deadlineNote.target_type, "job");
    assert.equal(deadlineNote.target_id, soon);
    assert.equal(deadlineNote.is_today, true);

    // Running it again never duplicates.
    const countBefore = notes.data.counts.all;
    notes = await call("GET", "/api/notifications", { token: user.token });
    assert.equal(notes.data.counts.all, countBefore);
    assert.equal(notes.data.counts.jobs, notes.data.notifications.filter((n) => n.type === "JOB_ALERT").length);
    assert.equal(notes.data.counts.deadlines, 1);

    // Only matches of 60% or more get an alert (weak = 0%).
    assert.ok(!notes.data.notifications.some((n) => n.type === "JOB_ALERT" && n.target_id === weak));
    // No alert for the expired / draft jobs either.
    assert.ok(!notes.data.notifications.some((n) => [draft, expired].includes(n.target_id)));

    // Interview within 24h
    const soonInterview = await db.execute("SELECT DATE_FORMAT(DATE_ADD(NOW(), INTERVAL 2 HOUR), '%Y-%m-%d') AS d, DATE_FORMAT(DATE_ADD(NOW(), INTERVAL 2 HOUR), '%H:%i') AS t");
    const { d: interviewDay, t: interviewTime } = soonInterview[0][0];
    const interviewApp = await post({ job_title: "Soon Interview", company_name: "Quick Co", status: "INTERVIEW", interview_date: interviewDay, interview_time: interviewTime });
    assert.equal(interviewApp.status, 201);
    notes = await call("GET", "/api/notifications?filter=interviews", { token: user.token });
    assert.equal(notes.data.total, 1);
    assert.match(notes.data.notifications[0].message, /Soon Interview at Quick Co/);

    // Filters
    const unread = await call("GET", "/api/notifications?filter=unread", { token: user.token });
    assert.equal(unread.data.total, unread.data.counts.unread);
    assert.ok(unread.data.notifications.every((n) => !n.is_read));
    assert.equal((await call("GET", "/api/notifications?filter=account", { token: user.token })).data.total, 0);

    // Read / delete
    const unreadBefore = (await call("GET", "/api/notifications/unread-count", { token: user.token })).data.unread;
    assert.equal(unreadBefore, unread.data.counts.unread);
    const firstId = unread.data.notifications[0].id;
    assert.equal((await call("PUT", `/api/notifications/${firstId}/read`, { token: user.token })).status, 200);
    assert.equal((await call("GET", "/api/notifications/unread-count", { token: user.token })).data.unread, unreadBefore - 1);
    assert.equal((await call("PUT", `/api/notifications/${firstId}/read`, { token: other.token })).status, 404, "not someone else's");
    assert.equal((await call("DELETE", `/api/notifications/${firstId}`, { token: other.token })).status, 404);
    assert.equal((await call("DELETE", `/api/notifications/${firstId}`, { token: user.token })).status, 200);
    assert.equal((await call("DELETE", `/api/notifications/${firstId}`, { token: user.token })).status, 404);
    // A deleted reminder must not come back on the next automatic check.
    const afterDelete = await call("GET", "/api/notifications?filter=all", { token: user.token });
    assert.ok(!afterDelete.data.notifications.some((n) => n.id === firstId), "deleted notification is hidden");
    const afterSecond = await call("GET", "/api/notifications?filter=all", { token: user.token });
    assert.equal(afterSecond.data.total, afterDelete.data.total, "deleted notification is not re-created by the sync");
    assert.equal((await call("PUT", "/api/notifications/read-all", { token: user.token })).status, 200);
    assert.equal((await call("GET", "/api/notifications/unread-count", { token: user.token })).data.unread, 0);
    assert.equal((await call("PUT", "/api/notifications/abc/read", { token: user.token })).status, 400);

    // Preferences
    let prefs = await call("GET", "/api/notification-preferences", { token: user.token });
    assert.deepEqual(prefs.data.preferences, { job_alerts: true, deadline_reminders: true, interview_reminders: true, security_alerts: true });
    assert.equal((await call("PUT", "/api/notification-preferences", { token: user.token, body: { job_alerts: "yes" } })).status, 400);
    assert.equal((await call("PUT", "/api/notification-preferences", { token: user.token, body: {} })).status, 400);
    prefs = await call("PUT", "/api/notification-preferences", { token: user.token, body: { deadline_reminders: false } });
    assert.equal(prefs.data.preferences.deadline_reminders, false);
    assert.equal(prefs.data.preferences.job_alerts, true);

    // With deadline reminders off, a newly saved job closing soon adds nothing.
    const closing = await makeJob("closing", { title: `Closing Tomorrow ${prefix}`, deadline: 1, skills: [["git", "REQUIRED"]] });
    await call("POST", "/api/saved-jobs", { token: user.token, body: { job_id: closing } });
    notes = await call("GET", "/api/notifications?filter=deadlines", { token: user.token });
    assert.ok(!notes.data.notifications.some((n) => n.target_id === closing), "switched-off reminders are not created");
    await call("PUT", "/api/notification-preferences", { token: user.token, body: { deadline_reminders: true } });
    notes = await call("GET", "/api/notifications?filter=deadlines", { token: user.token });
    assert.ok(notes.data.notifications.some((n) => n.target_id === closing && /closes tomorrow/.test(n.message)));

    // Another user has their own, empty list.
    assert.equal((await call("GET", "/api/notifications", { token: other.token })).data.total, 0);

    // ---------------- Dashboard ----------------
    const dash = await call("GET", "/api/dashboard", { token: user.token });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.saved_jobs.total, 3, "strong, soon, closing");
    assert.equal(dash.data.applications.total, 3);
    assert.equal(dash.data.applications.by_status.APPLIED, 1);
    assert.equal(dash.data.applications.by_status.INTERVIEW, 1);
    assert.equal(dash.data.applications.by_status.OFFERED, 1);
    assert.equal(dash.data.interviews.upcoming_total, 1);
    assert.equal(dash.data.interviews.upcoming[0].time, interviewTime);
    assert.equal(dash.data.deadlines.this_week, 2);
    assert.equal(dash.data.deadlines.items[0].job_id, closing, "closest deadline first");
    const empty = await call("GET", "/api/dashboard", { token: other.token });
    assert.equal(empty.data.saved_jobs.total, 0);
    assert.equal(empty.data.interviews.next_in_days, null);

    // Interview stage without a date is reported so the dashboard can offer "Add date".
    await put(interviewApp.data.application.id, { interview_undecided: true });
    const noDate = await call("GET", "/api/dashboard", { token: user.token });
    assert.equal(noDate.data.interviews.needs_date.length, 1);

    // ---------------- Match source: CV ----------------
    const sample = fs.readFileSync(path.join(__dirname, "fixtures", "sample_cv.pdf"));
    assert.equal((await call("DELETE", "/api/profile/cv", { token: user.token })).status, 404, "nothing to delete yet");
    const form = new FormData();
    form.append("cv", new Blob([sample], { type: "application/pdf" }), "My CV.pdf");
    assert.equal((await call("POST", "/api/profile/cv", { token: user.token, form })).status, 201);
    const withCv = await call("GET", `/api/jobs?q=${prefix}`, { token: user.token });
    assert.equal(withCv.data.match_source, "CV", "a readable CV is used for matching");
    const cvDetails = await call("GET", `/api/jobs/${strong}`, { token: user.token });
    assert.equal(cvDetails.data.match.source, "CV");

    // ---------------- Delete CV ----------------
    const removed = await call("DELETE", "/api/profile/cv", { token: user.token });
    assert.equal(removed.status, 200);
    assert.equal((await call("GET", "/api/profile/cv", { token: user.token })).data.cv, null);
    assert.equal((await call("GET", "/api/profile/cv/file", { token: user.token })).status, 404);
    assert.equal((await call("DELETE", "/api/profile/cv", { token: user.token })).status, 404);
    assert.equal((await call("DELETE", "/api/profile/cv", { token: other.token })).status, 404);
    const [docs] = await db.execute("SELECT COUNT(*) AS n FROM user_documents WHERE user_id = ? AND document_type = 'CV' AND deleted_at IS NULL", [user.id]);
    assert.equal(Number(docs[0].n), 0);
    assert.equal((await call("GET", `/api/jobs?q=${prefix}`, { token: user.token })).data.match_source, "PROFILE", "back to profile skills");
    assert.equal((await call("POST", "/api/profile/cv", { token: user.token, form: (() => { const f = new FormData(); f.append("cv", new Blob([sample], { type: "application/pdf" }), "Again.pdf"); return f; })() })).status, 201, "a new CV can be uploaded after deleting");

    // ---------------- Job removed from the system ----------------
    await db.execute("UPDATE jobs SET deleted_at = NOW() WHERE id = ?", [closing]);
    assert.equal((await call("GET", `/api/jobs/${closing}`, { token: user.token })).status, 404);
    assert.equal((await call("GET", "/api/saved-jobs", { token: user.token })).data.jobs.some((j) => j.id === closing), false);
  } finally {
    await db.execute("DELETE FROM jobs WHERE slug LIKE ?", [`${prefix}-%`]);
    for (const id of userIds) {
      const [docs] = await db.execute("SELECT storage_path FROM user_documents WHERE user_id = ?", [id]);
      const { deleteStoredFile } = require("../utils/fileStorage");
      for (const d of docs) await deleteStoredFile(d.storage_path);
      await db.execute("DELETE FROM users WHERE id = ?", [id]);
    }
    await new Promise((resolve) => server.close(resolve));
    await db.end();
  }
});
