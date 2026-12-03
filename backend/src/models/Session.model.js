const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Session must belong to a user"],
      index: true,
    },
    sessionTokenHash: {
      type: String,
      required: [true, "Session token hash is required"],
      unique: true,
      index: true,
    },
    ipAddress: {
      type: String,
      default: "",
      trim: true,
    },
    userAgent: {
      type: String,
      default: "",
      trim: true,
    },
    isValid: {
      type: Boolean,
      default: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: [true, "Session expiration date is required"],
      index: { expires: 0 }, // Native MongoDB TTL index: expires automatically
    },
  },
  {
    timestamps: true,
  }
);

// Method to verify if session is currently active and not expired
sessionSchema.methods.isActive = function () {
  return this.isValid && this.expiresAt > new Date();
};

const Session = mongoose.model("Session", sessionSchema);

module.exports = Session;

