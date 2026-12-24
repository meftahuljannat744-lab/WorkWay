// Job seeker job endpoints: Find Jobs, Job Details, Saved Jobs (Figma screens 08, 09, 10).
//   GET    /api/jobs                filters, sort, page
//   GET    /api/jobs/filters        options for the filter dropdowns
//   GET    /api/jobs/:id            details + your match
//   GET    /api/saved-jobs          ?filter=all|soon|expired&page=
//   POST   /api/saved-jobs          { job_id }
//   DELETE /api/saved-jobs/:jobId

const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { toPositiveInt } = require("../utils/validation");
const {
  listJobs, jobFilters, getJobDetails, listSavedJobs, saveJob, unsaveJob
} = require("../services/jobService");

const { rateLimit } = require("express-rate-limit");
const { recommendJobs } = require("../services/recommendationService");

// AI requests cost money, so each address gets a few per quarter hour.
const recommendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again in a few minutes." }
});

const jobsRouter = express.Router();
const savedRouter = express.Router();

jobsRouter.use(authMiddleware);
savedRouter.use(authMiddleware);

jobsRouter.get("/", async (req, res) => {
  try {
    const result = await listJobs(req.user.id, req.query);
    return res.json({ success: true, ...result });
  } catch (error) {
    console.error("List jobs error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load jobs." });
  }
});

jobsRouter.get("/filters", async (req, res) => {
  try {
    return res.json({ success: true, ...(await jobFilters()) });
  } catch (error) {
    console.error("Job filters error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load job filters." });
  }
});

jobsRouter.post("/recommendations", recommendLimiter, async (req, res) => {
  try {
    return res.json({ success: true, ...(await recommendJobs(req.user.id)) });
  } catch (error) {
    console.error("Job recommendations error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to recommend jobs right now." });
  }
});

jobsRouter.get("/:id", async (req, res) => {
  try {
    const jobId = toPositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({ success: false, message: "Invalid job ID." });
    }
    const details = await getJobDetails(req.user.id, jobId);
    if (!details) {
      return res.status(404).json({ success: false, message: "This job is not available." });
    }
    return res.json({ success: true, ...details });
  } catch (error) {
    console.error("Job details error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load this job." });
  }
});

savedRouter.get("/", async (req, res) => {
  try {
    const result = await listSavedJobs(req.user.id, req.query);
    return res.json({ success: true, ...result });
  } catch (error) {
    console.error("List saved jobs error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load your saved jobs." });
  }
});

savedRouter.post("/", async (req, res) => {
  try {
    const jobId = toPositiveInt(req.body && req.body.job_id);
    if (!jobId) {
      return res.status(400).json({ success: false, message: "A valid job_id is required." });
    }
    const outcome = await saveJob(req.user.id, jobId);
    if (!outcome) {
      return res.status(404).json({ success: false, message: "This job is not available." });
    }
    return res.status(outcome === "saved" ? 201 : 200).json({
      success: true,
      saved: true,
      message: outcome === "saved" ? "Job saved." : "This job is already in your saved jobs."
    });
  } catch (error) {
    console.error("Save job error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to save this job." });
  }
});

savedRouter.delete("/:jobId", async (req, res) => {
  try {
    const jobId = toPositiveInt(req.params.jobId);
    if (!jobId) {
      return res.status(400).json({ success: false, message: "Invalid job ID." });
    }
    const removed = await unsaveJob(req.user.id, jobId);
    if (!removed) {
      return res.status(404).json({ success: false, message: "This job is not in your saved jobs." });
    }
    return res.json({ success: true, saved: false, message: "Removed from saved jobs." });
  } catch (error) {
    console.error("Remove saved job error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to remove this job." });
  }
});

module.exports = { jobsRouter, savedRouter };
