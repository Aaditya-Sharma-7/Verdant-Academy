"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  Globe,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  User,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/providers/AuthProvider";

interface ProfileDropdownProps {
  profileHref: string;
  settingsHref: string;
}

export function ProfileDropdown({
  profileHref,
  settingsHref,
}: ProfileDropdownProps) {
  const router = useRouter();
  const { user, logoutDemo } = useAuth();

  if (!user) return null;

  const dashboardTarget =
    user.role === "admin"
      ? "/admin/dashboard"
      : user.role === "instructor"
        ? "/instructor/dashboard"
        : "/student/dashboard";

  const dashboardLabel =
    user.role === "admin"
      ? "Admin Dashboard"
      : user.role === "instructor"
        ? "Instructor Dashboard"
        : "Student Dashboard";

  const DashboardIcon =
    user.role === "admin"
      ? Shield
      : user.role === "instructor"
        ? LayoutDashboard
        : BookOpen;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 gap-2 pl-2 pr-2.5">
          <Image
            src={user.avatar}
            alt={user.name}
            width={24}
            height={24}
            className="h-6 w-6 rounded-full border border-[#D5E1D7] object-cover"
          />
          <span className="hidden max-w-[110px] truncate text-sm font-medium sm:inline">
            {user.name}
          </span>
          <Badge className="hidden px-1.5 py-0 text-[10px] capitalize md:inline-flex">
            {user.role}
          </Badge>
          <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2.5 py-2">
          <p className="text-sm font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
            {user.name}
          </p>
          <p className="truncate text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {user.email}
          </p>
          <p className="mt-1 text-[11px] font-medium capitalize text-[#6B8F71] dark:text-[#A7D0AE]">
            Role: {user.role}
          </p>
        </div>
        <DropdownMenuSeparator />

        {/* Dashboard matching ONLY the user's assigned role */}
        <DropdownMenuItem asChild>
          <Link href={dashboardTarget}>
            <DashboardIcon className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
            {dashboardLabel}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href={profileHref}>
            <User className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={settingsHref}>
            <Settings className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/">
            <Globe className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
            Public Website
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => {
            logoutDemo();
            router.push("/");
          }}
          className="text-[#DC2626] dark:text-[#F87171] focus:bg-[#FEF2F2] dark:focus:bg-[#381A1A] focus:text-[#DC2626] dark:focus:text-[#F87171]"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
