"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useStore } from "@/context/StoreContext";
import { useCurrency } from "@/providers/CurrencyProvider";
import { COURSES } from "@/data/courses";
import { calculateCouponDiscount } from "@/utils/calculations";
import type { Course } from "@/types";

export function StudentCartView() {
  const { formatPrice } = useCurrency();
  const {
    cartIds,
    cartCourses,
    appliedCoupon,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [confirmRemove, setConfirmRemove] = useState<Course | null>(null);

  const displayCourses = useMemo(() => {
    if (cartCourses.length > 0) return cartCourses;

    let cached: Course[] = [];
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("verdant_demo_cart_courses_v1");
        if (raw) cached = JSON.parse(raw);
      } catch {}
    }

    return cartIds.map((id) => {
      const match =
        cached.find((c) => c.id === id || c.slug === id) ||
        COURSES.find((c) => c.id === id || c.slug === id);
      return (
        match || {
          id,
          slug: id,
          title: "Selected Course",
          subtitle: "",
          description: "",
          longDescription: [],
          thumbnail: "/courses/modern-nextjs-fullstack-architecture.svg",
          instructorId: "inst-1",
          instructorName: "Verdant Instructor",
          instructorSlug: "instructor",
          instructorImage: "/instructors/elena-vance.svg",
          instructorTitle: "Senior Instructor",
          categorySlug: "web-development",
          categoryName: "Web Development",
          price: 49,
          originalPrice: 99,
          rating: 4.8,
          reviewCount: 12,
          studentsCount: 150,
          durationHours: 10,
          durationLabel: "10 hours",
          lessonsCount: 12,
          level: "Beginner" as const,
          language: "English",
          lastUpdated: "Recently",
          tags: [],
          learningOutcomes: [],
          requirements: [],
          curriculum: [],
          status: "Published" as const,
          isFeatured: false,
          isBestSeller: false,
          isNew: false,
        }
      );
    });
  }, [cartCourses, cartIds]);

  const subtotal = displayCourses.reduce((sum, c) => sum + (c.price || 0), 0);
  const couponDiscount = calculateCouponDiscount(
    subtotal,
    appliedCoupon?.discountPercent
  );
  const total = Math.max(0, subtotal - couponDiscount);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const ok = applyCoupon(couponInput);
    if (ok) setCouponInput("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Shopping Cart ({displayCourses.length})
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review selected courses and apply a promo coupon before simulated checkout.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/courses">Continue Shopping</Link>
        </Button>
      </div>

      {displayCourses.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Your cart is empty"
          description="Browse our catalog to add courses to your cart."
          actionLabel="Continue Shopping"
          actionHref="/courses"
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Cart Items */}
          <div className="space-y-4 lg:col-span-8">
            {displayCourses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Image
                    src={course.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"}
                    alt={course.title || "Course thumbnail"}
                    width={140}
                    height={84}
                    className="h-24 w-full shrink-0 rounded-[8px] border border-[#E5E7EB] object-cover sm:h-20 sm:w-32"
                  />
                  <div>
                    <Badge className="mb-1">{course.categoryName}</Badge>
                    <h2 className="text-sm font-semibold text-[#1F2937] sm:text-base">
                      <Link
                        href={`/courses/${course.slug}`}
                        className="hover:text-[#6B8F71]"
                      >
                        {course.title}
                      </Link>
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      {course.instructorName} · {course.durationLabel} ·{" "}
                      {course.level}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-[#E5E7EB] pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-right">
                    <p className="text-base font-bold text-[#1F2937]">
                      {formatPrice(course.price)}
                    </p>
                    {course.originalPrice > course.price && (
                      <p className="text-xs text-[#6B7280] line-through">
                        {formatPrice(course.originalPrice)}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmRemove(course)}
                    aria-label={`Remove ${course.title}`}
                    className="text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 space-y-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6">
              <h2 className="text-lg font-bold text-[#1F2937]">Order Summary</h2>

              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (SAGE20)"
                    aria-label="Coupon code"
                    className="pl-9"
                  />
                </div>
                <Button type="submit" variant="outline">
                  Apply
                </Button>
              </form>

              {appliedCoupon && (
                <div className="flex items-center justify-between rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] px-3 py-2 text-xs text-[#3B5941]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                    {appliedCoupon.code} ({appliedCoupon.discountPercent}% off)
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="underline hover:text-[#1F2937]"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="space-y-2 border-t border-[#E5E7EB] pt-4 text-sm">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <span>Discount</span>
                    <span>-{formatPrice(couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E5E7EB] pt-2.5 text-base font-bold text-[#1F2937]">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <Button asChild size="lg" className="w-full">
                  <Link href="/student/checkout">
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/courses">Continue Shopping</Link>
                </Button>
              </div>
            </div>
          </aside>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(confirmRemove)}
        onOpenChange={(open) => !open && setConfirmRemove(null)}
        title="Remove course from cart?"
        description={`Remove "${confirmRemove?.title ?? ""}" from your cart?`}
        confirmLabel="Remove Item"
        variant="destructive"
        onConfirm={() => {
          if (confirmRemove) {
            removeFromCart(confirmRemove.id, confirmRemove.title);
          }
        }}
      />
    </div>
  );
}

