const ApiError = require("../../utils/apiError");
const { LESSON_TYPE, VIDEO_PROVIDER } = require("../../config/constants.config");
const { validateVideoReference } = require("../uploads/uploads.validation");

/**
 * Validate lesson creation input
 */
function validateCreateLesson(data) {
  if (!data || typeof data !== "object") {
    throw ApiError.badRequest("Request body is required");
  }

  const {
    title,
    sectionTitle,
    sectionOrder,
    description,
    duration,
    durationMinutes,
    type,
    videoUrl,
    videoProvider,
    videoDuration,
    articleContent,
    resources,
    isFreePreview,
    legacyId,
    isPublished,
  } = data;

  if (!title || typeof title !== "string" || title.trim().length < 2) {
    throw ApiError.badRequest("Lesson title must be at least 2 characters");
  }

  if (title.trim().length > 200) {
    throw ApiError.badRequest("Lesson title cannot exceed 200 characters");
  }

  let validatedVideo = {
    videoUrl: "",
    provider: VIDEO_PROVIDER.NONE,
    duration: 0,
  };
  if (videoUrl && typeof videoUrl === "string" && videoUrl.trim()) {
    validatedVideo = validateVideoReference({
      videoUrl,
      provider: videoProvider,
      duration: videoDuration,
    });
  }

  if (type && !Object.values(LESSON_TYPE).includes(type)) {
    throw ApiError.badRequest(`Invalid lesson type "${type}"`);
  }

  return {
    title: title.trim(),
    sectionTitle:
      typeof sectionTitle === "string" && sectionTitle.trim()
        ? sectionTitle.trim()
        : "Module 1: Getting Started",
    sectionOrder: Number(sectionOrder) || 0,
    description: typeof description === "string" ? description.trim() : "",
    duration: typeof duration === "string" && duration.trim() ? duration.trim() : "10m",
    durationMinutes:
      durationMinutes !== undefined && !isNaN(Number(durationMinutes))
        ? Math.max(0, Number(durationMinutes))
        : 10,
    type: type || LESSON_TYPE.VIDEO,
    videoUrl: validatedVideo.videoUrl,
    videoProvider: validatedVideo.provider,
    videoDuration: validatedVideo.duration,
    articleContent: typeof articleContent === "string" ? articleContent : "",
    resources: Array.isArray(resources) ? resources : [],
    isFreePreview: Boolean(isFreePreview),
    ...(typeof legacyId === "string" && legacyId.trim()
      ? { legacyId: legacyId.trim() }
      : {}),
    ...(isPublished !== undefined ? { isPublished: Boolean(isPublished) } : {}),
  };
}

/**
 * Validate lesson update input
 */
function validateUpdateLesson(data) {
  if (!data || typeof data !== "object") {
    throw ApiError.badRequest("Request body is required");
  }

  const sanitized = {};

  if (data.title !== undefined) {
    if (typeof data.title !== "string" || data.title.trim().length < 2) {
      throw ApiError.badRequest("Lesson title must be at least 2 characters");
    }
    if (data.title.trim().length > 200) {
      throw ApiError.badRequest("Lesson title cannot exceed 200 characters");
    }
    sanitized.title = data.title.trim();
  }

  if (data.sectionTitle !== undefined) {
    if (typeof data.sectionTitle !== "string" || !data.sectionTitle.trim()) {
      throw ApiError.badRequest("Section title cannot be empty");
    }
    sanitized.sectionTitle = data.sectionTitle.trim();
  }

  if (data.sectionOrder !== undefined) {
    sanitized.sectionOrder = Number(data.sectionOrder) || 0;
  }

  if (data.description !== undefined) {
    sanitized.description = typeof data.description === "string" ? data.description.trim() : "";
  }

  if (data.duration !== undefined) {
    sanitized.duration = typeof data.duration === "string" ? data.duration.trim() : "10m";
  }

  if (data.durationMinutes !== undefined) {
    sanitized.durationMinutes = Math.max(0, Number(data.durationMinutes) || 0);
  }

  if (data.type !== undefined) {
    if (!Object.values(LESSON_TYPE).includes(data.type)) {
      throw ApiError.badRequest(`Invalid lesson type "${data.type}"`);
    }
    sanitized.type = data.type;
  }

  if (data.videoUrl !== undefined) {
    if (data.videoUrl && typeof data.videoUrl === "string" && data.videoUrl.trim()) {
      const validatedVideo = validateVideoReference({
        videoUrl: data.videoUrl,
        provider: data.videoProvider,
        duration: data.videoDuration,
      });
      sanitized.videoUrl = validatedVideo.videoUrl;
      sanitized.videoProvider = validatedVideo.provider;
      sanitized.videoDuration = validatedVideo.duration;
    } else {
      sanitized.videoUrl = "";
      sanitized.videoProvider = VIDEO_PROVIDER.NONE;
      sanitized.videoDuration = 0;
    }
  } else if (data.videoProvider !== undefined) {
    if (!Object.values(VIDEO_PROVIDER).includes(data.videoProvider)) {
      throw ApiError.badRequest(`Invalid video provider "${data.videoProvider}"`);
    }
    sanitized.videoProvider = data.videoProvider;
  }

  if (data.videoDuration !== undefined && data.videoUrl === undefined) {
    sanitized.videoDuration = Number(data.videoDuration) || 0;
  }

  if (data.articleContent !== undefined) {
    sanitized.articleContent = String(data.articleContent);
  }

  if (data.resources !== undefined) {
    if (!Array.isArray(data.resources)) {
      throw ApiError.badRequest("Resources must be an array");
    }
    sanitized.resources = data.resources;
  }

  if (data.isFreePreview !== undefined) {
    sanitized.isFreePreview = Boolean(data.isFreePreview);
  }

  if (data.isPublished !== undefined) {
    sanitized.isPublished = Boolean(data.isPublished);
    sanitized.status = sanitized.isPublished ? "published" : "draft";
  }

  return sanitized;
}

/**
 * Validate reordering lessons
 */
function validateReorderLessons(data) {
  if (!data || !Array.isArray(data.lessons) || data.lessons.length === 0) {
    throw ApiError.badRequest(
      "lessons array is required and must contain at least one item"
    );
  }

  const sanitizedList = data.lessons.map((item, idx) => {
    if (!item.id) {
      throw ApiError.badRequest(`Lesson at index ${idx} is missing an id`);
    }
    return {
      id: String(item.id),
      order: typeof item.order === "number" ? item.order : idx,
      sectionTitle: item.sectionTitle ? String(item.sectionTitle).trim() : undefined,
      sectionOrder: typeof item.sectionOrder === "number" ? item.sectionOrder : undefined,
    };
  });

  return sanitizedList;
}

module.exports = {
  validateCreateLesson,
  validateUpdateLesson,
  validateReorderLessons,
};
