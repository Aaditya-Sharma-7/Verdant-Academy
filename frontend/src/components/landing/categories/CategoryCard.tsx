import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Camera,
  Code2,
  Cpu,
  Megaphone,
  Palette,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

const ICON_MAP = {
  Code2,
  Terminal,
  Palette,
  BarChart3,
  Megaphone,
  Briefcase,
  Camera,
  Sparkles,
  Cpu,
  ShieldCheck,
} as const;

interface CategoryCardProps {
  category: Category;
  courseCount?: number;
  className?: string;
}

export function CategoryCard({
  category,
  courseCount,
  className,
}: CategoryCardProps) {
  const Icon = ICON_MAP[category.iconName];

  return (
    <Link
      href={`/categories/${category.slug}`}
      className={cn(
        "group flex flex-col justify-between rounded-[12px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(31,41,55,0.03)] transition-all duration-200 ease-out hover:-translate-y-1 hover:border-[#D5E1D7] hover:bg-[#F9FAF9] hover:shadow-[0_8px_20px_rgba(31,41,55,0.06)]",
        className
      )}
    >
      <div>
        <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#4B6B50] transition-colors group-hover:bg-[#6B8F71] group-hover:text-white">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[#1F2937]">
          {category.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
          {category.description}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-xs font-medium">
        <span className="text-[#6B7280]">
          {courseCount ?? category.courseCountDisplay} Courses
        </span>
        <span className="inline-flex items-center gap-1 text-[#6B8F71] transition-transform group-hover:translate-x-0.5">
          Explore
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}

