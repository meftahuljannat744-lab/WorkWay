// Application tracker endpoints (Figma screens 11 and 12).
//   GET    /api/applications          ?status=&page=   (with status counts)
//   GET    /api/applications/:id
//   GET    /api/applications/:id/history
//   POST   /api/applications
//   PUT    /api/applications/:id
//   DELETE /api/applications/:id

const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { toPositiveInt } = require("../utils/validation");
const service = require("../services/applicationService");

const router = express.Router();
router.use(authMiddleware);

function handleError(res, error, fallback) {
  if (error instanceof service.ApplicationError) {
    return res.status(error.status).json({ success: false, message: error.message, errors: error.errors });
  }
  console.error(`${fallback}:`, error.message);
  return res.status(500).json({ success: false, message: fallback });
}

function idOr400(req, res) {
  const id = toPositiveInt(req.params.id);
  if (!id) res.status(400).json({ success: false, message: "Invalid application ID." });
  return id;
}

router.get("/", async (req, res) => {
  try {
    return res.json({ success: true, ...(await service.listApplications(req.user.id, req.query)) });
  } catch (error) {
    return handleError(res, error, "Unable to load your applications.");
  }
});

router.get("/:id", async (req, res) => {
  const id = idOr400(req, res);
  if (!id) return undefined;
  try {
    const application = await service.getApplication(req.user.id, id);
    if (!application) return res.status(404).json({ success: false, message: "Application not found." });
    const history = await service.getHistory(req.user.id, id);
    return res.json({ success: true, application, history });
  } catch (error) {
    return handleError(res, error, "Unable to load this application.");
  }
});

router.get("/:id/history", async (req, res) => {
  const id = idOr400(req, res);
  if (!id) return undefined;
  try {
    const history = await service.getHistory(req.user.id, id);
    if (!history) return res.status(404).json({ success: false, message: "Application not found." });
    return res.json({ success: true, history });
  } catch (error) {
    return handleError(res, error, "Unable to load the history.");
  }
});

router.post("/", async (req, res) => {
  try {
    const application = await service.createApplication(req.user.id, req.body);
    return res.status(201).json({ success: true, message: "Application added.", application });
  } catch (error) {
    return handleError(res, error, "Unable to add this application.");
  }
});

router.put("/:id", async (req, res) => {
  const id = idOr400(req, res);
  if (!id) return undefined;
  try {
    const application = await service.updateApplication(req.user.id, id, req.body);
    const history = await service.getHistory(req.user.id, id);
    return res.json({ success: true, message: "Application updated.", application, history });
  } catch (error) {
    return handleError(res, error, "Unable to update this application.");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idOr400(req, res);
  if (!id) return undefined;
  try {
    const removed = await service.deleteApplication(req.user.id, id);
    if (!removed) return res.status(404).json({ success: false, message: "Application not found." });
    return res.json({ success: true, message: "Application deleted." });
  } catch (error) {
    return handleError(res, error, "Unable to delete this application.");
  }
});

module.exports = router;
