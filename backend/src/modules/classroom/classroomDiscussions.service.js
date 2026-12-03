const mongoose = require("mongoose");
const ClassroomDiscussion = require("../../models/ClassroomDiscussion.model");
const classroomService = require("./classroom.service");
const notificationsService = require("../notifications/notifications.service");
const ApiError = require("../../utils/apiError");
const logger = require("../../utils/logger");
const { USER_ROLES } = require("../../config/constants.config");

function sanitizeAttachment(att) {
  if (!att || !att.url || !String(att.url).trim()) return null;
  return {
    title: String(att.title || "Attachment").trim(),
    url: String(att.url).trim(),
    publicId: String(att.publicId || "").trim(),
    fileType: String(att.fileType || "").trim(),
  };
}

function mapAuthor(author) {
  if (!author) return null;
  if (typeof author === "object" && author._id) {
    return {
      id: author._id.toString(),
      name: author.name || "User",
      avatar: author.avatar || "",
      role: author.role || "student",
    };
  }
  return { id: author.toString(), name: "User", avatar: "", role: "student" };
}

function mapReply(reply) {
  return {
    id: reply._id.toString(),
    body: reply.body,
    attachment: reply.attachment?.url ? reply.attachment : null,
    isInstructorReply: Boolean(reply.isInstructorReply),
    isHidden: Boolean(reply.isHidden),
    author: mapAuthor(reply.author),
    createdAt: reply.createdAt,
    updatedAt: reply.updatedAt,
  };
}

