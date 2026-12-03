"use client";

import React from "react";
import { ArrowRight, CheckCircle2, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { calculateDiscount, formatShortDate } from "@/lib/utils";
import type { Course } from "@/types";

interface CourseEnrollmentCtaProps {
  course: Course;
  formatPrice: (amountInINR: number) => string;
  inCart: boolean;
  onAddToCart: () => void | boolean | Promise<boolean>;
  onBuyNow: () => void | Promise<void>;
  onOpenCartDrawer: () => void;
}

export function CourseEnrollmentCta({
  course,
  formatPrice,
  inCart,
  onAddToCart,
  onBuyNow,
  onOpenCartDrawer,
}: CourseEnrollmentCtaProps) {
  const discount = calculateDiscount(course.originalPrice, course.price);

  return (
    <section className="rounded-[12px] border border-[#D5E1D7] bg-[#F9FAF9] p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B8F71]">
            Ready to Start Learning?
          </p>
          <h2 className="text-xl font-bold text-[#1F2937] sm:text-2xl">
            Enroll in {course.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#374151]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#6B8F71]" />
              {course.expiresAt
                ? `Access until ${formatShortDate(course.expiresAt)}`
                : "Full Course Access"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#6B8F71]" />
              Certificate of Completion
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#6B8F71]" />
              {course.lessonsCount || 0} Structured Lessons
            </span>
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:shrink-0">
          <div className="flex items-baseline gap-2 pr-2">
            <span className="text-2xl font-bold text-[#1F2937]">
              {formatPrice(course.price)}
            </span>
            {course.originalPrice > course.price && (
              <>
                <span className="text-sm text-[#6B7280] line-through">
                  {formatPrice(course.originalPrice)}
                </span>
                <Badge variant="solid">{discount}% off</Badge>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              size="lg"
              onClick={() => {
                if (inCart) {
                  onOpenCartDrawer();
                } else {
                  onAddToCart();
                }
              }}
            >
              <ShoppingBag className="h-4 w-4" />
              {inCart ? "View in Cart" : "Add to Cart"}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="primaryDark"
              onClick={onBuyNow}
            >
              Buy Now
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
