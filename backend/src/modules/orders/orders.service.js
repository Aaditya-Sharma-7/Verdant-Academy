const crypto = require("crypto");
const mongoose = require("mongoose");
const Order = require("../../models/Order.model");
const Course = require("../../models/Course.model");
const Cart = require("../../models/Cart.model");
const Coupon = require("../../models/Coupon.model");
const Enrollment = require("../../models/Enrollment.model");
const paymentsService = require("../payments/payments.service");
const Payout = require("../../models/Payout.model");
const ApiError = require("../../utils/apiError");
const {
  ORDER_STATUS,
  PAYMENT_STATUS,
  COURSE_STATUS,
  USER_ROLES,
} = require("../../config/constants.config");
const { formatPaginationMeta } = require("../../utils/pagination");

function validateOrderId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid order ID format: '${id}'.`);
  }
}

/**
 * Generate unique human-readable order number
 */
function generateOrderNumber() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${dateStr}-${randomPart}`;
}

/**
 * Checkout: Create order with server-side price recalculation and initiate payment
 */
async function checkout(studentId, { paymentMethod = "provider_checkout", couponCode = null, courseIds = null } = {}) {
  let targetCourseIds = [];
  let effectiveCouponCode = couponCode;

  // 1. Determine courses to checkout
  if (Array.isArray(courseIds) && courseIds.length > 0) {
    targetCourseIds = courseIds;
  } else {
    // Checkout from student's Cart
    const cart = await Cart.findOne({ student: studentId });
    if (!cart || !cart.items || cart.items.length === 0) {
      throw ApiError.badRequest("Your cart is empty");
    }
    targetCourseIds = cart.items.map((item) => item.course);
    if (!effectiveCouponCode && cart.appliedCoupon) {
      effectiveCouponCode = cart.appliedCoupon;
    }
  }

  // 2. Fetch live course records from DB (Never trust client prices)
  const validObjectIds = targetCourseIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
  const validSlugsOrIds = targetCourseIds.map((id) => String(id).trim()).filter(Boolean);

  const courses = await Course.find({
    $or: [
      { _id: { $in: validObjectIds } },
      { slug: { $in: validSlugsOrIds } },
    ],
  });
  if (courses.length === 0) {
    throw ApiError.badRequest("No valid courses found for checkout");
  }

  if (courses.length !== targetCourseIds.length) {
    throw ApiError.badRequest("One or more selected courses do not exist");
  }

  const resolvedCourseIds = courses.map((c) => c._id);

  // 3. Verify each course is published and not expired
  const now = new Date();
  for (const course of courses) {
    if (course.status !== COURSE_STATUS.PUBLISHED) {
      throw ApiError.badRequest(
        `Course '${course.title}' is not published and cannot be purchased`
      );
    }
    if (course.expiresAt && new Date(course.expiresAt) <= now) {
      throw ApiError.badRequest(
        `Course '${course.title}' has expired and is no longer available for purchase`
      );
    }
  }

  // 4. Check for existing active enrollments
  const activeEnrollments = await Enrollment.find({
    student: studentId,
    course: { $in: resolvedCourseIds },
    status: "active",
  }).populate("course", "title");

  if (activeEnrollments.length > 0) {
    const enrolledTitles = activeEnrollments
      .map((e) => e.course?.title || e.course)
      .join(", ");
    throw ApiError.badRequest(
      `You are already actively enrolled in: ${enrolledTitles}`
    );
  }

  // 5. Server-side calculation of subtotal from database price
  let subtotal = 0;
  const orderItems = courses.map((course) => {
    const price = Number(course.price) || 0;
    subtotal += price;
    return {
      course: course._id,
      courseTitle: course.title,
      courseSlug: course.slug,
      price: price,
      instructor: course.instructor,
    };
  });

  // 6. Server-side coupon verification and discount calculation
  let discount = 0;
  let couponDoc = null;

  if (effectiveCouponCode && typeof effectiveCouponCode === "string") {
    const normalizedCode = effectiveCouponCode.trim().toUpperCase();
    couponDoc = await Coupon.findOne({ code: normalizedCode });
    if (!couponDoc) {
      throw ApiError.badRequest(`Coupon code '${normalizedCode}' is invalid`);
    }

    const validation = couponDoc.validateForCart(subtotal);
    if (!validation.valid) {
      throw ApiError.badRequest(validation.reason);
    }

    discount = couponDoc.calculateDiscount(subtotal);
  }

  const totalAmount = Math.max(0, subtotal - discount);
  const orderNumber = generateOrderNumber();

  // 7. Create Order document
  const order = new Order({
    orderNumber,
    student: studentId,
    items: orderItems,
    subtotal,
    discount,
    coupon: couponDoc?._id || null,
    couponCode: couponDoc?.code || null,
    totalAmount,
    currency: "INR",
    paymentMethod,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.PROCESSING,
  });

  await order.save();

  // 8. Initiate Payment transaction
  const paymentInitiation = await paymentsService.initiatePayment({
    order,
    studentId,
    paymentMethod,
  });

  order.payment = paymentInitiation.payment._id;
  await order.save();

  // 9. If total is 0 (100% discount / free courses), complete payment immediately
  if (totalAmount === 0) {
    const completed = await paymentsService.processPaymentSuccess(
      paymentInitiation.payment.transactionId,
      { providerPaymentId: "FREE_COUPON" }
    );
    return {
      order: completed.order,
      payment: completed.payment,
      checkoutDetails: {
        ...paymentInitiation.checkoutDetails,
        isFree: true,
      },
    };
  }

  return {
    order,
    payment: paymentInitiation.payment,
    checkoutDetails: paymentInitiation.checkoutDetails,
  };
}

