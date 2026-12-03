export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";

export type CourseStatus = "Published" | "Draft" | "Pending Approval" | "Rejected" | "Expired";

export interface Lesson {
  id: string;
  title: string;
  duration: string;
  durationMinutes: number;
  isFreePreview: boolean;
  description: string;
}

export interface CurriculumSection {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface CourseProject {
  title: string;
  description: string;
  technologies?: string[];
}

export interface CourseFaq {
  question: string;
  answer: string;
}

export interface CourseTechItem {
  name: string;
  role?: string;
  description?: string;
}

export interface PlannedModule {
  title: string;
  objective?: string;
  exercise?: string;
  topics: string[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  longDescription: string[];
  thumbnail: string;
  instructorId: string;
  instructorName: string;
  instructorSlug: string;
  instructorImage: string;
  instructorTitle: string;
  instructorBio?: string;
  categorySlug: string;
  categoryName: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount: number;
  studentsCount: number;
  durationHours: number;
  durationLabel: string;
  lessonsCount: number;
  level: CourseLevel;
  language: string;
  lastUpdated: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  tags: string[];
  techStack?: (string | CourseTechItem)[];
  projects?: CourseProject[];
  faqs?: CourseFaq[];
  plannedModules?: PlannedModule[];
  learningOutcomes: string[];
  requirements: string[];
  curriculum: CurriculumSection[];
  status: CourseStatus;
  startDate?: string;
  expiresAt?: string;
}

