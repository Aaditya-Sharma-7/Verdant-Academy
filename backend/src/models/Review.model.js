const mongoose = require("mongoose");
const Course = require("./Course.model");

const reviewSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
      index: true,
    },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
    },
    comment: {
      type: String,
      required: [true, "Review comment is required"],
      trim: true,
      minlength: [5, "Review comment must be at least 5 characters"],
      maxlength: [1000, "Review comment cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: {
        values: ["published", "hidden"],
        message: "{VALUE} is not a valid review status",
      },
      default: "published",
      index: true,
    },
    instructorReply: {
      text: {
        type: String,
        trim: true,
        default: null,
      },
      repliedAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

// One review per student per course
reviewSchema.index({ course: 1, student: 1 }, { unique: true });
reviewSchema.index({ course: 1, status: 1, createdAt: -1 });

/**
 * Static method to recalculate Course rating and totalReviews
 */
reviewSchema.statics.recalculateCourseRating = async function (courseId) {
  const stats = await this.aggregate([
    {
      $match: {
        course: new mongoose.Types.ObjectId(courseId),
        status: "published",
      },
    },
    {
      $group: {
        _id: "$course",
        avgRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    const avg = Math.round(stats[0].avgRating * 10) / 10;
    await Course.findByIdAndUpdate(courseId, {
      rating: avg,
      reviewCount: stats[0].totalReviews,
      totalReviews: stats[0].totalReviews,
    });
  } else {
    await Course.findByIdAndUpdate(courseId, {
      rating: 0,
      reviewCount: 0,
      totalReviews: 0,
    });
  }
};

const Review = mongoose.model("Review", reviewSchema);

module.exports = Review;
