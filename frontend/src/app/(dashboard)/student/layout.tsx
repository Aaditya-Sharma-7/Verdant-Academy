"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  BookOpen,
  GraduationCap,
  Heart,
  HelpCircle,
  LayoutDashboard,
  Mail,
  MessageSquareText,
  Receipt,
  Settings,
  ShoppingBag,
  User,
} from "lucide-react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import {
  DashboardSidebar,
  type SidebarNavItem,
} from "@/components/dashboard/DashboardSidebar";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { PageTransition } from "@/components/common/animations/PageTransition";
import { useStore } from "@/context/StoreContext";
import { useStudent } from "@/providers/StudentProvider";
import { useAuth } from "@/providers/AuthProvider";

export default function StudentDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { wishlistIds, cartIds } = useStore();
  const { notifications } = useStudent();
  const { user } = useAuth();

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  const navItems: SidebarNavItem[] = [
    {
      label: "Dashboard",
      href: "/student/dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      label: "My Learning",
      href: "/student/my-learning",
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      label: "My Courses",
      href: "/student/my-courses",
      icon: <GraduationCap className="h-4 w-4" />,
    },
    {
      label: "Wishlist",
      href: "/student/wishlist",
      icon: <Heart className="h-4 w-4" />,
      badge: wishlistIds.length,
    },
    {
      label: "Cart",
      href: "/student/cart",
      icon: <ShoppingBag className="h-4 w-4" />,
      badge: cartIds.length,
    },
    {
      label: "Orders",
      href: "/student/orders",
      icon: <Receipt className="h-4 w-4" />,
    },
    {
      label: "Certificates",
      href: "/student/certificates",
      icon: <Award className="h-4 w-4" />,
    },
    {
      label: "Reviews",
      href: "/student/reviews",
      icon: <MessageSquareText className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      href: "/student/notifications",
      icon: <Bell className="h-4 w-4" />,
      badge: unreadNotifications,
    },
    {
      label: "Profile",
      href: "/student/profile",
      icon: <User className="h-4 w-4" />,
    },
    {
      label: "Support",
      href: "/student/support",
      icon: <HelpCircle className="h-4 w-4" />,
    },
    {
      label: "Settings",
      href: "/student/settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <RoleGuard allowedRole="student">
      <div className="min-h-screen bg-[#F9FAF9] dark:bg-[#121519]">
        <DashboardSidebar
          roleLabel="Student"
          items={navItems}
          mobileOpen={mobileMenuOpen}
          onMobileOpenChange={setMobileMenuOpen}
        />

        <div className="flex min-h-screen flex-col lg:pl-64">
          <DashboardNavbar
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            searchPlaceholder="Search courses in catalog..."
            searchTargetPath="/courses"
            profileHref="/student/profile"
            settingsHref="/student/settings"
            notificationsHref="/student/notifications"
          />

          {user && user.role === "student" && !user.emailVerified && (
            <div className="border-b border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#92400E] sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#D97706] shrink-0" />
                  <span>
                    <strong>Email verification pending:</strong> Please verify your email address to unlock certificate issuing and verified badges.
                  </span>
                </div>
                <Link
                  href={`/verify-email?email=${encodeURIComponent(user.email)}`}
                  className="font-semibold text-[#B45309] underline hover:text-[#92400E] shrink-0"
                >
                  Verify Email &rarr;
                </Link>
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}

