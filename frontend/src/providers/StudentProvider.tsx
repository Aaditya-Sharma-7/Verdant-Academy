"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import {
  DEFAULT_STUDENT_PROFILE,
} from "@/data/students";
import { COURSES } from "@/data/courses";
import { useAuth } from "@/providers/AuthProvider";
import { updateProfileApi } from "@/lib/services/auth.service";
import type {
  AppNotification,
  Course,
  EnrolledCourseProgress,
  LessonNote,
  LessonQuestion,
  Order,
  StudentPreferences,
  StudentProfileData,
  StudentReviewEntry,
} from "@/types";

const STUDENT_STORAGE_KEY = "verdant_demo_student_state_v1";

function isMongoObjectId(value: string): boolean {
  return /^[0-9a-fA-F]{24}$/.test(String(value || "").trim());
}

interface PersistedStudentState {
  enrollments: EnrolledCourseProgress[];
  notes: LessonNote[];
  questions: LessonQuestion[];
  orders: Order[];
  reviews: StudentReviewEntry[];
  notifications: AppNotification[];
  profile: StudentProfileData;
  preferences: StudentPreferences;
}

const DEFAULT_PREFERENCES: StudentPreferences = {
  courseUpdates: true,
  promotions: false,
  weeklyDigest: true,
  publicProfile: true,
  showCertificates: true,
};

const SERVER_SNAPSHOT: PersistedStudentState = {
  enrollments: [],
  notes: [],
  questions: [],
  orders: [],
  reviews: [],
  notifications: [],
  profile: DEFAULT_STUDENT_PROFILE,
  preferences: DEFAULT_PREFERENCES,
};

let clientSnapshot: PersistedStudentState | null = null;
const listeners = new Set<() => void>();

function readStudentState(): PersistedStudentState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = localStorage.getItem(STUDENT_STORAGE_KEY);
    if (!raw) return SERVER_SNAPSHOT;
    const parsed = JSON.parse(raw) as Partial<PersistedStudentState>;
    // Purge legacy demo data if present
    if (
      (Array.isArray(parsed.reviews) &&
        parsed.reviews.some((r) => r.id === "srev-1" || r.id === "rev-1")) ||
      (Array.isArray(parsed.enrollments) &&
        parsed.enrollments.some((e) => e.courseId === "crs-1" && e.hoursLearned === 1.5))
    ) {
      localStorage.removeItem(STUDENT_STORAGE_KEY);
      return SERVER_SNAPSHOT;
    }
    return {
      enrollments: Array.isArray(parsed.enrollments)
        ? parsed.enrollments
        : SERVER_SNAPSHOT.enrollments,
      notes: Array.isArray(parsed.notes) ? parsed.notes : SERVER_SNAPSHOT.notes,
      questions: Array.isArray(parsed.questions)
        ? parsed.questions
        : SERVER_SNAPSHOT.questions,
      orders: Array.isArray(parsed.orders)
        ? parsed.orders
        : SERVER_SNAPSHOT.orders,
      reviews: Array.isArray(parsed.reviews)
        ? parsed.reviews
        : SERVER_SNAPSHOT.reviews,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : SERVER_SNAPSHOT.notifications,
      profile: parsed.profile
        ? { ...DEFAULT_STUDENT_PROFILE, ...parsed.profile }
        : SERVER_SNAPSHOT.profile,
      preferences: parsed.preferences
        ? { ...DEFAULT_PREFERENCES, ...parsed.preferences }
        : SERVER_SNAPSHOT.preferences,
    };
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function getClientSnapshot(): PersistedStudentState {
  if (!clientSnapshot) {
    clientSnapshot = readStudentState();
  }
  return clientSnapshot;
}

