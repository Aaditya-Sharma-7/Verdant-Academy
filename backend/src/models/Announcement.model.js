const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Announcement title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Announcement description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    targetAudience: {
      type: String,
      enum: {
        values: ["All Users", "Students Only", "Instructors Only", "all", "student", "instructor"],
        message: "{VALUE} is not a valid target audience",
      },
      default: "All Users",
    },
    publishDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ["Published", "Draft", "published", "draft"],
        message: "{VALUE} is not a valid announcement status",
      },
      default: "Published",
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    pinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

announcementSchema.index({ status: 1, publishDate: -1 });

const Announcement = mongoose.model("Announcement", announcementSchema);

module.exports = Announcement;

