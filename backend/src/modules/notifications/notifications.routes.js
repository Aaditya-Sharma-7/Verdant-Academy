const express = require("express");
const notificationsController = require("./notifications.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");

const router = express.Router();

router.use(authenticate);

router.get("/", notificationsController.getMyNotifications);
router.patch("/read-all", notificationsController.markAllRead);
router.patch("/:id/read", notificationsController.markRead);
router.delete("/:id", notificationsController.deleteNotification);

module.exports = router;

