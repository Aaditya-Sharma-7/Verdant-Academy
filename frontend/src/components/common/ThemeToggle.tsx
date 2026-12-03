"use client";

import React, { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

const emptySubscribe = () => () => {};

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <button
        type="button"
        disabled
        aria-label="Toggle theme"
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] dark:border-[#282E38] bg-white dark:bg-[#1A1E24] text-[#6B7280] opacity-80",
          className
        )}
      >
        <span className="h-[18px] w-[18px] rounded-full" />
        {showLabel && <span className="ml-2 text-sm font-medium">Theme</span>}
      </button>
    );
  }

  const isDark = (resolvedTheme || theme) === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const springTransition = shouldReduceMotion
    ? { duration: 0.15 }
    : {
        type: "spring" as const,
        stiffness: 260,
        damping: 20,
        mass: 0.8,
      };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "group relative inline-flex h-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] dark:border-[#282E38] bg-white dark:bg-[#1A1E24] px-2.5 text-[#374151] dark:text-[#F3F4F6] transition-colors duration-200 hover:bg-[#F3F4F6] dark:hover:bg-[#222730] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8F71] dark:focus-visible:ring-[#7FA886]",
        !showLabel && "w-9 px-0",
        className
      )}
    >
      <div className="relative flex h-[18px] w-[18px] items-center justify-center">
        {/* Sun Icon (visible in Light Mode, rotates and morphs away in Dark Mode) */}
        <motion.div
          initial={false}
          animate={{
            scale: isDark ? 0 : 1,
            rotate: isDark ? 90 : 0,
            opacity: isDark ? 0 : 1,
          }}
          transition={springTransition}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <Sun className="h-[18px] w-[18px] text-[#374151] group-hover:text-[#1F2937]" />
        </motion.div>

        {/* Moon Icon (rotates and morphs in during Dark Mode, shrinks away in Light Mode) */}
        <motion.div
          initial={false}
          animate={{
            scale: isDark ? 1 : 0,
            rotate: isDark ? 0 : -90,
            opacity: isDark ? 1 : 0,
          }}
          transition={springTransition}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <Moon className="h-[18px] w-[18px] text-[#8EB495] group-hover:text-[#A7D0AE]" />
        </motion.div>
      </div>

      {showLabel && (
        <span className="ml-2.5 text-sm font-medium text-[#374151] dark:text-[#E5E7EB]">
          {isDark ? "Light Mode" : "Dark Mode"}
        </span>
      )}
    </button>
  );
}
