import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-[8px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#1F2937] placeholder:text-[#6B7280]/70 transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:border-[#6B8F71] focus-visible:ring-2 focus-visible:ring-[#6B8F71]/25 disabled:cursor-not-allowed disabled:bg-[#F9FAF9] disabled:opacity-60",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };

