const crypto = require("crypto");
const mongoose = require("mongoose");
const Payment = require("../../models/Payment.model");
const Order = require("../../models/Order.model");
const Course = require("../../models/Course.model");
const Coupon = require("../../models/Coupon.model");
const Enrollment = require("../../models/Enrollment.model");
const Cart = require("../../models/Cart.model");
const ActivityLog = require("../../models/ActivityLog.model");
const notificationsService = require("../notifications/notifications.service");
const logger = require("../../utils/logger");
const ApiError = require("../../utils/apiError");
const env = require("../../config/env.config");
const {
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_PROVIDER,
  USER_ROLES,
} = require("../../config/constants.config");
const { formatPaginationMeta } = require("../../utils/pagination");

/**
 * Generate HMAC SHA256 signature for payment data
 */
function generatePaymentSignature(payload) {
  const secret = env.PAYMENT_WEBHOOK_SECRET;
  const payloadString =
    typeof payload === "string" ? payload : JSON.stringify(payload);
  return crypto.createHmac("sha256", secret).update(payloadString).digest("hex");
}

/**
 * Timing-safe HMAC SHA256 signature verification
 */
function verifyPaymentSignature(payload, signature) {
  if (!signature || typeof signature !== "string") return false;
  const expected = generatePaymentSignature(payload);
  try {
    const sigBuffer = Buffer.from(signature, "hex");
    const expBuffer = Buffer.from(expected, "hex");
    if (sigBuffer.length !== expBuffer.length) return false;
    return crypto.timingSafeEqual(sigBuffer, expBuffer);
  } catch (err) {
    return false;
  }
}

/**
 * Initiate payment record for an order
 */
async function initiatePayment({
  order,
  studentId,
  provider = PAYMENT_PROVIDER.SIMULATED,
  paymentMethod = "provider_checkout",
}) {
  const transactionId = `TXN-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
  const idempotencyKey = `IDEMP-${crypto.randomBytes(12).toString("hex")}`;

  const payment = new Payment({
    transactionId,
    order: order._id,
    student: studentId,
    amount: order.totalAmount,
    currency: order.currency || "INR",
    provider,
    paymentMethod,
    status: PAYMENT_STATUS.PENDING,
    idempotencyKey,
  });

  await payment.save();

  // Create signature for checkout initiation payload
  const initiationPayload = {
    transactionId,
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    amount: order.totalAmount,
    currency: order.currency || "INR",
  };
  const signature = generatePaymentSignature(initiationPayload);

  return {
    payment,
    checkoutDetails: {
      ...initiationPayload,
      signature,
      provider,
      paymentMethod,
    },
  };
}

/**
 * Idempotently process payment completion and activate student enrollments
 */
async function processPaymentSuccess(
  transactionId,
  {
    providerPaymentId = null,
    providerSignature = null,
    rawWebhookData = null,
  } = {}
) {
  const payment = await Payment.findOne({ transactionId });
  if (!payment) {
    throw ApiError.notFound(`Payment transaction '${transactionId}' not found`);
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    throw ApiError.notFound("Associated order not found");
  }

  // Idempotency check: If already paid, do not duplicate actions
  if (payment.status === PAYMENT_STATUS.PAID) {
    return {
      payment,
      order,
      alreadyProcessed: true,
      message: "Payment was already completed",
    };
  }

  // Mark payment as paid
  payment.status = PAYMENT_STATUS.PAID;
  payment.paidAt = new Date();
  if (providerPaymentId) payment.providerPaymentId = providerPaymentId;
  if (providerSignature) payment.providerSignature = providerSignature;
  if (rawWebhookData) payment.rawWebhookData = rawWebhookData;
  await payment.save();

  // Update order
  order.paymentStatus = PAYMENT_STATUS.PAID;
  order.orderStatus = ORDER_STATUS.COMPLETED;
  order.paidAt = payment.paidAt;
  order.payment = payment._id;
  await order.save();

  // Activate enrollments for each course in the order
  for (const item of order.items) {
    const courseDoc = await Course.findById(item.course).select("expiresAt");
    const now = new Date();
    const defaultExpiry = new Date(now);
    defaultExpiry.setFullYear(defaultExpiry.getFullYear() + 1);
    const enrollmentExpiry = courseDoc?.expiresAt || defaultExpiry;

    const existing = await Enrollment.findOne({
      student: order.student,
      course: item.course,
    });

    if (existing) {
      if (existing.status !== "active") {
        existing.status = "active";
        existing.enrolledAt = now;
      }
      if (!existing.expiresAt) {
        existing.expiresAt = enrollmentExpiry;
      }
      if (!existing.order) {
        existing.order = order._id;
      }
      await existing.save();
    } else {
      await Enrollment.create({
        student: order.student,
        course: item.course,
        order: order._id,
        source: "payment",
        status: "active",
        enrolledAt: now,
        expiresAt: enrollmentExpiry,
      });

      // Increment students count on Course model
      await Course.findByIdAndUpdate(item.course, {
        $inc: { studentsCount: 1, enrolledStudents: 1 },
      });
    }
  }

  // Increment coupon usage count if applied
  if (order.coupon) {
    await Coupon.findByIdAndUpdate(order.coupon, {
      $inc: { timesUsed: 1 },
    });
  }

  // Clear student's cart after successful purchase
  await Cart.findOneAndUpdate(
    { student: order.student },
    { $set: { items: [], appliedCoupon: null } }
  );

  // Safe audit log
  await ActivityLog.create({
    actor: order.student,
    action: "payment.completed",
    target: order._id,
    targetModel: "Order",
    metadata: {
      orderNumber: order.orderNumber,
      transactionId: payment.transactionId,
      amount: order.totalAmount,
    },
  }).catch(() => {});

  // Dual notification (In-App + Email) for order confirmation
  const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
  const orderNum = order.orderNumber || String(order._id);
  notificationsService.sendNotification({
    recipient: order.student,
    title: "Order Confirmed & Payment Successful! 💳",
    message: `Thank you for your purchase! Your order #${orderNum} for $${order.totalAmount || 0} has been completed and your courses are now ready.`,
    type: "Purchase",
    href: "/orders",
    actionUrl: `${frontendUrl}/orders`,
    actionText: "View Your Order",
  }).catch((err) => {
    logger.warn(`Failed to dispatch payment confirmation notification: ${err.message}`);
  });

  return {
    payment,
    order,
    alreadyProcessed: false,
    message: "Payment successfully completed and enrollments activated",
  };
}

