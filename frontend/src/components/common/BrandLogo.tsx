import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  showText?: boolean;
}

export function BrandLogo({ className, showText = true }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8F71]",
        className
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#6B8F71] text-white shadow-xs">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 19C5 12.5 9.5 6 19 5C18 14.5 11.5 19 5 19Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5 19C8.5 15.5 12 12.5 15 10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showText && (
        <span className="flex flex-col leading-none">
          <span className="text-base font-semibold tracking-tight text-[#1F2937]">
            Verdant
          </span>
          <span className="text-[11px] font-medium tracking-wider text-[#6B8F71] uppercase">
            Academy
          </span>
        </span>
      )}
    </Link>
  );
}

