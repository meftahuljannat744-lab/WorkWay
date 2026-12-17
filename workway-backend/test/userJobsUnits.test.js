// Unit tests for the pure logic behind Find Jobs and the application tracker. No database is needed.

const test = require("node:test");
const assert = require("node:assert/strict");

const { computeMatch, matchLabel, buildFilters, splitLines, safeUrl, matchJoin } = require("../services/jobService");
const { validateApplicationInput, STATUSES } = require("../services/applicationService");

const skill = (id, importance) => ({ skill_id: id, importance });

test("match percentage weights required 1, preferred 0.5 and ignores optional", () => {
  const skills = [skill(1, "REQUIRED"), skill(2, "REQUIRED"), skill(3, "PREFERRED"), skill(4, "OPTIONAL")];
  assert.equal(computeMatch(skills, new Set([1, 2])).match_percentage, 80);
  assert.equal(computeMatch(skills, new Set([1])).match_percentage, 40);
  assert.equal(computeMatch(skills, new Set([3])).match_percentage, 20);
  assert.equal(computeMatch(skills, new Set([4])).match_percentage, 0, "an optional skill adds nothing");
  assert.equal(computeMatch(skills, new Set([1, 2, 3])).match_percentage, 100);
  assert.equal(computeMatch(skills, new Set()).match_percentage, 0);
});

test("a job without scored skills has no match percentage", () => {
  assert.equal(computeMatch([], new Set([1])).match_percentage, null);
  assert.equal(computeMatch([skill(9, "OPTIONAL")], new Set([9])).match_percentage, null);
});

test("matching and missing lists and required counts", () => {
  const m = computeMatch([skill(1, "REQUIRED"), skill(2, "REQUIRED"), skill(3, "PREFERRED")], new Set([1, 3]));
  assert.deepEqual(m.matching.map((s) => s.skill_id), [1, 3]);
  assert.deepEqual(m.missing.map((s) => s.skill_id), [2]);
  assert.equal(m.required_total, 2);
  assert.equal(m.required_found, 1);
});

test("match labels", () => {
  assert.equal(matchLabel(100), "Strong match");
  assert.equal(matchLabel(75), "Strong match");
  assert.equal(matchLabel(74), "Good match");
  assert.equal(matchLabel(50), "Good match");
  assert.equal(matchLabel(49), "Partial match");
  assert.equal(matchLabel(null), null);
});

test("match join always has matching placeholders, even for a user with no skills", () => {
  for (const ids of [[], [5], [5, 6, 7]]) {
    const join = matchJoin(ids);
    assert.equal((join.sql.match(/\?/g) || []).length, join.params.length);
  }
});

test("filters only ever use placeholders for user input", () => {
  const evil = "x'; DROP TABLE jobs; --";
  const { where, params } = buildFilters({ q: evil, location: evil, type: evil, mode: "remote", salary_min: "1000", category: "3" });
  const sql = where.join(" ");
  assert.ok(!sql.includes("DROP TABLE"));
  assert.equal((sql.match(/\?/g) || []).length, params.length);
  assert.ok(params.some((p) => String(p).includes("DROP TABLE")), "the text is passed as a parameter");
});

test("filters ignore bad values", () => {
  const { where, params } = buildFilters({ salary_min: "abc", salary_max: "-4", experience: "10", deadline: "never", mode: "moon", category: "x" });
  assert.equal(where.length, 2, "only the always-on visibility rules remain");
  assert.deepEqual(params, []);
});

test("LIKE wildcards in the search text are escaped", () => {
  const { params } = buildFilters({ q: "100%_" });
  assert.equal(params[0], "%100\\%\\_%");
});

test("description lines and links", () => {
  assert.deepEqual(splitLines("- One\n* Two\n\n• Three\r\nFour"), ["One", "Two", "Three", "Four"]);
  assert.deepEqual(splitLines(null), []);
  assert.equal(safeUrl("https://example.com/a?b=1"), "https://example.com/a?b=1");
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("not a url"), null);
});

test("application input: a valid manual entry", () => {
  const { errors, values } = validateApplicationInput({
    job_title: "  Dev ", company_name: "Acme", applied_via: "Email", applied_at: "2026-11-02",
    status: "INTERVIEW", interview_date: "2030-01-05", interview_time: "09:30", notes: " hi "
  }, { today: "2026-12-17" });
  assert.deepEqual(errors, []);
  assert.equal(values.job_title, "Dev");
  assert.equal(values.notes, "hi");
});

test("application input: required fields and formats", () => {
  const check = (body, partial = false) => validateApplicationInput(body, { partial, today: "2026-12-17" }).errors;
  assert.ok(check({}).length >= 1);
  assert.deepEqual(check({ job_id: 4 }), [], "a WorkWay job supplies title and company");
  assert.ok(check({ job_id: "x" }).length);
  assert.ok(check({ job_title: "a", company_name: "b", status: "SAVED" }).length, "SAVED is not a tracker status");
  assert.ok(check({ job_title: "a", company_name: "b", applied_at: "2026-12-18" }).length, "no future dates");
  assert.deepEqual(check({ job_title: "a", company_name: "b", applied_at: "2026-12-17" }), []);
  assert.ok(check({ job_title: "a", company_name: "b", applied_at: "2026-02-30" }).length, "impossible date");
  assert.ok(check({ job_title: "a", company_name: "b", application_url: "ftp://x" }).length);
  assert.ok(check({ job_title: "a", company_name: "b", interview_date: "2030-01-05" }).length, "time required");
  assert.deepEqual(check({ job_title: "a", company_name: "b", interview_date: "2030-01-05", interview_undecided: true }), [], "or tick not decided");
  assert.ok(check({ job_title: "a", company_name: "b", interview_date: "2030-01-05", interview_time: "9:30" }).length, "HH:MM only");
  assert.deepEqual(check({ notes: "only notes" }, true), [], "partial updates check only what is sent");
  assert.ok(check({ company_name: "  " }, true).length);
});

test("tracker statuses match the database enum used by the dashboard", () => {
  assert.deepEqual(STATUSES, ["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "OFFERED", "REJECTED", "WITHDRAWN"]);
});