/**
 * Process payment failure
 */
async function processPaymentFailure(
  transactionId,
  { errorMessage = "Payment failed", rawWebhookData = null } = {}
) {
  const payment = await Payment.findOne({ transactionId });
  if (!payment) {
    throw ApiError.notFound(`Payment transaction '${transactionId}' not found`);
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    throw ApiError.notFound("Associated order not found");
  }

  if (payment.status === PAYMENT_STATUS.PAID) {
    throw ApiError.badRequest("Cannot mark an already paid payment as failed");
  }

  payment.status = PAYMENT_STATUS.FAILED;
  payment.errorMessage = errorMessage;
  if (rawWebhookData) payment.rawWebhookData = rawWebhookData;
  await payment.save();

  order.paymentStatus = PAYMENT_STATUS.FAILED;
  order.orderStatus = ORDER_STATUS.CANCELLED;
  await order.save();

  return {
    payment,
    order,
    message: "Payment marked as failed",
  };
}

/**
 * Handle Webhook events with signature verification and idempotency
 */
async function handleWebhook(payload, signature, idempotencyHeader = null) {
  // 1. Signature verification
  const isValidSig = verifyPaymentSignature(payload, signature);
  if (!isValidSig) {
    throw ApiError.badRequest("Invalid webhook signature");
  }

  const { event, data: eventData, idempotencyKey: payloadKey } = payload;
  const effectiveIdempKey = idempotencyHeader || payloadKey || eventData?.idempotencyKey;

  // 2. Idempotency check via idempotency key
  if (effectiveIdempKey) {
    const existingPayment = await Payment.findOne({
      idempotencyKey: effectiveIdempKey,
      status: PAYMENT_STATUS.PAID,
    });

    if (existingPayment) {
      return {
        status: "success",
        processed: false,
        message: "Duplicate webhook event ignored (already processed)",
        transactionId: existingPayment.transactionId,
      };
    }
  }

  const transactionId = eventData?.transactionId;
  if (!transactionId) {
    throw ApiError.badRequest("Missing transactionId in webhook data");
  }

  const payment = await Payment.findOne({ transactionId });
  if (!payment) {
    throw ApiError.notFound(`Payment transaction '${transactionId}' not found`);
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    throw ApiError.notFound("Order not found for transaction");
  }

  if (event === "payment.succeeded" || event === "payment.paid") {
    // Idempotency: If payment is already paid, ignore duplicate webhook event
    if (payment.status === PAYMENT_STATUS.PAID) {
      return {
        status: "success",
        processed: false,
        message: "Duplicate webhook event ignored (already processed)",
        transactionId,
      };
    }

    // CRITICAL SECURITY CHECK: Verify webhook amount matches order amount
    if (
      eventData.amount !== undefined &&
      Number(eventData.amount) !== Number(order.totalAmount)
    ) {
      await processPaymentFailure(transactionId, {
        errorMessage: `Amount tampering detected: expected ${order.totalAmount}, got ${eventData.amount}`,
        rawWebhookData: payload,
      });
      throw ApiError.badRequest("Amount mismatch between webhook and recorded order");
    }

    const result = await processPaymentSuccess(transactionId, {
      providerPaymentId: eventData.providerPaymentId || null,
      providerSignature: signature,
      rawWebhookData: payload,
    });

    return {
      status: "success",
      processed: !result.alreadyProcessed,
      message: result.alreadyProcessed
        ? "Duplicate webhook event ignored (already processed)"
        : result.message,
      transactionId,
    };
  }

  if (event === "payment.failed") {
    const result = await processPaymentFailure(transactionId, {
      errorMessage: eventData.reason || "Payment failed at provider",
      rawWebhookData: payload,
    });

    return {
      status: "failed",
      processed: true,
      message: result.message,
      transactionId,
    };
  }

  throw ApiError.badRequest(`Unsupported webhook event: '${event}'`);
}