/**
 * Student: Get personal order history
 */
async function getMyOrders(studentId, { page = 1, limit = 10 } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const query = { student: studentId };

  const [total, orders] = await Promise.all([
    Order.countDocuments(query),
    Order.find(query)
      .populate("payment", "transactionId status provider paymentMethod")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  const normalizedOrders = orders.map((o) => {
    let pStatus = o.paymentStatus;
    if (o.orderStatus === "completed" && (!pStatus || pStatus === "pending")) {
      pStatus = "paid";
    }
    return {
      ...o,
      paymentStatus: pStatus,
    };
  });

  return {
    orders: normalizedOrders,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * View single order detail (Student owner or Admin)
 */
async function getOrderById(orderId, currentUser) {
  validateOrderId(orderId);

  const order = await Order.findById(orderId)
    .populate("student", "name email")
    .populate("payment")
    .populate("coupon", "code discountPercent discountType discountValue");

  if (!order) {
    throw ApiError.notFound("Order not found");
  }

  // Authorization check: student can only view their own orders
  if (
    currentUser.role !== USER_ROLES.ADMIN &&
    order.student._id.toString() !== currentUser._id.toString()
  ) {
    throw ApiError.forbidden("You do not have permission to access this order");
  }

  return order;
}

/**
 * Admin: List all orders with filters, search, and pagination
 */
async function listAllOrders({
  search = "",
  paymentStatus = "",
  orderStatus = "",
  page = 1,
  limit = 20,
} = {}) {
  const query = {};

  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { orderNumber: { $regex: s, $options: "i" } },
      { couponCode: { $regex: s, $options: "i" } },
    ];
  }

  if (paymentStatus) query.paymentStatus = paymentStatus.toLowerCase();
  if (orderStatus) query.orderStatus = orderStatus.toLowerCase();

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, orders] = await Promise.all([
    Order.countDocuments(query),
    Order.find(query)
      .populate("student", "name email")
      .populate("payment", "transactionId status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  const normalizedOrders = orders.map((o) => {
    let pStatus = o.paymentStatus;
    if (o.orderStatus === "completed" && (!pStatus || pStatus === "pending")) {
      pStatus = "paid";
    }
    return {
      ...o,
      paymentStatus: pStatus,
    };
  });

  return {
    orders: normalizedOrders,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Instructor: Get real earnings and order transactions
 */
async function getInstructorEarnings(instructorId, { search = "", status = "", page = 1, limit = 20 } = {}) {
  const courses = await Course.find({ instructor: instructorId }, "_id title").lean();
  const courseIds = courses.map((c) => c._id);
  const courseIdStrs = new Set(courseIds.map((id) => id.toString()));

  const payouts = await Payout.find({ instructor: instructorId }).lean();
  const totalWithdrawn = payouts
    .filter((p) => p.status === "Paid")
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const pendingPayouts = payouts
    .filter((p) => ["Pending", "Approved"].includes(p.status))
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  if (courseIds.length === 0) {
    return {
      stats: {
        totalEarnings: 0,
        availableBalance: 0,
        pendingBalance: 0,
        totalWithdrawn: 0,
      },
      transactions: [],
      pagination: formatPaginationMeta(0, page, limit),
    };
  }

  // Find all orders that contain items belonging to instructor's courses
  const allOrders = await Order.find({ "items.course": { $in: courseIds } })
    .populate("student", "name email")
    .sort({ createdAt: -1 })
    .lean();

  let clearedTotal = 0;
  let pendingTotal = 0;
  const allTxns = [];

  for (const ord of allOrders) {
    for (const item of ord.items || []) {
      const isCourseMatch = item.course && courseIdStrs.has(item.course.toString());
      const isInstructorMatch = item.instructor && item.instructor.toString() === instructorId.toString();

      if (isCourseMatch || isInstructorMatch) {
        const itemPrice = Number(item.price) || 0;
        const isPaid = ord.paymentStatus === PAYMENT_STATUS.PAID;
        const isPending = ord.paymentStatus === PAYMENT_STATUS.PENDING;

        if (isPaid) {
          clearedTotal += itemPrice;
        } else if (isPending) {
          pendingTotal += itemPrice;
        }

        allTxns.push({
          id: ord.orderNumber || `TXN-${ord._id.toString().slice(-6).toUpperCase()}`,
          courseTitle: item.courseTitle || "Course",
          studentName: ord.student?.name || "Student",
          amount: itemPrice,
          date: ord.createdAt ? new Date(ord.createdAt).toISOString().split("T")[0] : "",
          status: isPaid ? "Cleared" : "Pending",
        });
      }
    }
  }

  const availableBalance = Math.max(0, clearedTotal - totalWithdrawn - pendingPayouts);

  // Filter transactions
  let filteredTxns = allTxns;
  if (status && status !== "all") {
    filteredTxns = filteredTxns.filter(
      (t) => t.status.toLowerCase() === status.toLowerCase()
    );
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filteredTxns = filteredTxns.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.courseTitle.toLowerCase().includes(q) ||
        t.studentName.toLowerCase().includes(q)
    );
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const startIndex = (pageNum - 1) * limitNum;
  const paginatedTxns = filteredTxns.slice(startIndex, startIndex + limitNum);

  return {
    stats: {
      totalEarnings: clearedTotal,
      availableBalance,
      pendingBalance: pendingTotal,
      totalWithdrawn,
    },
    transactions: paginatedTxns,
    pagination: formatPaginationMeta(filteredTxns.length, pageNum, limitNum),
  };
}

/**
 * Instructor: Get payout history and live balance
 */
async function getInstructorPayouts(instructorId, { page = 1, limit = 20 } = {}) {
  const earningsData = await getInstructorEarnings(instructorId, { limit: 1 });
  const availableBalance = earningsData.stats.availableBalance;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, payouts] = await Promise.all([
    Payout.countDocuments({ instructor: instructorId }),
    Payout.find({ instructor: instructorId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  const mappedPayouts = payouts.map((p) => ({
    id: p.payoutNumber,
    amount: p.amount,
    requestDate: p.requestDate ? new Date(p.requestDate).toISOString().split("T")[0] : "",
    method: p.accountDetails ? `${p.method} (${p.accountDetails})` : p.method,
    status: p.status,
  }));

  return {
    availableBalance,
    payouts: mappedPayouts,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Instructor: Request new payout
 */
async function requestInstructorPayout(instructorId, { amount, method = "Direct Bank Transfer", accountDetails = "" } = {}) {
  const earningsData = await getInstructorEarnings(instructorId, { limit: 1 });
  const availableBalance = earningsData.stats.availableBalance;

  const numAmount = Number(amount);
  if (!numAmount || isNaN(numAmount) || numAmount < 25) {
    throw ApiError.badRequest("Minimum payout request is $25");
  }

  if (numAmount > availableBalance) {
    throw ApiError.badRequest(
      `Requested payout of $${numAmount} exceeds available balance of $${availableBalance}`
    );
  }

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  const payoutNumber = `PAY-${datePart}-${randomPart}`;

  const payout = await Payout.create({
    payoutNumber,
    instructor: instructorId,
    amount: numAmount,
    method: method || "Direct Bank Transfer",
    accountDetails: accountDetails || "",
    status: "Pending",
    requestDate: new Date(),
  });

  return {
    id: payout.payoutNumber,
    amount: payout.amount,
    requestDate: new Date(payout.requestDate).toISOString().split("T")[0],
    method: payout.accountDetails ? `${payout.method} (${payout.accountDetails})` : payout.method,
    status: payout.status,
  };
}

module.exports = {
  checkout,
  getMyOrders,
  getOrderById,
  listAllOrders,
  getInstructorEarnings,
  getInstructorPayouts,
  requestInstructorPayout,
};

