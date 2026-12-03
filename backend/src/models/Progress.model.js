const mongoose = require("mongoose");

const completedLessonItemSchema = new mongoose.Schema(
  {
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: [true, "Lesson reference is required"],
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const progressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    completedLessons: {
      type: [completedLessonItemSchema],
      default: [],
    },
    currentLesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      default: null,
    },
    percent: {
      type: Number,
      default: 0,
      min: [0, "Progress percent cannot be negative"],
      max: [100, "Progress percent cannot exceed 100"],
    },
    isCompleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Unique compound index: one progress document per student per course
progressSchema.index({ student: 1, course: 1 }, { unique: true });
progressSchema.index({ student: 1, lastAccessedAt: -1 });

const Progress = mongoose.model("Progress", progressSchema);

module.exports = Progress;

