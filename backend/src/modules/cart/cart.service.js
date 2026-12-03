const mongoose = require("mongoose");
const Cart = require("../../models/Cart.model");
const Course = require("../../models/Course.model");
const Coupon = require("../../models/Coupon.model");
const Enrollment = require("../../models/Enrollment.model");
const ApiError = require("../../utils/apiError");
const { COURSE_STATUS } = require("../../config/constants.config");

/**
 * Helper to compute cart totals from live database course prices and applied coupon
 */
async function computeCartState(cartDoc, studentId) {
  // Populate items
  await cartDoc.populate({
    path: "items.course",
    select: "title slug price originalPrice thumbnail instructor status level",
    populate: {
      path: "instructor",
      select: "name email",
    },
  });

  // Filter out any items whose course might have been deleted
  const validItems = cartDoc.items.filter((item) => item.course && item.course._id);

  // If some courses were deleted or removed from db, clean them up
  if (validItems.length !== cartDoc.items.length) {
    cartDoc.items = validItems;
    await cartDoc.save();
  }

  // Check enrollment status for each course to warn or flag
  const courseIds = validItems.map((item) => item.course._id);
  const activeEnrollments = await Enrollment.find({
    student: studentId,
    course: { $in: courseIds },
    status: "active",
  }).select("course");

  const enrolledCourseIdSet = new Set(
    activeEnrollments.map((e) => e.course.toString())
  );

  // Calculate live server-side subtotal
  let subtotal = 0;
  const itemsWithMeta = validItems.map((item) => {
    const c = item.course;
    const isEnrolled = enrolledCourseIdSet.has(c._id.toString());
    const isAvailable = c.status === COURSE_STATUS.PUBLISHED;
    const price = Number(c.price) || 0;
    subtotal += price;

    return {
      courseId: c._id,
      title: c.title,
      slug: c.slug,
      price: price,
      originalPrice: c.originalPrice,
      thumbnail: c.thumbnail,
      level: c.level,
      instructor: c.instructor,
      isEnrolled,
      isAvailable,
      addedAt: item.addedAt,
    };
  });

  // Process applied coupon if any
  let discount = 0;
  let couponDetails = null;

  if (cartDoc.appliedCoupon) {
    const coupon = await Coupon.findOne({ code: cartDoc.appliedCoupon });
    if (coupon) {
      const validation = coupon.validateForCart(subtotal);
      if (validation.valid) {
        discount = coupon.calculateDiscount(subtotal);
        couponDetails = {
          code: coupon.code,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          discountPercent: coupon.discountPercent,
          discountAmount: discount,
          isValid: true,
        };
      } else {
        // Coupon no longer valid (e.g. subtotal too low or expired)
        couponDetails = {
          code: coupon.code,
          isValid: false,
          reason: validation.reason,
          discountAmount: 0,
        };
      }
    } else {
      // Coupon deleted
      cartDoc.appliedCoupon = null;
      await cartDoc.save();
    }
  }

  const totalAmount = Math.max(0, subtotal - discount);

  return {
    items: itemsWithMeta,
    itemCount: itemsWithMeta.length,
    subtotal,
    discount,
    totalAmount,
    coupon: couponDetails,
    appliedCouponCode: cartDoc.appliedCoupon || null,
  };
}

/**
 * Get current student's cart (creates one if not exists)
 */
async function getCart(studentId) {
  let cart = await Cart.findOne({ student: studentId });
  if (!cart) {
    cart = await Cart.create({ student: studentId, items: [] });
  }

  return computeCartState(cart, studentId);
}

/**
 * Add course to student's cart
 */
