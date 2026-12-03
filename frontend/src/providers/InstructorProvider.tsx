"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import { instructorService } from "@/lib/services/instructor.service";
import {
  DEFAULT_INSTRUCTOR_PREFERENCES,
  DEFAULT_INSTRUCTOR_PROFILE,
} from "@/data/instructorDashboard";
import type {
  CourseLevel,
  CourseStatus,
  InstructorAccountPreferences,
  InstructorCourseRecord,
  InstructorEarningTransaction,
  InstructorEnrolledStudent,
  InstructorPayoutRecord,
  InstructorProfileSettings,
  InstructorReviewRecord,
} from "@/types";

const INSTRUCTOR_STORAGE_KEY = "verdant_demo_instructor_state_v1";

export interface RawBackendInstructorCourse {
  _id?: string;
  id?: string;
  slug?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  category?: { slug?: string; name?: string } | string;
  level?: string;
  language?: string;
  thumbnail?: string;
  previewVideo?: string;
  price?: number;
  originalPrice?: number;
  studentsCount?: number;
  enrolledStudents?: number;
  rating?: number;
  status?: string;
  updatedAt?: string;
  curriculum?: InstructorCourseRecord["curriculum"];
  sections?: InstructorCourseRecord["curriculum"];
  learningOutcomes?: string[];
  whatYouWillLearn?: string[];
  requirements?: string[];
  tags?: string[];
  longDescription?: string[];
  durationHours?: number;
  durationLabel?: string;
  techStack?: InstructorCourseRecord["techStack"];
  projects?: InstructorCourseRecord["projects"];
  faqs?: InstructorCourseRecord["faqs"];
  plannedModules?: InstructorCourseRecord["plannedModules"];
  startDate?: string;
  expiresAt?: string;
}

