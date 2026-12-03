const mongoose = require("mongoose");

const APPLICATION_STATUS = {
  PENDING: "Pending Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const instructorApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [100, "Full name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email address is required"],
      trim: true,
      lowercase: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      minlength: [7, "Phone number must be at least 7 characters"],
      maxlength: [30, "Phone number cannot exceed 30 characters"],
    },
    professionalTitle: {
      type: String,
      required: [true, "Professional title is required"],
      trim: true,
      minlength: [3, "Professional title must be at least 3 characters"],
      maxlength: [150, "Professional title cannot exceed 150 characters"],
    },
    experience: {
      type: String,
      required: [true, "Experience summary is required"],
      trim: true,
      maxlength: [500, "Experience summary cannot exceed 500 characters"],
    },
    skills: {
      type: [String],
      default: [],
    },
    shortBio: {
      type: String,
      required: [true, "Short biography is required"],
      trim: true,
      minlength: [20, "Short biography must be at least 20 characters"],
      maxlength: [2000, "Short biography cannot exceed 2000 characters"],
    },
    whyTeach: {
      type: String,
      required: [true, "Why you want to teach is required"],
      trim: true,
      minlength: [20, "Why you want to teach must be at least 20 characters"],
      maxlength: [2000, "Why you want to teach cannot exceed 2000 characters"],
    },
    profileImageName: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: {
        values: [
          APPLICATION_STATUS.PENDING,
          APPLICATION_STATUS.APPROVED,
          APPLICATION_STATUS.REJECTED,
        ],
        message: "{VALUE} is not a valid application status",
      },
      default: APPLICATION_STATUS.PENDING,
      index: true,
    },
    reviewNote: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Review note cannot exceed 1000 characters"],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        ret.submittedAt = ret.createdAt ? ret.createdAt.toISOString() : "";
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        ret.submittedAt = ret.createdAt ? ret.createdAt.toISOString() : "";
        delete ret.__v;
        return ret;
      },
    },
  }
);

instructorApplicationSchema.index({ email: 1, status: 1 });
instructorApplicationSchema.index({ createdAt: -1 });

const InstructorApplication = mongoose.model(
  "InstructorApplication",
  instructorApplicationSchema
);

module.exports = {
  InstructorApplication,
  APPLICATION_STATUS,
};

