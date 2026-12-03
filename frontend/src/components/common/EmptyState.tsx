import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#E5E7EB] bg-[#F9FAF9] px-6 py-14 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
        {icon ?? <SearchX className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-[#1F2937] sm:text-lg">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[#6B7280]">{description}</p>
      {actionLabel && actionHref ? (
        <Button asChild variant="outline" className="mt-5">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      ) : (
        actionLabel &&
        onAction && (
          <Button onClick={onAction} variant="outline" className="mt-5">
            {actionLabel}
          </Button>
        )
      )}
    </div>
  );
}
