"use client";

import React, { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface InstructorAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "sm" | "lg";
  className?: string;
}

function getInitials(name?: string | null): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return "IN";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function InstructorAvatar({
  src,
  name,
  size = "sm",
  className,
}: InstructorAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const validSrc = typeof src === "string" ? src.trim() : "";
  const showImage = Boolean(validSrc) && !imgFailed;
  const px = size === "lg" ? 80 : 40;

  if (showImage) {
    return (
      <Image
        src={validSrc}
        alt={name || "Instructor"}
        width={px}
        height={px}
        onError={() => setImgFailed(true)}
        className={cn(
          "shrink-0 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover",
          size === "lg" ? "h-20 w-20" : "h-10 w-10",
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name || "Instructor"}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-[#D5E1D7] bg-[#EEF3EE] font-semibold text-[#3B5941]",
        size === "lg" ? "h-20 w-20 text-xl" : "h-10 w-10 text-xs",
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

