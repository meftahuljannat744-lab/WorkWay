// Notification endpoints (Figma screen 17).
//   GET    /api/notifications               ?filter=all|unread|jobs|deadlines|interviews|account&page=
//   GET    /api/notifications/unread-count
//   PUT    /api/notifications/read-all
//   PUT    /api/notifications/:id/read
//   DELETE /api/notifications/:id
//   GET    /api/notification-preferences
//   PUT    /api/notification-preferences    { job_alerts?, deadline_reminders?, interview_reminders?, security_alerts? }

const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { toPositiveInt } = require("../utils/validation");
const service = require("../services/notificationService");

const router = express.Router();
const preferencesRouter = express.Router();
router.use(authMiddleware);
preferencesRouter.use(authMiddleware);

const fail = (res, error, message) => {
  console.error(`${message}:`, error.message);
  return res.status(500).json({ success: false, message });
};

// The badge polls this; syncing is cheap but is limited to once a minute per user.
const lastBadgeSync = new Map();
const BADGE_SYNC_MS = 60 * 1000;

router.get("/", async (req, res) => {
  try {
    lastBadgeSync.set(req.user.id, Date.now());
    return res.json({ success: true, ...(await service.listNotifications(req.user.id, req.query)) });
  } catch (error) {
    return fail(res, error, "Unable to load your notifications.");
  }
});

router.get("/unread-count", async (req, res) => {
  try {
    const last = lastBadgeSync.get(req.user.id) || 0;
    if (Date.now() - last > BADGE_SYNC_MS) {
      lastBadgeSync.set(req.user.id, Date.now());
      await service.syncNotifications(req.user.id);
    }
    return res.json({ success: true, unread: await service.unreadCount(req.user.id) });
  } catch (error) {
    return fail(res, error, "Unable to load the unread count.");
  }
});

router.put("/read-all", async (req, res) => {
  try {
    const updated = await service.markAllRead(req.user.id);
    return res.json({ success: true, updated, message: "All notifications marked as read." });
  } catch (error) {
    return fail(res, error, "Unable to mark notifications as read.");
  }
});

router.put("/:id/read", async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid notification ID." });
    if (!(await service.markRead(req.user.id, id))) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }
    return res.json({ success: true });
  } catch (error) {
    return fail(res, error, "Unable to mark this notification as read.");
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid notification ID." });
    if (!(await service.deleteNotification(req.user.id, id))) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }
    return res.json({ success: true, message: "Notification deleted." });
  } catch (error) {
    return fail(res, error, "Unable to delete this notification.");
  }
});

preferencesRouter.get("/", async (req, res) => {
  try {
    return res.json({ success: true, preferences: await service.preferencesFor(req.user.id) });
  } catch (error) {
    return fail(res, error, "Unable to load your notification settings.");
  }
});

preferencesRouter.put("/", async (req, res) => {
  try {
    const result = await service.updatePreferences(req.user.id, req.body);
    if (result.error) return res.status(400).json({ success: false, message: result.error });
    return res.json({ success: true, preferences: result.preferences });
  } catch (error) {
    return fail(res, error, "Unable to save your notification settings.");
  }
});

module.exports = { notificationsRouter: router, preferencesRouter };
