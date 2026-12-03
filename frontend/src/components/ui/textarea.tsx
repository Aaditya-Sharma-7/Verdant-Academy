import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[110px] w-full rounded-[8px] border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#6B7280]/70 transition-colors focus-visible:outline-none focus-visible:border-[#6B8F71] focus-visible:ring-2 focus-visible:ring-[#6B8F71]/25 disabled:cursor-not-allowed disabled:bg-[#F9FAF9] disabled:opacity-60",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };

