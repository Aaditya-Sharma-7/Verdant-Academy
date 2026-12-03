const mongoose = require("mongoose");

const payoutSchema = new mongoose.Schema(
  {
    payoutNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [25, "Minimum payout request is $25"],
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
    },
    method: {
      type: String,
      required: true,
      trim: true,
      default: "Direct Bank Transfer",
    },
    accountDetails: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Paid", "Rejected"],
      default: "Pending",
      index: true,
    },
    requestDate: {
      type: Date,
      default: Date.now,
    },
    processedDate: {
      type: Date,
      default: null,
    },
    adminNote: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

payoutSchema.index({ instructor: 1, createdAt: -1 });

module.exports = mongoose.model("Payout", payoutSchema);
