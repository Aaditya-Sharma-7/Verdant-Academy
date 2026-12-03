import type {
  InstructorAccountPreferences,
  InstructorCourseRecord,
  InstructorEarningTransaction,
  InstructorEnrolledStudent,
  InstructorPayoutRecord,
  InstructorProfileSettings,
  InstructorReviewRecord,
} from "@/types";

export const INITIAL_INSTRUCTOR_COURSES: InstructorCourseRecord[] = [];

export const INITIAL_INSTRUCTOR_STUDENTS: InstructorEnrolledStudent[] = [];

export const INSTRUCTOR_ANALYTICS_SERIES = {
  "7d": [],
  "30d": [],
  "6m": [],
  "12m": [],
};

export const INITIAL_INSTRUCTOR_TRANSACTIONS: InstructorEarningTransaction[] = [];

export const INITIAL_INSTRUCTOR_PAYOUTS: InstructorPayoutRecord[] = [];

export const INITIAL_INSTRUCTOR_REVIEWS: InstructorReviewRecord[] = [];

export const DEFAULT_INSTRUCTOR_PROFILE: InstructorProfileSettings = {
  name: "",
  email: "",
  title: "Instructor",
  bio: "",
  experience: "",
  skills: [],
  avatar: "/instructors/claire-dubois.svg",
  website: "",
  linkedin: "",
  github: "",
  x: "",
};

export const DEFAULT_INSTRUCTOR_PREFERENCES: InstructorAccountPreferences = {
  newEnrollments: true,
  newReviews: true,
  payoutUpdates: true,
  publicProfileVisible: true,
  showStudentCounts: true,
  payoutMethodLabel: "Direct Bank Transfer",
};
