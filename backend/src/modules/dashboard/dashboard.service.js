const mongoose = require("mongoose");
const User = require("../../models/User.model");
const Course = require("../../models/Course.model");
const Enrollment = require("../../models/Enrollment.model");
const Order = require("../../models/Order.model");
const Review = require("../../models/Review.model");
const Certificate = require("../../models/Certificate.model");
const Notification = require("../../models/Notification.model");
const SupportTicket = require("../../models/SupportTicket.model");
const ActivityLog = require("../../models/ActivityLog.model");
const Progress = require("../../models/Progress.model");
const Category = require("../../models/Category.model");
const { InstructorApplication } = require("../../models/InstructorApplication.model");
const { USER_ROLES, COURSE_STATUS } = require("../../config/constants.config");

/**
 * Admin: Platform-wide analytics derived directly from database
 */
async function getAdminDashboardStats() {
  const [
    totalStudents,
    totalInstructors,
    totalCourses,
    pendingCourseApprovals,
    totalOrders,
    revenueAgg,
    totalEnrollments,
    openTicketsCount,
    recentOrders,
    pendingApprovalsList,
    recentActivity,
    pendingApplications,
  ] = await Promise.all([
    User.countDocuments({ role: USER_ROLES.STUDENT }),
    User.countDocuments({ role: USER_ROLES.INSTRUCTOR }),
    Course.countDocuments({
      status: COURSE_STATUS.PUBLISHED,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    }),
    Course.countDocuments({ status: COURSE_STATUS.PENDING_APPROVAL }),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { paymentStatus: "paid" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]),
    Enrollment.countDocuments({ status: { $in: ["active", "completed"] } }),
    SupportTicket.countDocuments({
      status: { $in: ["Open", "open", "In Progress", "in_progress"] },
    }),
    Order.find()
      .populate("student", "name email")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Course.find({ status: COURSE_STATUS.PENDING_APPROVAL })
      .populate("instructor", "name email")
      .limit(5)
      .lean(),
    ActivityLog.find()
      .populate("actor", "name role")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    InstructorApplication.countDocuments({ status: "Pending Review" }),
  ]);

  const totalRevenue = revenueAgg[0]?.total || 0;

  // 1. Revenue Analytics (6 months)
  const revBuckets = generateDateBuckets("6m");
  const paidOrders = await Order.find({ paymentStatus: "paid" }).lean();
  const revenueAnalytics = revBuckets.map((b) => {
    const bStart = b.start.getTime();
    const bEnd = b.end.getTime();
    const rev = paidOrders
      .filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= bStart && t <= bEnd;
      })
      .reduce((s, o) => s + (o.totalAmount || 0), 0);
    return {
      month: b.label,
      revenue: rev,
      payouts: 0,
    };
  });

  // 2. User Growth (6 months)
  const allUsers = await User.find({}).lean();
  const userGrowth = revBuckets.map((b) => {
    const bStart = b.start.getTime();
    const bEnd = b.end.getTime();
    const matching = allUsers.filter((u) => {
      const t = new Date(u.createdAt).getTime();
      return t >= bStart && t <= bEnd;
    });
    return {
      month: b.label,
      students: matching.filter((u) => u.role === USER_ROLES.STUDENT).length,
      instructors: matching.filter((u) => u.role === USER_ROLES.INSTRUCTOR).length,
    };
  });

  // 3. Enrollments by Category
  const enrollmentsDocs = await Enrollment.find({ status: { $in: ["active", "completed"] } })
    .populate({
      path: "course",
      populate: { path: "category", select: "name slug" },
    })
    .lean();

  const catMap = new Map();
  enrollmentsDocs.forEach((e) => {
    const catName = e.course?.category?.name || "Web Development";
    catMap.set(catName, (catMap.get(catName) || 0) + 1);
  });
  const enrollmentsByCategory = Array.from(catMap.entries()).map(([category, count]) => ({
    category,
    enrollments: count,
  }));

  // 4. Daily Sales (7 days)
  const dailyBuckets = generateDateBuckets("7d");
  const dailySales = dailyBuckets.map((b) => {
    const bStart = b.start.getTime();
    const bEnd = b.end.getTime();
    const daySum = paidOrders
      .filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= bStart && t <= bEnd;
      })
      .reduce((s, o) => s + (o.totalAmount || 0), 0);
    return {
      day: b.label,
      sales: daySum,
    };
  });

  return {
    stats: {
      totalRevenue,
      totalStudents,
      totalInstructors,
      totalCourses,
      totalOrders,
      totalEnrollments,
      pendingCourseApprovals,
      openTicketsCount,
      pendingApplications,
    },
    revenueAnalytics,
    userGrowth,
    enrollmentsByCategory,
    dailySales,
    recentOrders,
    pendingApprovalsList,
    recentActivity,
  };
}

