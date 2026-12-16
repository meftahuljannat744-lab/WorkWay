// Unit tests for the pure logic behind the CV Assistant and Learning Roadmap.
// No database is needed.

const test = require("node:test");
const assert = require("node:assert/strict");

const { computeUnitStates, gradeQuestion } = require("../services/roadmapService");
const { validateGeneralAi, splitSections, ruleBasedGeneral } = require("../services/cvAnalysisService");
const { detectSkills } = require("../services/skillMatcher");
const { validateFields } = require("../utils/validation");
const { sniffFileType } = require("../utils/fileStorage");
const aiClient = require("../services/aiClient");

const unit = (id, skillId, resourceIds, quizId) => ({
  id,
  skill_id: skillId,
  title: `Unit ${id}`,
  resources: resourceIds.map((rid) => ({ id: rid })),
  quiz: quizId ? { id: quizId } : null
});

test("roadmap skips known skills and unlocks units one at a time", () => {
  const units = [unit(1, 10, [1], 101), unit(2, 20, [2, 3], 102), unit(3, 30, [4], 103), unit(4, 40, [5], 104)];
  const facts = { done: new Set([2]), attempts: new Map([[102, { attempts: 1, best_percentage: 50, passed: false }]]) };

  const { units: states, currentUnitId } = computeUnitStates(units, new Set([10]), facts);
  assert.deepEqual(states.map((u) => [u.label, u.status]), [
    ["Skipped", "SKIPPED"],
    ["Unit 1", "IN_PROGRESS"],
    ["Unit 2", "LOCKED"],
    ["Unit 3", "LOCKED"]
  ]);
  assert.equal(currentUnitId, 2);

  facts.attempts.set(102, { attempts: 2, best_percentage: 90, passed: true });
  const after = computeUnitStates(units, new Set([10]), facts).units;
  assert.deepEqual(after.map((u) => u.status), ["SKIPPED", "PASSED", "AVAILABLE", "LOCKED"]);
});

test("a unit without a quiz is passed when all its resources are done", () => {
  const units = [unit(1, 10, [1, 2], null), unit(2, 20, [3], 102)];
  const facts = { done: new Set([1, 2]), attempts: new Map() };
  assert.deepEqual(computeUnitStates(units, new Set(), facts).units.map((u) => u.status), ["PASSED", "AVAILABLE"]);
});

test("quiz grading needs the exact set of correct options", () => {
  const single = { question_type: "SINGLE_CHOICE", options: [{ id: 1, is_correct: false }, { id: 2, is_correct: true }] };
  assert.equal(gradeQuestion(single, [2]), true);
  assert.equal(gradeQuestion(single, [1]), false);
  const multi = { question_type: "MULTIPLE_CHOICE", options: [{ id: 1, is_correct: true }, { id: 2, is_correct: true }, { id: 3, is_correct: false }] };
  assert.equal(gradeQuestion(multi, [2, 1]), true);
  assert.equal(gradeQuestion(multi, [1]), false);
  assert.equal(gradeQuestion(multi, [1, 2, 3]), false);
});

test("skill detection handles symbols, combined names and aliases", () => {
  const catalog = [
    { id: 1, name: "HTML & CSS" }, { id: 2, name: "JavaScript" }, { id: 3, name: "C++" },
    { id: 4, name: "Node.js" }, { id: 5, name: "Java" }, { id: 6, name: "REST APIs" }
  ];
  const found = detectSkills("Skills: HTML5, CSS, JavaScript, C++ and NodeJS. Built a RESTful API.", catalog).map((s) => s.name);
  assert.deepEqual(found.sort(), ["C++", "HTML & CSS", "JavaScript", "Node.js", "REST APIs"]);
  assert.equal(found.includes("Java"), false, "Java is not matched inside JavaScript");
});

test("rule-based CV feedback finds missing sections and weak wording", () => {
  const text = [
    "Rina Akter", "rina@example.com", "Education", "BSc in CSE, Example University",
    "Skills", "HTML, CSS, JavaScript", "Projects", "Expense Tracker", "Made an expense tracker app."
  ].join("\n");
  const sections = splitSections(text);
  assert.ok(sections.skills.includes("HTML, CSS, JavaScript"));

  const data = { profile: {}, educations: [], experiences: [], projects: [], skills: [], careerGoal: null };
  const result = ruleBasedGeneral({ data, source: "CV", text }, [{ id: 2, name: "JavaScript" }]);
  assert.ok(result.missing_information.includes("No professional summary at the top"));
  assert.ok(result.missing_information.includes("Project links (GitHub / live demo) missing"));
  assert.equal(result.missing_information.includes("Contact email not found"), false);
  assert.equal(result.better_wording[0].before, "Made an expense tracker app.");
  assert.match(result.better_wording[0].after, /^Built an expense tracker app/);
});

test("AI feedback is rejected when it invents CV text or has the wrong shape", () => {
  const cvText = "Made an expense tracker app.\nWorked on the login page.";
  const good = {
    missing_information: ["No summary"],
    weak_sections: [{ section: "Projects", reason: "No results" }],
    better_wording: [
      { before: "Made an expense tracker app.", after: "Built an expense tracker in React." },
      { before: "Led a team of 20 engineers", after: "Invented" }
    ],
    suggested_summary: "CSE student who builds React apps.",
    skills_to_add: ["TypeScript"]
  };
  const validated = validateGeneralAi(good, cvText);
  assert.equal(validated.better_wording.length, 1, "invented 'before' text is dropped");
  assert.equal(validateGeneralAi({ ...good, suggested_summary: 42 }, cvText), null);
  assert.equal(validateGeneralAi("not json", cvText), null);
});

test("AI client sends a JSON request and parses fenced JSON", async () => {
  const originalFetch = global.fetch;
  process.env.AI_API_KEY = "test-key";
  process.env.AI_BASE_URL = "https://ai.example.test/v1/";
  let captured;
  global.fetch = async (url, options) => {
    captured = { url, options };
    return { ok: true, json: async () => ({ choices: [{ message: { content: "```json\n{\"ok\": true}\n```" } }] }) };
  };
  try {
    assert.deepEqual(await aiClient.requestJson({ system: "s", user: "u" }), { ok: true });
    assert.equal(captured.url, "https://ai.example.test/v1/chat/completions");
    assert.equal(captured.options.headers.authorization, "Bearer test-key");
    assert.equal(JSON.parse(captured.options.body).response_format.type, "json_object");
  } finally {
    global.fetch = originalFetch;
    delete process.env.AI_API_KEY;
    delete process.env.AI_BASE_URL;
  }
  assert.equal(aiClient.redactPersonalData("Mail rina@example.com or call 01712-345678"), "Mail [email] or call [phone]");
});

test("field validation normalises values and rejects bad input", () => {
  const spec = {
    name: { type: "string", max: 5, required: true },
    when: { type: "date" },
    current: { type: "bool" },
    level: { type: "enum", values: ["A", "B"] },
    link: { type: "url" }
  };
  assert.deepEqual(validateFields({ name: " Rina ", current: "true", level: "a" }, spec), {
    errors: [],
    values: { name: "Rina", current: 1, level: "A" }
  });
  const bad = validateFields({ name: "toolong", when: "2025-02-30", link: "javascript:alert(1)" }, spec);
  assert.equal(bad.errors.length, 3);
  assert.deepEqual(validateFields({}, spec).errors, ["name is required."]);
  assert.deepEqual(validateFields({}, spec, { partial: true }).errors, []);
});

test("uploads are recognised by their content", () => {
  assert.equal(sniffFileType(Buffer.from("%PDF-1.7\n...")).ext, "pdf");
  assert.equal(sniffFileType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])).ext, "jpg");
  assert.equal(sniffFileType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])).ext, "png");
  assert.equal(sniffFileType(Buffer.from("<svg onload=alert(1)>")), null);
});
