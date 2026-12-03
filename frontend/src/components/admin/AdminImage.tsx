"use client";

import React, { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { BookOpen, FolderKanban, ImageIcon, User } from "lucide-react";
import { cn } from "@/lib/utils";

const KNOWN_IMAGE_REPLACEMENTS: Record<string, string> = {
  "/courses/nextjs-architecture.svg": "/courses/modern-nextjs-fullstack-architecture.svg",
  "/courses/design-systems.svg": "/courses/ui-ux-design-systems-figma.svg",
  "/courses/machine-learning.svg": "/courses/python-data-science-machine-learning.svg",
  "/courses/cloud-devops.svg": "/courses/cloud-security-zero-trust-fundamentals.svg",
  "/categories/web-dev.svg": "/categories/web-development.svg",
  "/categories/ui-ux.svg": "/categories/ui-ux-design.svg",
  "/categories/cloud-devops.svg": "/categories/cybersecurity.svg",
  "/instructors/marcus-thorne.svg": "/instructors/marcus-chen.svg",
  "/instructors/aria-montgomery.svg": "/instructors/sophia-kim.svg",
};

export type AdminImageFallbackType = "avatar" | "course" | "category" | "banner";

export interface AdminImageProps extends Omit<ImageProps, "src" | "onError"> {
  src?: string | null;
  fallbackType?: AdminImageFallbackType;
}

export function AdminImage({
  src,
  alt = "",
  className,
  fallbackType = "course",
  fill,
  width,
  height,
  style,
  ...props
}: AdminImageProps) {
  const [hasError, setHasError] = useState(false);

  // Auto-resolve known broken mock URLs
  const resolvedSrc = src ? KNOWN_IMAGE_REPLACEMENTS[src] || src : "";

  if (!resolvedSrc || hasError) {
    if (fallbackType === "avatar") {
      const initials = alt
        ? alt
            .trim()
            .split(/\s+/)
            .map((w) => w[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()
        : "";

      return (
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full border border-[#D5E1D7] bg-[#EEF3EE] text-xs font-semibold text-[#3B5941] select-none",
            className
          )}
          style={{
            width: fill ? "100%" : width ? `${width}px` : undefined,
            height: fill ? "100%" : height ? `${height}px` : undefined,
            ...style,
          }}
          aria-label={alt}
        >
          {initials || <User className="h-4 w-4 text-[#6B8F71]" />}
        </span>
      );
    }

    if (fallbackType === "category") {
      return (
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#3B5941] select-none",
            className
          )}
          style={{
            width: fill ? "100%" : width ? `${width}px` : undefined,
            height: fill ? "100%" : height ? `${height}px` : undefined,
            ...style,
          }}
          aria-label={alt}
        >
          <FolderKanban className="h-6 w-6 text-[#3B5941]" />
        </span>
      );
    }

    if (fallbackType === "banner") {
      return (
        <div
          className={cn(
            "flex h-full w-full items-center justify-center border border-[#E5E7EB] bg-[#F9FAF9] text-[#6B7280] select-none",
            className
          )}
          style={style}
          aria-label={alt}
        >
          <div className="flex flex-col items-center gap-1.5 text-center">
            <ImageIcon className="h-8 w-8 text-[#6B8F71]" />
            <span className="text-xs font-medium text-[#6B7280]">{alt || "Banner artwork"}</span>
          </div>
        </div>
      );
    }

    // Default: Course thumbnail fallback
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-[6px] border border-[#E5E7EB] bg-[#EEF3EE] text-[#6B8F71] select-none",
          className
        )}
        style={{
          width: fill ? "100%" : width ? `${width}px` : undefined,
          height: fill ? "100%" : height ? `${height}px` : undefined,
          ...style,
        }}
        aria-label={alt}
      >
        <BookOpen className="h-4 w-4 text-[#6B8F71]" />
      </span>
    );
  }

  const isFill = Boolean(fill);
  const defaultWidth = isFill
    ? undefined
    : (width ?? (fallbackType === "avatar" ? 36 : fallbackType === "category" ? 48 : fallbackType === "banner" ? 120 : 64));
  const defaultHeight = isFill
    ? undefined
    : (height ?? (fallbackType === "avatar" ? 36 : fallbackType === "category" ? 48 : fallbackType === "banner" ? 80 : 40));

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      className={className}
      fill={isFill}
      width={defaultWidth}
      height={defaultHeight}
      style={style}
      unoptimized={Boolean(resolvedSrc.endsWith(".svg") || props.unoptimized)}
      onError={() => setHasError(true)}
      {...props}
    />
  );
}

