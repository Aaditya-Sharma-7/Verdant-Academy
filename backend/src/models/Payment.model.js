const mongoose = require("mongoose");
const { PAYMENT_STATUS, PAYMENT_PROVIDER } = require("../config/constants.config");

const paymentSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: [true, "Transaction ID is required"],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Order reference is required"],
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [0, "Payment amount cannot be negative"],
    },
    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      trim: true,
    },
    provider: {
      type: String,
      enum: {
        values: Object.values(PAYMENT_PROVIDER),
        message: "{VALUE} is not a valid payment provider",
      },
      default: PAYMENT_PROVIDER.SIMULATED,
      index: true,
    },
    paymentMethod: {
      type: String,
      default: "provider_checkout",
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: Object.values(PAYMENT_STATUS),
        message: "{VALUE} is not a valid payment status",
      },
      default: PAYMENT_STATUS.PENDING,
      index: true,
    },
    providerPaymentId: {
      type: String,
      default: null,
      trim: true,
      index: true,
    },
    providerOrderId: {
      type: String,
      default: null,
      trim: true,
    },
    providerSignature: {
      type: String,
      default: null,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      default: null,
      sparse: true,
      unique: true,
      trim: true,
    },
    rawWebhookData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
      trim: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ student: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;

