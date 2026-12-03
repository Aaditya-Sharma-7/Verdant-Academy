"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { EASING_OUT } from "@/lib/animations";

interface FadeInViewProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "down" | "none";
  distance?: number;
  once?: boolean;
}

/**
 * Scroll-triggered subtle fade-in animation.
 * Runs once when element enters the viewport.
 * Strictly respects prefers-reduced-motion.
 */
export function FadeInView({
  children,
  className,
  delay = 0,
  direction = "up",
  distance = 18,
  once = true,
}: FadeInViewProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const initialY = direction === "up" ? distance : direction === "down" ? -distance : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: initialY }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "-40px" }}
      transition={{
        duration: 0.4,
        delay,
        ease: EASING_OUT,
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

