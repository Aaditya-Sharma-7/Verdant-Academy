"use client";

import React, { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";

interface AnimatedCounterProps {
  value: string | number;
  duration?: number;
  className?: string;
}

/**
 * Robust statistics counter that renders the full target value on first paint
 * to completely eliminate layout shifts, flashing, or "0,000+" / "0+" states.
 */
export function AnimatedCounter({
  value,
  duration = 1.2,
  className,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const shouldReduceMotion = useReducedMotion();

  const originalString = String(value);
  const cleanNumberString = originalString.replace(/,/g, "");
  const match = cleanNumberString.match(/^([^\d.]*)(\d+(?:\.\d+)?)(.*)$/);
  const prefix = match ? match[1] : "";
  const numericVal = match ? parseFloat(match[2]) : 0;
  const rawNumString = match ? match[2] : "";
  const hasDecimals = rawNumString.includes(".");
  const decimalPlaces = hasDecimals ? (rawNumString.split(".")[1] || "").length : 0;
  const hasComma = originalString.includes(",");
  const suffix = match ? match[3] : "";

  // Always initialize with actual numericVal so it NEVER shows 0 or 0,000+ on SSR / initial paint
  const [currentVal, setCurrentVal] = useState(numericVal);

  useEffect(() => {
    if (shouldReduceMotion || !isInView || !match) {
      return;
    }

    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = (timestamp - startTimestamp) / 1000;
      const progress = Math.min(elapsed / duration, 1);

      // Smooth ease-out curve
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const val = easeOut * numericVal;
      setCurrentVal(val);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        setCurrentVal(numericVal);
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isInView, numericVal, duration, shouldReduceMotion, match]);

  if (!match) {
    return (
      <span ref={ref} className={className}>
        {originalString}
      </span>
    );
  }

  // Format the number
  let formattedNumber = hasDecimals
    ? currentVal.toFixed(decimalPlaces)
    : Math.floor(currentVal).toString();

  if (hasComma) {
    const parts = formattedNumber.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    formattedNumber = parts.join(".");
  }

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formattedNumber}
      {suffix}
    </span>
  );
}
