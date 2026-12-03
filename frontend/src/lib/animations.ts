/**
 * Central animation variants and motion configuration for Verdant Academy.
 * Strictly adheres to the Natural Neutral + Sage Green design system.
 * Designed for subtle, performant, and professional UI transitions.
 */

import type { Variants, Transition } from "motion/react";

// Standard easing curves: gentle, non-bouncy deceleration curves
export const EASING_GENTLE = [0.25, 0.1, 0.25, 1.0] as const;
export const EASING_OUT = [0.16, 1, 0.3, 1] as const;
export const EASING_SMOOTH = [0.4, 0, 0.2, 1] as const;

export const TRANSITION_FAST: Transition = {
  duration: 0.2,
  ease: EASING_GENTLE,
};

export const TRANSITION_BASE: Transition = {
  duration: 0.3,
  ease: EASING_GENTLE,
};

export const TRANSITION_SLOW: Transition = {
  duration: 0.45,
  ease: EASING_OUT,
};

// 1. Page Entrance Transition
export const pageVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 10,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      ease: EASING_OUT,
    },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: 0.2,
      ease: EASING_GENTLE,
    },
  },
};

// 2. Scroll-triggered Fade-Up
export const fadeUpVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: EASING_OUT,
    },
  },
};

// Fade-In without translation
export const fadeInVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.35,
      ease: EASING_GENTLE,
    },
  },
};

// Subtle Scale-In for Modals / Visual Elements
export const scaleInVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.96,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.25,
      ease: EASING_OUT,
    },
  },
};

// 3. Stagger Animations for Card Grids
export const staggerContainerVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      ease: EASING_OUT,
    },
  },
};

// 6. Hero Section Text Stagger Variants
export const heroContainerVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.06,
    },
  },
};

export const heroItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: EASING_OUT,
    },
  },
};

// 4. Subtle Card Hover Lift
export const cardHoverMotion = {
  whileHover: {
    y: -3,
    transition: {
      duration: 0.2,
      ease: EASING_OUT,
    },
  },
};

// 5. Button Press Feedback
export const buttonTapMotion = {
  whileTap: {
    scale: 0.98,
    transition: {
      duration: 0.1,
    },
  },
};

