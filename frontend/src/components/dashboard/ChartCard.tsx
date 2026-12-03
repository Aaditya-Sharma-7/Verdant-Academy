import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  description,
  action,
  children,
  className,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(31,41,55,0.04)]",
        className
      )}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#1F2937]">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-[#6B7280]">{description}</p>
          )}
        </div>
        {action}
      </div>
      <div className="w-full">{children}</div>
    </section>
  );
}

