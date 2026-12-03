const mongoose = require("mongoose");
const { COURSE_STATUS, COURSE_LEVEL } = require("../config/constants.config");
const { slugify } = require("../utils/slug");

const lessonSubSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    title: {
      type: String,
      required: [true, "Lesson title is required"],
      trim: true,
      maxlength: [200, "Lesson title cannot exceed 200 characters"],
    },
    duration: {
      type: String,
      trim: true,
      default: "10m",
    },
    durationMinutes: {
      type: Number,
      default: 10,
      min: [0, "Duration cannot be negative"],
    },
    isFreePreview: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const curriculumSectionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    title: {
      type: String,
      required: [true, "Section title is required"],
      trim: true,
      maxlength: [200, "Section title cannot exceed 200 characters"],
    },
    lessons: {
      type: [lessonSubSchema],
      default: [],
    },
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    slug: {
      type: String,
      required: [true, "Course slug is required"],
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [300, "Subtitle cannot exceed 300 characters"],
      default: "",
    },
    description: {
      type: String,
      required: [true, "Course description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
    },
    longDescription: {
      type: [String],
      default: [],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
      index: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Instructor is required"],
      index: true,
    },
    level: {
      type: String,
      enum: {
        values: [
          COURSE_LEVEL.BEGINNER,
          COURSE_LEVEL.INTERMEDIATE,
          COURSE_LEVEL.ADVANCED,
          COURSE_LEVEL.ALL_LEVELS,
        ],
        message: "{VALUE} is not a valid course level",
      },
      default: COURSE_LEVEL.BEGINNER,
      index: true,
    },
    language: {
      type: String,
      trim: true,
      default: "English",
    },
    thumbnail: {
      type: String,
      trim: true,
      default: "",
    },
    previewVideo: {
      type: String,
      trim: true,
      default: "",
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
      default: 0,
    },
    originalPrice: {
      type: Number,
      min: [0, "Original price cannot be negative"],
      default: 0,
    },
    discount: {
      type: Number,
      min: [0, "Discount cannot be negative"],
      max: [100, "Discount cannot exceed 100%"],
      default: 0,
    },
    rating: {
      type: Number,
      min: [0, "Rating cannot be negative"],
      max: [5, "Rating cannot exceed 5"],
      default: 0,
    },
    reviewCount: {
      type: Number,
      min: [0, "Review count cannot be negative"],
      default: 0,
    },
    studentsCount: {
      type: Number,
      min: [0, "Students count cannot be negative"],
      default: 0,
    },
    durationHours: {
      type: Number,
      min: [0, "Duration hours cannot be negative"],
      default: 0,
    },
    durationLabel: {
      type: String,
      trim: true,
      default: "",
    },
    lessonsCount: {
      type: Number,
      min: [0, "Lessons count cannot be negative"],
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
      index: true,
    },
    isNewCourse: {
      type: Boolean,
      default: true,
    },
    learningOutcomes: {
      type: [String],
      default: [],
    },
    requirements: {
      type: [String],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    techStack: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    projects: {
      type: [
        {
          title: { type: String, trim: true, default: "" },
          description: { type: String, trim: true, default: "" },
          technologies: { type: [String], default: [] },
        },
      ],
      default: [],
    },
    faqs: {
      type: [
        {
          question: { type: String, trim: true, default: "" },
          answer: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
    plannedModules: {
      type: [
        {
          title: { type: String, trim: true, default: "" },
          objective: { type: String, trim: true, default: "" },
          exercise: { type: String, trim: true, default: "" },
          topics: { type: [String], default: [] },
        },
      ],
      default: [],
    },
    curriculum: {
      type: [curriculumSectionSchema],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: [
          COURSE_STATUS.DRAFT,
          COURSE_STATUS.PENDING_APPROVAL,
          COURSE_STATUS.PUBLISHED,
          COURSE_STATUS.REJECTED,
          COURSE_STATUS.EXPIRED,
        ],
        message: "{VALUE} is not a valid course status",
      },
      default: COURSE_STATUS.DRAFT,
      index: true,
    },
    startDate: {
      type: Date,
      default: null,
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },
    approvalMetadata: {
      submittedAt: {
        type: Date,
        default: null,
      },
      reviewedAt: {
        type: Date,
        default: null,
      },
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      rejectionReason: {
        type: String,
        trim: true,
        default: "",
      },
      feedback: {
        type: String,
        trim: true,
        default: "",
      },
    },
    publishedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id ? ret._id.toString() : doc._id?.toString();
        delete ret.__v;
        return ret;
      },
    },
  }
);

courseSchema.pre("validate", function () {
  if (this.title && !this.slug) {
    this.slug = slugify(this.title);
  }
  // Calculate lessonsCount from curriculum sections if available
  if (Array.isArray(this.curriculum) && this.curriculum.length > 0) {
    let count = 0;
    this.curriculum.forEach((section) => {
      if (Array.isArray(section.lessons)) {
        count += section.lessons.length;
      }
    });
    this.lessonsCount = count;
  }
});

// Text index for search with language_override: "none" to allow any custom course language (Hindi, Hinglish, etc.)
courseSchema.index(
  {
    title: "text",
    subtitle: "text",
    description: "text",
    tags: "text",
  },
  {
    default_language: "english",
    language_override: "none",
  }
);

// Compound indexes for public queries & instructor queries
courseSchema.index({ status: 1, category: 1, level: 1, price: 1 });
courseSchema.index({ instructor: 1, status: 1 });

const Course = mongoose.model("Course", courseSchema);

module.exports = Course;
