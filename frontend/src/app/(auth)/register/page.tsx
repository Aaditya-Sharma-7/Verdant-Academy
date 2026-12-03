import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Register for a free Verdant Academy learner account to enroll in courses and track your learning progress.",
  openGraph: {
    title: "Create Account | Verdant Academy",
    description:
      "Register for a free Verdant Academy learner account.",
    type: "website",
  },
};

export default function RegisterPage() {
  return (
    <AuthShell
      badge="Join Verdant Academy"
      heading="Build Practical Skills at Your Own Pace."
      description="Create a free account to save your wishlist, explore curated curricula, and unlock certificates."
    >
      <RegisterForm />
    </AuthShell>
  );
}

