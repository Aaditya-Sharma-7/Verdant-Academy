"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/EmptyState";
import { useAuth } from "@/providers/AuthProvider";
import { useCurrency } from "@/providers/CurrencyProvider";
import { useStore } from "@/context/StoreContext";
import { useStudent } from "@/providers/StudentProvider";
import { COURSES } from "@/data/courses";
import { calculateCouponDiscount } from "@/utils/calculations";
import { cn } from "@/lib/utils";
import type { Course, Order } from "@/types";

function createTimestampRef(prefix: string): string {
  return `${prefix}${Date.now()}`;
}

export function StudentCheckoutView() {
  const { formatPrice } = useCurrency();
  const {
    cartIds,
    cartCourses,
    appliedCoupon,
    clearCart,
  } = useStore();
  const { user } = useAuth();
  const { refreshEnrollments, refreshOrders } = useStudent();

  const [paymentMethod, setPaymentMethod] =
    useState<Order["paymentMethod"]>("Card Demo");
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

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
  const finalTotal = Math.max(0, subtotal - couponDiscount);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayCourses.length === 0) return;
    setSubmitting(true);

    try {
      // 1. Send checkout request to backend REST API
      const orderRes = await fetch("/api/v1/orders/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          paymentMethod: "provider_checkout",
          couponCode: appliedCoupon?.code || null,
          courseIds: displayCourses.map((c) => c.id || c.slug),
        }),
      });

      if (!orderRes.ok) {
        const errJson = await orderRes.json().catch(() => null);
        const errMsg = errJson?.message || "Checkout failed. Please try again.";
        toast.error(errMsg);
        setSubmitting(false);
        return;
      }

      const orderData = await orderRes.json();
      const payload = orderData.data || orderData;
      const checkoutDetails = payload?.checkoutDetails;
      const backendOrder = payload?.order;

      // 2. Complete payment on backend if not already paid
      if (checkoutDetails && checkoutDetails.transactionId && !checkoutDetails.isFree) {
        const verifyRes = await fetch("/api/v1/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            transactionId: checkoutDetails.transactionId,
            signature: checkoutDetails.signature,
            providerPaymentId: createTimestampRef("SIM_PAY_"),
          }),
        });

        if (!verifyRes.ok) {
          const verifyErr = await verifyRes.json().catch(() => null);
          const errMsg = verifyErr?.message || "Payment verification failed. Please try again.";
          toast.error(errMsg);
          setSubmitting(false);
          return;
        }
      }

      // 3. Construct confirmed order record from server confirmation
      const confirmedOrder: Order = {
        id: backendOrder?.orderNumber || backendOrder?._id || createTimestampRef("ORD-"),
        studentId: user?.id || String(backendOrder?.student || "stu-1"),
        studentName: user?.name || "Student",
        studentEmail: user?.email || "",
        items: displayCourses.map((c) => ({
          courseId: c.id,
          courseTitle: c.title,
          courseSlug: c.slug,
          price: c.price,
        })),
        subtotal,
        discount: couponDiscount,
        couponCode: appliedCoupon?.code,
        amount: backendOrder?.totalAmount ?? finalTotal,
        paymentMethod,
        paymentStatus: "Paid",
        orderStatus: "Completed",
        date: new Date().toISOString().split("T")[0],
      };

      // 4. Refresh live data from backend and clear cart
      await Promise.allSettled([refreshEnrollments(), refreshOrders()]);
      clearCart();
      setCompletedOrder(confirmedOrder);
      toast.success("Purchase and enrollment completed successfully!");
    } catch (apiErr: unknown) {
      console.error("[CHECKOUT] Checkout flow error:", apiErr);
      toast.error(apiErr instanceof Error ? apiErr.message : "An unexpected error occurred during checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <div className="mx-auto max-w-2xl rounded-[16px] border border-[#D5E1D7] bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#BBF7D0] bg-[#ECFDF5] text-[#16A34A]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <Badge variant="success" className="mb-2">
          Simulated Order Confirmed
        </Badge>
        <h1 className="text-2xl font-bold text-[#1F2937]">
          Thank You for Your Enrollment!
        </h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          Order <strong className="text-[#1F2937]">{completedOrder.id}</strong>{" "}
          via {completedOrder.paymentMethod} has been added to your order history and your courses are ready in My Learning.
        </p>

        <div className="mt-6 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-5 text-left text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Courses Unlocked</span>
            <span className="font-semibold text-[#1F2937]">
              {completedOrder.items.length}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Total Paid (Demo)</span>
            <span className="font-bold text-[#1F2937]">
              {formatPrice(completedOrder.amount)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="lg">
            <Link href="/student/my-learning">
              Start Learning Now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/student/orders">View Order History</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (displayCourses.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
          Checkout
        </h1>
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="No courses ready for checkout"
          description="Add one or more courses to your cart before proceeding to simulated checkout."
          actionLabel="Browse Courses"
          actionHref="/courses"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
          Simulated Checkout
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Frontend-only checkout demonstration. No real payment or card details are collected or stored.
        </p>
      </div>

      <form
        onSubmit={handleCheckout}
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        {/* Payment Method Selection */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1F2937]">
                Select Demo Payment Method
              </h2>
              <Badge>Frontend Demo Only</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  {
                    value: "Card Demo",
                    label: "Credit / Debit Card",
                    icon: <CreditCard className="h-4 w-4" />,
                  },
                  {
                    value: "UPI Demo",
                    label: "UPI Instant Pay",
                    icon: <Smartphone className="h-4 w-4" />,
                  },
                  {
                    value: "Net Banking Demo",
                    label: "Other Demo Bank",
                    icon: <Landmark className="h-4 w-4" />,
                  },
                ] as const
              ).map((opt) => {
                const active = paymentMethod === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPaymentMethod(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-start gap-2 rounded-[10px] border p-3.5 text-left transition-all",
                      active
                        ? "border-[#6B8F71] bg-[#EEF3EE]"
                        : "border-[#E5E7EB] bg-white hover:bg-[#F9FAF9]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-[8px]",
                        active
                          ? "bg-[#6B8F71] text-white"
                          : "bg-[#F3F4F6] text-[#374151]"
                      )}
                    >
                      {opt.icon}
                    </span>
                    <span className="text-xs font-semibold text-[#1F2937]">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === "Card Demo" && (
              <div className="space-y-4 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
                <p className="text-xs text-[#6B7280]">
                  Demo Card Simulation — fields are pre-filled with sample values and never stored.
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="demo-card-holder">Name on Demo Card</Label>
                  <Input
                    id="demo-card-holder"
                    defaultValue="Alex Rivera"
                    readOnly
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="demo-card-num">Demo Card Number</Label>
                    <Input
                      id="demo-card-num"
                      defaultValue="•••• •••• •••• 4242"
                      readOnly
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="demo-card-exp">Valid Thru</Label>
                    <Input id="demo-card-exp" defaultValue="12/29" readOnly />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === "UPI Demo" && (
              <div className="space-y-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
                <Label htmlFor="demo-upi">Demo UPI ID</Label>
                <Input id="demo-upi" defaultValue="alex.demo@upi" readOnly />
                <p className="text-xs text-[#6B7280]">
                  Instant simulated UPI approval with zero real bank connection.
                </p>
              </div>
            )}

            {paymentMethod === "Net Banking Demo" && (
              <div className="space-y-2 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 text-sm text-[#374151]">
                <p className="font-medium text-[#1F2937]">
                  Verdant Sandbox Bank Simulation
                </p>
                <p className="text-xs text-[#6B7280]">
                  Clicking Complete Demo Purchase will immediately simulate authorization and unlock your courses.
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-[#6B7280]">
              <ShieldCheck className="h-4 w-4 text-[#6B8F71]" />
              <span>
                Safe frontend demonstration: no external gateway or card storage.
              </span>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6">
            <h2 className="text-lg font-bold text-[#1F2937]">Order Summary</h2>

            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {displayCourses.map((course) => (
                <div
                  key={course.id}
                  className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Image
                      src={course.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"}
                      alt={course.title || "Course thumbnail"}
                      width={64}
                      height={40}
                      className="h-10 w-16 shrink-0 rounded-[6px] border border-[#E5E7EB] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1F2937]">
                        {course.title}
                      </p>
                      <p className="truncate text-[11px] text-[#6B7280]">
                        {course.instructorName}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#1F2937]">
                    {formatPrice(course.price)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#E5E7EB] pt-4 text-sm">
              <div className="flex justify-between text-[#6B7280]">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatPrice(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E7EB] pt-2.5 text-base font-bold text-[#1F2937]">
                <span>Final Total</span>
                <span>{formatPrice(finalTotal)}</span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing Demo Payment...
                </>
              ) : (
                <>
                  Complete Demo Purchase · {formatPrice(finalTotal)}
                </>
              )}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}

