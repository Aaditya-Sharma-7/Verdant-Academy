"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Heart,
  ShoppingBag,
  Tag,
  Trash2,
  X,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useCurrency } from "@/providers/CurrencyProvider";
import { COURSES } from "@/data/courses";
import type { Course } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";

export function CartWishlistDrawer() {
  const { formatPrice } = useCurrency();
  const {
    drawerOpen,
    drawerTab,
    setDrawerOpen,
    openDrawer,
    cartIds,
    wishlistIds,
    cartCourses,
    wishlistCourses,
    appliedCoupon,
    removeFromCart,
    addToCart,
    toggleWishlist,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const displayCartCourses = useMemo(() => {
    if (cartCourses.length > 0) return cartCourses;
    let cached: Course[] = [];
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("verdant_demo_cart_courses_v1");
        if (raw) cached = JSON.parse(raw) as Course[];
      } catch {}
    }
    return cartIds.map((id) => {
      const match =
        cached.find((c) => c.id === id || c.slug === id) ||
        COURSES.find((c) => c.id === id || c.slug === id);
      return (
        match || {
          ...COURSES[0],
          id,
          slug: id,
          title: "Selected Course",
          price: 49,
          originalPrice: 99,
          thumbnail: "/courses/modern-nextjs-fullstack-architecture.svg",
          instructorName: "Instructor",
          categoryName: "Course",
        }
      );
    });
  }, [cartCourses, cartIds]);

  const displayWishlistCourses = useMemo(() => {
    if (wishlistCourses.length > 0) return wishlistCourses;
    let cached: Course[] = [];
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("verdant_demo_wishlist_courses_v1");
        if (raw) cached = JSON.parse(raw) as Course[];
      } catch {}
    }
    return wishlistIds.map((id) => {
      const match =
        cached.find((c) => c.id === id || c.slug === id) ||
        COURSES.find((c) => c.id === id || c.slug === id);
      return (
        match || {
          ...COURSES[0],
          id,
          slug: id,
          title: "Saved Course",
          price: 49,
          originalPrice: 99,
          thumbnail: "/courses/modern-nextjs-fullstack-architecture.svg",
          instructorName: "Instructor",
          categoryName: "Course",
        }
      );
    });
  }, [wishlistCourses, wishlistIds]);

  const subtotal = displayCartCourses.reduce((sum, c) => sum + (c.price || 0), 0);
  const discountAmount = appliedCoupon
    ? Math.round((subtotal * appliedCoupon.discountPercent) / 100)
    : 0;
  const total = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const ok = applyCoupon(couponInput);
    if (ok) setCouponInput("");
  };

  return (
    <>
      <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1F2937]/40 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            aria-label="Shopping cart and saved wishlist"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[#E5E7EB] bg-white shadow-2xl focus:outline-none"
          >
            <DialogPrimitive.Description className="sr-only">
              Review items in your cart and wishlist, apply coupons, and proceed to checkout.
            </DialogPrimitive.Description>
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
              <DialogPrimitive.Title className="text-base font-semibold text-[#1F2937]">
                Your Learning Bag
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label="Close bag"
                className="rounded-[6px] p-1.5 text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2937]"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="grid grid-cols-2 gap-2 border-b border-[#E5E7EB] bg-[#F9FAF9] p-3">
              <button
                type="button"
                onClick={() => openDrawer("cart")}
                className={`flex items-center justify-center gap-2 rounded-[8px] px-3 py-2 text-sm font-medium transition-colors ${
                  drawerTab === "cart"
                    ? "bg-white text-[#1F2937] shadow-xs border border-[#E5E7EB]"
                    : "text-[#6B7280] hover:text-[#1F2937]"
                }`}
              >
                <ShoppingBag className="h-4 w-4 text-[#6B8F71]" />
                Cart ({displayCartCourses.length})
              </button>
              <button
                type="button"
                onClick={() => openDrawer("wishlist")}
                className={`flex items-center justify-center gap-2 rounded-[8px] px-3 py-2 text-sm font-medium transition-colors ${
                  drawerTab === "wishlist"
                    ? "bg-white text-[#1F2937] shadow-xs border border-[#E5E7EB]"
                    : "text-[#6B7280] hover:text-[#1F2937]"
                }`}
              >
                <Heart className="h-4 w-4 text-[#6B8F71]" />
                Wishlist ({displayWishlistCourses.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {drawerTab === "cart" ? (
                displayCartCourses.length === 0 ? (
                  <EmptyState
                    icon={<ShoppingBag className="h-6 w-6" />}
                    title="Your cart is empty"
                    description="Explore our curated courses and add topics that advance your goals."
                    actionLabel="Browse Courses"
                    onAction={() => setDrawerOpen(false)}
                  />
                ) : (
                  <div className="space-y-4">
                    {displayCartCourses.map((course) => (
                      <div
                        key={course.id}
                        className="flex gap-3.5 rounded-[12px] border border-[#E5E7EB] bg-white p-3"
                      >
                        <Image
                          src={course.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"}
                          alt={course.title || "Course"}
                          width={96}
                          height={64}
                          className="h-16 w-24 shrink-0 rounded-[8px] border border-[#E5E7EB] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/courses/${course.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="line-clamp-2 text-sm font-semibold text-[#1F2937] hover:text-[#6B8F71]"
                          >
                            {course.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#6B7280]">
                            {course.instructorName}
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-sm font-semibold text-[#1F2937]">
                              {formatPrice(course.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFromCart(course.id, course.title)}
                              aria-label={`Remove ${course.title} from cart`}
                              className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs text-[#6B7280] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : displayWishlistCourses.length === 0 ? (
                <EmptyState
                  icon={<Heart className="h-6 w-6" />}
                  title="Your wishlist is empty"
                  description="Save courses while you browse so you can compare curricula and enroll anytime."
                  actionLabel="Explore Catalog"
                  onAction={() => setDrawerOpen(false)}
                />
              ) : (
                <div className="space-y-4">
                  {displayWishlistCourses.map((course) => {
                    const alreadyInCart = cartIds.includes(course.id) || displayCartCourses.some((c) => c.id === course.id || c.slug === course.slug);
                    return (
                      <div
                        key={course.id}
                        className="flex gap-3.5 rounded-[12px] border border-[#E5E7EB] bg-white p-3"
                      >
                        <Image
                          src={course.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"}
                          alt={course.title || "Course"}
                          width={96}
                          height={64}
                          className="h-16 w-24 shrink-0 rounded-[8px] border border-[#E5E7EB] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/courses/${course.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="line-clamp-2 text-sm font-semibold text-[#1F2937] hover:text-[#6B8F71]"
                          >
                            {course.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#6B7280]">
                            {course.instructorName} · {formatPrice(course.price)}
                          </p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant={alreadyInCart ? "outline" : "default"}
                              onClick={() => {
                                if (alreadyInCart) {
                                  openDrawer("cart");
                                } else {
                                  addToCart(course.id, course.title, course);
                                }
                              }}
                              className="h-8 px-2.5 text-xs"
                            >
                              {alreadyInCart ? "In Cart" : "Move to Cart"}
                            </Button>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(course.id, course.title, course)}
                              className="rounded-[6px] px-2 py-1 text-xs text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {drawerTab === "cart" && displayCartCourses.length > 0 && (
              <div className="border-t border-[#E5E7EB] bg-[#F9FAF9] p-6 space-y-4">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code (try SAGE20)"
                      aria-label="Coupon code"
                      className="pl-9 bg-white"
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

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>Coupon Discount</span>
                      <span>-{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-semibold text-[#1F2937]">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Button asChild className="w-full" size="lg">
                    <Link
                      href="/student/checkout"
                      onClick={() => setDrawerOpen(false)}
                    >
                      Proceed to Checkout
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <div className="flex items-center justify-between pt-1">
                    <Badge variant="outline">Demo coupons: SAGE20, WELCOME10</Badge>
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="text-xs text-[#6B7280] hover:text-[#DC2626] underline"
                    >
                      Clear cart
                    </button>
                  </div>
                </div>
              </div>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <ConfirmationDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Clear your course cart?"
        description="This removes all selected courses and any applied coupon from your cart."
        confirmLabel="Clear Cart"
        variant="destructive"
        onConfirm={clearCart}
      />
    </>
  );
}

