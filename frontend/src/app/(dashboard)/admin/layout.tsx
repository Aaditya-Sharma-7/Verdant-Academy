"use client";

import React, { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCheck,
  FolderKanban,
  GraduationCap,
  ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  MessageSquareText,
  RotateCcw,
  Settings,
  ShoppingBag,
  Tag,
  UserCheck,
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
import { useAdmin } from "@/providers/AdminProvider";

export default function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { stats } = useAdmin();

  const navItems: SidebarNavItem[] = [
    {
      label: "Dashboard",
      href: "/admin/dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      label: "Users",
      href: "/admin/users",
      icon: <Users className="h-4 w-4" />,
    },
    {
      label: "Students",
      href: "/admin/students",
      icon: <GraduationCap className="h-4 w-4" />,
    },
    {
      label: "Instructors",
      href: "/admin/instructors",
      icon: <UserCheck className="h-4 w-4" />,
    },
    {
      label: "Applications",
      href: "/admin/instructor-applications",
      icon: <FileCheck className="h-4 w-4" />,
      badge: stats.pendingApplications > 0 ? stats.pendingApplications : undefined,
    },
    {
      label: "Courses",
      href: "/admin/courses",
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      label: "Approvals",
      href: "/admin/course-approvals",
      icon: <CheckCircle2 className="h-4 w-4" />,
      badge: stats.pendingCourseApprovals > 0 ? stats.pendingCourseApprovals : undefined,
    },
    {
      label: "Categories",
      href: "/admin/categories",
      icon: <FolderKanban className="h-4 w-4" />,
    },
    {
      label: "Orders",
      href: "/admin/orders",
      icon: <ShoppingBag className="h-4 w-4" />,
    },
    {
      label: "Payments",
      href: "/admin/payments",
      icon: <CreditCard className="h-4 w-4" />,
    },
    {
      label: "Refunds",
      href: "/admin/refunds",
      icon: <RotateCcw className="h-4 w-4" />,
      badge: stats.pendingRefunds > 0 ? stats.pendingRefunds : undefined,
    },
    {
      label: "Coupons",
      href: "/admin/coupons",
      icon: <Tag className="h-4 w-4" />,
    },
    {
      label: "Reviews",
      href: "/admin/reviews",
      icon: <MessageSquareText className="h-4 w-4" />,
    },
    {
      label: "Support",
      href: "/admin/support",
      icon: <LifeBuoy className="h-4 w-4" />,
      badge: stats.openTickets > 0 ? stats.openTickets : undefined,
    },
    {
      label: "Payouts",
      href: "/admin/payouts",
      icon: <Wallet className="h-4 w-4" />,
      badge: stats.pendingPayouts > 0 ? stats.pendingPayouts : undefined,
    },
    {
      label: "Banners",
      href: "/admin/banners",
      icon: <ImageIcon className="h-4 w-4" />,
    },
    {
      label: "Announcements",
      href: "/admin/announcements",
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <RoleGuard allowedRole="admin">
      <div className="min-h-screen bg-[#F9FAF9] dark:bg-[#121519]">
        <DashboardSidebar
          roleLabel="Administrator"
          items={navItems}
          mobileOpen={mobileMenuOpen}
          onMobileOpenChange={setMobileMenuOpen}
        />

        <div className="flex min-h-screen flex-col lg:pl-64">
          <DashboardNavbar
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            searchPlaceholder="Search admin records, users, orders..."
            searchTargetPath="/admin/users"
            profileHref="/admin/settings"
            settingsHref="/admin/settings"
            notificationsHref="/admin/support"
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}

