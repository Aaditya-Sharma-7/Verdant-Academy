const express = require("express");
const supportController = require("./support.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

router.use(authenticate);

// User ticket actions
router.post("/tickets", supportController.createTicket);
router.get("/tickets/my-tickets", supportController.getMyTickets);
router.get("/tickets/:id", supportController.getTicketById);
router.post("/tickets/:id/messages", supportController.addTicketMessage);

// Admin management
router.patch(
  "/tickets/:id/status",
  authorize(USER_ROLES.ADMIN),
  supportController.updateTicketStatus
);

router.get(
  "/tickets",
  authorize(USER_ROLES.ADMIN),
  supportController.listAllTickets
);

module.exports = router;

