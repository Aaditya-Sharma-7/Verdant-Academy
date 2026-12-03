"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  className?: string;
  ariaLabel?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search courses, instructors, or topics...",
  onSubmit,
  className,
  ariaLabel = "Search",
}: SearchBarProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className={cn("relative flex w-full items-center", className)}
    >
      <Search
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B7280]"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="pl-10 pr-10"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 rounded-[6px] p-1 text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2937]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}

