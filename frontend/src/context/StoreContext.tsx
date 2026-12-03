"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import { DEMO_COUPONS } from "@/data/about";
import { COURSES } from "@/data/courses";
import { useAuth } from "@/providers/AuthProvider";
import { fetchCoursesApi } from "@/lib/services/course.service";
import {
  cartService,
  cartItemToCourse,
} from "@/lib/services/cart.service";
import type { Coupon, Course } from "@/types";

const WISHLIST_STORAGE_KEY = "verdant_demo_wishlist_v1";
const WISHLIST_COURSES_STORAGE_KEY = "verdant_demo_wishlist_courses_v1";
const CART_STORAGE_KEY = "verdant_demo_cart_v1";
const CART_COURSES_STORAGE_KEY = "verdant_demo_cart_courses_v1";
const COUPON_STORAGE_KEY = "verdant_demo_coupon_v1";

export type AuthNoticeMode = "login" | "register" | "instructor" | "checkout";

interface PersistedBagState {
  wishlistIds: string[];
  cartIds: string[];
  appliedCoupon: Coupon | null;
}

const SERVER_SNAPSHOT: PersistedBagState = {
  wishlistIds: [],
  cartIds: [],
  appliedCoupon: null,
};

let clientSnapshot: PersistedBagState | null = null;
const listeners = new Set<() => void>();

function sanitizeStorageIds(rawList: unknown): string[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        return String(obj.id || obj.courseId || obj.slug || "").trim();
      }
      return String(item || "").trim();
    })
    .filter((id) => Boolean(id) && id !== "[object Object]");
}

function readFromLocalStorage(): PersistedBagState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const rawWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY);
    const rawCart = localStorage.getItem(CART_STORAGE_KEY);
    const rawCoupon = localStorage.getItem(COUPON_STORAGE_KEY);

    const wishlistParsed = rawWishlist ? JSON.parse(rawWishlist) : [];
    const cartParsed = rawCart ? JSON.parse(rawCart) : [];
    const couponFound = rawCoupon
      ? DEMO_COUPONS.find((c) => c.code === rawCoupon) ?? null
      : null;

    return {
      wishlistIds: sanitizeStorageIds(wishlistParsed),
      cartIds: sanitizeStorageIds(cartParsed),
      appliedCoupon: couponFound,
    };
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function getClientSnapshot(): PersistedBagState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  if (!clientSnapshot) {
    clientSnapshot = readFromLocalStorage();
  }
  return clientSnapshot;
}

function readCoursesFromStorage(key: string): Course[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((c) => c && typeof c === "object" && c.id) : [];
  } catch {
    return [];
  }
}

function saveCoursesToStorage(key: string, courses: Course[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(courses));
  } catch {
    // Ignore storage quota errors
  }
}

function extractCourseIdRef(rawId: unknown): string {
  if (typeof rawId === "string") return rawId.trim();
  if (rawId && typeof rawId === "object") {
    const obj = rawId as Record<string, unknown>;
    return String(obj.id ?? obj.courseId ?? obj.slug ?? "").trim();
  }
  return String(rawId || "").trim();
}