/**
 * Helper: Generate date buckets for analytics intervals
 */
function generateDateBuckets(range) {
  const now = new Date();
  const buckets = [];

  if (range === "7d") {
    // 7 daily buckets ending today
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      buckets.push({ label, start, end });
    }
  } else if (range === "30d") {
    // 4 weekly buckets matching Week 1 to Week 4
    for (let i = 3; i >= 0; i--) {
      const endDaysAgo = i * 7;
      const startDaysAgo = (i + 1) * 7 + (i === 3 ? 2 : 0);
      const end = new Date(now);
      end.setDate(end.getDate() - endDaysAgo);
      end.setHours(23, 59, 59, 999);

      const start = new Date(now);
      start.setDate(start.getDate() - startDaysAgo + 1);
      start.setHours(0, 0, 0, 0);

      const label = `Week ${4 - i}`;
      buckets.push({ label, start, end });
    }
  } else if (range === "12m") {
    // 12 monthly buckets ending with current month
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      const label = d.toLocaleDateString("en-US", { month: "short" });
      buckets.push({ label, start, end });
    }
  } else {
    // Default 6m: 6 monthly buckets ending with current month
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      const label = d.toLocaleDateString("en-US", { month: "short" });
      buckets.push({ label, start, end });
    }
  }

  return buckets;
}

/**
 * Helper: Calculate time series for revenue and student enrollments
 */
async function getInstructorTimeSeries(instructorId, courseIds, range = "6m") {
  const buckets = generateDateBuckets(range);
  if (!courseIds || courseIds.length === 0) {
    return {
      periodRevenue: 0,
      periodEnrollments: 0,
      series: buckets.map((b) => ({ label: b.label, revenue: 0, enrollments: 0 })),
    };
  }

  const windowStart = buckets[0].start;
  const windowEnd = buckets[buckets.length - 1].end;

  const [windowOrders, windowEnrollments] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
          createdAt: { $gte: windowStart, $lte: windowEnd },
        },
      },
      { $unwind: "$items" },
      {
        $match: {
          $or: [
            { "items.instructor": new mongoose.Types.ObjectId(instructorId) },
            { "items.course": { $in: courseIds } },
          ],
        },
      },
      {
        $project: {
          price: "$items.price",
          createdAt: 1,
        },
      },
    ]),
    Enrollment.find({
      course: { $in: courseIds },
      status: { $ne: "cancelled" },
      enrolledAt: { $gte: windowStart, $lte: windowEnd },
    })
      .select("enrolledAt")
      .lean(),
  ]);

  let periodRevenue = 0;
  let periodEnrollments = 0;

  const series = buckets.map((bucket) => {
    const bStart = bucket.start.getTime();
    const bEnd = bucket.end.getTime();

    const rev = windowOrders
      .filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= bStart && t <= bEnd;
      })
      .reduce((sum, o) => sum + (o.price || 0), 0);

    const enr = windowEnrollments.filter((e) => {
      const t = new Date(e.enrolledAt).getTime();
      return t >= bStart && t <= bEnd;
    }).length;

    periodRevenue += rev;
    periodEnrollments += enr;

    return {
      label: bucket.label,
      revenue: rev,
      enrollments: enr,
    };
  });

  return {
    periodRevenue,
    periodEnrollments,
    series,
  };
}

/**
 * Helper: Calculate month-over-month growth trends
 */
