// AI job recommendations against a fake AI server and stubbed data (no database, no network).
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const jobs = [1, 2, 3].map((id) => ({ id, job_title: `Job ${id}`, company_name: "Co", match_percentage: 50, skills: [{ name: "Nursing", matched: true }] }));
const stub = (name, exports) => {
  const path = require.resolve(name);
  require.cache[path] = { id: path, filename: path, loaded: true, exports };
};
stub("../config/database", { execute: async () => [[{ name: "Nursing" }]], query: async () => [[]] });
stub("../services/jobService", { listJobs: async () => ({ jobs }) });
stub("../services/categoryService", { preferredCategoryIds: async () => [] });
const { recommendJobs } = require("../services/recommendationService");

test("AI recommendations: valid picks, invented jobs dropped, fallback on failure", async () => {
  let reply = { recommendations: [{ job_id: 3, reason: "Fits nursing." }, { job_id: 999, reason: "Invented." }, { job_id: 3, reason: "Twice." }] };
  let status = 200;
  let sent = "";
  const server = http.createServer((req, res) => {
    req.on("data", (chunk) => (sent += chunk));
    req.on("end", () => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) } }] }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.AI_API_KEY = "test-key";
  process.env.AI_BASE_URL = `http://127.0.0.1:${server.address().port}`;
  try {
    let result = await recommendJobs(1);
    assert.equal(result.engine, "AI");
    assert.deepEqual(result.recommendations.map((r) => r.id), [3]);
    assert.ok(sent.includes("Nursing"));

    reply = { recommendations: [{ job_id: 999, reason: "Invented." }] };
    assert.equal((await recommendJobs(1)).engine, "RULES");

    status = 500;
    result = await recommendJobs(1);
    assert.equal(result.engine, "RULES");
    assert.equal(result.recommendations.length, 3);

    delete process.env.AI_API_KEY;
    assert.equal((await recommendJobs(1)).engine, "RULES");
  } finally {
    delete process.env.AI_API_KEY;
    delete process.env.AI_BASE_URL;
    server.close();
  }
});
