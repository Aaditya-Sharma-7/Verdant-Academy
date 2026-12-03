const mongoose = require("mongoose");

const quizOptionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, "Option text is required"],
    trim: true,
    maxlength: [1000, "Option text cannot exceed 1000 characters"],
  },
  isCorrect: {
    type: Boolean,
    default: false,
  },
});

const quizQuestionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, "Question text is required"],
    trim: true,
    maxlength: [3000, "Question text cannot exceed 3000 characters"],
  },
  type: {
    type: String,
    enum: ["mcq", "true_false", "multiple_select"],
    default: "mcq",
  },
  options: {
    type: [quizOptionSchema],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length >= 2,
      message: "Each question must have at least 2 options",
    },
  },
  marks: {
    type: Number,
    required: true,
    min: [0.5, "Question marks must be at least 0.5"],
    default: 1,
  },
  negativeMarks: {
    type: Number,
    min: [0, "Negative marks cannot be negative"],
    default: 0,
  },
  explanation: {
    type: String,
    trim: true,
    default: "",
    maxlength: [2000, "Explanation cannot exceed 2000 characters"],
  },
});

const classroomQuizSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator reference is required"],
    },
    title: {
      type: String,
      required: [true, "Quiz title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    instructions: {
      type: String,
      trim: true,
      default: "",
      maxlength: [5000, "Instructions cannot exceed 5000 characters"],
    },
    questions: {
      type: [quizQuestionSchema],
      default: [],
    },
    totalMarks: {
      type: Number,
      default: 0,
      min: 0,
    },
    durationMinutes: {
      type: Number,
      required: [true, "Quiz duration is required"],
      min: [1, "Duration must be at least 1 minute"],
      default: 30,
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
    },
    passingMarks: {
      type: Number,
      min: [0, "Passing marks cannot be negative"],
      default: 0,
    },
    maxAttempts: {
      type: Number,
      min: [1, "Maximum attempts must be at least 1"],
      default: 1,
    },
    negativeMarkingEnabled: {
      type: Boolean,
      default: false,
    },
    negativeMarksPerWrong: {
      type: Number,
      min: [0, "Negative marks per wrong answer cannot be negative"],
      default: 0,
    },
    randomizeQuestions: {
      type: Boolean,
      default: false,
    },
    randomizeOptions: {
      type: Boolean,
      default: false,
    },
    showResultsImmediately: {
      type: Boolean,
      default: true,
    },
    showCorrectAnswers: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    publishedNotifiedAt: {
      type: Date,
      default: null,
    },
    deadlineReminderSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

classroomQuizSchema.index({ course: 1, status: 1, startDate: 1 });

classroomQuizSchema.pre("save", function recomputeTotalMarks() {
  if (Array.isArray(this.questions)) {
    this.totalMarks = Number(
      this.questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0).toFixed(2)
    );
  }
});

const ClassroomQuiz = mongoose.model("ClassroomQuiz", classroomQuizSchema);

module.exports = ClassroomQuiz;
