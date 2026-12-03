import Link from "next/link";
import Image from "next/image";
import { Quote } from "lucide-react";
import { RatingStars } from "@/components/common/RatingStars";
import type { Testimonial } from "@/types";
import { cn } from "@/lib/utils";

interface TestimonialCardProps {
  testimonial: Testimonial;
  className?: string;
}

export function TestimonialCard({
  testimonial,
  className,
}: TestimonialCardProps) {
  return (
    <article
      className={cn(
        "flex h-full flex-col justify-between rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(31,41,55,0.04)]",
        className
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <RatingStars rating={testimonial.rating} showValue={false} size="sm" />
          <Quote className="h-5 w-5 text-[#D5E1D7]" aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#374151]">
          &ldquo;{testimonial.reviewText}&rdquo;
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3 border-t border-[#E5E7EB] pt-4">
        <Image
          src={testimonial.studentImage}
          alt={testimonial.studentName}
          width={40}
          height={40}
          className="h-10 w-10 shrink-0 rounded-full border border-[#E5E7EB] bg-[#EEF3EE] object-cover"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#1F2937]">
            {testimonial.studentName}
          </p>
          <Link
            href={`/courses/${testimonial.courseSlug}`}
            className="block truncate text-xs text-[#6B8F71] hover:underline"
          >
            {testimonial.courseName}
          </Link>
        </div>
      </div>
    </article>
  );
}

