const mongoose = require("mongoose");

const passwordResetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Password reset must belong to a user"],
      index: true,
    },
    tokenHash: {
      type: String,
      required: [true, "Reset token hash is required"],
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
    ipAddress: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Method to verify if token is valid (not used and not expired)
passwordResetSchema.methods.isValid = function () {
  return !this.isUsed && this.expiresAt > new Date();
};

const PasswordReset = mongoose.model("PasswordReset", passwordResetSchema);

module.exports = PasswordReset;

