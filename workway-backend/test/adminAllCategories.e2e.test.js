// End-to-end: admin APIs and the all-category features, against the real database.
// Run with WORKWAY_E2E=1 DB_NAME=workway (same switch as the other e2e tests).
const test = require("node:test");
const assert = require("node:assert/strict");

const enabled = process.env.WORKWAY_E2E === "1" && process.env.DB_NAME === "workway";

test("admin manages categories, jobs and users for any profession", { skip: !enabled }, async () => {
  const bcrypt = require("bcrypt");
  const app = require("../server");
  const db = require("../config/database");
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const prefix = `e2eall${Date.now()}`;
  const userIds = [];
  const made = { jobs: [], categories: [], careers: [] };

  const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: res.status, data: await res.json() };
  };
  const account = async (name, role) => {
    const email = `${prefix}-${name}@example.com`;
    const [r] = await db.execute(
      "INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at) VALUES (?, ?, ?, ?, 'ACTIVE', NOW())",
      [`${prefix} ${name}`, email, await bcrypt.hash("password123", 10), role]
    );
    userIds.push(r.insertId);
    const login = await call("POST", "/api/auth/login", { body: { email, password: "password123" } });
    assert.equal(login.status, 200, JSON.stringify(login.data));
    return { id: r.insertId, email, token: login.data.token };
  };

  try {
    const admin = await account("admin", "ADMIN");
    const nurse = await account("nurse", "USER");
    const a = { token: admin.token };
    const u = { token: nurse.token };

    // Only administrators reach the admin API.
    for (const path of ["/api/admin/stats", "/api/admin/users", "/api/admin/jobs", "/api/admin/categories"]) {
      assert.equal((await call("GET", path)).status, 401, path);
      assert.equal((await call("GET", path, u)).status, 403, path);
    }

    // ---- categories, without code changes ----
    const main = await call("POST", "/api/admin/categories", { ...a, body: { name: `${prefix} Marine` } });
    assert.equal(main.status, 201, JSON.stringify(main.data));
    const sub = await call("POST", "/api/admin/categories", { ...a, body: { name: "Ship Crew", parent_id: main.data.category.id } });
    assert.equal(sub.status, 201);
    made.categories.push(sub.data.category.id, main.data.category.id);
    assert.equal((await call("POST", "/api/admin/categories", { ...a, body: { name: `${prefix} marine` } })).status, 409);
    assert.equal((await call("POST", "/api/admin/categories", { ...a, body: { name: "Too deep", parent_id: sub.data.category.id } })).status, 400);
    const tree = await call("GET", "/api/categories", u);
    const found = tree.data.categories.find((c) => c.id === main.data.category.id);
    assert.equal(found.children[0].name, "Ship Crew");
    assert.ok(tree.data.categories.some((c) => c.name === "Healthcare & Medical"), "seeded fields are present");

    // ---- jobs ----
    const [[deadline]] = await db.execute("SELECT DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 5 DAY), '%Y-%m-%d') AS d");
    const draft = await call("POST", "/api/admin/jobs", { ...a, body: { job_title: `${prefix} Deck Officer`, company_name: "Blue Lines" } });
    assert.equal(draft.status, 201, JSON.stringify(draft.data));
    const jobId = draft.data.job.id;
    made.jobs.push(jobId);
    assert.equal((await call("GET", `/api/jobs/${jobId}`, u)).status, 404, "a draft is hidden");
    assert.equal((await call("PUT", `/api/admin/jobs/${jobId}/status`, { ...a, body: { status: "PUBLISHED" } })).status, 400);

    const full = {
      job_title: `${prefix} Deck Officer`, company_name: "Blue Lines", description: "Keep watch and look after the crew.",
      application_url: "https://example.com/apply", category_id: sub.data.category.id, employment_type: "Contract",
      work_mode: "ONSITE", experience: "1-2", location: "Chattogram", salary_min: 30000, salary_max: 40000,
      deadline, education: "Marine diploma", source_name: `${prefix} board`,
      skills: [{ name: "First Aid", importance: "REQUIRED" }, { name: `${prefix} Navigation`, importance: "PREFERRED" }]
    };
    full.deadline = deadline.d;
    assert.equal((await call("PUT", `/api/admin/jobs/${jobId}`, { ...a, body: { ...full, salary_min: 50000 } })).status, 400);
    assert.equal((await call("PUT", `/api/admin/jobs/${jobId}`, { ...a, body: { ...full, application_url: "javascript:alert(1)" } })).status, 400);
    const published = await call("PUT", `/api/admin/jobs/${jobId}`, { ...a, body: { ...full, status: "PUBLISHED" } });
    assert.equal(published.status, 200, JSON.stringify(published.data));

    const edit = (await call("GET", `/api/admin/jobs/${jobId}`, a)).data.job;
    for (const key of ["category_id", "employment_type", "work_mode", "experience", "location", "salary_min", "deadline", "education", "source_name"]) {
      assert.equal(edit[key], full[key], key);
    }
    assert.equal(edit.skills.length, 2);

    for (const id of [main.data.category.id, sub.data.category.id]) {
      const list = await call("GET", `/api/jobs?category=${id}`, u);
      assert.deepEqual(list.data.jobs.map((j) => j.id), [jobId], "found by category and by subcategory");
    }
    assert.equal((await call("GET", `/api/jobs/${jobId}`, u)).data.job.category, `${prefix} Marine`);

    // ---- interests lift matching fields ----
    assert.equal((await call("PUT", "/api/interest-categories", { ...u, body: { category_ids: [999999] } })).status, 400);
    assert.equal((await call("PUT", "/api/interest-categories", { ...u, body: { category_ids: [main.data.category.id] } })).status, 200);
    assert.equal((await call("GET", "/api/interest-categories", u)).data.interests[0].id, main.data.category.id);
    assert.equal((await call("GET", "/api/jobs?sort=match", u)).data.jobs[0].id, jobId);

    // ---- hide / delete ----
    assert.equal((await call("DELETE", `/api/admin/categories/${sub.data.category.id}`, a)).status, 409);
    assert.equal((await call("PUT", `/api/admin/categories/${sub.data.category.id}`, { ...a, body: { is_active: false } })).status, 200);
    const hidden = (await call("GET", "/api/categories", u)).data.categories.find((c) => c.id === main.data.category.id);
    assert.equal(hidden.children.length, 0);

    // ---- careers carry a category ----
    const career = await call("POST", "/api/admin/learning/careers", { ...a, body: { title: `${prefix} Captain`, category_id: main.data.category.id } });
    assert.equal(career.status, 201, JSON.stringify(career.data));
    made.careers.push(career.data.career.id);
    const careers = (await call("GET", "/api/learning/careers", u)).data.careers;
    assert.equal(careers.find((c) => c.id === career.data.career.id).category, `${prefix} Marine`);

    // ---- suggestions ----
    const suggest = await call("POST", "/api/admin/jobs/ai-suggest", { ...a, body: { description:
      "We need a Staff Nurse, full-time, on-site. BSc in Nursing required. Patient care, first aid and infection control. 2 years experience." } });
    assert.equal(suggest.status, 200, JSON.stringify(suggest.data));
    assert.equal(suggest.data.suggestions.employment_type, "Full-time");
    assert.equal(suggest.data.suggestions.experience, "1-2");
    assert.ok(suggest.data.suggestions.skills.some((s) => s.name === "Patient Care"));
    assert.ok(suggest.data.suggestions.category_id);

    // ---- statistics and lists ----
    const stats = await call("GET", "/api/admin/stats", a);
    assert.equal(stats.status, 200, JSON.stringify(stats.data));
    assert.ok(stats.data.expiring_jobs.length > 0);
    assert.equal(stats.data.new_users.length, 7);
    const jobList = await call("GET", `/api/admin/jobs?q=${prefix}&status=PUBLISHED`, a);
    assert.equal(jobList.data.total, 1);

    // ---- suspend and restore ----
    const users = await call("GET", `/api/admin/users?q=${prefix}-nurse`, a);
    assert.equal(users.data.total, 1);
    assert.equal(users.data.users[0].password_hash, undefined);
    assert.equal((await call("PUT", `/api/admin/users/${admin.id}/status`, { ...a, body: { account_status: "SUSPENDED" } })).status, 403);
    assert.equal((await call("PUT", `/api/admin/users/${nurse.id}/status`, { ...a, body: { account_status: "SUSPENDED" } })).status, 200);
    assert.equal((await call("GET", "/api/jobs", u)).status, 401, "a suspended user is signed out");
    assert.equal((await call("PUT", `/api/admin/users/${nurse.id}/status`, { ...a, body: { account_status: "ACTIVE" } })).data.account_status, "ACTIVE");

    // ---- soft delete ----
    assert.equal((await call("DELETE", `/api/admin/jobs/${jobId}`, a)).status, 200);
    assert.equal((await call("GET", `/api/admin/jobs/${jobId}`, a)).status, 404);
  } finally {
    // Removes only what this test created.
    for (const id of made.careers) await db.execute("DELETE FROM careers WHERE id = ?", [id]);
    for (const id of made.jobs) await db.execute("DELETE FROM jobs WHERE id = ?", [id]);
    await db.execute("DELETE FROM skills WHERE name = ?", [`${prefix} Navigation`]);
    await db.execute("DELETE FROM job_sources WHERE source_name = ?", [`${prefix} board`]);
    for (const id of userIds) {
      await db.execute("DELETE FROM admin_activity_logs WHERE admin_user_id = ?", [id]);
    }
    for (const id of userIds.reverse()) await db.execute("DELETE FROM users WHERE id = ?", [id]);
    for (const id of made.categories) await db.execute("DELETE FROM job_categories WHERE id = ?", [id]);
    await new Promise((r) => server.close(r));
    await db.end();
  }
});
