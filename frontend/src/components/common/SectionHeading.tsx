import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  badge?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  badge,
  title,
  description,
  align = "left",
  action,
  className,
}: SectionHeadingProps) {
  const isCenter = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        isCenter && "sm:flex-col sm:items-center text-center",
        className
      )}
    >
      <div className={cn("max-w-2xl space-y-2.5", isCenter && "mx-auto")}>
        {badge && (
          <span className="inline-flex items-center rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] px-2.5 py-1 text-xs font-medium text-[#3B5941]">
            {badge}
          </span>
        )}
        <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="text-sm leading-relaxed text-[#6B7280] sm:text-base">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

