// Checks on what the AI returns for "Compare with a job" (no network, no database).
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateJobAi } = require("../services/cvAnalysisService");
const { aiProblemMessage } = require("../services/aiClient");

const skills = [{ skill_id: 1, name: "Patient Care" }, { skill_id: 2, name: "First Aid" }];
const cv = "Cared for patients on a busy ward. BSc in Nursing.";
const reply = {
  skills: [
    { name: "patient care", found: true, evidence: "Cared for patients" },
    { name: "First Aid", found: true, evidence: "Certified in first aid" },
    { name: "Invented skill", found: true, evidence: "busy ward" }
  ],
  other_requirements: [{ name: "Nursing degree", found: true, evidence: "BSc in Nursing" }, { name: "Licence", found: false }],
  recommended_changes: ["Add your licence number."],
  tailored_summary: "Nurse with ward experience."
};

test("job comparison keeps only job skills with real evidence", () => {
  const result = validateJobAi(reply, cv, skills, new Set());
  assert.deepEqual([...result.have], [1], "a quote that is not in the CV does not count");
  assert.deepEqual(result.other_matching, ["Nursing degree"]);
  assert.deepEqual(result.other_missing, ["Licence"]);
  assert.equal(validateJobAi({ ...reply, skills: [] }, cv, skills, new Set()), null);
  assert.equal(validateJobAi({ recommended_changes: [] }, cv, skills, new Set()), null);
});

test("AI problems are explained without technical detail", () => {
  assert.match(aiProblemMessage({ status: 401 }), /key was not accepted/);
  assert.match(aiProblemMessage({ status: 429 }), /usage limit or has no credit/);
  assert.match(aiProblemMessage({ name: "AbortError" }), /too long/);
});
