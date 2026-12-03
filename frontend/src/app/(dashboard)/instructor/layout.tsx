"use client";

import React, { useState } from "react";
import {
  BarChart3,
  BookOpen,
  DollarSign,
  HelpCircle,
  LayoutDashboard,
  MessageSquareText,
  PlusCircle,
  Settings,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import {
  DashboardSidebar,
  type SidebarNavItem,
} from "@/components/dashboard/DashboardSidebar";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { PageTransition } from "@/components/common/animations/PageTransition";

export default function InstructorDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: SidebarNavItem[] = [
    {
      label: "Dashboard",
      href: "/instructor/dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      label: "My Courses",
      href: "/instructor/courses",
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      label: "Create Course",
      href: "/instructor/courses/create",
      icon: <PlusCircle className="h-4 w-4" />,
    },
    {
      label: "Students",
      href: "/instructor/students",
      icon: <Users className="h-4 w-4" />,
    },
    {
      label: "Analytics",
      href: "/instructor/analytics",
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      label: "Earnings",
      href: "/instructor/earnings",
      icon: <DollarSign className="h-4 w-4" />,
    },
    {
      label: "Payouts",
      href: "/instructor/payouts",
      icon: <Wallet className="h-4 w-4" />,
    },
    {
      label: "Reviews",
      href: "/instructor/reviews",
      icon: <MessageSquareText className="h-4 w-4" />,
    },
    {
      label: "Profile",
      href: "/instructor/profile",
      icon: <User className="h-4 w-4" />,
    },
    {
      label: "Support",
      href: "/instructor/support",
      icon: <HelpCircle className="h-4 w-4" />,
    },
    {
      label: "Settings",
      href: "/instructor/settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <RoleGuard allowedRole="instructor">
      <div className="min-h-screen bg-[#F9FAF9] dark:bg-[#121519]">
        <DashboardSidebar
          roleLabel="Instructor"
          items={navItems}
          mobileOpen={mobileMenuOpen}
          onMobileOpenChange={setMobileMenuOpen}
        />

        <div className="flex min-h-screen flex-col lg:pl-64">
          <DashboardNavbar
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            searchPlaceholder="Search courses or explore catalog..."
            searchTargetPath="/instructor/courses"
            profileHref="/instructor/profile"
            settingsHref="/instructor/settings"
            notificationsHref="/instructor/notifications"
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}