async function getInstructorTrends(instructorId, courseIds) {
  if (!courseIds || courseIds.length === 0) {
    return { revenueTrend: null, studentsTrend: null };
  }

  const now = new Date();
  const curMonthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const curMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const [curRevAgg, prevRevAgg, curStudents, prevStudents] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
          createdAt: { $gte: curMonthStart, $lte: curMonthEnd },
        },
      },
      { $unwind: "$items" },
      {
        $match: {
          $or: [
            { "items.instructor": new mongoose.Types.ObjectId(instructorId) },
            { "items.course": { $in: courseIds } },
          ],
        },
      },
      { $group: { _id: null, total: { $sum: "$items.price" } } },
    ]),
    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
          createdAt: { $gte: prevMonthStart, $lte: prevMonthEnd },
        },
      },
      { $unwind: "$items" },
      {
        $match: {
          $or: [
            { "items.instructor": new mongoose.Types.ObjectId(instructorId) },
            { "items.course": { $in: courseIds } },
          ],
        },
      },
      { $group: { _id: null, total: { $sum: "$items.price" } } },
    ]),
    Enrollment.distinct("student", {
      course: { $in: courseIds },
      status: { $ne: "cancelled" },
      enrolledAt: { $gte: curMonthStart, $lte: curMonthEnd },
    }),
    Enrollment.distinct("student", {
      course: { $in: courseIds },
      status: { $ne: "cancelled" },
      enrolledAt: { $gte: prevMonthStart, $lte: prevMonthEnd },
    }),
  ]);

  const curRev = curRevAgg[0]?.total || 0;
  const prevRev = prevRevAgg[0]?.total || 0;
  const curStuCount = curStudents.length;
  const prevStuCount = prevStudents.length;

  let revenueTrend = null;
  if (prevRev > 0) {
    const diff = Math.round(((curRev - prevRev) / prevRev) * 100);
    revenueTrend = `${diff >= 0 ? "+" : ""}${diff}%`;
  }

  let studentsTrend = null;
  if (prevStuCount > 0) {
    const diff = Math.round(((curStuCount - prevStuCount) / prevStuCount) * 100);
    studentsTrend = `${diff >= 0 ? "+" : ""}${diff}% this month`;
  }

  return { revenueTrend, studentsTrend };
}

/**
 * Instructor: Personalized analytics for courses owned by the instructor
 */
