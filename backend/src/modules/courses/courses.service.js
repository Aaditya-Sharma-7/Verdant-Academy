const mongoose = require("mongoose");
const Course = require("../../models/Course.model");
const Category = require("../../models/Category.model");
const User = require("../../models/User.model");
const Enrollment = require("../../models/Enrollment.model");
const Notification = require("../../models/Notification.model");
const ActivityLog = require("../../models/ActivityLog.model");
const notificationsService = require("../notifications/notifications.service");
const env = require("../../config/env.config");
const ApiError = require("../../utils/apiError");
const { COURSE_STATUS, CATEGORY_STATUS, USER_ROLES } = require("../../config/constants.config");
const { slugify } = require("../../utils/slug");
const { formatPaginationMeta } = require("../../utils/pagination");

async function notifyAdminsCourseSubmitted(course, instructorUser) {
  try {
    const admins = await User.find({ role: USER_ROLES.ADMIN });
    const instructorName = instructorUser?.name || "Instructor";
    const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";

    for (const admin of admins) {
      await notificationsService.sendNotification({
        recipient: admin._id,
        recipientEmail: admin.email,
        recipientName: admin.name,
        title: "New Course Pending Approval",
        message: `${instructorName} submitted "${course.title}" for editorial review.`,
        type: "Course Update",
        href: "/admin/course-approvals",
        actionUrl: `${frontendUrl}/admin/course-approvals`,
        actionText: "Review Course",
      });
    }

    if (course.instructor) {
      await notificationsService.sendNotification({
        recipient: course.instructor,
        recipientEmail: instructorUser?.email,
        recipientName: instructorName,
        title: "Course Submitted for Approval",
        message: `Your course "${course.title}" has been submitted for editorial review. You will receive an update once reviewed.`,
        type: "info",
        href: "/instructor/courses",
        actionUrl: `${frontendUrl}/instructor/courses`,
        actionText: "View My Courses",
      });
    }
  } catch (err) {
    console.warn("Failed to notify of course submission:", err.message);
  }
}

async function notifyInstructorCourseDecision(course, action, reason = "") {
  try {
    if (!course.instructor) return;
    const isApproved = action === "approved";
    const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";

    await notificationsService.sendNotification({
      recipient: course.instructor,
      title: isApproved ? "Course Approved & Published!" : "Course Submission Rejected",
      message: isApproved
        ? `Congratulations! Your course "${course.title}" has been approved and published to the catalog.`
        : `Your course "${course.title}" requires revisions: ${reason || "Does not meet publication standards."}`,
      type: isApproved ? "success" : "warning",
      href: "/instructor/courses",
      actionUrl: `${frontendUrl}/instructor/courses`,
      actionText: isApproved ? "Manage Courses" : "Review Revisions",
    });
  } catch (err) {
    console.warn("Failed to notify instructor of course decision:", err.message);
  }
}

/**
 * Helper to validate course ObjectId format
 */
