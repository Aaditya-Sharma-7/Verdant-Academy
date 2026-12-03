const mongoose = require("mongoose");
const { LESSON_TYPE, VIDEO_PROVIDER } = require("../config/constants.config");
const { slugify } = require("../utils/slug");

const lessonResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Resource title is required"],
      trim: true,
      maxlength: [200, "Resource title cannot exceed 200 characters"],
    },
    url: {
      type: String,
      required: [true, "Resource URL is required"],
      trim: true,
    },
    publicId: {
      type: String,
      trim: true,
      default: "",
    },
    fileType: {
      type: String,
      trim: true,
      default: "pdf",
    },
    fileSize: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const lessonSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    legacyId: {
      type: String,
      trim: true,
      maxlength: [100, "Legacy lesson ID cannot exceed 100 characters"],
      default: undefined,
    },
    sectionTitle: {
      type: String,
      required: [true, "Section title is required"],
      trim: true,
      default: "Module 1: Getting Started",
      maxlength: [200, "Section title cannot exceed 200 characters"],
    },
    sectionOrder: {
      type: Number,
      default: 0,
    },
    title: {
      type: String,
      required: [true, "Lesson title is required"],
      trim: true,
      minlength: [2, "Lesson title must be at least 2 characters"],
      maxlength: [200, "Lesson title cannot exceed 200 characters"],
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    duration: {
      type: String,
      trim: true,
      default: "10m",
    },
    durationMinutes: {
      type: Number,
      min: [0, "Duration minutes cannot be negative"],
      default: 10,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    type: {
      type: String,
      enum: {
        values: [
          LESSON_TYPE.VIDEO,
          LESSON_TYPE.ARTICLE,
          LESSON_TYPE.QUIZ,
          LESSON_TYPE.RESOURCE,
        ],
        message: "{VALUE} is not a valid lesson type",
      },
      default: LESSON_TYPE.VIDEO,
    },
    videoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    videoProvider: {
      type: String,
      enum: {
        values: [
          VIDEO_PROVIDER.CLOUDINARY,
          VIDEO_PROVIDER.YOUTUBE,
          VIDEO_PROVIDER.VIMEO,
          VIDEO_PROVIDER.CUSTOM,
          VIDEO_PROVIDER.NONE,
        ],
        message: "{VALUE} is not a valid video provider",
      },
      default: VIDEO_PROVIDER.NONE,
    },
    videoPublicId: {
      type: String,
      trim: true,
      default: "",
    },
    videoDuration: {
      type: Number,
      default: 0,
    },
    articleContent: {
      type: String,
      default: "",
    },
    resources: {
      type: [lessonResourceSchema],
      default: [],
    },
    isFreePreview: {
      type: Boolean,
      default: false,
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: {
        values: ["draft", "published", "archived"],
        message: "{VALUE} is not a valid lesson status",
      },
      default: "published",
      index: true,
    },
    thumbnail: {
      type: String,
      trim: true,
      default: "",
    },
    topic: {
      type: String,
      trim: true,
      default: "",
      maxlength: [150, "Topic cannot exceed 150 characters"],
    },
    recordedAt: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for ordering lessons within a course
lessonSchema.index({ course: 1, sectionOrder: 1, order: 1 });
// Prevent duplicate legacy IDs within the same course while keeping legacyId optional
lessonSchema.index(
  { course: 1, legacyId: 1 },
  {
    unique: true,
    partialFilterExpression: { legacyId: { $type: "string" } },
  }
);

// Slug auto-generation before validation (0-arg sync hook for Mongoose v8/v9)
lessonSchema.pre("validate", function () {
  if (this.title && (!this.slug || this.isModified("title"))) {
    this.slug = slugify(this.title);
  }
});

const Lesson = mongoose.model("Lesson", lessonSchema);

module.exports = Lesson;
