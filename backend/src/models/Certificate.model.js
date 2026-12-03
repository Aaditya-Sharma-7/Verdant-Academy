const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
  {
    certificateNumber: {
      type: String,
      required: [true, "Certificate number is required"],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
      index: true,
    },
    studentName: {
      type: String,
      required: [true, "Student name snapshot is required"],
      trim: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    courseTitle: {
      type: String,
      required: [true, "Course title snapshot is required"],
      trim: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Instructor reference is required"],
    },
    instructorName: {
      type: String,
      required: [true, "Instructor name snapshot is required"],
      trim: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    verificationUrl: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ["valid", "revoked"],
        message: "{VALUE} is not a valid certificate status",
      },
      default: "valid",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// One certificate per student per course
certificateSchema.index({ student: 1, course: 1 }, { unique: true });
certificateSchema.index({ student: 1, issuedAt: -1 });

const Certificate = mongoose.model("Certificate", certificateSchema);

module.exports = Certificate;

