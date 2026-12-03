import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
  className?: string;
  href?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  className,
  href,
}: StatCardProps) {
  const cardBody = (
    <div
      className={cn(
        "relative rounded-[12px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(31,41,55,0.04)] transition-all duration-200 ease-out",
        href
          ? "cursor-pointer group hover:-translate-y-1 hover:border-[#6B8F71] hover:shadow-[0_8px_24px_rgba(107,143,113,0.12)]"
          : "hover:-translate-y-0.5 hover:border-[#D5E1D7] hover:shadow-[0_6px_20px_rgba(31,41,55,0.05)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              className={cn(
                "text-xs font-medium text-[#6B7280] transition-colors",
                href && "group-hover:text-[#6B8F71]"
              )}
            >
              {title}
            </p>
            {href && (
              <ArrowUpRight className="h-3.5 w-3.5 text-[#9CA3AF] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-hover:text-[#6B8F71]" />
            )}
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937]">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71] transition-all duration-200",
            href && "group-hover:border-[#6B8F71] group-hover:bg-[#6B8F71] group-hover:text-white"
          )}
        >
          {icon}
        </div>
      </div>
      {(subtitle || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3 text-xs">
          <span className="text-[#6B7280]">{subtitle}</span>
          {trend && (
            <span className="font-semibold text-[#16A34A]">{trend}</span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8F71] focus-visible:ring-offset-2 rounded-[12px]"
      >
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}