function createFallbackCourse(rawId: unknown, title?: string): Course {
  const idStr = extractCourseIdRef(rawId);

  const isObjectId = /^[0-9a-fA-F]{24}$/.test(idStr);
  const prettyTitle =
    title ||
    (isObjectId
      ? "Featured Curriculum Course"
      : idStr
      ? idStr
          .replace(/[\s_]+/g, "-")
          .split("-")
          .filter(Boolean)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      : "Selected Course");

  const cleanSlug = idStr
    ? idStr.toLowerCase().replace(/[\s_]+/g, "-")
    : "featured-course";

  return {
    id: idStr || "fallback-course-id",
    slug: cleanSlug,
    title: prettyTitle,
    subtitle: "Complete hands-on professional course",
    description: "Master practical skills with comprehensive lessons and real projects.",
    longDescription: [
      "In this comprehensive course, you learn foundational principles and advanced industry workflows through guided, project-based lessons.",
    ],
    thumbnail: "/courses/modern-nextjs-fullstack-architecture.svg",
    instructorId: "inst-aaditya",
    instructorName: "Verdant Instructor",
    instructorSlug: "instructor",
    instructorImage: "/instructors/elena-vance.svg",
    instructorTitle: "Senior Instructor",
    categorySlug: "web-development",
    categoryName: "Web Development",
    price: 49,
    originalPrice: 99,
    rating: 4.8,
    reviewCount: 34,
    studentsCount: 320,
    durationHours: 12,
    durationLabel: "12 hours",
    lessonsCount: 16,
    level: "Beginner" as const,
    language: "English",
    lastUpdated: "Recently",
    tags: ["Development", "Skills"],
    learningOutcomes: [
      "Build practical, real-world projects",
      "Understand core concepts and best practices",
      "Confidently apply practical techniques",
    ],
    requirements: ["Basic computer literacy", "A desire to learn practical skills"],
    curriculum: [],
    status: "Published" as const,
    isFeatured: true,
    isBestSeller: false,
    isNew: false,
  };
}



