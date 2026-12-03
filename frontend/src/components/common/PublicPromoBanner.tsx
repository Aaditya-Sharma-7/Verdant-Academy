"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  bannerService,
  type BannerItem,
} from "@/lib/services/dashboard.service";

export function PublicPromoBanner() {
  const [banner, setBanner] = useState<BannerItem | null>(null);

  useEffect(() => {
    let mounted = true;
    bannerService
      .getPublicBanners({ limit: 1 })
      .then((banners) => {
        if (mounted && banners && banners.length > 0) {
          setBanner(banners[0]);
        }
      })
      .catch(() => {
        // Quiet failure on unauthenticated or offline
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (!banner) return null;

  return (
    <div className="relative overflow-hidden rounded-[14px] border border-[#D5E1D7] dark:border-[#28382E] bg-linear-to-r from-[#EEF3EE] via-white to-[#F9FAF9] dark:from-[#1A261E] dark:via-[#16191F] dark:to-[#121519] p-5 shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#6B8F71]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#3B5941] dark:text-[#A8D5B0]">
            <Sparkles className="h-3 w-3" />
            <span>Featured Platform Spotlight</span>
          </div>
          <h3 className="text-base font-bold text-[#1F2937] dark:text-[#F3F4F6] sm:text-lg">
            {banner.title}
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] max-w-xl">
            {banner.description}
          </p>
        </div>

        <Button asChild size="sm" className="shrink-0 bg-[#6B8F71] hover:bg-[#5A7A60] text-white">
          <Link href={banner.buttonLink || "/courses"}>
            {banner.buttonText || "Explore Catalog"}
            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

