import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { BecomeInstructorForm } from "@/components/auth/BecomeInstructorForm";

export const metadata: Metadata = {
  title: "Become an Instructor",
  description:
    "Apply to teach practical, structured courses on Verdant Academy.",
  openGraph: {
    title: "Become an Instructor | Verdant Academy",
    description:
      "Share your industry craft and teach learners worldwide on Verdant Academy.",
    type: "website",
  },
};

export default function BecomeInstructorPage() {
  return (
    <AuthShell
      badge="Teach on Verdant"
      heading="Share Your Craft With Motivated Learners."
      description="Join 100+ experienced practitioners authoring calm, structured courses with high production standards."
      highlights={[
        "Structured curriculum templates and instructional review",
        "Detailed engagement analytics and student feedback",
        "Transparent revenue sharing and payout tracking",
      ]}
    >
      <BecomeInstructorForm />
    </AuthShell>
  );
}