function getServerSnapshot(): PersistedBagState {
  return SERVER_SNAPSHOT;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updateBagState(updater: (prev: PersistedBagState) => PersistedBagState) {
  const next = updater(getClientSnapshot());
  clientSnapshot = next;
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next.wishlistIds));
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next.cartIds));
    if (next.appliedCoupon) {
      localStorage.setItem(COUPON_STORAGE_KEY, next.appliedCoupon.code);
    } else {
      localStorage.removeItem(COUPON_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((listener) => listener());
}

interface StoreContextValue {
  wishlistIds: string[];
  cartIds: string[];
  cartCourses: Course[];
  wishlistCourses: Course[];
  appliedCoupon: Coupon | null;
  drawerOpen: boolean;
  drawerTab: "cart" | "wishlist";
  setDrawerOpen: (open: boolean) => void;
  openDrawer: (tab: "cart" | "wishlist") => void;
  toggleWishlist: (courseId: string, courseTitle?: string, courseObj?: Course) => void;
  isWishlisted: (courseId: string) => boolean;
  addToCart: (courseId: string, courseTitle?: string, courseObj?: Course) => Promise<boolean> | boolean;
  removeFromCart: (courseId: string, courseTitle?: string) => void;
  isInCart: (courseId: string) => boolean;
  clearCart: () => void;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
  authNoticeMode: AuthNoticeMode | null;
  openAuthNotice: (mode: AuthNoticeMode) => void;
  closeAuthNotice: () => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const bagState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const [catalogCourses, setCatalogCourses] = useState<Course[]>(COURSES);

  const [liveCartCourses, setLiveCartCourses] = useState<Course[]>(() =>
    readCoursesFromStorage(CART_COURSES_STORAGE_KEY)
  );
  const [liveWishlistCourses, setLiveWishlistCourses] = useState<Course[]>(() =>
    readCoursesFromStorage(WISHLIST_COURSES_STORAGE_KEY)
  );

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"cart" | "wishlist">("cart");
  const [authNoticeMode, setAuthNoticeMode] = useState<AuthNoticeMode | null>(
    null
  );

  // Load all published courses from MongoDB to dynamically discover new courses
  useEffect(() => {
    let isMounted = true;
    fetchCoursesApi()
      .then((courses) => {
        if (!isMounted || !courses || courses.length === 0) return;
        setCatalogCourses((prev) => {
          const merged = [...courses];
          for (const c of prev) {
            if (!merged.some((m) => m.id === c.id || m.slug === c.slug)) {
              merged.push(c);
            }
          }
          return merged;
        });
      })
      .catch((err) => {
        console.warn("[STORE CONTEXT] Failed to load catalog courses:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleStorage = () => {
      clientSnapshot = readFromLocalStorage();
      listeners.forEach((l) => l());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const openAuthNotice = useCallback((mode: AuthNoticeMode) => {
    setAuthNoticeMode(mode);
  }, []);

  const closeAuthNotice = useCallback(() => {
    setAuthNoticeMode(null);
  }, []);

  const openDrawer = useCallback((tab: "cart" | "wishlist") => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  }, []);

  // Sync with Backend Cart whenever logged-in user changes
  useEffect(() => {
    // 1. Wait until Auth check is finished!
    if (authLoading || !user) return;

    // Only students and admins maintain server carts
    if (user.role !== "student" && user.role !== "admin") return;

    let isMounted = true;
    cartService
      .getCart()
      .then((cartData) => {
        if (!isMounted || !cartData) return;
        const serverCourses = (cartData.items || []).map((it) => {
          const storedCartCourses = readCoursesFromStorage(CART_COURSES_STORAGE_KEY);
          const match =
            catalogCourses.find((c) => c.id === it.courseId || c.slug === it.slug) ||
            COURSES.find((c) => c.id === it.courseId || c.slug === it.slug) ||
            storedCartCourses.find((c) => c.id === it.courseId || c.slug === it.slug);
          if (match) return match;
          return cartItemToCourse(it);
        });

        const serverIds = (cartData.items || []).map((it) => String(it.courseId));

        if (serverIds.length > 0) {
          setLiveCartCourses(serverCourses);
          saveCoursesToStorage(CART_COURSES_STORAGE_KEY, serverCourses);

          let couponObj: Coupon | null = null;
          if (cartData.coupon?.code) {
            couponObj = {
              code: cartData.coupon.code,
              discountPercent: cartData.coupon.discountPercent || 0,
              description: `${cartData.coupon.code} promotional discount`,
            };
          }

          updateBagState((prev) => ({
            ...prev,
            cartIds: serverIds,
            appliedCoupon: couponObj ?? prev.appliedCoupon,
          }));
        } else {
          // If server cart has no items but client snapshot has items, sync client items to server
          const currentSnapshot = getClientSnapshot();
          if (currentSnapshot.cartIds.length > 0) {
            for (const id of currentSnapshot.cartIds) {
              cartService.addItem(id).catch(() => {});
            }
          }
        }
      })
      .catch((err) => {
        console.warn("[STORE CONTEXT] Failed to sync server cart:", err.message);
      });

    return () => {
      isMounted = false;
    };
  }, [user, authLoading, catalogCourses]);

  // Wishlist actions (available to BOTH logged-in users and guests)
  const toggleWishlist = useCallback(
    (courseId: string, courseTitle?: string, courseObj?: Course) => {
      const currentSnapshot = getClientSnapshot();
      const courseMatch =
        courseObj ||
        liveWishlistCourses.find((c) => c.id === courseId || c.slug === courseId) ||
        liveCartCourses.find((c) => c.id === courseId || c.slug === courseId) ||
        COURSES.find((c) => c.id === courseId || c.slug === courseId) ||
        createFallbackCourse(courseId, courseTitle);

      const targetIds = new Set([
        courseId,
        ...(courseMatch ? [courseMatch.id, courseMatch.slug] : []),
      ]);

      const exists =
        currentSnapshot.wishlistIds.some((id) => targetIds.has(id)) ||
        liveWishlistCourses.some((c) => targetIds.has(c.id) || targetIds.has(c.slug));

      if (exists) {
        setLiveWishlistCourses((prev) => {
          const next = prev.filter(
            (c) => !targetIds.has(c.id) && !targetIds.has(c.slug)
          );
          saveCoursesToStorage(WISHLIST_COURSES_STORAGE_KEY, next);
          return next;
        });

        updateBagState((prev) => ({
          ...prev,
          wishlistIds: prev.wishlistIds.filter((id) => !targetIds.has(id)),
        }));

        toast.info(
          courseTitle || courseMatch?.title
            ? `Removed "${courseTitle || courseMatch?.title}" from wishlist`
            : "Removed from wishlist"
        );
      } else {
        const toSave = courseObj || courseMatch;
        setLiveWishlistCourses((prev) => {
          const next = [
            ...prev.filter((c) => !targetIds.has(c.id) && !targetIds.has(c.slug)),
            toSave,
          ];
          saveCoursesToStorage(WISHLIST_COURSES_STORAGE_KEY, next);
          return next;
        });

        updateBagState((prev) => ({
          ...prev,
          wishlistIds: [...prev.wishlistIds, courseId],
        }));

        toast.success(
          courseTitle || toSave.title
            ? `Saved "${courseTitle || toSave.title}" to wishlist`
            : "Saved to wishlist"
        );
      }
    },
    [liveWishlistCourses, liveCartCourses]
  );

  const isWishlisted = useCallback(
    (courseIdOrSlug: string) => {
      if (bagState.wishlistIds.includes(courseIdOrSlug)) return true;
      const matched = liveWishlistCourses.find(
        (c) => c.id === courseIdOrSlug || c.slug === courseIdOrSlug
      );
      if (
        matched &&
        (bagState.wishlistIds.includes(matched.id) ||
          bagState.wishlistIds.includes(matched.slug))
      ) {
        return true;
      }
      return false;
    },
    [bagState.wishlistIds, liveWishlistCourses]
  );

  // Cart actions
  const addToCart = useCallback(
    async (
      courseId: string,
      courseTitle?: string,
      courseObj?: Course
    ): Promise<boolean> => {
      // 1. Strict Requirement: Guest cannot add to cart -> show login modal
      if (!user) {
        openAuthNotice("login");
        return false;
      }

      const courseMatch =
        courseObj ||
        liveCartCourses.find((c) => c.id === courseId || c.slug === courseId) ||
        liveWishlistCourses.find((c) => c.id === courseId || c.slug === courseId) ||
        COURSES.find((c) => c.id === courseId || c.slug === courseId) ||
        createFallbackCourse(courseId, courseTitle);

      const targetIds = new Set([
        courseId,
        ...(courseMatch ? [courseMatch.id, courseMatch.slug] : []),
      ]);

      // 2. Check if already in cart
      const currentCartIds = getClientSnapshot().cartIds;
      const alreadyIn = currentCartIds.some((id) => targetIds.has(id));

      if (alreadyIn) {
        toast.info(
          courseTitle || courseMatch.title
            ? `"${courseTitle || courseMatch.title}" is already in your cart`
            : "Course is already in your cart"
        );
        return false;
      }

      try {
        const targetServerId =
          courseMatch?.slug ||
          (courseObj?.slug || courseId);
        const cartData = await cartService.addItem(targetServerId);
        const serverCourses = (cartData.items || []).map((it) => {
          if (courseMatch && (it.courseId === courseMatch.id || it.slug === courseMatch.slug)) {
            return courseMatch;
          }
          const match =
            COURSES.find((c) => c.id === it.courseId || c.slug === it.slug) ||
            liveCartCourses.find((c) => c.id === it.courseId || c.slug === it.slug) ||
            liveWishlistCourses.find((c) => c.id === it.courseId || c.slug === it.slug);
          if (match) return match;
          return cartItemToCourse(it);
        });

        const serverIds = (cartData.items || []).map((it) => String(it.courseId));
        setLiveCartCourses(serverCourses);
        saveCoursesToStorage(CART_COURSES_STORAGE_KEY, serverCourses);

        updateBagState((prev) => ({
          ...prev,
          cartIds: serverIds,
        }));
      } catch {
        // Optimistic fallback
        setLiveCartCourses((prev) => {
          const next = [
            ...prev.filter((c) => !targetIds.has(c.id) && !targetIds.has(c.slug)),
            courseMatch,
          ];
          saveCoursesToStorage(CART_COURSES_STORAGE_KEY, next);
          return next;
        });

        updateBagState((prev) => ({
          ...prev,
          cartIds: [...prev.cartIds, courseId],
        }));
      }

      toast.success(
        courseTitle || courseMatch.title
          ? `Added "${courseTitle || courseMatch.title}" to cart`
          : "Added course to cart"
      );
      return true;
    },
    [user, openAuthNotice, liveCartCourses, liveWishlistCourses]
  );

  const removeFromCart = useCallback(
    async (courseId: string, courseTitle?: string) => {
      const courseMatch =
        liveCartCourses.find((c) => c.id === courseId || c.slug === courseId) ||
        COURSES.find((c) => c.id === courseId || c.slug === courseId);

      const targetIds = new Set([
        courseId,
        ...(courseMatch ? [courseMatch.id, courseMatch.slug] : []),
      ]);

      // Optimistic removal
      setLiveCartCourses((prev) => {
        const next = prev.filter(
          (c) => !targetIds.has(c.id) && !targetIds.has(c.slug)
        );
        saveCoursesToStorage(CART_COURSES_STORAGE_KEY, next);
        return next;
      });

      updateBagState((prev) => ({
        ...prev,
        cartIds: prev.cartIds.filter((id) => !targetIds.has(id)),
      }));

      if (user && (user.role === "student" || user.role === "admin")) {
        try {
          const cartData = await cartService.removeItem(courseId);
          const serverCourses = (cartData.items || []).map((it) => {
            const match =
              COURSES.find((c) => c.id === it.courseId || c.slug === it.slug) ||
              liveCartCourses.find((c) => c.id === it.courseId || c.slug === it.slug);
            return match || cartItemToCourse(it);
          });
          const serverIds = (cartData.items || []).map((it) => String(it.courseId));
          setLiveCartCourses(serverCourses);
          saveCoursesToStorage(CART_COURSES_STORAGE_KEY, serverCourses);
          updateBagState((prev) => ({
            ...prev,
            cartIds: serverIds,
          }));
        } catch (err: unknown) {
          console.warn("[STORE CONTEXT] Failed to remove item on server:", err instanceof Error ? err.message : err);
        }
      }

      toast.info(
        courseTitle || courseMatch?.title
          ? `Removed "${courseTitle || courseMatch?.title}" from cart`
          : "Removed from cart"
      );
    },
    [user, liveCartCourses]
  );

  const isInCart = useCallback(
    (courseIdOrSlug: string) => {
      if (bagState.cartIds.includes(courseIdOrSlug)) return true;
      const matched = liveCartCourses.find(
        (c) => c.id === courseIdOrSlug || c.slug === courseIdOrSlug
      );
      if (
        matched &&
        (bagState.cartIds.includes(matched.id) ||
          bagState.cartIds.includes(matched.slug))
      ) {
        return true;
      }
      return false;
    },
    [bagState.cartIds, liveCartCourses]
  );

  const clearCart = useCallback(async () => {
    setLiveCartCourses([]);
    saveCoursesToStorage(CART_COURSES_STORAGE_KEY, []);
    updateBagState((prev) => ({
      ...prev,
      cartIds: [],
      appliedCoupon: null,
    }));

    if (user && (user.role === "student" || user.role === "admin")) {
      try {
        await cartService.clearCart();
      } catch (err: unknown) {
        console.warn("[STORE CONTEXT] Failed to clear server cart:", err instanceof Error ? err.message : err);
      }
    }

    toast.info("Cart cleared");
  }, [user]);

  const applyCoupon = useCallback(
    (rawCode: string): boolean => {
      const normalized = rawCode.trim().toUpperCase();

      const match = DEMO_COUPONS.find((c) => c.code === normalized);
      if (!match) {
        toast.error("Invalid coupon code. Try SAGE20 or WELCOME10.");
        return false;
      }
      updateBagState((prev) => ({
        ...prev,
        appliedCoupon: match,
      }));

      if (user && (user.role === "student" || user.role === "admin")) {
        cartService.applyCoupon(normalized).catch((err: unknown) => {
          console.warn("[STORE CONTEXT] Server coupon sync warning:", err instanceof Error ? err.message : err);
        });
      }

      toast.success(
        `Coupon ${match.code} applied (${match.discountPercent}% off)`
      );
      return true;
    },
    [user]
  );

  const removeCoupon = useCallback(async () => {
    updateBagState((prev) => ({
      ...prev,
      appliedCoupon: null,
    }));

    if (user && (user.role === "student" || user.role === "admin")) {
      try {
        await cartService.removeCoupon();
      } catch (err: unknown) {
        console.warn("[STORE CONTEXT] Server removeCoupon error:", err instanceof Error ? err.message : err);
      }
    }

    toast.info("Coupon removed");
  }, [user]);

  // Computed full course arrays for consumers - 100% strictly synchronized with IDs
  const resolvedCartCourses = useMemo(() => {
    const rawIds =
      bagState.cartIds.length > 0
        ? bagState.cartIds
        : liveCartCourses.map((c) => c.id || c.slug).filter(Boolean);

    const idsToResolve = Array.from(
      new Set(
        rawIds
          .map((item) => extractCourseIdRef(item))
          .filter((id) => Boolean(id) && id !== "[object Object]")
      )
    );

    if (idsToResolve.length === 0 && liveCartCourses.length > 0) {
      return liveCartCourses;
    }

    return idsToResolve.map((id) => {
      const inLive = liveCartCourses.find((c) => c.id === id || c.slug === id);
      if (inLive) return inLive;
      const inWishlist = liveWishlistCourses.find((c) => c.id === id || c.slug === id);
      if (inWishlist) return inWishlist;
      const inCatalog = catalogCourses.find((c) => c.id === id || c.slug === id);
      if (inCatalog) return inCatalog;
      const inStatic = COURSES.find((c) => c.id === id || c.slug === id);
      if (inStatic) return inStatic;
      return createFallbackCourse(id);
    });
  }, [bagState.cartIds, liveCartCourses, liveWishlistCourses, catalogCourses]);

  const resolvedWishlistCourses = useMemo(() => {
    const rawIds =
      bagState.wishlistIds.length > 0
        ? bagState.wishlistIds
        : liveWishlistCourses.map((c) => c.id || c.slug).filter(Boolean);

    const idsToResolve = Array.from(
      new Set(
        rawIds
          .map((item) => extractCourseIdRef(item))
          .filter((id) => Boolean(id) && id !== "[object Object]")
      )
    );

    if (idsToResolve.length === 0 && liveWishlistCourses.length > 0) {
      return liveWishlistCourses;
    }

    return idsToResolve.map((id) => {
      const inWishlist = liveWishlistCourses.find((c) => c.id === id || c.slug === id);
      if (inWishlist) return inWishlist;
      const inLive = liveCartCourses.find((c) => c.id === id || c.slug === id);
      if (inLive) return inLive;
      const inCatalog = catalogCourses.find((c) => c.id === id || c.slug === id);
      if (inCatalog) return inCatalog;
      const inStatic = COURSES.find((c) => c.id === id || c.slug === id);
      if (inStatic) return inStatic;
      return createFallbackCourse(id);
    });
  }, [bagState.wishlistIds, liveWishlistCourses, liveCartCourses, catalogCourses]);



  return (
    <StoreContext.Provider
      value={{
        wishlistIds: bagState.wishlistIds,
        cartIds: bagState.cartIds,
        cartCourses: resolvedCartCourses,
        wishlistCourses: resolvedWishlistCourses,
        appliedCoupon: bagState.appliedCoupon,
        drawerOpen,
        drawerTab,
        setDrawerOpen,
        openDrawer,
        toggleWishlist,
        isWishlisted,
        addToCart,
        removeFromCart,
        isInCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        authNoticeMode,
        openAuthNotice,
        closeAuthNotice,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}
