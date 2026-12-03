"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NotificationDropdown } from "@/components/dashboard/NotificationDropdown";
import { ProfileDropdown } from "@/components/dashboard/ProfileDropdown";
import { ThemeToggle } from "@/components/common/ThemeToggle";

interface DashboardNavbarProps {
  onOpenMobileMenu: () => void;
  searchPlaceholder?: string;
  searchTargetPath?: string;
  profileHref: string;
  settingsHref: string;
  notificationsHref: string;
}

export function DashboardNavbar({
  onOpenMobileMenu,
  searchPlaceholder = "Search your courses or explore catalog...",
  searchTargetPath = "/courses",
  profileHref,
  settingsHref,
  notificationsHref,
}: DashboardNavbarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`${searchTargetPath}?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(searchTargetPath);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open dashboard sidebar"
          className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAF9] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <form onSubmit={handleSearch} className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Dashboard search"
            className="h-9 pl-9"
          />
        </form>
      </div>

      <div className="flex items-center gap-2.5">
        <ThemeToggle />
        <NotificationDropdown allNotificationsHref={notificationsHref} />
        <ProfileDropdown
          profileHref={profileHref}
          settingsHref={settingsHref}
        />
      </div>
    </header>
  );
}

