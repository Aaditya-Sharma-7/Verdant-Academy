import type {
  EnrolledCourseProgress,
  LessonNote,
  LessonQuestion,
  StudentProfileData,
  StudentRecord,
  StudentReviewEntry,
} from "@/types";

export const STUDENTS: StudentRecord[] = [];

export const DEFAULT_STUDENT_PROFILE: StudentProfileData = {
  fullName: "",
  email: "",
  phone: "",
  bio: "",
  location: "",
  avatar: "/students/student-1.svg",
  website: "",
  linkedin: "",
  github: "",
};

export const INITIAL_ENROLLED_COURSES: EnrolledCourseProgress[] = [];

export const WEEKLY_LEARNING_ACTIVITY = [
  { day: "Mon", hours: 0, lessons: 0 },
  { day: "Tue", hours: 0, lessons: 0 },
  { day: "Wed", hours: 0, lessons: 0 },
  { day: "Thu", hours: 0, lessons: 0 },
  { day: "Fri", hours: 0, lessons: 0 },
  { day: "Sat", hours: 0, lessons: 0 },
  { day: "Sun", hours: 0, lessons: 0 },
];

export const INITIAL_LESSON_NOTES: LessonNote[] = [];

export const INITIAL_LESSON_QUESTIONS: LessonQuestion[] = [];

export const INITIAL_STUDENT_REVIEWS: StudentReviewEntry[] = [];
