import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { FaqExplorer } from "@/components/common/FaqExplorer";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Find clear answers on courses, payments, student and instructor accounts, certificates, and refunds.",
  openGraph: {
    title: "Frequently Asked Questions | Verdant Academy",
    description:
      "Find clear answers on courses, payments, student and instructor accounts, certificates, and refunds.",
    type: "website",
  },
};

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "FAQ" }]}
          />
          <Badge className="mt-4 mb-2">Help Center</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B7280] sm:text-base">
            Search across common topics or filter by category to find answers quickly.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <FaqExplorer />
      </div>
    </div>
  );
}

