"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useCurrency } from "@/providers/CurrencyProvider";
import { cn } from "@/lib/utils";
import type { CurrencyCode } from "@/lib/currency";

interface CurrencySwitcherProps {
  className?: string;
  compact?: boolean;
}

export function CurrencySwitcher({
  className,
  compact = false,
}: CurrencySwitcherProps) {
  const { currency, setCurrency } = useCurrency();

  const toggle = () => {
    const next: CurrencyCode = currency === "INR" ? "USD" : "INR";
    setCurrency(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch display currency (current: ${currency})`}
      title={`Display currency: ${currency === "INR" ? "INR (₹)" : "USD ($)"}. Click to switch.`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:border-[#D5E1D7] hover:bg-[#EEF3EE] hover:text-[#3B5941] dark:border-[#282E38] dark:bg-[#1A1E24] dark:text-[#D1D5DB] dark:hover:bg-[#232931]",
        className
      )}
    >
      <Globe className="h-3.5 w-3.5 text-[#6B8F71]" />
      <span>{currency === "INR" ? "₹ INR" : "$ USD"}</span>
      {!compact && (
        <span className="hidden text-[10px] text-[#6B7280] sm:inline">
          ({currency === "INR" ? "India" : "Global"})
        </span>
      )}
    </button>
  );
}
