const ApiError = require("../../utils/apiError");

/**
 * Validate payment verification payload
 */
function validateVerifyPayment(data) {
  const errors = [];
  const { transactionId, providerPaymentId, signature } = data;

  if (!transactionId || typeof transactionId !== "string" || transactionId.trim().length === 0) {
    errors.push("transactionId is required");
  }

  if (!signature || typeof signature !== "string" || signature.trim().length === 0) {
    errors.push("signature is required for payment verification");
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Payment verification validation failed", errors);
  }
}

/**
 * Validate webhook payload
 */
function validateWebhookPayload(data) {
  if (!data || typeof data !== "object") {
    throw ApiError.badRequest("Webhook payload must be a JSON object");
  }

  const { event, data: eventData } = data;
  if (!event || typeof event !== "string") {
    throw ApiError.badRequest("Webhook event is required");
  }

  if (!eventData || typeof eventData !== "object") {
    throw ApiError.badRequest("Webhook data object is required");
  }
}

module.exports = {
  validateVerifyPayment,
  validateWebhookPayload,
};