export function normalizeBackendInstructorCourse(c: RawBackendInstructorCourse): InstructorCourseRecord {
  let status: CourseStatus = "Draft";
  const rawStatus = (c.status || "").toLowerCase().replace(/\s+/g, "_");
  if (rawStatus === "published") status = "Published";
  else if (rawStatus === "rejected") status = "Rejected";
  else if (rawStatus === "expired") status = "Expired";
  else if (rawStatus === "pending_approval" || rawStatus === "pending") status = "Pending Approval";

  const rawLevel = String(c.level || "Beginner").toLowerCase();
  let level: CourseLevel = "Beginner";
  if (rawLevel === "intermediate") level = "Intermediate";
  else if (rawLevel === "advanced") level = "Advanced";

  return {
    id: String(c._id || c.id || ""),
    slug: String(c.slug || ""),
    title: String(c.title || "Untitled Course"),
    subtitle: String(c.subtitle || ""),
    description: String(c.description || ""),
    categorySlug: String(typeof c.category === "object" && c.category ? c.category.slug || "web-development" : c.category || "web-development"),
    categoryName: String(typeof c.category === "object" && c.category ? c.category.name || "Web Development" : "Web Development"),
    subcategory: String(c.level || "General"),
    level,
    language: String(c.language || "English"),
    thumbnail: String(c.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"),
    previewVideoLabel: String(c.previewVideo || ""),
    isFree: Number(c.price || 0) === 0,
    price: Number(c.price || 0),
    discountPrice: Number(c.originalPrice || c.price || 0),
    studentsCount: Number(c.studentsCount || c.enrolledStudents || 0),
    revenue: Number(c.studentsCount || 0) * Number(c.price || 0),
    rating: Number(c.rating || 0),
    status,
    updatedAt: c.updatedAt
      ? new Date(c.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "Recently",
    curriculum: Array.isArray(c.curriculum) ? c.curriculum : Array.isArray(c.sections) ? c.sections : [],
    learningOutcomes: Array.isArray(c.learningOutcomes) ? c.learningOutcomes : Array.isArray(c.whatYouWillLearn) ? c.whatYouWillLearn : [],
    requirements: Array.isArray(c.requirements) ? c.requirements : [],
    targetAudience: Array.isArray(c.tags) && c.tags[0] ? String(c.tags[0]) : "",
    longDescription: Array.isArray(c.longDescription) ? c.longDescription : [],
    durationHours: Number(c.durationHours || 0),
    durationLabel: typeof c.durationLabel === "string" ? c.durationLabel : "",
    techStack: Array.isArray(c.techStack) ? c.techStack : [],
    projects: Array.isArray(c.projects) ? c.projects : [],
    faqs: Array.isArray(c.faqs) ? c.faqs : [],
    plannedModules: Array.isArray(c.plannedModules) ? c.plannedModules : [],
    startDate: typeof c.startDate === "string" ? c.startDate : undefined,
    expiresAt: typeof c.expiresAt === "string" ? c.expiresAt : undefined,
  };
}

interface PersistedInstructorState {
  courses: InstructorCourseRecord[];
  students: InstructorEnrolledStudent[];
  transactions: InstructorEarningTransaction[];
  payouts: InstructorPayoutRecord[];
  reviews: InstructorReviewRecord[];
  profile: InstructorProfileSettings;
  preferences: InstructorAccountPreferences;
  availableBalance: number;
  pendingBalance: number;
  totalWithdrawn: number;
}

const SERVER_SNAPSHOT: PersistedInstructorState = {
  courses: [],
  students: [],
  transactions: [],
  payouts: [],
  reviews: [],
  profile: DEFAULT_INSTRUCTOR_PROFILE,
  preferences: DEFAULT_INSTRUCTOR_PREFERENCES,
  availableBalance: 0,
  pendingBalance: 0,
  totalWithdrawn: 0,
};

let clientSnapshot: PersistedInstructorState | null = null;
const listeners = new Set<() => void>();

function readInstructorState(): PersistedInstructorState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = localStorage.getItem(INSTRUCTOR_STORAGE_KEY);
    if (!raw) return SERVER_SNAPSHOT;
    const parsed = JSON.parse(raw) as Partial<PersistedInstructorState>;
    // Purge legacy demo mock data
    if (
      parsed.availableBalance === 2480 ||
      (Array.isArray(parsed.students) &&
        parsed.students.some(
          (s) => s.name === "Alex Rivera" || s.name === "Maya Lin"
        )) ||
      (Array.isArray(parsed.transactions) &&
        parsed.transactions.some((t) => t.id === "TXN-8941")) ||
      (Array.isArray(parsed.payouts) &&
        parsed.payouts.some((p) => p.id === "PAY-2026-041")) ||
      parsed.profile?.name === "Elena Vance"
    ) {
      localStorage.removeItem(INSTRUCTOR_STORAGE_KEY);
      return SERVER_SNAPSHOT;
    }
    return {
      courses: Array.isArray(parsed.courses)
        ? parsed.courses
        : SERVER_SNAPSHOT.courses,
      students: Array.isArray(parsed.students)
        ? parsed.students
        : SERVER_SNAPSHOT.students,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : SERVER_SNAPSHOT.transactions,
      payouts: Array.isArray(parsed.payouts)
        ? parsed.payouts
        : SERVER_SNAPSHOT.payouts,
      reviews: Array.isArray(parsed.reviews)
        ? parsed.reviews
        : SERVER_SNAPSHOT.reviews,
      profile: parsed.profile
        ? { ...DEFAULT_INSTRUCTOR_PROFILE, ...parsed.profile }
        : SERVER_SNAPSHOT.profile,
      preferences: parsed.preferences
        ? { ...DEFAULT_INSTRUCTOR_PREFERENCES, ...parsed.preferences }
        : SERVER_SNAPSHOT.preferences,
      availableBalance:
        typeof parsed.availableBalance === "number"
          ? parsed.availableBalance
          : 0,
      pendingBalance:
        typeof parsed.pendingBalance === "number"
          ? parsed.pendingBalance
          : 0,
      totalWithdrawn:
        typeof parsed.totalWithdrawn === "number"
          ? parsed.totalWithdrawn
          : 0,
    };
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function getClientSnapshot(): PersistedInstructorState {
  if (!clientSnapshot) {
    clientSnapshot = readInstructorState();
  }
  return clientSnapshot;
}

function getServerSnapshot(): PersistedInstructorState {
  return SERVER_SNAPSHOT;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updateInstructorState(
  updater: (prev: PersistedInstructorState) => PersistedInstructorState
) {
  const next = updater(getClientSnapshot());
  clientSnapshot = next;
  try {
    localStorage.setItem(INSTRUCTOR_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((l) => l());
}

interface InstructorContextValue extends PersistedInstructorState {
  saveCourse: (
    courseData: Omit<
      InstructorCourseRecord,
      | "id"
      | "slug"
      | "studentsCount"
      | "revenue"
      | "rating"
      | "updatedAt"
      | "status"
    >,
    status: CourseStatus,
    existingId?: string
  ) => Promise<InstructorCourseRecord>;
  submitCourseForApproval: (courseId: string) => Promise<void>;
  refreshCourses: () => Promise<void>;
  duplicateCourse: (courseId: string) => void;
  deleteCourse: (courseId: string) => Promise<void>;
  requestPayout: (amount: number, method: string) => boolean;
  replyToReview: (reviewId: string, replyText: string) => void;
  updateProfile: (next: Partial<InstructorProfileSettings>) => void;
  updatePreferences: (next: Partial<InstructorAccountPreferences>) => void;
}

const InstructorContext = createContext<InstructorContextValue | undefined>(
  undefined
);

export function InstructorProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const refreshCourses = useCallback(async () => {
    try {
      const res = await instructorService.getInstructorCourses({ limit: 100 });
      const rawItems = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
      if (rawItems.length > 0) {
        const liveCourses = rawItems.map(normalizeBackendInstructorCourse);
        updateInstructorState((prev) => {
          const merged = [...liveCourses];
          for (const c of prev.courses) {
            if (!merged.some((m) => m.id === c.id || m.slug === c.slug)) {
              merged.push(c);
            }
          }
          return {
            ...prev,
            courses: merged,
          };
        });
      }
    } catch {
      // Ignore if unauthenticated or offline
    }
  }, []);

  useEffect(() => {
    refreshCourses();
  }, [refreshCourses]);

  const saveCourse = useCallback(
    async (
      courseData: Omit<
        InstructorCourseRecord,
        | "id"
        | "slug"
        | "studentsCount"
        | "revenue"
        | "rating"
        | "updatedAt"
        | "status"
      >,
      status: CourseStatus,
      existingId?: string
    ): Promise<InstructorCourseRecord> => {
      const isSubmitting = status === "Pending Approval";
      const payload = {
        title: courseData.title,
        subtitle: courseData.subtitle,
        description: courseData.description,
        category: courseData.categorySlug,
        level: courseData.level ? courseData.level.toLowerCase() : "beginner",
        language: courseData.language || "English",
        thumbnail: courseData.thumbnail || "",
        previewVideo: courseData.previewVideoLabel || "",
        price: courseData.isFree ? 0 : Number(courseData.price) || 0,
        originalPrice: courseData.isFree ? 0 : Number(courseData.discountPrice || courseData.price) || 0,
        discount: 0,
        learningOutcomes: courseData.learningOutcomes || [],
        requirements: courseData.requirements || [],
        tags: courseData.targetAudience ? [courseData.targetAudience] : [],
        longDescription: courseData.longDescription || [],
        durationHours: courseData.durationHours ?? 0,
        durationLabel: courseData.durationLabel || "",
        techStack: courseData.techStack || [],
        projects: courseData.projects || [],
        faqs: courseData.faqs || [],
        plannedModules: courseData.plannedModules || [],
        curriculum: courseData.curriculum || [],
        status: isSubmitting ? "pending_approval" : "draft",
        isSubmitting,
      };

      try {
        let savedCourse: RawBackendInstructorCourse;
        if (existingId) {
          savedCourse = (await instructorService.updateCourse(existingId, payload)) as RawBackendInstructorCourse;
          if (isSubmitting) {
            savedCourse = (await instructorService.submitCourseForApproval(existingId)) as RawBackendInstructorCourse;
          }
        } else {
          savedCourse = (await instructorService.createCourse(payload)) as RawBackendInstructorCourse;
          if (isSubmitting && savedCourse?._id && savedCourse.status !== "pending_approval") {
            savedCourse = (await instructorService.submitCourseForApproval(savedCourse._id)) as RawBackendInstructorCourse;
          }
        }

        const normalized = normalizeBackendInstructorCourse(savedCourse);
        updateInstructorState((prev) => {
          const filtered = prev.courses.filter((c) => c.id !== normalized.id);
          return {
            ...prev,
            courses: [normalized, ...filtered],
          };
        });

        toast.success(
          isSubmitting
            ? `"${normalized.title}" submitted for Admin approval!`
            : `"${normalized.title}" saved as Draft.`
        );
        return normalized;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to save course to server.";
        console.error("Failed to save course:", err);
        toast.error(msg);
        throw err;
      }
    },
    []
  );

  const submitCourseForApproval = useCallback(async (courseId: string) => {
    try {
      const updated = (await instructorService.submitCourseForApproval(courseId)) as RawBackendInstructorCourse;
      const normalized = normalizeBackendInstructorCourse(updated);
      updateInstructorState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === courseId ? normalized : c)),
      }));
      toast.success(`"${normalized.title}" submitted for Admin approval!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit course for approval.";
      console.error("Failed to submit course for approval:", err);
      toast.error(msg);
      throw err;
    }
  }, []);

  const duplicateCourse = useCallback((courseId: string) => {
    updateInstructorState((prev) => {
      const source = prev.courses.find((c) => c.id === courseId);
      if (!source) return prev;
      const copy: InstructorCourseRecord = {
        ...source,
        id: `crs-copy-${Date.now()}`,
        slug: `${source.slug}-copy-${Date.now().toString().slice(-3)}`,
        title: `${source.title} (Copy)`,
        studentsCount: 0,
        revenue: 0,
        rating: 0,
        status: "Draft",
        updatedAt: "Just duplicated",
      };
      toast.success(`Duplicated "${source.title}" as Draft`);
      return {
        ...prev,
        courses: [copy, ...prev.courses],
      };
    });
  }, []);

  const deleteCourse = useCallback(async (courseId: string) => {
    try {
      await instructorService.deleteCourse(courseId);
      updateInstructorState((prev) => ({
        ...prev,
        courses: prev.courses.filter((c) => c.id !== courseId),
      }));
      toast.info("Course deleted from your instructor workspace.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete course.";
      console.error("Failed to delete course:", err);
      toast.error(msg);
    }
  }, []);

  const requestPayout = useCallback(
    (amount: number, method: string): boolean => {
      const current = getClientSnapshot();
      if (amount > current.availableBalance) {
        toast.error("Requested amount exceeds your available balance.");
        return false;
      }
      const newPayout: InstructorPayoutRecord = {
        id: `PAY-2026-${Math.floor(100 + Math.random() * 899)}`,
        amount,
        requestDate: "2026-11-12",
        method,
        status: "Pending",
      };
      updateInstructorState((prev) => ({
        ...prev,
        availableBalance: Number((prev.availableBalance - amount).toFixed(2)),
        payouts: [newPayout, ...prev.payouts],
      }));
      toast.success(`Simulated payout request ${newPayout.id} submitted!`);
      return true;
    },
    []
  );

  const replyToReview = useCallback((reviewId: string, replyText: string) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    updateInstructorState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === reviewId
          ? { ...r, reply: trimmed, repliedAt: "Nov 12, 2026" }
          : r
      ),
    }));
    toast.success("Reply posted to student review");
  }, []);

  const updateProfile = useCallback(
    (next: Partial<InstructorProfileSettings>) => {
      updateInstructorState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...next },
      }));
      toast.success("Instructor profile updated");
    },
    []
  );

  const updatePreferences = useCallback(
    (next: Partial<InstructorAccountPreferences>) => {
      updateInstructorState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...next },
      }));
      toast.success("Instructor preferences saved");
    },
    []
  );

  return (
    <InstructorContext.Provider
      value={{
        ...state,
        saveCourse,
        submitCourseForApproval,
        refreshCourses,
        duplicateCourse,
        deleteCourse,
        requestPayout,
        replyToReview,
        updateProfile,
        updatePreferences,
      }}
    >
      {children}
    </InstructorContext.Provider>
  );
}

export function useInstructor() {
  const ctx = useContext(InstructorContext);
  if (!ctx) {
    throw new Error("useInstructor must be used within an InstructorProvider");
  }
  return ctx;
}

