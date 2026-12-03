"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { pageVariants } from "@/lib/animations";
import { cn } from "@/lib/utils";

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable page transition component.
 * Provides subtle opacity and vertical entrance without layout shifts.
 * Automatically respects user's prefers-reduced-motion preference.
 */
export function PageTransition({ children, className }: PageTransitionProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={cn("w-full", className)}
    >
      {children}
    </motion.div>
  );
}