function mapDiscussion(doc, isAdmin) {
  const allReplies = Array.isArray(doc.replies) ? doc.replies : [];
  const visibleReplies = isAdmin
    ? allReplies
    : allReplies.filter((reply) => !reply.isHidden);

  return {
    id: doc._id.toString(),
    courseId: doc.course.toString(),
    title: doc.title,
    description: doc.description,
    attachment: doc.attachment?.url ? doc.attachment : null,
    status: doc.status || "open",
    isPinned: Boolean(doc.isPinned),
    isHidden: Boolean(doc.isHidden),
    resolvedBy: doc.resolvedBy ? mapAuthor(doc.resolvedBy) : null,
    resolvedAt: doc.resolvedAt || null,
    author: mapAuthor(doc.author),
    replies: visibleReplies.map(mapReply),
    replyCount: visibleReplies.length,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function fetchPopulatedDiscussion(discussionId) {
  return ClassroomDiscussion.findById(discussionId)
    .populate("author", "name avatar role")
    .populate("resolvedBy", "name avatar role")
    .populate("replies.author", "name avatar role");
}

function isCourseOwner(course, user) {
  const instId = course.instructor?._id?.toString() || course.instructor?.toString();
  return user.role === USER_ROLES.INSTRUCTOR && instId === user._id.toString();
}

async function listDiscussions(courseIdOrSlug, queryParams = {}, user) {
  const course = await classroomService.resolveCourse(courseIdOrSlug);
  const access = await classroomService.assertClassroomReadAccess(course, user);
  const isAdmin = user.role === USER_ROLES.ADMIN;

  const dbQuery = { course: course._id };
  if (!isAdmin) {
    dbQuery.isHidden = false;
  }

  const docs = await ClassroomDiscussion.find(dbQuery)
    .populate("author", "name avatar role")
    .populate("resolvedBy", "name avatar role")
    .populate("replies.author", "name avatar role")
    .sort({ isPinned: -1, createdAt: -1 });

  const allMapped = docs.map((doc) => mapDiscussion(doc, isAdmin));

  const stats = {
    total: allMapped.length,
    open: allMapped.filter((d) => d.status === "open").length,
    resolved: allMapped.filter((d) => d.status === "resolved").length,
    unanswered: allMapped.filter((d) => d.replyCount === 0).length,
  };

  const statusFilter = String(queryParams.status || "all").toLowerCase();
  const search = String(queryParams.search || "").trim().toLowerCase();

  const filtered = allMapped.filter((item) => {
    if (statusFilter === "open" && item.status !== "open") return false;
    if (statusFilter === "resolved" && item.status !== "resolved") return false;
    if (statusFilter === "unanswered" && item.replyCount > 0) return false;

    if (search) {
      const inTitle = item.title.toLowerCase().includes(search);
      const inDesc = item.description.toLowerCase().includes(search);
      const inReplies = item.replies.some((r) => r.body.toLowerCase().includes(search));
      if (!inTitle && !inDesc && !inReplies) return false;
    }

    return true;
  });

  return {
    accessRole: access.accessRole,
    isManager: access.isManager,
    stats,
    discussions: filtered,
  };
}

async function createDiscussion(courseIdOrSlug, data, user) {
  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const discussion = await ClassroomDiscussion.create({
    course: course._id,
    author: user._id,
    title: data.title.trim(),
    description: data.description.trim(),
    attachment: sanitizeAttachment(data.attachment),
    status: "open",
    isPinned: false,
    isHidden: false,
  });

  // Notify course instructor when a student asks a question
  const instructorId =
    course.instructor?._id?.toString() || course.instructor?.toString();
  if (
    user.role === USER_ROLES.STUDENT &&
    instructorId &&
    instructorId !== user._id.toString()
  ) {
    try {
      await notificationsService.sendNotification({
        recipient: instructorId,
        title: "New Classroom Question",
        message: `${user.name || "A student"} asked "${discussion.title}" in ${course.title}.`,
        type: "Course Update",
        href: `/instructor/courses/${course._id}/classroom`,
        sendEmail: false,
      });
    } catch (err) {
      logger.warn(`[CLASSROOM Q&A] Failed to notify instructor: ${err.message}`);
    }
  }

  const populated = await fetchPopulatedDiscussion(discussion._id);
  return mapDiscussion(populated, user.role === USER_ROLES.ADMIN);
}

async function updateDiscussion(courseIdOrSlug, discussionId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(discussionId)) {
    throw ApiError.badRequest("Invalid discussion ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const discussion = await ClassroomDiscussion.findOne({
    _id: discussionId,
    course: course._id,
  });
  if (!discussion) {
    throw ApiError.notFound("Discussion not found.");
  }

  const isAdmin = user.role === USER_ROLES.ADMIN;
  const isOwner = isCourseOwner(course, user);
  const isManager = isAdmin || isOwner;
  const isAuthor = discussion.author.toString() === user._id.toString();

  if (discussion.isHidden && !isAdmin) {
    throw ApiError.notFound("Discussion not found.");
  }

  const wantsContentEdit =
    data.title !== undefined ||
    data.description !== undefined ||
    data.attachment !== undefined;
  const wantsPinOrStatus =
    data.isPinned !== undefined || data.status !== undefined;
  const wantsHiddenEdit = data.isHidden !== undefined;

  if (wantsContentEdit && !isAuthor && !isAdmin) {
    throw ApiError.forbidden("You can only edit your own questions.");
  }
  if (wantsPinOrStatus && !isManager) {
    throw ApiError.forbidden(
      "Only the course instructor or an admin can pin or change question status."
    );
  }
  if (wantsHiddenEdit && !isAdmin) {
    throw ApiError.forbidden("Only an admin can hide or unhide discussions.");
  }

  if (data.title !== undefined) discussion.title = data.title.trim();
  if (data.description !== undefined) discussion.description = data.description.trim();
  if (data.attachment !== undefined) {
    discussion.attachment = sanitizeAttachment(data.attachment);
  }
  if (data.isPinned !== undefined) {
    discussion.isPinned = Boolean(data.isPinned);
  }
  if (data.status !== undefined) {
    const nextStatus = String(data.status).toLowerCase();
    discussion.status = nextStatus;
    if (nextStatus === "resolved") {
      discussion.resolvedBy = user._id;
      discussion.resolvedAt = new Date();
    } else {
      discussion.resolvedBy = null;
      discussion.resolvedAt = null;
    }
  }
  if (data.isHidden !== undefined) {
    discussion.isHidden = Boolean(data.isHidden);
  }

  await discussion.save();
  const populated = await fetchPopulatedDiscussion(discussion._id);
  return mapDiscussion(populated, isAdmin);
}

async function deleteDiscussion(courseIdOrSlug, discussionId, user) {
  if (!mongoose.Types.ObjectId.isValid(discussionId)) {
    throw ApiError.badRequest("Invalid discussion ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const discussion = await ClassroomDiscussion.findOne({
    _id: discussionId,
    course: course._id,
  });
  if (!discussion) {
    throw ApiError.notFound("Discussion not found.");
  }

  const isAdmin = user.role === USER_ROLES.ADMIN;
  const isAuthor = discussion.author.toString() === user._id.toString();
  if (!isAuthor && !isAdmin) {
    throw ApiError.forbidden("You do not have permission to delete this question.");
  }

  await ClassroomDiscussion.deleteOne({ _id: discussion._id });
  return { message: "Discussion deleted successfully." };
}

async function createReply(courseIdOrSlug, discussionId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(discussionId)) {
    throw ApiError.badRequest("Invalid discussion ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const discussion = await ClassroomDiscussion.findOne({
    _id: discussionId,
    course: course._id,
  });
  if (!discussion) {
    throw ApiError.notFound("Discussion not found.");
  }

  const isAdmin = user.role === USER_ROLES.ADMIN;
  if (discussion.isHidden && !isAdmin) {
    throw ApiError.notFound("Discussion not found.");
  }

  const isOwner = isCourseOwner(course, user);
  const isInstructorReply = isAdmin || isOwner;

  discussion.replies.push({
    author: user._id,
    body: data.body.trim(),
    attachment: sanitizeAttachment(data.attachment),
    isInstructorReply,
    isHidden: false,
  });

  await discussion.save();

  // Notify student author when instructor or admin replies (never self-notify)
  const questionAuthorId = discussion.author.toString();
  if (isInstructorReply && questionAuthorId !== user._id.toString()) {
    try {
      await notificationsService.sendNotification({
        recipient: questionAuthorId,
        title: "Instructor Replied to Your Question",
        message: `${user.name || "Instructor"} replied to "${discussion.title}" in ${course.title}.`,
        type: "Course Update",
        href: `/student/classroom/${course._id}`,
        sendEmail: false,
      });
    } catch (err) {
      logger.warn(`[CLASSROOM Q&A] Failed to notify student: ${err.message}`);
    }
  }

  const populated = await fetchPopulatedDiscussion(discussion._id);
  return mapDiscussion(populated, isAdmin);
}

