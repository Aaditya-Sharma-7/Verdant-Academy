const express = require("express");
const ApiResponse = require("./utils/apiResponse");
const env = require("./config/env.config");
const { isDatabaseConnected } = require("./database/database");
const authRoutes = require("./modules/auth/auth.routes");
const adminRoutes = require("./modules/admin/admin.routes");
const categoriesRoutes = require("./modules/categories/categories.routes");
const coursesRoutes = require("./modules/courses/courses.routes");
const lessonsRoutes = require("./modules/lessons/lessons.routes");
const classroomRoutes = require("./modules/classroom/classroom.routes");
const uploadsRoutes = require("./modules/uploads/uploads.routes");
const couponsRoutes = require("./modules/coupons/coupons.routes");
const cartRoutes = require("./modules/cart/cart.routes");
const ordersRoutes = require("./modules/orders/orders.routes");
const paymentsRoutes = require("./modules/payments/payments.routes");
const enrollmentsRoutes = require("./modules/enrollments/enrollments.routes");
const progressRoutes = require("./modules/progress/progress.routes");
const reviewsRoutes = require("./modules/reviews/reviews.routes");
const certificatesRoutes = require("./modules/certificates/certificates.routes");
const dashboardRoutes = require("./modules/dashboard/dashboard.routes");
const analyticsRoutes = require("./modules/analytics/analytics.routes");
const notificationsRoutes = require("./modules/notifications/notifications.routes");
const announcementsRoutes = require("./modules/announcements/announcements.routes");
const bannersRoutes = require("./modules/banners/banners.routes");
const supportRoutes = require("./modules/support/support.routes");
const instructorApplicationsRoutes = require("./modules/instructorApplications/instructorApplications.routes");

const router = express.Router();

/**
 * Health Check Endpoint
 * GET /api/v1/health
 * Returns truthful operational status of the service
 */
router.get("/health", (req, res) => {
  const healthData = {
    status: "healthy",
    uptime: `${process.uptime().toFixed(2)}s`,
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
    version: "1.0.0",
    service: "Verdant Academy REST API",
    database: isDatabaseConnected() ? "connected" : "disconnected",
  };

  return ApiResponse.success(
    res,
    200,
    "Verdant Academy API is operational",
    healthData
  );
});

// Authentication and session management
router.use("/auth", authRoutes);

// Role-based Admin management
router.use("/admin", adminRoutes);

// Categories module (Public and Admin)
router.use("/categories", categoriesRoutes);

// Courses module (Public, Instructor, Admin)
router.use("/courses", coursesRoutes);

// Lessons module (Public outline, Enrolled/Privileged media, Instructor, Admin)
router.use("/lessons", lessonsRoutes);

// Course Classroom module (Recorded Classes, Course Announcements, Notices, Study Materials)
router.use("/classroom", classroomRoutes);

// Uploads module (Instructor, Admin)
router.use("/uploads", uploadsRoutes);

// Coupons module (Public validation, Admin management)
router.use("/coupons", couponsRoutes);

// Cart module (Student, Admin)
router.use("/cart", cartRoutes);

// Orders module (Student checkout, Student history, Admin management)
router.use("/orders", ordersRoutes);

// Payments module (Webhook, Client verification, Admin management)
router.use("/payments", paymentsRoutes);

// Enrollments module (My learning, Free enrollment, Course students)
router.use("/enrollments", enrollmentsRoutes);

// Progress module (Lesson completion, Course percentage)
router.use("/progress", progressRoutes);

// Reviews module (Course reviews, Ratings, Moderation)
router.use("/reviews", reviewsRoutes);

// Certificates module (Generation, Download, Public verification)
router.use("/certificates", certificatesRoutes);

// Dashboard module (Admin, Instructor, Student role summaries)
router.use("/dashboard", dashboardRoutes);

// Course Analytics & Student Performance module
router.use("/analytics", analyticsRoutes);

// Notifications module (Student & user in-app notifications)
router.use("/notifications", notificationsRoutes);

// Announcements module (Public active, Admin management)
router.use("/announcements", announcementsRoutes);

// Banners module (Public active, Admin management)
router.use("/banners", bannersRoutes);

// Support module (Tickets, replies, Admin moderation)
router.use("/support", supportRoutes);

// Instructor Applications module (Public apply, Admin review)
router.use("/instructor-applications", instructorApplicationsRoutes);

module.exports = router;

