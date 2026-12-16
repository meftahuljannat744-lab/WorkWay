// CV Assistant API (Figma screen 13). Mounted at /api/cv-assistant.
// Uploading, viewing and replacing the CV file itself is handled by
// /api/profile/cv (shared with the "Set Up Your Profile" screen).

const express = require("express");
const { rateLimit } = require("express-rate-limit");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const { toPositiveInt } = require("../utils/validation");
const {
  getCurrentCv,
  runGeneralAnalysis,
  getLatestAnalysis,
  compareWithJob,
  getSavedComparison
} = require("../services/cvAnalysisService");

const router = express.Router();
router.use(authMiddleware);

// Analysis can call a paid AI API, so limit it per user.
const analysisLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `user-${req.user.id}`,
  message: { success: false, message: "Too many CV checks. Please try again in a few minutes." }
});

const cvSummary = (cv) => cv
  ? {
    document_id: Number(cv.document_id),
    cv_version_id: cv.cv_version_id ? Number(cv.cv_version_id) : null,
    file_name: cv.original_filename,
    file_size: Number(cv.file_size),
    uploaded_at: cv.uploaded_at
  }
  : null;

// GET /api/cv-assistant
// CV file bar + latest general feedback ("Last checked ...").
router.get("/", async (req, res) => {
  try {
    const cv = await getCurrentCv(req.user.id);
    const analysis = await getLatestAnalysis(req.user.id);

    // Outdated when the CV was replaced (or first uploaded) after the last check.
    const isOutdated = Boolean(
      analysis && (
        (cv && analysis.cv_version_id !== Number(cv.cv_version_id)) ||
        (!cv && analysis.source === "CV")
      )
    );

    return res.json({
      success: true,
      cv: cvSummary(cv),
      source: cv ? "CV" : "PROFILE",
      analysis,
      is_outdated: isOutdated
    });
  } catch (error) {
    console.error("CV assistant overview error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load CV Assistant." });
  }
});

// POST /api/cv-assistant/analyze  ("Check again")
router.post("/analyze", analysisLimiter, async (req, res) => {
  try {
    const analysis = await runGeneralAnalysis(req.user.id);
    return res.json({ success: true, analysis });
  } catch (error) {
    console.error("CV analysis error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to check your CV right now." });
  }
});

// GET /api/cv-assistant/jobs?q=frontend  -> options for the "Job" dropdown
router.get("/jobs", async (req, res) => {
  try {
    const search = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    const like = `%${search.replace(/[%_\\]/g, "\\$&")}%`;

    const [rows] = await db.execute(
      `SELECT id, job_title, company_name, deadline_at
       FROM jobs
       WHERE job_status = 'PUBLISHED' AND deleted_at IS NULL
         AND (deadline_at IS NULL OR deadline_at >= NOW())
         ${search ? "AND (job_title LIKE ? OR company_name LIKE ?)" : ""}
       ORDER BY published_at DESC, id DESC
       LIMIT 50`,
      search ? [like, like] : []
    );

    return res.json({ success: true, jobs: rows });
  } catch (error) {
    console.error("CV assistant jobs error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load jobs." });
  }
});

// POST /api/cv-assistant/compare { job_id }
router.post("/compare", analysisLimiter, async (req, res) => {
  try {
    const jobId = toPositiveInt(req.body && req.body.job_id);
    if (!jobId) {
      return res.status(400).json({ success: false, message: "A valid job_id is required." });
    }

    const comparison = await compareWithJob(req.user.id, jobId);
    if (!comparison) {
      return res.status(404).json({ success: false, message: "Job not found or no longer open." });
    }

    return res.json({ success: true, comparison });
  } catch (error) {
    console.error("CV job comparison error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to compare your CV with this job." });
  }
});

// GET /api/cv-assistant/compare/:jobId  -> last saved comparison (or null)
router.get("/compare/:jobId", async (req, res) => {
  try {
    const jobId = toPositiveInt(req.params.jobId);
    if (!jobId) {
      return res.status(400).json({ success: false, message: "Invalid job ID." });
    }

    const comparison = await getSavedComparison(req.user.id, jobId);
    return res.json({ success: true, comparison });
  } catch (error) {
    console.error("Get CV job comparison error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load the comparison." });
  }
});

module.exports = router;