/**
 * Verify client payment confirmation
 */
async function verifyClientPayment({
  transactionId,
  providerPaymentId,
  signature,
}, currentUser) {
  const payment = await Payment.findOne({ transactionId });
  if (!payment) {
    throw ApiError.notFound(`Payment transaction '${transactionId}' not found`);
  }

  // Authorization check: Only owning student or Admin can verify
  if (
    currentUser.role !== USER_ROLES.ADMIN &&
    payment.student.toString() !== currentUser._id.toString()
  ) {
    throw ApiError.forbidden("You do not have permission to verify this payment");
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    throw ApiError.notFound("Order not found");
  }

  // Verify signature against payload { transactionId, orderId, orderNumber, amount, currency }
  const verificationPayload = {
    transactionId,
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    amount: order.totalAmount,
    currency: order.currency || "INR",
  };

  const isSigValid = verifyPaymentSignature(verificationPayload, signature);
  if (!isSigValid) {
    throw ApiError.badRequest("Invalid payment signature verification");
  }

  return processPaymentSuccess(transactionId, {
    providerPaymentId,
    providerSignature: signature,
  });
}

/**
 * Process refund (Admin only)
 */
async function refundOrder(orderId, adminUser, reason = "Refund requested by admin") {
  const order = await Order.findById(orderId);
  if (!order) {
    throw ApiError.notFound("Order not found");
  }

  if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
    throw ApiError.badRequest("Only paid orders can be refunded");
  }

  order.paymentStatus = PAYMENT_STATUS.REFUNDED;
  order.orderStatus = ORDER_STATUS.REFUNDED;
  order.refundedAt = new Date();
  order.refundReason = reason;
  await order.save();

  if (order.payment) {
    await Payment.findByIdAndUpdate(order.payment, {
      $set: {
        status: PAYMENT_STATUS.REFUNDED,
        refundedAt: order.refundedAt,
      },
    });
  }

  // Cancel student enrollments for these courses
  for (const item of order.items) {
    await Enrollment.findOneAndUpdate(
      { student: order.student, course: item.course },
      { $set: { status: "cancelled" } }
    );
  }

  await ActivityLog.create({
    actor: adminUser._id,
    action: "order.refunded",
    target: order._id,
    targetModel: "Order",
    metadata: {
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
      reason,
    },
  }).catch(() => {});

  return {
    order,
    message: "Order successfully refunded and enrollments cancelled",
  };
}

/**
 * Admin: List all payments with filtering and pagination
 */
async function listPayments({
  search = "",
  status = "",
  provider = "",
  page = 1,
  limit = 20,
} = {}) {
  const query = {};

  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { transactionId: { $regex: s, $options: "i" } },
      { providerPaymentId: { $regex: s, $options: "i" } },
    ];
  }

  if (status) query.status = status.toLowerCase();
  if (provider) query.provider = provider.toLowerCase();

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, payments] = await Promise.all([
    Payment.countDocuments(query),
    Payment.find(query)
      .populate("student", "name email")
      .populate("order", "orderNumber totalAmount paymentStatus")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    payments,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Get payment by ID (Admin or owning student)
 */
async function getPaymentById(id, currentUser) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid payment ID format: '${id}'`);
  }

  const payment = await Payment.findById(id)
    .populate("student", "name email")
    .populate("order");

  if (!payment) {
    throw ApiError.notFound("Payment not found");
  }

  if (
    currentUser.role !== USER_ROLES.ADMIN &&
    payment.student._id.toString() !== currentUser._id.toString()
  ) {
    throw ApiError.forbidden("You do not have permission to access this payment");
  }

  return payment;
}

module.exports = {
  generatePaymentSignature,
  verifyPaymentSignature,
  initiatePayment,
  processPaymentSuccess,
  processPaymentFailure,
  handleWebhook,
  verifyClientPayment,
  refundOrder,
  listPayments,
  getPaymentById,
};
