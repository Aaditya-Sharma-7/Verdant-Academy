const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Coupon code is required"],
      trim: true,
      uppercase: true,
      unique: true,
      minlength: [2, "Coupon code must be at least 2 characters"],
      maxlength: [30, "Coupon code cannot exceed 30 characters"],
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [250, "Description cannot exceed 250 characters"],
      default: "",
    },
    discountType: {
      type: String,
      enum: {
        values: ["percentage", "fixed"],
        message: "{VALUE} is not a valid discount type",
      },
      default: "percentage",
    },
    discountValue: {
      type: Number,
      required: [true, "Discount value is required"],
      min: [0, "Discount value cannot be negative"],
    },
    discountPercent: {
      type: Number,
      min: [0, "Discount percent cannot be negative"],
      max: [100, "Discount percent cannot exceed 100"],
      default: 0,
    },
    minCartAmount: {
      type: Number,
      min: [0, "Minimum cart amount cannot be negative"],
      default: 0,
    },
    usageLimit: {
      type: Number,
      min: [0, "Usage limit cannot be negative"],
      default: 0, // 0 = unlimited
    },
    timesUsed: {
      type: Number,
      min: [0, "Times used cannot be negative"],
      default: 0,
    },
    validFrom: {
      type: Date,
      default: Date.now,
    },
    validUntil: {
      type: Date,
      default: null, // null = never expires
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to synchronize uppercase code and discountPercent
couponSchema.pre("save", function () {
  if (this.isModified("code") && this.code) {
    this.code = this.code.trim().toUpperCase();
  }
  if (this.discountType === "percentage") {
    this.discountPercent = this.discountValue;
  }
});

/**
 * Validate whether coupon can be applied to a given cart subtotal
 */
couponSchema.methods.validateForCart = function (cartSubtotal) {
  if (!this.isActive) {
    return { valid: false, reason: "Coupon is inactive or disabled" };
  }

  const now = new Date();
  if (this.validFrom && now < this.validFrom) {
    return { valid: false, reason: "Coupon is not active yet" };
  }

  if (this.validUntil && now > this.validUntil) {
    return { valid: false, reason: "Coupon has expired" };
  }

  if (this.usageLimit > 0 && this.timesUsed >= this.usageLimit) {
    return { valid: false, reason: "Coupon usage limit has been reached" };
  }

  if (typeof cartSubtotal === "number" && cartSubtotal < this.minCartAmount) {
    return {
      valid: false,
      reason: `Minimum cart amount of ₹${this.minCartAmount} required for this coupon`,
    };
  }

  return { valid: true };
};

/**
 * Calculate actual discount amount for a given cart subtotal
 */
couponSchema.methods.calculateDiscount = function (cartSubtotal) {
  const validation = this.validateForCart(cartSubtotal);
  if (!validation.valid) {
    return 0;
  }

  if (this.discountType === "percentage") {
    const pct = this.discountPercent || this.discountValue || 0;
    const rawDiscount = (cartSubtotal * pct) / 100;
    return Math.min(cartSubtotal, Math.round(rawDiscount * 100) / 100);
  }

  // Fixed discount
  return Math.min(cartSubtotal, this.discountValue);
};

const Coupon = mongoose.model("Coupon", couponSchema);

module.exports = Coupon;
