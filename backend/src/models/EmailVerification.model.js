const mongoose = require("mongoose");

const emailVerificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Email verification must belong to a user"],
      index: true,
    },
    tokenHash: {
      type: String,
      required: [true, "Verification token hash is required"],
      unique: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: [true, "Expiration timestamp is required"],
      index: { expires: 0 }, // Native MongoDB TTL index
    },
    isUsed: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

emailVerificationSchema.methods.isValid = function () {
  return !this.isUsed && this.expiresAt > new Date();
};

const EmailVerification = mongoose.model(
  "EmailVerification",
  emailVerificationSchema
);

module.exports = EmailVerification;

