import React from "react";
import Image from "next/image";
import { MessageSquareQuote } from "lucide-react";
import { RatingStars } from "@/components/common/RatingStars";
import type { Review } from "@/types";

interface CourseReviewsSectionProps {
  rating: number;
  reviewCount: number;
  reviews: Review[];
}

export function CourseReviewsSection({
  rating,
  reviewCount,
  reviews,
}: CourseReviewsSectionProps) {
  const hasReviews = reviews.length > 0 || reviewCount > 0;

  if (!hasReviews) {
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#1F2937]">
          Student Reviews &amp; Ratings
        </h2>
        <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-6 sm:flex-row sm:items-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#3B5941]">
            <MessageSquareQuote className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1F2937]">
              Newly Launched Course
            </p>
            <p className="mt-0.5 text-sm text-[#6B7280]">
              Verified student reviews and ratings will appear here as enrolled learners complete the course.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const totalForBreakdown = reviews.length;
  const breakdown = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
    const percent =
      totalForBreakdown > 0 ? Math.round((count / totalForBreakdown) * 100) : 0;
    return { stars, percent };
  });

  return (
    <section>
      <h2 className="text-xl font-bold text-[#1F2937]">
        Student Reviews &amp; Ratings
      </h2>

      <div className="mt-5 grid grid-cols-1 gap-6 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-6 sm:grid-cols-12">
        <div className="flex flex-col items-center justify-center text-center sm:col-span-4">
          <p className="text-4xl font-bold text-[#1F2937]">
            {rating.toFixed(1)}
          </p>
          <RatingStars
            rating={rating}
            showValue={false}
            size="md"
            className="mt-2"
          />
          <p className="mt-1 text-xs text-[#6B7280]">
            {reviewCount.toLocaleString()}{" "}
            {reviewCount === 1 ? "Course Rating" : "Course Ratings"}
          </p>
        </div>

        <div className="space-y-2 sm:col-span-8">
          {breakdown.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs">
              <span className="w-10 font-medium text-[#374151]">
                {row.stars} ★
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
                <div
                  className="h-full rounded-full bg-[#6B8F71]"
                  style={{ width: `${row.percent}%` }}
                />
              </div>
              <span className="w-9 text-right text-[#6B7280]">
                {row.percent}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="mt-6 space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-[12px] border border-[#E5E7EB] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Image
                    src={rev.studentImage || "/students/student-1.svg"}
                    alt={rev.studentName || "Student"}
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-full border border-[#E5E7EB] bg-[#EEF3EE] object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {rev.studentName}
                    </p>
                    <p className="text-xs text-[#6B7280]">{rev.studentRole}</p>
                  </div>
                </div>
                <div className="text-right">
                  <RatingStars
                    rating={rev.rating}
                    showValue={false}
                    size="sm"
                  />
                  <p className="mt-0.5 text-xs text-[#6B7280]">{rev.date}</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#374151]">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
