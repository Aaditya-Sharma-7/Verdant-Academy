import type {
  CourseFaq,
  CourseLevel,
  CourseProject,
  CourseStatus,
  CourseTechItem,
  CurriculumSection,
  PlannedModule,
} from "./course.types";

export interface Instructor {
  id: string;
  slug: string;
  name: string;
  title: string;
  shortBio: string;
  biography: string[];
  image: string;
  coverPattern: string;
  specialty: string;
  skills: string[];
  experienceYears: number;
  experienceSummary: string;
  rating: number;
  reviewCount: number;
  studentsCount: number;
  coursesCount: number;
  location: string;
  socialLinks: {
    website?: string;
    linkedin?: string;
    github?: string;
    x?: string;
  };
  isTopInstructor: boolean;
}

export interface InstructorCourseRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  subcategory: string;
  level: CourseLevel;
  language: string;
  thumbnail: string;
  previewVideoLabel: string;
  isFree: boolean;
  price: number;
  discountPrice: number;
  studentsCount: number;
  revenue: number;
  rating: number;
  status: CourseStatus;
  updatedAt: string;
  curriculum: CurriculumSection[];
  learningOutcomes: string[];
  requirements: string[];
  targetAudience: string;
  longDescription?: string[];
  durationHours?: number;
  durationLabel?: string;
  techStack?: (string | CourseTechItem)[];
  projects?: CourseProject[];
  faqs?: CourseFaq[];
  plannedModules?: PlannedModule[];
  startDate?: string;
  expiresAt?: string;
}

export interface InstructorEnrolledStudent {
  id: string;
  name: string;
  email: string;
  avatar: string;
  courseId: string;
  courseTitle: string;
  enrollmentDate: string;
  progress: number;
  status: "Active" | "Completed";
}

export interface InstructorEarningTransaction {
  id: string;
  courseTitle: string;
  studentName: string;
  amount: number;
  date: string;
  status: "Cleared" | "Pending";
}

export interface InstructorPayoutRecord {
  id: string;
  amount: number;
  requestDate: string;
  method: string;
  status: "Paid" | "Pending" | "Processing";
}

export interface InstructorReviewRecord {
  id: string;
  courseId: string;
  courseTitle: string;
  studentName: string;
  studentAvatar: string;
  rating: number;
  comment: string;
  date: string;
  reply?: string;
  repliedAt?: string;
}

export interface InstructorProfileSettings {
  name: string;
  email: string;
  title: string;
  bio: string;
  experience: string;
  skills: string[];
  avatar: string;
  website: string;
  linkedin: string;
  github: string;
  x: string;
}

export interface InstructorAccountPreferences {
  newEnrollments: boolean;
  newReviews: boolean;
  payoutUpdates: boolean;
  publicProfileVisible: boolean;
  showStudentCounts: boolean;
  payoutMethodLabel: string;
}
