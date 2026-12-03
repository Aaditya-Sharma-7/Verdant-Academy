"use client";

import React, { useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";
import {
  announcementService,
  type AnnouncementItem,
} from "@/lib/services/dashboard.service";

export function PublicAnnouncementBanner() {
  const [announcement, setAnnouncement] = useState<AnnouncementItem | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let mounted = true;
    announcementService
      .getPublicAnnouncements({ limit: 1 })
      .then((res) => {
        if (mounted && res?.announcements && res.announcements.length > 0) {
          setAnnouncement(res.announcements[0]);
        }
      })
      .catch(() => {
        // Quiet failure on unauthenticated or offline
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (!announcement || dismissed) return null;

  return (
    <div className="relative border-b border-[#D5E1D7] dark:border-[#28382E] bg-[#EEF3EE] dark:bg-[#1A261E] px-4 py-2.5 text-xs text-[#1F2937] dark:text-[#F3F4F6] transition-colors">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-hidden">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6B8F71] text-white">
            <Megaphone className="h-3 w-3" />
          </span>
          <span className="font-semibold text-[#2D4532] dark:text-[#A8D5B0] shrink-0">
            {announcement.title}:
          </span>
          <span className="truncate text-[#4B5563] dark:text-[#D1D5DB]">
            {announcement.content}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="shrink-0 rounded-sm p-1 text-[#6B7280] hover:bg-[#D5E1D7] dark:text-[#9CA3AF] dark:hover:bg-[#28382E]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

