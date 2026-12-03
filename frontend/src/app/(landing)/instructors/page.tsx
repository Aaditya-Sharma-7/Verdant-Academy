import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { InstructorsDirectoryClient } from "@/components/landing/instructors/InstructorsDirectoryClient";
import { getAllInstructors } from "@/lib/services/instructor.service";

export const metadata: Metadata = {
  title: "Expert Instructors",
  description:
    "Meet the industry practitioners, engineers, designers, and educators teaching on Verdant Academy.",
  openGraph: {
    title: "Expert Instructors | Verdant Academy",
    description:
      "Meet the industry practitioners, engineers, designers, and educators teaching on Verdant Academy.",
    type: "website",
  },
};

export default function InstructorsPage() {
  const instructors = getAllInstructors();

  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      <div className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Instructors" }]}
          />
          <Badge className="mt-4 mb-2">100+ Verified Practitioners</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
            Meet Our Instructors
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B7280] sm:text-base">
            Every course on Verdant Academy is authored by an active practitioner with deep real-world experience.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <InstructorsDirectoryClient instructors={instructors} />
      </div>
    </div>
  );
}
