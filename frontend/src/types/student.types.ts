export interface StudentRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  targetPreparation?: string;
  avatar: string;
  enrolledCoursesCount: number;
  completedCoursesCount: number;
  totalSpent: number;
  joinedDate: string;
  status: "Active" | "Suspended";
}

export interface EnrolledCourseProgress {
  courseId: string;
  purchasedAt: string;
  lastAccessed: string;
  completedLessonIds: string[];
  currentLessonId?: string;
  hoursLearned: number;
  courseTitle?: string;
  courseSlug?: string;
  courseThumbnail?: string;
  instructorName?: string;
  categoryName?: string;
  enrolledAt?: string;
  courseStartDate?: string;
  expiresAt?: string;
}

export interface LessonNote {
  id: string;
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  content: string;
  createdAt: string;
}

export interface LessonQuestion {
  id: string;
  courseId: string;
  lessonId: string;
  authorName: string;
  authorAvatar: string;
  question: string;
  answer?: string;
  createdAt: string;
}

export interface StudentReviewEntry {
  id: string;
  courseId: string;
  courseTitle: string;
  rating: number;
  comment: string;
  date: string;
}

export interface StudentProfileData {
  fullName: string;
  email: string;
  phone: string;
  targetPreparation?: string;
  bio: string;
  location: string;
  avatar: string;
  website: string;
  linkedin: string;
  github: string;
}

export interface StudentPreferences {
  courseUpdates: boolean;
  promotions: boolean;
  weeklyDigest: boolean;
  publicProfile: boolean;
  showCertificates: boolean;
}

