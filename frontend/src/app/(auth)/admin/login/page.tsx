import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { AdminLoginForm } from "@/components/auth/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Login | Verdant Academy",
  description:
    "Restricted administrative sign in for Verdant Academy platform management.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginPage() {
  return (
    <AuthShell
      badge="Administrative Access"
      heading="Platform Governance & Control."
      description="Access user moderation, curriculum approvals, financials, and system configurations with your authorized administrator credentials."
      highlights={[
        "Secure administrator-only authentication",
        "Role-isolated dashboard with complete system governance",
        "Provision new instructor and administrator accounts",
      ]}
    >
      <Suspense fallback={null}>
        <AdminLoginForm />
      </Suspense>
    </AuthShell>
  );
}

