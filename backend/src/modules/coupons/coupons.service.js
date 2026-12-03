const mongoose = require("mongoose");
const Coupon = require("../../models/Coupon.model");
const ApiError = require("../../utils/apiError");
const { formatPaginationMeta } = require("../../utils/pagination");

function validateCouponId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid coupon ID format: '${id}'.`);
  }
}

/**
 * Validate coupon by code and calculate discount for a cart subtotal
 */
async function validateCoupon(code, cartSubtotal = 0) {
  if (!code || typeof code !== "string") {
    throw ApiError.badRequest("Coupon code is required");
  }

  const normalizedCode = code.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalizedCode });

  if (!coupon) {
    throw ApiError.notFound(`Coupon code '${normalizedCode}' not found`);
  }

  const validation = coupon.validateForCart(Number(cartSubtotal) || 0);
  if (!validation.valid) {
    throw ApiError.badRequest(validation.reason);
  }

  const discount = coupon.calculateDiscount(Number(cartSubtotal) || 0);

  return {
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountPercent: coupon.discountPercent,
    minCartAmount: coupon.minCartAmount,
    discountAmount: discount,
    isValid: true,
  };
}

/**
 * Admin: List all coupons with search, filter, and pagination
 */
async function listCoupons({ search = "", status = "", page = 1, limit = 20 } = {}) {
  const query = {};

  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { code: { $regex: s, $options: "i" } },
      { description: { $regex: s, $options: "i" } },
    ];
  }

  if (status) {
    const s = status.toLowerCase();
    if (s === "active") query.isActive = true;
    else if (s === "inactive" || s === "disabled") query.isActive = false;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, coupons] = await Promise.all([
    Coupon.countDocuments(query),
    Coupon.find(query)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    coupons,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Admin: Get single coupon by ID
 */
async function getCouponById(id) {
  validateCouponId(id);
  const coupon = await Coupon.findById(id).populate("createdBy", "name email");
  if (!coupon) {
    throw ApiError.notFound("Coupon not found");
  }
  return coupon;
}

/**
 * Admin: Create a new coupon
 */
async function createCoupon(data, adminUser) {
  const normalizedCode = data.code.trim().toUpperCase();
  const existing = await Coupon.findOne({ code: normalizedCode });
  if (existing) {
    throw ApiError.conflict(`Coupon code '${normalizedCode}' already exists`);
  }

  const coupon = new Coupon({
    ...data,
    code: normalizedCode,
    createdBy: adminUser?._id || null,
  });

  await coupon.save();
  return coupon;
}

/**
 * Admin: Update coupon
 */
async function updateCoupon(id, data) {
  validateCouponId(id);
  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw ApiError.notFound("Coupon not found");
  }

  if (data.code) {
    const normalizedCode = data.code.trim().toUpperCase();
    if (normalizedCode !== coupon.code) {
      const existing = await Coupon.findOne({
        code: normalizedCode,
        _id: { $ne: id },
      });
      if (existing) {
        throw ApiError.conflict(`Coupon code '${normalizedCode}' is already in use`);
      }
      coupon.code = normalizedCode;
    }
  }

  if (data.description !== undefined) coupon.description = data.description;
  if (data.discountType !== undefined) coupon.discountType = data.discountType;
  if (data.discountValue !== undefined) coupon.discountValue = data.discountValue;
  if (data.discountPercent !== undefined) coupon.discountPercent = data.discountPercent;
  if (data.minCartAmount !== undefined) coupon.minCartAmount = data.minCartAmount;
  if (data.usageLimit !== undefined) coupon.usageLimit = data.usageLimit;
  if (data.validFrom !== undefined) coupon.validFrom = data.validFrom;
  if (data.validUntil !== undefined) coupon.validUntil = data.validUntil;
  if (data.isActive !== undefined) coupon.isActive = data.isActive;

  await coupon.save();
  return coupon;
}

/**
 * Admin: Delete coupon
 */
async function deleteCoupon(id) {
  validateCouponId(id);
  const coupon = await Coupon.findByIdAndDelete(id);
  if (!coupon) {
    throw ApiError.notFound("Coupon not found");
  }
  return { id, code: coupon.code, deleted: true };
}

module.exports = {
  validateCoupon,
  listCoupons,
  getCouponById,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};

