// Learning Roadmap API for job seekers. Mounted at /api/learning.
// Figma: 14 Choose Career, 15 Learning Roadmap, 16 Unit Quiz.

const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const { toPositiveInt } = require("../utils/validation");
const roadmapService = require("../services/roadmapService");

const router = express.Router();
router.use(authMiddleware);

const fail = (res, outcome) =>
  res.status(outcome.status || 400).json({ success: false, message: outcome.error });

const serverError = (res, message, error, label) => {
  console.error(`${label}:`, error.message);
  return res.status(500).json({ success: false, message });
};

// GET /api/learning/careers?q=  -> role cards on "Choose your target career"
router.get("/careers", async (req, res) => {
  try {
    const search = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    const careers = await roadmapService.listCareers(req.user.id, search);
    return res.json({ success: true, careers });
  } catch (error) {
    return serverError(res, "Unable to load careers.", error, "Learning careers error");
  }
});

// GET /api/learning/careers/:careerId/preview
// "<Career> - what you'll need": skills you have, skills to learn, skill coverage.
router.get("/careers/:careerId/preview", async (req, res) => {
  try {
    const careerId = toPositiveInt(req.params.careerId);
    if (!careerId) return res.status(400).json({ success: false, message: "Invalid career ID." });

    const preview = await roadmapService.getCareerPreview(req.user.id, careerId);
    if (!preview) return res.status(404).json({ success: false, message: "Career not found." });

    return res.json({ success: true, ...preview });
  } catch (error) {
    return serverError(res, "Unable to load career details.", error, "Career preview error");
  }
});

// GET /api/learning/roadmap -> the current roadmap (or null + the profile's career goal)
router.get("/roadmap", async (req, res) => {
  try {
    const view = await roadmapService.getRoadmap(req.user.id);
    if (view) return res.json({ success: true, ...view });

    const [[goal]] = await db.execute(
      "SELECT career_id FROM user_career_goals WHERE user_id = ? LIMIT 1",
      [req.user.id]
    );
    return res.json({
      success: true,
      roadmap: null,
      suggested_career_id: goal ? Number(goal.career_id) : null
    });
  } catch (error) {
    return serverError(res, "Unable to load your roadmap.", error, "Get roadmap error");
  }
});

// POST /api/learning/roadmap { career_id }  ("Generate my roadmap" / "Change career")
router.post("/roadmap", async (req, res) => {
  try {
    const careerId = toPositiveInt(req.body && req.body.career_id);
    if (!careerId) return res.status(400).json({ success: false, message: "A valid career_id is required." });

    const outcome = await roadmapService.generateRoadmap(req.user.id, careerId);
    if (outcome.error) return fail(res, outcome);

    return res.status(201).json({ success: true, message: "Roadmap created.", ...outcome.view });
  } catch (error) {
    return serverError(res, "Unable to create your roadmap.", error, "Generate roadmap error");
  }
});

// PUT /api/learning/resources/:resourceId/done     -> tick a resource
// DELETE /api/learning/resources/:resourceId/done  -> untick it
async function markResource(req, res, done) {
  try {
    const resourceId = toPositiveInt(req.params.resourceId);
    if (!resourceId) return res.status(400).json({ success: false, message: "Invalid resource ID." });

    const outcome = await roadmapService.setResourceDone(req.user.id, resourceId, done);
    if (outcome.error) return fail(res, outcome);

    return res.json({ success: true, ...outcome });
  } catch (error) {
    return serverError(res, "Unable to save your progress.", error, "Resource progress error");
  }
}

router.put("/resources/:resourceId/done", (req, res) => markResource(req, res, true));
router.delete("/resources/:resourceId/done", (req, res) => markResource(req, res, false));

// GET /api/learning/units/:unitId/quiz -> questions and options (no answers)
router.get("/units/:unitId/quiz", async (req, res) => {
  try {
    const unitId = toPositiveInt(req.params.unitId);
    if (!unitId) return res.status(400).json({ success: false, message: "Invalid unit ID." });

    const outcome = await roadmapService.getQuizForUser(req.user.id, unitId);
    if (outcome.error) return fail(res, outcome);

    return res.json({ success: true, ...outcome });
  } catch (error) {
    return serverError(res, "Unable to load the quiz.", error, "Get quiz error");
  }
});

// POST /api/learning/units/:unitId/quiz/submit
// { answers: [{ question_id, option_id }] }  (option_ids: [...] for multiple-choice questions)
router.post("/units/:unitId/quiz/submit", async (req, res) => {
  try {
    const unitId = toPositiveInt(req.params.unitId);
    if (!unitId) return res.status(400).json({ success: false, message: "Invalid unit ID." });

    const outcome = await roadmapService.submitQuiz(req.user.id, unitId, req.body && req.body.answers);
    if (outcome.error) return fail(res, outcome);

    return res.json({ success: true, ...outcome });
  } catch (error) {
    return serverError(res, "Unable to submit the quiz.", error, "Submit quiz error");
  }
});

module.exports = router;