function validateCourseId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid course ID format: '${id}'.`);
  }
}

function computeOneYearLater(fromDate = new Date()) {
  const d = new Date(fromDate);
  d.setFullYear(d.getFullYear() + 1);
  return d;
}

function normalizeDateInput(dateVal, isEndOfDay = false) {
  if (!dateVal) return null;
  if (typeof dateVal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateVal.trim())) {
    const suffix = isEndOfDay ? "T23:59:59.999Z" : "T00:00:00.000Z";
    return new Date(`${dateVal.trim()}${suffix}`);
  }
  return new Date(dateVal);
}

function parseScheduleDates(startDateInput, expiresAtInput, defaultStart = new Date()) {
  const start = startDateInput ? normalizeDateInput(startDateInput, false) : new Date(defaultStart);
  if (!start || isNaN(start.getTime())) {
    throw ApiError.badRequest("Invalid starting date provided.");
  }

  const expiry = expiresAtInput ? normalizeDateInput(expiresAtInput, true) : computeOneYearLater(start);
  if (!expiry || isNaN(expiry.getTime())) {
    throw ApiError.badRequest("Invalid expiry date provided.");
  }

  if (expiry <= start) {
    throw ApiError.badRequest("Course expiry date must be after the starting date.");
  }

  return { startDate: start, expiresAt: expiry };
}

/**
 * Automatically transition published courses whose expiry date has passed to 'expired'
 * so they are immediately removed from public catalog and listings.
 */
async function expireOutdatedCourses() {
  try {
    const now = new Date();
    await Course.updateMany(
      {
        status: COURSE_STATUS.PUBLISHED,
        expiresAt: { $ne: null, $lte: now },
      },
      {
        $set: { status: COURSE_STATUS.EXPIRED },
      }
    );
  } catch (err) {
    console.warn("Failed to sync expired courses:", err.message);
  }
}

/**
 * Helper to ensure a unique slug for courses
 */
async function generateUniqueCourseSlug(title, currentId = null) {
  const baseSlug = slugify(title);
  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const query = { slug };
    if (currentId) {
      query._id = { $ne: currentId };
    }
    const existing = await Course.findOne(query);
    if (!existing) break;
    slug = `${baseSlug}-${counter++}`;
  }

  return slug;
}

/**
 * Public: Browse published courses with search, filtering, and pagination
 */
async function getPublicCourses({
  search = "",
  category = "",
  level = "",
  price = "",
  sort = "newest",
  page = 1,
  limit = 12,
} = {}) {
  await expireOutdatedCourses();

  // CRITICAL SECURITY RULE: Only published & non-expired courses are returned to public
  const now = new Date();
  const expiryCondition = {
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  };
  const query = {
    status: COURSE_STATUS.PUBLISHED,
  };

  // Category filter (supports either ObjectId or category slug)
  if (category && category.trim()) {
    const catInput = category.trim();
    if (mongoose.Types.ObjectId.isValid(catInput)) {
      query.category = catInput;
    } else {
      const catDoc = await Category.findOne({ slug: catInput.toLowerCase() });
      if (catDoc) {
        query.category = catDoc._id;
      } else {
        // Unknown category slug returns 0 results
        return {
          items: [],
          pagination: formatPaginationMeta(0, page, limit),
        };
      }
    }
  }

  // Level filter
  if (level && level.trim() && level !== "all") {
    query.level = level.trim().toLowerCase();
  }

  // Price filter
  if (price === "free") {
    query.price = 0;
  } else if (price === "paid") {
    query.price = { $gt: 0 };
  }

  // Safe search
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$and = [
      expiryCondition,
      {
        $or: [
          { title: { $regex: escaped, $options: "i" } },
          { subtitle: { $regex: escaped, $options: "i" } },
          { description: { $regex: escaped, $options: "i" } },
          { tags: { $regex: escaped, $options: "i" } },
        ],
      },
    ];
  } else {
    query.$or = expiryCondition.$or;
  }

  // Sorting
  const sortMap = {
    popular: { studentsCount: -1, rating: -1 },
    newest: { publishedAt: -1, createdAt: -1 },
    rating: { rating: -1, reviewCount: -1 },
    "price-low": { price: 1 },
    "price-high": { price: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const skip = (page - 1) * limit;

  const [courses, total] = await Promise.all([
    Course.find(query)
      .populate("category", "name slug iconName image")
      .populate("instructor", "name email avatar headline bio")
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Course.countDocuments(query),
  ]);

  return {
    items: courses.map((c) => c.toJSON()),
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Public & Authenticated: View course detail by slug or ID
 * Only returns unpublished courses if the requester is the owner instructor or an admin.
 */
async function getCourseBySlugOrId(slugOrId, user = null) {
  await expireOutdatedCourses();

  const rawInput = String(slugOrId || "").trim();
  const normalizedSlug = rawInput.toLowerCase().replace(/[\s_]+/g, "-");
  const isObjectId = mongoose.Types.ObjectId.isValid(rawInput);
  const escaped = rawInput.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const query = isObjectId
    ? {
        $or: [
          { _id: rawInput },
          { slug: normalizedSlug },
          { slug: rawInput.toLowerCase() },
        ],
      }
    : {
        $or: [
          { slug: normalizedSlug },
          { slug: rawInput.toLowerCase() },
          { title: { $regex: new RegExp(`^${escaped}$`, "i") } },
        ],
      };

  const course = await Course.findOne(query)
    .populate("category", "name slug iconName image")
    .populate("instructor", "name email avatar headline bio");

  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  const isExpired = course.expiresAt && new Date(course.expiresAt) <= new Date();

  // If not published or expired, verify requester ownership or admin privileges
  if (course.status !== COURSE_STATUS.PUBLISHED || isExpired) {
    const isOwner = user && course.instructor && course.instructor._id.toString() === user._id.toString();
    const isAdmin = user && user.role === USER_ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      throw ApiError.notFound("Course not found or has expired.");
    }
  }

  return course.toJSON();
}

/**
 * Instructor: View own courses
 */
async function getInstructorCourses(instructorUser, { status = "", search = "", page = 1, limit = 20 } = {}) {
  await expireOutdatedCourses();
  const userIds = [instructorUser._id];
  if (instructorUser.email) {
    try {
      const matchUsers = await User.find({ email: instructorUser.email.toLowerCase() }).select("_id");
      matchUsers.forEach((u) => {
        if (!userIds.some((id) => id.toString() === u._id.toString())) {
          userIds.push(u._id);
        }
      });
    } catch {
      // ignore
    }
  }

  const query = { instructor: { $in: userIds } };

  if (status && status !== "all") {
    const s = String(status).toLowerCase().replace(/\s+/g, "_");
    query.status = s === "pending" ? COURSE_STATUS.PENDING_APPROVAL : s;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { subtitle: { $regex: escaped, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const [courses, total] = await Promise.all([
    Course.find(query)
      .populate("category", "name slug iconName image")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Course.countDocuments(query),
  ]);

  const courseIds = courses.map((c) => c._id);
  const activeEnrollmentCounts = await Enrollment.aggregate([
    { $match: { course: { $in: courseIds }, status: "active" } },
    { $group: { _id: "$course", count: { $sum: 1 } } },
  ]);
  const countMap = new Map();
  activeEnrollmentCounts.forEach((e) => countMap.set(e._id.toString(), e.count));

  const items = courses.map((c) => {
    const json = c.toJSON();
    const realCount = countMap.get(c._id.toString());
    if (typeof realCount === "number") {
      json.studentsCount = realCount;
    }
    return json;
  });

  return {
    items,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Instructor: Create course draft or submitted course
 */
async function createCourse(instructorUser, data) {
  // Validate Category reference
  let categoryId = data.category;
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    const searchVal = String(data.category).trim();
    let catDoc = await Category.findOne({ slug: searchVal.toLowerCase() });
    if (!catDoc) {
      catDoc = await Category.findOne({ name: { $regex: new RegExp(`^${searchVal}$`, "i") } });
    }
    if (!catDoc) {
      throw ApiError.badRequest(`Category '${data.category}' does not exist.`);
    }
    categoryId = catDoc._id;
  } else {
    const catDoc = await Category.findById(categoryId);
    if (!catDoc) {
      throw ApiError.badRequest("Selected category does not exist.");
    }
  }

  const slug = await generateUniqueCourseSlug(data.title);

  const rawStatus = String(data.status || "").toLowerCase().replace(/\s+/g, "_");
  const isPending =
    rawStatus === "pending_approval" ||
    rawStatus === "pending" ||
    data.isSubmitting === true;

  const initialStatus = isPending ? COURSE_STATUS.PENDING_APPROVAL : COURSE_STATUS.DRAFT;

  const course = await Course.create({
    title: data.title.trim(),
    slug,
    subtitle: data.subtitle ? data.subtitle.trim() : "",
    description: data.description.trim(),
    longDescription: Array.isArray(data.longDescription) ? data.longDescription : [],
    category: categoryId,
    instructor: instructorUser._id,
    level: data.level || "beginner",
    language: data.language || "English",
    thumbnail: data.thumbnail || "",
    previewVideo: data.previewVideo || "",
    price: Number(data.price) || 0,
    originalPrice: data.originalPrice ? Number(data.originalPrice) : Number(data.price) || 0,
    discount: data.discount ? Number(data.discount) : 0,
    durationHours: data.durationHours !== undefined ? Math.max(0, Number(data.durationHours) || 0) : 0,
    durationLabel: typeof data.durationLabel === "string" ? data.durationLabel.trim() : "",
    learningOutcomes: Array.isArray(data.learningOutcomes) ? data.learningOutcomes : [],
    requirements: Array.isArray(data.requirements) ? data.requirements : [],
    tags: Array.isArray(data.tags) ? data.tags : [],
    techStack: Array.isArray(data.techStack) ? data.techStack : [],
    projects: Array.isArray(data.projects) ? data.projects : [],
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    plannedModules: Array.isArray(data.plannedModules) ? data.plannedModules : [],
    curriculum: Array.isArray(data.curriculum) ? data.curriculum : [],
    status: initialStatus,
    approvalMetadata: {
      submittedAt: isPending ? new Date() : null,
      reviewedAt: null,
      reviewedBy: null,
      rejectionReason: "",
      feedback: "",
    },
  });

  const populated = await Course.findById(course._id)
    .populate("category", "name slug iconName")
    .populate("instructor", "name email avatar");

  if (isPending) {
    notifyAdminsCourseSubmitted(course, instructorUser);
  }

  return populated.toJSON();
}

/**
 * Instructor: Get single course owned by instructor
 */
async function getInstructorCourseById(instructorUser, courseId) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId)
    .populate("category", "name slug iconName")
    .populate("instructor", "name email avatar");

  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  if (course.instructor._id.toString() !== instructorUser._id.toString()) {
    throw ApiError.forbidden("You do not have permission to view this course.");
  }

  return course.toJSON();
}

/**
 * Instructor: Update own course
 */
async function updateCourse(instructorUser, courseId, data) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  // Ownership check
  if (course.instructor.toString() !== instructorUser._id.toString()) {
    throw ApiError.forbidden("You do not have permission to modify this course.");
  }

  // Update title & slug if changed
  if (data.title && data.title.trim() !== course.title) {
    course.title = data.title.trim();
    course.slug = await generateUniqueCourseSlug(data.title, course._id);
  }

  // Update category if changed
  if (data.category) {
    let categoryId = data.category;
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      const searchVal = String(data.category).trim();
      let catDoc = await Category.findOne({ slug: searchVal.toLowerCase() });
      if (!catDoc) {
        catDoc = await Category.findOne({ name: { $regex: new RegExp(`^${searchVal}$`, "i") } });
      }
      if (!catDoc) {
        throw ApiError.badRequest(`Category '${data.category}' does not exist.`);
      }
      categoryId = catDoc._id;
    } else {
      const catDoc = await Category.findById(categoryId);
      if (!catDoc) {
        throw ApiError.badRequest("Selected category does not exist.");
      }
    }
    course.category = categoryId;
  }

  if (data.subtitle !== undefined) course.subtitle = data.subtitle;
  if (data.description !== undefined) course.description = data.description;
  if (Array.isArray(data.longDescription)) course.longDescription = data.longDescription;
  if (data.level !== undefined) course.level = data.level;
  if (data.language !== undefined) course.language = data.language;
  if (data.thumbnail !== undefined) course.thumbnail = data.thumbnail;
  if (data.previewVideo !== undefined) course.previewVideo = data.previewVideo;
  if (data.price !== undefined) course.price = Number(data.price);
  if (data.originalPrice !== undefined) course.originalPrice = Number(data.originalPrice);
  if (data.discount !== undefined) course.discount = Number(data.discount);
  if (data.durationHours !== undefined) course.durationHours = Math.max(0, Number(data.durationHours) || 0);
  if (data.durationLabel !== undefined) course.durationLabel = String(data.durationLabel || "").trim();
  if (Array.isArray(data.learningOutcomes)) course.learningOutcomes = data.learningOutcomes;
  if (Array.isArray(data.requirements)) course.requirements = data.requirements;
  if (Array.isArray(data.tags)) course.tags = data.tags;
  if (Array.isArray(data.techStack)) course.techStack = data.techStack;
  if (Array.isArray(data.projects)) course.projects = data.projects;
  if (Array.isArray(data.faqs)) course.faqs = data.faqs;
  if (Array.isArray(data.plannedModules)) course.plannedModules = data.plannedModules;
  if (Array.isArray(data.curriculum)) course.curriculum = data.curriculum;

  let isPending = false;
  // Explicit status update from instructor if requested
  if (data.status) {
    const s = String(data.status).toLowerCase().replace(/\s+/g, "_");
    if (s === "pending_approval" || s === "pending") {
      course.status = COURSE_STATUS.PENDING_APPROVAL;
      isPending = true;
      course.approvalMetadata = {
        ...course.approvalMetadata,
        submittedAt: new Date(),
        reviewedAt: null,
        reviewedBy: null,
        rejectionReason: "",
        feedback: "",
      };
    } else if (s === "draft") {
      course.status = COURSE_STATUS.DRAFT;
    }
  }

  // Security workflow rule:
  // If an instructor edits an already published course, require fresh Admin review and approval
  if (course.status === COURSE_STATUS.PUBLISHED) {
    course.status = COURSE_STATUS.PENDING_APPROVAL;
    isPending = true;
    course.approvalMetadata = {
      ...course.approvalMetadata,
      submittedAt: new Date(),
      reviewedAt: null,
      reviewedBy: null,
      rejectionReason: "",
      feedback: "Updated by instructor after publication. Pending re-approval.",
    };
  } else if (course.status === COURSE_STATUS.REJECTED) {
    // If rejected, saving edits transitions back to draft
    course.status = COURSE_STATUS.DRAFT;
  }

  await course.save();

  const populated = await Course.findById(course._id)
    .populate("category", "name slug iconName")
    .populate("instructor", "name email avatar");

  if (isPending) {
    notifyAdminsCourseSubmitted(course, instructorUser);
  }

  return populated.toJSON();
}

/**
 * Instructor: Submit course for Admin approval
 */
async function submitCourseForApproval(instructorUser, courseId) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  if (course.instructor.toString() !== instructorUser._id.toString()) {
    throw ApiError.forbidden("You do not have permission to submit this course.");
  }

  if (course.status === COURSE_STATUS.PUBLISHED) {
    throw ApiError.badRequest("This course is already published.");
  }

  // Verify minimal readiness requirements
  if (!course.title || !course.description || !course.category) {
    throw ApiError.badRequest("Course must have a title, description, and category before submission.");
  }

  course.status = COURSE_STATUS.PENDING_APPROVAL;
  course.approvalMetadata = {
    submittedAt: new Date(),
    reviewedAt: null,
    reviewedBy: null,
    rejectionReason: "",
    feedback: "",
  };

  await course.save();
  notifyAdminsCourseSubmitted(course, instructorUser);
  return course.toJSON();
}

/**
 * Instructor: Delete course draft
 */
async function deleteInstructorCourse(instructorUser, courseId) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  if (course.instructor.toString() !== instructorUser._id.toString()) {
    throw ApiError.forbidden("You do not have permission to delete this course.");
  }

  if (course.status === COURSE_STATUS.PUBLISHED) {
    throw ApiError.badRequest("Published courses cannot be deleted by an instructor. Please contact support.");
  }

  await Course.findByIdAndDelete(courseId);
  return { message: "Course deleted successfully." };
}

/**
 * Admin: View all courses across platform
 */
async function getAllCoursesAdmin({
  status = "",
  instructor = "",
  category = "",
  search = "",
  page = 1,
  limit = 20,
} = {}) {
  await expireOutdatedCourses();
  const query = {};

  if (status && status !== "all") {
    const s = String(status).toLowerCase().replace(/\s+/g, "_");
    query.status = s === "pending" ? COURSE_STATUS.PENDING_APPROVAL : s;
  }

  if (instructor && mongoose.Types.ObjectId.isValid(instructor)) {
    query.instructor = instructor;
  }

  if (category) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      query.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: category.toLowerCase() });
      if (catDoc) query.category = catDoc._id;
    }
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { subtitle: { $regex: escaped, $options: "i" } },
      { slug: { $regex: escaped, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const [courses, total] = await Promise.all([
    Course.find(query)
      .populate("category", "name slug iconName")
      .populate("instructor", "name email avatar professionalTitle")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Course.countDocuments(query),
  ]);

  return {
    items: courses.map((c) => c.toJSON()),
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Admin: Approve and publish course
 */
async function approveCourse(adminUser, courseId, scheduleOrContext = {}, maybeContext = {}) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  const hasScheduleFields =
    scheduleOrContext &&
    (scheduleOrContext.startDate !== undefined || scheduleOrContext.expiresAt !== undefined);
  const schedule = hasScheduleFields ? scheduleOrContext : {};
  const context = hasScheduleFields ? maybeContext : (scheduleOrContext || {});

  const now = new Date();
  const { startDate, expiresAt } = parseScheduleDates(
    schedule.startDate,
    schedule.expiresAt,
    course.startDate || now
  );

  if (expiresAt <= now) {
    throw ApiError.badRequest("Course expiry date must be in the future when approving.");
  }

  course.status = COURSE_STATUS.PUBLISHED;
  course.publishedAt = now;
  course.startDate = startDate;
  course.expiresAt = expiresAt;
  course.approvalMetadata = {
    ...course.approvalMetadata,
    reviewedAt: now,
    reviewedBy: adminUser._id,
    rejectionReason: "",
    feedback: "Approved by administrator.",
  };

  await course.save();
  notifyInstructorCourseDecision(course, "approved");

  await ActivityLog.create({
    actor: adminUser._id,
    action: "COURSE_APPROVED",
    target: course._id,
    targetModel: "Course",
    ipAddress: context.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      title: course.title,
      slug: course.slug,
      instructor: course.instructor,
      startDate,
      expiresAt,
    },
  });

  return course.toJSON();
}

/**
 * Admin: Update course starting and expiry dates (and auto-update expired/published status)
 */
async function updateCourseDates(adminUser, courseId, { startDate, expiresAt }, context = {}) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  const parsed = parseScheduleDates(
    startDate || course.startDate || course.publishedAt || course.createdAt,
    expiresAt || course.expiresAt,
    course.startDate || course.publishedAt || course.createdAt
  );

  course.startDate = parsed.startDate;
  course.expiresAt = parsed.expiresAt;

  const now = new Date();
  if (parsed.expiresAt <= now && course.status === COURSE_STATUS.PUBLISHED) {
    course.status = COURSE_STATUS.EXPIRED;
  } else if (parsed.expiresAt > now && course.status === COURSE_STATUS.EXPIRED) {
    course.status = COURSE_STATUS.PUBLISHED;
    course.publishedAt = course.publishedAt || now;
  }

  await course.save();

  // Keep enrolled students' expiry synchronized with course expiry
  await Enrollment.updateMany(
    { course: course._id },
    { $set: { expiresAt: parsed.expiresAt } }
  );

  await ActivityLog.create({
    actor: adminUser._id,
    action: "COURSE_SCHEDULE_UPDATED",
    target: course._id,
    targetModel: "Course",
    ipAddress: context.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      title: course.title,
      startDate: parsed.startDate,
      expiresAt: parsed.expiresAt,
    },
  });

  return course.toJSON();
}

/**
 * Admin: Reject course with mandatory reason
 */
async function rejectCourse(adminUser, courseId, { rejectionReason, feedback = "" }, context = {}) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  course.status = COURSE_STATUS.REJECTED;
  course.approvalMetadata = {
    ...course.approvalMetadata,
    reviewedAt: new Date(),
    reviewedBy: adminUser._id,
    rejectionReason: rejectionReason.trim(),
    feedback: feedback.trim(),
  };

  await course.save();
  notifyInstructorCourseDecision(course, "rejected", rejectionReason);

  await ActivityLog.create({
    actor: adminUser._id,
    action: "COURSE_REJECTED",
    target: course._id,
    targetModel: "Course",
    ipAddress: context.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      title: course.title,
      slug: course.slug,
      instructor: course.instructor,
      rejectionReason: rejectionReason.trim(),
    },
  });

  return course.toJSON();
}

/**
 * Admin: Publish course
 */
async function publishCourse(adminUser, courseId, context = {}) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  course.status = COURSE_STATUS.PUBLISHED;
  course.publishedAt = course.publishedAt || new Date();
  if (!course.startDate) {
    course.startDate = course.publishedAt;
  }
  if (!course.expiresAt) {
    course.expiresAt = computeOneYearLater(course.startDate);
  }
  await course.save();
  notifyInstructorCourseDecision(course, "approved");

  await ActivityLog.create({
    actor: adminUser._id,
    action: "COURSE_PUBLISHED",
    target: course._id,
    targetModel: "Course",
    ipAddress: context.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      title: course.title,
      slug: course.slug,
    },
  });

  return course.toJSON();
}

/**
 * Admin: Unpublish course
 */
async function unpublishCourse(adminUser, courseId, context = {}) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  course.status = COURSE_STATUS.DRAFT;
  await course.save();
  notifyInstructorCourseDecision(course, "approved");

  await ActivityLog.create({
    actor: adminUser._id,
    action: "COURSE_UNPUBLISHED",
    target: course._id,
    targetModel: "Course",
    ipAddress: context.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      title: course.title,
      slug: course.slug,
    },
  });

  return course.toJSON();
}

/**
 * Admin: Delete any course
 */
async function deleteCourseAdmin(adminUser, courseId, context = {}) {
  validateCourseId(courseId);
  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  await Course.findByIdAndDelete(courseId);

  await ActivityLog.create({
    actor: adminUser._id,
    action: "COURSE_DELETED",
    target: course._id,
    targetModel: "Course",
    ipAddress: context.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      title: course.title,
      instructor: course.instructor,
      deletedByAdmin: true,
    },
  });

  return { message: `Course '${course.title}' deleted successfully by admin.` };
}

module.exports = {
  getPublicCourses,
  getCourseBySlugOrId,
  getInstructorCourses,
  createCourse,
  getInstructorCourseById,
  updateCourse,
  submitCourseForApproval,
  deleteInstructorCourse,
  getAllCoursesAdmin,
  approveCourse,
  updateCourseDates,
  rejectCourse,
  publishCourse,
  unpublishCourse,
  deleteCourseAdmin,
  expireOutdatedCourses,
};
