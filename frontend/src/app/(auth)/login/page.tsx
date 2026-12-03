import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Login",
  description:
    "Sign in to Verdant Academy to access your courses, progress, and learning dashboard.",
  openGraph: {
    title: "Login | Verdant Academy",
    description:
      "Sign in to Verdant Academy to access your courses and workspace.",
    type: "website",
  },
};

export default function LoginPage() {
  return (
    <AuthShell
      badge="Welcome Back"
      heading="Continue Your Learning Journey."
      description="Sign in to your Verdant Academy account to access your courses, teaching portal, or administration."
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}