async function updateReply(courseIdOrSlug, discussionId, replyId, data, user) {
  if (
    !mongoose.Types.ObjectId.isValid(discussionId) ||
    !mongoose.Types.ObjectId.isValid(replyId)
  ) {
    throw ApiError.badRequest("Invalid discussion or reply ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const discussion = await ClassroomDiscussion.findOne({
    _id: discussionId,
    course: course._id,
  });
  if (!discussion) {
    throw ApiError.notFound("Discussion not found.");
  }

  const reply = discussion.replies.id(replyId);
  if (!reply) {
    throw ApiError.notFound("Reply not found.");
  }

  const isAdmin = user.role === USER_ROLES.ADMIN;
  const isReplyAuthor = reply.author.toString() === user._id.toString();

  if ((discussion.isHidden || reply.isHidden) && !isAdmin) {
    throw ApiError.notFound("Reply not found.");
  }

  const wantsBodyEdit = data.body !== undefined || data.attachment !== undefined;
  const wantsHiddenEdit = data.isHidden !== undefined;

  if (wantsBodyEdit && !isReplyAuthor && !isAdmin) {
    throw ApiError.forbidden("You can only edit your own replies.");
  }
  if (wantsHiddenEdit && !isAdmin) {
    throw ApiError.forbidden("Only an admin can hide or unhide replies.");
  }

  if (data.body !== undefined) reply.body = data.body.trim();
  if (data.attachment !== undefined) {
    reply.attachment = sanitizeAttachment(data.attachment);
  }
  if (data.isHidden !== undefined) {
    reply.isHidden = Boolean(data.isHidden);
  }

  await discussion.save();
  const populated = await fetchPopulatedDiscussion(discussion._id);
  return mapDiscussion(populated, isAdmin);
}

async function deleteReply(courseIdOrSlug, discussionId, replyId, user) {
  if (
    !mongoose.Types.ObjectId.isValid(discussionId) ||
    !mongoose.Types.ObjectId.isValid(replyId)
  ) {
    throw ApiError.badRequest("Invalid discussion or reply ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const discussion = await ClassroomDiscussion.findOne({
    _id: discussionId,
    course: course._id,
  });
  if (!discussion) {
    throw ApiError.notFound("Discussion not found.");
  }

  const reply = discussion.replies.id(replyId);
  if (!reply) {
    throw ApiError.notFound("Reply not found.");
  }

  const isAdmin = user.role === USER_ROLES.ADMIN;
  const isReplyAuthor = reply.author.toString() === user._id.toString();

  if (!isReplyAuthor && !isAdmin) {
    throw ApiError.forbidden("You do not have permission to delete this reply.");
  }

  reply.deleteOne();
  await discussion.save();
  const populated = await fetchPopulatedDiscussion(discussion._id);
  return mapDiscussion(populated, isAdmin);
}

module.exports = {
  listDiscussions,
  createDiscussion,
  updateDiscussion,
  deleteDiscussion,
  createReply,
  updateReply,
  deleteReply,
};