async function addItemToCart(studentId, courseId) {
  let course = null;
  if (mongoose.Types.ObjectId.isValid(courseId)) {
    course = await Course.findById(courseId);
  }
  if (!course && typeof courseId === "string") {
    const trimmed = courseId.toLowerCase().trim();
    course = await Course.findOne({ slug: trimmed });
    if (!course) {
      course = await Course.findOne({
        title: { $regex: new RegExp(`^${trimmed}$`, "i") },
      });
    }
    if (!course && trimmed.startsWith("crs-")) {
      const idx = parseInt(trimmed.replace("crs-", ""), 10) - 1;
      const allPublished = await Course.find({
        status: COURSE_STATUS.PUBLISHED,
      }).sort({ createdAt: 1, _id: 1 });
      if (idx >= 0 && idx < allPublished.length) {
        course = allPublished[idx];
      }
    }
  }

  if (!course) {
    throw ApiError.notFound("Course not found");
  }

  // Only published, non-expired courses can be purchased
  if (course.status !== COURSE_STATUS.PUBLISHED) {
    throw ApiError.badRequest(
      "Only published courses can be added to your cart"
    );
  }
  if (course.expiresAt && new Date(course.expiresAt) <= new Date()) {
    throw ApiError.badRequest(
      "This course has expired and can no longer be added to your cart"
    );
  }

  const resolvedCourseId = course._id;

  // Check if student is already actively enrolled
  const existingEnrollment = await Enrollment.findOne({
    student: studentId,
    course: resolvedCourseId,
    status: "active",
  });

  if (existingEnrollment) {
    throw ApiError.badRequest("You are already actively enrolled in this course");
  }

  let cart = await Cart.findOne({ student: studentId });
  if (!cart) {
    cart = new Cart({ student: studentId, items: [] });
  }

  // Check if already in cart
  const alreadyInCart = cart.items.some(
    (item) => item.course && item.course.toString() === resolvedCourseId.toString()
  );

  if (alreadyInCart) {
    throw ApiError.badRequest("Course is already in your cart");
  }

  cart.items.push({
    course: resolvedCourseId,
    addedAt: new Date(),
  });

  await cart.save();
  return computeCartState(cart, studentId);
}

/**
 * Remove course from student's cart
 */
async function removeItemFromCart(studentId, courseId) {
  let resolvedId = courseId;
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    const trimmed = String(courseId).toLowerCase().trim();
    let course = await Course.findOne({ slug: trimmed });
    if (!course && trimmed.startsWith("crs-")) {
      const idx = parseInt(trimmed.replace("crs-", ""), 10) - 1;
      const allPublished = await Course.find({
        status: COURSE_STATUS.PUBLISHED,
      }).sort({ createdAt: 1, _id: 1 });
      if (idx >= 0 && idx < allPublished.length) {
        course = allPublished[idx];
      }
    }
    if (course) resolvedId = course._id.toString();
  }

  let cart = await Cart.findOne({ student: studentId });
  if (!cart) {
    cart = await Cart.create({ student: studentId, items: [] });
    return computeCartState(cart, studentId);
  }

  cart.items = cart.items.filter(
    (item) => item.course && item.course.toString() !== resolvedId.toString()
  );

  await cart.save();
  return computeCartState(cart, studentId);
}

/**
 * Apply coupon to student's cart
 */
async function applyCouponToCart(studentId, couponCode) {
  if (!couponCode || typeof couponCode !== "string") {
    throw ApiError.badRequest("Coupon code is required");
  }

  const normalizedCode = couponCode.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalizedCode });
  if (!coupon) {
    throw ApiError.notFound(`Coupon code '${normalizedCode}' not found`);
  }

  let cart = await Cart.findOne({ student: studentId });
  if (!cart) {
    cart = await Cart.create({ student: studentId, items: [] });
  }

  // Pre-calculate subtotal of current cart
  const currentCalc = await computeCartState(cart, studentId);
  const validation = coupon.validateForCart(currentCalc.subtotal);
  if (!validation.valid) {
    throw ApiError.badRequest(validation.reason);
  }

  cart.appliedCoupon = coupon.code;
  await cart.save();

  return computeCartState(cart, studentId);
}

/**
 * Remove coupon from cart
 */
async function removeCouponFromCart(studentId) {
  let cart = await Cart.findOne({ student: studentId });
  if (!cart) {
    cart = await Cart.create({ student: studentId, items: [] });
    return computeCartState(cart, studentId);
  }

  cart.appliedCoupon = null;
  await cart.save();

  return computeCartState(cart, studentId);
}

/**
 * Clear entire cart
 */
async function clearCart(studentId) {
  let cart = await Cart.findOne({ student: studentId });
  if (!cart) {
    cart = await Cart.create({ student: studentId, items: [] });
    return computeCartState(cart, studentId);
  }

  cart.items = [];
  cart.appliedCoupon = null;
  await cart.save();

  return computeCartState(cart, studentId);
}

module.exports = {
  getCart,
  addItemToCart,
  removeItemFromCart,
  applyCouponToCart,
  removeCouponFromCart,
  clearCart,
};

