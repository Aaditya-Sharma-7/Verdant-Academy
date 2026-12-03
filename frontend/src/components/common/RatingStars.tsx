import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  max?: number;
  size?: "sm" | "md";
  showValue?: boolean;
  reviewCount?: number;
  className?: string;
}

export function RatingStars({
  rating = 0,
  max = 5,
  size = "sm",
  showValue = true,
  reviewCount,
  className,
}: RatingStarsProps) {
  const safeRating = typeof rating === "number" && !isNaN(rating) ? rating : 0;
  const starSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const rounded = Math.round(safeRating);

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      {showValue && (
        <span className="text-sm font-semibold text-[#1F2937]">
          {safeRating.toFixed(1)}
        </span>
      )}
      <div
        className="flex items-center gap-0.5"
        aria-label={`Rated ${safeRating.toFixed(1)} out of ${max} stars`}
      >
        {Array.from({ length: max }).map((_, idx) => {
          const filled = idx < rounded;
          return (
            <Star
              key={idx}
              className={cn(
                starSize,
                filled
                  ? "fill-[#6B8F71] text-[#6B8F71]"
                  : "fill-transparent text-[#D1D5DB]"
              )}
              aria-hidden="true"
            />
          );
        })}
      </div>
      {typeof reviewCount === "number" && !isNaN(reviewCount) && (
        <span className="text-xs text-[#6B7280]">({reviewCount.toLocaleString()})</span>
      )}
    </div>
  );
}