function getServerSnapshot(): PersistedStudentState {
  return SERVER_SNAPSHOT;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updateStudentState(
  updater: (prev: PersistedStudentState) => PersistedStudentState
) {
  const next = updater(getClientSnapshot());
  clientSnapshot = next;
  try {
    localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((l) => l());
}

interface StudentContextValue extends PersistedStudentState {
  toggleLessonComplete: (courseId: string, lessonId: string) => Promise<void>;
  setActiveLesson: (courseId: string, lessonId: string) => void;
  addNote: (
    courseId: string,
    lessonId: string,
    lessonTitle: string,
    content: string
  ) => void;
  deleteNote: (noteId: string) => void;
  addQuestion: (courseId: string, lessonId: string, question: string) => void;
  completeDemoPurchase: (params: {
    courses: Course[];
    subtotal: number;
    discount: number;
    couponCode?: string;
    total: number;
    paymentMethod: Order["paymentMethod"];
  }) => Order;
  addReview: (courseId: string, rating: number, comment: string) => void;
  editReview: (reviewId: string, rating: number, comment: string) => void;
  deleteReview: (reviewId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  updateProfile: (next: Partial<StudentProfileData>) => void;
  updatePreferences: (next: Partial<StudentPreferences>) => void;
  refreshEnrollments: () => Promise<void>;
  refreshCourseProgress: (courseId: string) => Promise<void>;
  refreshOrders: () => Promise<void>;
}

const StudentContext = createContext<StudentContextValue | undefined>(
  undefined
);

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (user?.name || user?.email) {
      updateStudentState((prev) => {
        let changed = false;
        const nextProfile = { ...prev.profile };
        if (!nextProfile.fullName && user.name) {
          nextProfile.fullName = user.name;
          changed = true;
        }
        if (!nextProfile.email && user.email) {
          nextProfile.email = user.email;
          changed = true;
        }
        if (!nextProfile.phone && user.phone) {
          nextProfile.phone = user.phone;
          changed = true;
        }
        if (!nextProfile.targetPreparation && user.targetPreparation) {
          nextProfile.targetPreparation = user.targetPreparation;
          changed = true;
        }
        return changed ? { ...prev, profile: nextProfile } : prev;
      });
    }
  }, [user?.name, user?.email, user?.phone, user?.targetPreparation]);

  const refreshEnrollments = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/enrollments/my-learning", { credentials: "include" });
      if (!res.ok) return;
      const json = await res.json();
      const serverList = json?.data?.enrollments;
      if (!Array.isArray(serverList)) return;

      updateStudentState((prev) => {
        const map = new Map<string, EnrolledCourseProgress>();
        for (const e of prev.enrollments) {
          map.set(e.courseId, e);
        }
        for (const item of serverList) {
          const courseId = item.course?._id || item.course?.id || item.course;
          if (!courseId) continue;
          const idStr = String(courseId);
          const existing = map.get(idStr);
          const rawEnrolledAt = item.enrolledAt || item.createdAt;
          const dateStr = rawEnrolledAt
            ? new Date(rawEnrolledAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Recently";
          const fallbackExpiry = rawEnrolledAt
            ? new Date(
                new Date(rawEnrolledAt).setFullYear(
                  new Date(rawEnrolledAt).getFullYear() + 1
                )
              ).toISOString()
            : undefined;

          map.set(idStr, {
            courseId: idStr,
            courseTitle: item.course?.title || existing?.courseTitle,
            courseSlug: item.course?.slug || existing?.courseSlug,
            courseThumbnail: item.course?.thumbnail || existing?.courseThumbnail,
            instructorName: item.course?.instructor?.name || existing?.instructorName,
            categoryName: item.course?.category?.name || existing?.categoryName,
            enrolledAt: rawEnrolledAt,
            courseStartDate: item.courseStartDate || item.course?.startDate || existing?.courseStartDate,
            expiresAt: item.expiresAt || item.course?.expiresAt || existing?.expiresAt || fallbackExpiry,
            purchasedAt: existing?.purchasedAt && existing.purchasedAt !== "Recently" ? existing.purchasedAt : dateStr,
            lastAccessed: existing?.lastAccessed || "Recently",
            completedLessonIds: Array.isArray(item.progress?.completedLessonIds)
              ? item.progress.completedLessonIds.map((id: unknown) => String(id))
              : existing?.completedLessonIds || [],
            currentLessonId:
              item.progress?.currentLessonId
                ? String(item.progress.currentLessonId)
                : existing?.currentLessonId || "",
            hoursLearned: existing?.hoursLearned || item.progress?.hoursLearned || 0,
          });
        }
        return {
          ...prev,
          enrollments: Array.from(map.values()),
        };
      });
    } catch {
      // ignore
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/orders/my-orders?limit=50", { credentials: "include" });
      if (!res.ok) return;
      const json = await res.json();
      const serverOrders = json?.data?.orders;
      if (!Array.isArray(serverOrders)) return;

      updateStudentState((prev) => {
        const currentProfile = getClientSnapshot().profile;
        interface RawOrderItem {
          course?: { _id?: string } | string;
          courseTitle?: string;
          title?: string;
          courseSlug?: string;
          price?: number;
        }
        interface RawOrder {
          orderNumber?: string;
          _id?: string;
          student?: { _id?: string; name?: string; email?: string } | string;
          items?: RawOrderItem[];
          subtotal?: number;
          totalAmount?: number;
          discount?: number;
          couponCode?: string;
          paymentMethod?: string;
          paymentStatus?: string;
          orderStatus?: string;
          createdAt?: string;
        }
        const liveOrders: Order[] = (serverOrders as RawOrder[]).map((o) => ({
          id: o.orderNumber || o._id || "",
          studentId: String((typeof o.student === "object" && o.student ? o.student._id : o.student) || "stu-1"),
          studentName: (typeof o.student === "object" && o.student ? o.student.name : undefined) || currentProfile.fullName,
          studentEmail: (typeof o.student === "object" && o.student ? o.student.email : undefined) || currentProfile.email,
          items: (o.items || []).map((it) => ({
            courseId: String((typeof it.course === "object" && it.course ? it.course._id : it.course) || ""),
            courseTitle: it.courseTitle || it.title || "Course",
            courseSlug: it.courseSlug || "",
            price: it.price || 0,
          })),
          subtotal: o.subtotal || o.totalAmount || 0,
          discount: o.discount || 0,
          couponCode: o.couponCode,
          amount: o.totalAmount || 0,
          paymentMethod: (o.paymentMethod || "provider_checkout") as Order["paymentMethod"],
          paymentStatus:
            o.paymentStatus === "paid" || o.orderStatus === "completed"
              ? "Paid"
              : o.paymentStatus === "refunded"
              ? "Refunded"
              : "Pending",
          orderStatus:
            o.orderStatus === "completed"
              ? "Completed"
              : o.orderStatus === "refunded"
              ? "Refunded"
              : "Processing",
          date: o.createdAt
            ? new Date(o.createdAt).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0],
        }));

        const orderMap = new Map<string, Order>();
        for (const o of liveOrders) {
          orderMap.set(o.id, o);
        }
        for (const o of prev.orders) {
          if (!orderMap.has(o.id)) {
            orderMap.set(o.id, o);
          }
        }

        return {
          ...prev,
          orders: Array.from(orderMap.values()),
        };
      });
    } catch {
      // ignore
    }
  }, []);

  // Sync real enrollments & orders from MongoDB on mount
  useEffect(() => {
    refreshEnrollments();
    refreshOrders();
  }, [refreshEnrollments, refreshOrders]);

  const refreshCourseProgress = useCallback(async (courseId: string) => {
    if (!isMongoObjectId(courseId)) return;
    const res = await fetch(`/api/v1/progress/course/${encodeURIComponent(courseId)}`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    let json: {
      success?: boolean;
      message?: string;
      data?: {
        completedLessonIds?: string[];
        currentLesson?: string | null;
      };
    } | null = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }

    if (!res.ok || !json?.success) {
      throw new Error(json?.message || "Failed to load course progress.");
    }

    const serverIds = Array.isArray(json.data?.completedLessonIds)
      ? json.data.completedLessonIds.map((id) => String(id))
      : [];
    const serverCurrent = json.data?.currentLesson
      ? String(json.data.currentLesson)
      : "";

    updateStudentState((prev) => {
      const exists = prev.enrollments.some((e) => e.courseId === courseId);
      const nextEnrollments = exists
        ? prev.enrollments.map((item) =>
            item.courseId === courseId
              ? {
                  ...item,
                  completedLessonIds: serverIds,
                  currentLessonId: serverCurrent || item.currentLessonId,
                }
              : item
          )
        : [
            ...prev.enrollments,
            {
              courseId,
              purchasedAt: "Recently",
              lastAccessed: "Recently",
              completedLessonIds: serverIds,
              currentLessonId: serverCurrent,
              hoursLearned: 0,
            },
          ];

      return { ...prev, enrollments: nextEnrollments };
    });
  }, []);

  const toggleLessonComplete = useCallback(
    async (courseId: string, lessonId: string) => {
      const currentSnapshot = getClientSnapshot();
      const existingEnrollment = currentSnapshot.enrollments.find(
        (e) => e.courseId === courseId
      );
      const alreadyCompleted =
        existingEnrollment?.completedLessonIds.includes(lessonId) ?? false;
      const nextCompleted = !alreadyCompleted;

      if (isMongoObjectId(lessonId)) {
        try {
          const res = await fetch(
            `/api/v1/progress/lesson/${encodeURIComponent(lessonId)}`,
            {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ completed: nextCompleted }),
            }
          );

          let json: {
            success?: boolean;
            message?: string;
            data?: {
              completedLessonIds?: string[];
              currentLesson?: string | null;
            };
          } | null = null;
          try {
            json = await res.json();
          } catch {
            json = null;
          }

          if (!res.ok || !json?.success) {
            const msg = json?.message || "Failed to save lesson progress.";
            toast.error(msg);
            throw new Error(msg);
          }

          const serverIds = Array.isArray(json.data?.completedLessonIds)
            ? json.data.completedLessonIds.map((id) => String(id))
            : alreadyCompleted
              ? (existingEnrollment?.completedLessonIds || []).filter(
                  (id) => id !== lessonId
                )
              : [...(existingEnrollment?.completedLessonIds || []), lessonId];

          updateStudentState((prev) => {
            const exists = prev.enrollments.some((e) => e.courseId === courseId);
            const targetList = exists
              ? prev.enrollments
              : [
                  ...prev.enrollments,
                  {
                    courseId,
                    purchasedAt: "Recently",
                    lastAccessed: "Just now",
                    completedLessonIds: [],
                    currentLessonId: lessonId,
                    hoursLearned: 0,
                  },
                ];

            return {
              ...prev,
              enrollments: targetList.map((item) =>
                item.courseId === courseId
                  ? {
                      ...item,
                      completedLessonIds: serverIds,
                      currentLessonId: lessonId,
                      lastAccessed: "Just now",
                    }
                  : item
              ),
            };
          });

          toast.success(
            nextCompleted ? "Lesson marked as complete" : "Lesson marked as incomplete"
          );
        } catch (err) {
          if (!(err instanceof Error)) {
            toast.error("Failed to sync lesson progress with server.");
          }
          throw err;
        }
        return;
      }

      // Static/demo course compatibility (non-ObjectId localStorage fallback)
      updateStudentState((prev) => {
        const exists = prev.enrollments.some((e) => e.courseId === courseId);
        const targetList = exists
          ? prev.enrollments
          : [
              ...prev.enrollments,
              {
                courseId,
                purchasedAt: "2026-11-12",
                lastAccessed: "Just now",
                completedLessonIds: [],
                currentLessonId: lessonId,
                hoursLearned: 0.5,
              },
            ];

        return {
          ...prev,
          enrollments: targetList.map((item) => {
            if (item.courseId !== courseId) return item;
            const already = item.completedLessonIds.includes(lessonId);
            const nextIds = already
              ? item.completedLessonIds.filter((id) => id !== lessonId)
              : [...item.completedLessonIds, lessonId];
            return {
              ...item,
              completedLessonIds: nextIds,
              lastAccessed: "Just now",
              hoursLearned: already
                ? item.hoursLearned
                : Number((item.hoursLearned + 0.5).toFixed(1)),
            };
          }),
        };
      });
      toast.success("Lesson progress updated");
    },
    []
  );

  const setActiveLesson = useCallback((courseId: string, lessonId: string) => {
    updateStudentState((prev) => ({
      ...prev,
      enrollments: prev.enrollments.map((item) =>
        item.courseId === courseId
          ? { ...item, currentLessonId: lessonId, lastAccessed: "Just now" }
          : item
      ),
    }));
  }, []);

  const addNote = useCallback(
    (
      courseId: string,
      lessonId: string,
      lessonTitle: string,
      content: string
    ) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const newNote: LessonNote = {
        id: `note-${Date.now()}`,
        courseId,
        lessonId,
        lessonTitle,
        content: trimmed,
        createdAt: "Just now",
      };
      updateStudentState((prev) => ({
        ...prev,
        notes: [newNote, ...prev.notes],
      }));
      toast.success("Note saved to this lesson");
    },
    []
  );

  const deleteNote = useCallback((noteId: string) => {
    updateStudentState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
    toast.info("Note deleted");
  }, []);

  const addQuestion = useCallback(
    (courseId: string, lessonId: string, question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      const currentProfile = getClientSnapshot().profile;
      const newQ: LessonQuestion = {
        id: `qa-${Date.now()}`,
        courseId,
        lessonId,
        authorName: currentProfile.fullName,
        authorAvatar: currentProfile.avatar,
        question: trimmed,
        createdAt: "Just now",
      };
      updateStudentState((prev) => ({
        ...prev,
        questions: [newQ, ...prev.questions],
      }));
      toast.success("Question posted in demo Q&A");
    },
    []
  );

  const completeDemoPurchase = useCallback(
    (params: {
      courses: Course[];
      subtotal: number;
      discount: number;
      couponCode?: string;
      total: number;
      paymentMethod: Order["paymentMethod"];
    }): Order => {
      const current = getClientSnapshot();
      const orderId = `ORD-2026-${Math.floor(1050 + Math.random() * 8900)}`;
      const newOrder: Order = {
        id: orderId,
        studentId: "stu-1",
        studentName: current.profile.fullName,
        studentEmail: current.profile.email,
        items: params.courses.map((c) => ({
          courseId: c.id,
          courseTitle: c.title,
          courseSlug: c.slug,
          price: c.price,
        })),
        subtotal: params.subtotal,
        discount: params.discount,
        couponCode: params.couponCode,
        amount: params.total,
        paymentMethod: params.paymentMethod,
        paymentStatus: "Paid",
        orderStatus: "Completed",
        date: "2026-11-12",
      };

      const newNotification: AppNotification = {
        id: `notif-${Date.now()}`,
        type: "Purchase",
        title: `Enrollment confirmed (${orderId})`,
        message: `You unlocked ${params.courses.length} ${
          params.courses.length === 1 ? "course" : "courses"
        }. Start learning anytime from My Learning.`,
        date: "Just now",
        isRead: false,
        href: "/student/my-learning",
      };

      updateStudentState((prev) => {
        const existingIds = new Set(prev.enrollments.map((e) => e.courseId));
        const todayStr = new Date().toISOString().split("T")[0];
        const addedEnrollments: EnrolledCourseProgress[] = params.courses
          .filter((c) => !existingIds.has(c.id))
          .map((c) => ({
            courseId: c.id,
            purchasedAt: todayStr,
            lastAccessed: "Just enrolled",
            completedLessonIds: [],
            currentLessonId: c.curriculum?.[0]?.lessons?.[0]?.id,
            hoursLearned: 0,
            courseTitle: c.title,
            courseSlug: c.slug,
            courseThumbnail: c.thumbnail,
            instructorName: c.instructorName,
            categoryName: c.categoryName,
          }));

        return {
          ...prev,
          enrollments: [...addedEnrollments, ...prev.enrollments],
          orders: [newOrder, ...prev.orders],
          notifications: [newNotification, ...prev.notifications],
        };
      });

      toast.success(`Demo order ${orderId} completed!`);
      return newOrder;
    },
    []
  );

  const addReview = useCallback(
    (courseId: string, rating: number, comment: string) => {
      const course = COURSES.find((c) => c.id === courseId);
      if (!course) return;
      const newReview: StudentReviewEntry = {
        id: `srev-${Date.now()}`,
        courseId,
        courseTitle: course.title,
        rating,
        comment: comment.trim(),
        date: "Nov 12, 2026",
      };
      updateStudentState((prev) => ({
        ...prev,
        reviews: [newReview, ...prev.reviews],
      }));
      toast.success("Your course review was published");
    },
    []
  );

  const editReview = useCallback(
    (reviewId: string, rating: number, comment: string) => {
      updateStudentState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, rating, comment: comment.trim() } : r
        ),
      }));
      toast.success("Review updated");
    },
    []
  );

  const deleteReview = useCallback((reviewId: string) => {
    updateStudentState((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((r) => r.id !== reviewId),
    }));
    toast.info("Review deleted");
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    updateStudentState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    updateStudentState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    toast.success("All notifications marked as read");
  }, []);

  const deleteNotification = useCallback((id: string) => {
    updateStudentState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
    toast.info("Notification deleted");
  }, []);

  const updateProfile = useCallback(async (next: Partial<StudentProfileData>) => {
    updateStudentState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...next },
    }));
    try {
      await updateProfileApi({
        name: next.fullName,
        phone: next.phone,
        targetPreparation: next.targetPreparation,
        bio: next.bio,
        location: next.location,
        website: next.website,
        avatar: next.avatar,
        socialLinks: {
          linkedin: next.linkedin || "",
          github: next.github || "",
        },
      });
    } catch {
      // Graceful offline fallback
    }
    toast.success("Profile changes saved");
  }, []);

  const updatePreferences = useCallback((next: Partial<StudentPreferences>) => {
    updateStudentState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...next },
    }));
    toast.success("Preferences updated");
  }, []);

  return (
    <StudentContext.Provider
      value={{
        ...state,
        toggleLessonComplete,
        setActiveLesson,
        addNote,
        deleteNote,
        addQuestion,
        completeDemoPurchase,
        addReview,
        editReview,
        deleteReview,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        updateProfile,
        updatePreferences,
        refreshEnrollments,
        refreshCourseProgress,
        refreshOrders,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) {
    throw new Error("useStudent must be used within a StudentProvider");
  }
  return ctx;
}