async function getInstructorDashboardStats(instructorId, range = "6m") {
  const courses = await Course.find({ instructor: instructorId }).lean();
  const courseIds = courses.map((c) => c._id);

  const totalCourses = courses.length;
  const publishedCourses = courses.filter((c) => c.status === COURSE_STATUS.PUBLISHED);
  const publishedCount = publishedCourses.length;
  const draftCount = courses.filter((c) => c.status === COURSE_STATUS.DRAFT).length;
  const pendingApprovalCount = courses.filter((c) => c.status === COURSE_STATUS.PENDING_APPROVAL).length;

  const [
    uniqueStudents,
    totalEnrollments,
    reviewsAgg,
    earningsAgg,
    timeSeriesData,
    trends,
    popularCoursesData,
    recentEnrollments,
    recentReviews,
  ] = await Promise.all([
    // Unique learners: each student counted once
    courseIds.length > 0
      ? Enrollment.distinct("student", {
          course: { $in: courseIds },
          status: { $ne: "cancelled" },
        })
      : [],
    // Total enrollments
    courseIds.length > 0
      ? Enrollment.countDocuments({
          course: { $in: courseIds },
          status: { $ne: "cancelled" },
        })
      : 0,
    // Real review ratings
    courseIds.length > 0
      ? Review.aggregate([
          { $match: { course: { $in: courseIds }, status: "published" } },
          { $group: { _id: null, avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
        ])
      : [],
    // Lifetime earnings from paid orders
    courseIds.length > 0
      ? Order.aggregate([
          { $match: { paymentStatus: "paid" } },
          { $unwind: "$items" },
          {
            $match: {
              $or: [
                { "items.instructor": new mongoose.Types.ObjectId(instructorId) },
                { "items.course": { $in: courseIds } },
              ],
            },
          },
          { $group: { _id: null, total: { $sum: "$items.price" } } },
        ])
      : [],
    // Real time series data
    getInstructorTimeSeries(instructorId, courseIds, range),
    // Growth trends (null if no prior comparison)
    getInstructorTrends(instructorId, courseIds),
    // Popular courses with real enrollment count & revenue
    Promise.all(
      publishedCourses.slice(0, 5).map(async (c) => {
        const studentsCount = await Enrollment.countDocuments({
          course: c._id,
          status: { $ne: "cancelled" },
        });
        const revAgg = await Order.aggregate([
          { $match: { paymentStatus: "paid" } },
          { $unwind: "$items" },
          { $match: { "items.course": c._id } },
          { $group: { _id: null, total: { $sum: "$items.price" } } },
        ]);
        return {
          id: c._id,
          title: c.title,
          slug: c.slug,
          thumbnail: c.thumbnail,
          price: c.price,
          studentsCount,
          rating: c.rating || 0,
          revenue: revAgg[0]?.total || 0,
        };
      })
    ),
    // Real recent enrollments
    courseIds.length > 0
      ? Enrollment.find({
          course: { $in: courseIds },
          status: { $ne: "cancelled" },
        })
          .populate("student", "name email")
          .populate("course", "title slug")
          .sort({ enrolledAt: -1 })
          .limit(5)
          .lean()
      : [],
    // Real recent student reviews
    courseIds.length > 0
      ? Review.find({ course: { $in: courseIds }, status: "published" })
          .populate("student", "name avatar")
          .populate("course", "title")
          .sort({ createdAt: -1 })
          .limit(5)
          .lean()
      : [],
  ]);

  const totalStudents = uniqueStudents.length;
  const avgRating =
    reviewsAgg.length > 0 && reviewsAgg[0].count > 0
      ? Math.round(reviewsAgg[0].avgRating * 10) / 10
      : null;
  const totalReviews = reviewsAgg[0]?.count || 0;
  const totalEarnings = earningsAgg[0]?.total || 0;

  // Course performance points for horizontal bar chart
  const coursePerformance = popularCoursesData.map((c) => ({
    name: c.title.length > 20 ? `${c.title.slice(0, 18)}…` : c.title,
    students: c.studentsCount,
  }));

  // Sort popular courses by actual students
  popularCoursesData.sort((a, b) => b.studentsCount - a.studentsCount);

  return {
    stats: {
      totalCourses,
      publishedCount,
      draftCount,
      pendingApprovalCount,
      totalStudents,
      totalEnrollments,
      avgRating,
      totalReviews,
      totalEarnings,
      revenueTrend: trends.revenueTrend,
      studentsTrend: trends.studentsTrend,
    },
    series: timeSeriesData.series,
    coursePerformance,
    popularCourses: popularCoursesData,
    recentEnrollments: recentEnrollments.map((e) => ({
      _id: e._id,
      student: e.student,
      course: e.course,
      enrolledAt: e.enrolledAt,
      status: e.status,
    })),
    recentReviews: recentReviews.map((r) => ({
      _id: r._id,
      rating: r.rating,
      comment: r.comment,
      student: r.student,
      course: r.course,
      createdAt: r.createdAt,
    })),
    courses: courses.map((c) => ({
      id: c._id,
      title: c.title,
      slug: c.slug,
      status: c.status,
      price: c.price,
      studentsCount: c.studentsCount || 0,
      rating: c.rating || 0,
      reviewCount: c.reviewCount || 0,
    })),
  };
}

/**
 * Instructor: Dedicated Analytics metrics and graphs with range filtering
 */
async function getInstructorAnalytics(instructorId, range = "30d") {
  const courses = await Course.find({ instructor: instructorId }).lean();
  const courseIds = courses.map((c) => c._id);
  const publishedCourses = courses.filter((c) => c.status === COURSE_STATUS.PUBLISHED);

  const [
    uniqueStudents,
    reviewsAgg,
    activeOrCompletedEnrollments,
    timeSeriesData,
    coursePerformance,
  ] = await Promise.all([
    // Unique learners: each student counted once
    courseIds.length > 0
      ? Enrollment.distinct("student", {
          course: { $in: courseIds },
          status: { $ne: "cancelled" },
        })
      : [],
    // Real review ratings
    courseIds.length > 0
      ? Review.aggregate([
          { $match: { course: { $in: courseIds }, status: "published" } },
          { $group: { _id: null, avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
        ])
      : [],
    // Active/completed enrollments for completion rate calculation
    courseIds.length > 0
      ? Enrollment.find({
          course: { $in: courseIds },
          status: { $in: ["active", "completed"] },
        })
          .select("status progressPercent")
          .lean()
      : [],
    // Real time series data for the selected range
    getInstructorTimeSeries(instructorId, courseIds, range),
    // Course-wise performance
    Promise.all(
      publishedCourses.slice(0, 5).map(async (c) => {
        const students = await Enrollment.countDocuments({
          course: c._id,
          status: { $ne: "cancelled" },
        });
        return {
          name: c.title.length > 20 ? `${c.title.slice(0, 18)}…` : c.title,
          students,
        };
      })
    ),
  ]);

  const totalStudents = uniqueStudents.length;
  const avgRating =
    reviewsAgg.length > 0 && reviewsAgg[0].count > 0
      ? Math.round(reviewsAgg[0].avgRating * 10) / 10
      : null;
  const totalReviews = reviewsAgg[0]?.count || 0;

  // Completion rate calculation from actual enrollment progress
  let completionRate = null;
  if (activeOrCompletedEnrollments.length > 0) {
    const totalProgress = activeOrCompletedEnrollments.reduce((sum, e) => {
      const p = e.status === "completed" ? 100 : (e.progressPercent || 0);
      return sum + p;
    }, 0);
    completionRate = Math.round(totalProgress / activeOrCompletedEnrollments.length);
  }

  return {
    stats: {
      periodRevenue: timeSeriesData.periodRevenue,
      totalStudents,
      totalEnrollments: timeSeriesData.periodEnrollments,
      completionRate,
      avgRating,
      totalReviews,
      totalCourses: courses.length,
      publishedCount: publishedCourses.length,
    },
    series: timeSeriesData.series,
    coursePerformance,
    range,
  };
}

/**
 * Student: Personalized dashboard summary
 */
async function getStudentDashboardStats(studentId) {
  const [
    enrollments,
    certificatesCount,
    unreadNotificationsCount,
    recentOrders,
    progressDocs,
  ] = await Promise.all([
    Enrollment.find({ student: studentId, status: { $ne: "cancelled" } })
      .populate({
        path: "course",
        select: "title slug thumbnail level duration price instructor startDate expiresAt",
        populate: { path: "instructor", select: "name" },
      })
      .sort({ updatedAt: -1 })
      .lean(),
    Certificate.countDocuments({ student: studentId, status: "valid" }),
    Notification.countDocuments({ recipient: studentId, isRead: false }),
    Order.find({ student: studentId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Progress.find({ student: studentId }).lean(),
  ]);

  const progressMap = new Map();
  for (const p of progressDocs) {
    progressMap.set(p.course.toString(), p);
  }

  const enrolledCount = enrollments.length;
  const completedCount = enrollments.filter((e) => e.status === "completed").length;
  const activeCount = enrollments.filter((e) => e.status === "active").length;

  const coursesWithProgress = enrollments.map((e) => {
    const p = progressMap.get(e.course?._id?.toString());
    const fallbackExpiry = e.enrolledAt
      ? new Date(new Date(e.enrolledAt).setFullYear(new Date(e.enrolledAt).getFullYear() + 1))
      : null;
    return {
      enrollmentId: e._id,
      course: e.course,
      status: e.status,
      percent: p?.percent || e.progressPercent || 0,
      enrolledAt: e.enrolledAt,
      expiresAt: e.expiresAt || e.course?.expiresAt || fallbackExpiry,
      completedAt: e.completedAt,
    };
  });

  return {
    stats: {
      enrolledCount,
      activeCount,
      completedCount,
      certificatesCount,
      unreadNotificationsCount,
    },
    courses: coursesWithProgress,
    recentOrders,
  };
}

module.exports = {
  getAdminDashboardStats,
  getInstructorDashboardStats,
  getInstructorAnalytics,
  getStudentDashboardStats,
};

