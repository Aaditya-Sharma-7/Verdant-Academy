const supportService = require("./support.service");
const supportValidation = require("./support.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * User: Create support ticket
 * POST /api/v1/support/tickets
 */
const createTicket = asyncHandler(async (req, res) => {
  supportValidation.validateCreateTicket(req.body);
  const ticket = await supportService.createTicket(req.user._id, req.body, req.user);
  return ApiResponse.success(res, 201, "Support ticket created successfully", ticket);
});

/**
 * User: View own tickets
 * GET /api/v1/support/tickets/my-tickets
 */
const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await supportService.getMyTickets(req.user._id, req.user, { limit: req.query.limit });
  return ApiResponse.success(res, 200, "Support tickets retrieved successfully", tickets);
});

/**
 * User (owner) or Admin: Get ticket by ID
 * GET /api/v1/support/tickets/:id
 */
const getTicketById = asyncHandler(async (req, res) => {
  supportValidation.validateTicketId(req.params.id);
  const ticket = await supportService.getTicketById(req.params.id, req.user);
  return ApiResponse.success(res, 200, "Support ticket retrieved successfully", ticket);
});

/**
 * User (owner) or Admin: Add message/reply to ticket
 * POST /api/v1/support/tickets/:id/messages
 */
const addTicketMessage = asyncHandler(async (req, res) => {
  supportValidation.validateTicketId(req.params.id);
  supportValidation.validateAddMessage(req.body);
  const text = req.body.message || req.body.text;
  const ticket = await supportService.addTicketMessage(req.params.id, text, req.user);
  return ApiResponse.success(res, 200, "Message added successfully", ticket);
});

/**
 * Admin: Update ticket status
 * PATCH /api/v1/support/tickets/:id/status
 */
const updateTicketStatus = asyncHandler(async (req, res) => {
  supportValidation.validateTicketId(req.params.id);
  supportValidation.validateTicketStatus(req.body);
  const ticket = await supportService.updateTicketStatus(
    req.params.id,
    req.body.status,
    req.user
  );
  return ApiResponse.success(res, 200, "Ticket status updated successfully", ticket);
});

/**
 * Admin: List all tickets
 * GET /api/v1/support/tickets
 */
const listAllTickets = asyncHandler(async (req, res) => {
  const result = await supportService.listAllTickets(req.user, req.query);
  return ApiResponse.success(res, 200, "All support tickets retrieved successfully", result);
});

module.exports = {
  createTicket,
  getMyTickets,
  getTicketById,
  addTicketMessage,
  updateTicketStatus,
  listAllTickets,
};

