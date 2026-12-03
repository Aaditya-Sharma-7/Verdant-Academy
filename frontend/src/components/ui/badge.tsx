import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#D5E1D7] bg-[#EEF3EE] text-[#3B5941]",
        solid: "border-transparent bg-[#6B8F71] text-white",
        dark: "border-transparent bg-[#374151] text-white",
        secondary: "border-[#E5E7EB] bg-[#F3F4F6] text-[#374151]",
        outline: "border-[#E5E7EB] bg-white text-[#6B7280]",
        success: "border-[#BBF7D0] bg-[#ECFDF5] text-[#16A34A]",
        destructive: "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

