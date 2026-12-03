"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert, ArrowRight, Home, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/providers/AuthProvider";
import NotFound from "@/app/not-found";
import type { DemoRole } from "@/types";

interface RoleGuardProps {
  allowedRole: DemoRole;
  children: React.ReactNode;
}

export function RoleGuard({ allowedRole, children }: RoleGuardProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    // Only redirect non-admin/non-instructor roles; unauthenticated requests display 404
    if (!isLoading && !user) {
      if (allowedRole !== "admin" && allowedRole !== "instructor") {
        router.replace(`/login?role=${allowedRole}`);
      }
    } else if (!isLoading && user && user.role === "student" && !user.emailVerified) {
      // Keep students blocked from protected dashboard pages until email verification succeeds
      router.replace(`/verify-email?email=${encodeURIComponent(user.email)}`);
    }
  }, [isLoading, user, allowedRole, router]);

  // While checking active session with backend, show a clean loading state to prevent redirect race conditions
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAF9] dark:bg-[#121519] px-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B8F71]" />
          <p className="text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            Verifying authentication session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (allowedRole === "admin" || allowedRole === "instructor") {
      return <NotFound />;
    }

    const loginTarget = `/login?role=${allowedRole}`;

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAF9] dark:bg-[#121519] px-4">
        <div className="max-w-md rounded-[16px] border border-[#E5E7EB] dark:border-[#282E38] bg-white dark:bg-[#1A1E24] p-8 text-center shadow-xs">
          <p className="text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            Authentication required. Redirecting to login...
          </p>
          <Button asChild className="mt-4">
            <Link href={loginTarget}>Sign In to Continue</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Keep students blocked from protected dashboard pages until email verification succeeds
  if (user.role === "student" && !user.emailVerified) {
    const verifyTarget = `/verify-email?email=${encodeURIComponent(user.email)}`;
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAF9] dark:bg-[#121519] px-4">
        <div className="max-w-md rounded-[16px] border border-[#E5E7EB] dark:border-[#282E38] bg-white dark:bg-[#1A1E24] p-8 text-center shadow-xs">
          <p className="text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            Email verification required. Redirecting to verification page...
          </p>
          <Button asChild className="mt-4">
            <Link href={verifyTarget}>Verify Email to Continue</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Strict role check: no role switching allowed
  if (user.role !== allowedRole) {
    if (allowedRole === "admin" || allowedRole === "instructor") {
      return <NotFound />;
    }

    const myDashboardHref =
      user.role === "admin"
        ? "/admin/dashboard"
        : user.role === "instructor"
          ? "/instructor/dashboard"
          : "/student/dashboard";

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAF9] dark:bg-[#121519] px-4">
        <div className="max-w-md rounded-[16px] border border-[#E5E7EB] dark:border-[#282E38] bg-white dark:bg-[#1A1E24] p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#450A0A] text-[#DC2626]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <Badge variant="destructive" className="mb-2">
            Access Denied
          </Badge>
          <h1 className="text-xl font-bold text-[#1F2937] dark:text-[#F3F4F6]">
            Unauthorized Area
          </h1>
          <p className="mt-2 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            You are signed in as an account with the{" "}
            <strong className="capitalize text-[#1F2937] dark:text-[#F3F4F6]">{user.role}</strong>{" "}
            role. This section is restricted to{" "}
            <strong className="capitalize text-[#1F2937] dark:text-[#F3F4F6]">{allowedRole}</strong>{" "}
            users only.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button asChild>
              <Link href={myDashboardHref}>
                Go to My Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">
                <Home className="h-4 w-4" />
                Return Home
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
