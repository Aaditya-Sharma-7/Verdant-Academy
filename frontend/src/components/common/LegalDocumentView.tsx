import Link from "next/link";
import { AlertCircle, Calendar, FileText } from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import type { LegalDocument } from "@/types";

interface LegalDocumentViewProps {
  document: LegalDocument;
}

export function LegalDocumentView({ document }: LegalDocumentViewProps) {
  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: document.title }]}
          />
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Badge>Legal &amp; Policies</Badge>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
              <Calendar className="h-3.5 w-3.5 text-[#6B8F71]" />
              Last Updated: {document.lastUpdated}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
            {document.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B7280] sm:text-base">
            {document.subtitle}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Clearly marked placeholder notice */}
        <div className="mb-8 flex items-start gap-3 rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] p-4 text-sm text-[#374151]">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#6B8F71]" />
          <p className="leading-relaxed">{document.disclaimer}</p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Table of Contents */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-[12px] border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                <FileText className="h-4 w-4 text-[#6B8F71]" />
                Table of Contents
              </div>
              <nav aria-label="Document sections" className="mt-4">
                <ul className="space-y-2 text-sm">
                  {document.sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="block rounded-[6px] px-2.5 py-1.5 text-[#374151] transition-colors hover:bg-[#EEF3EE] hover:text-[#3B5941]"
                      >
                        {section.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="mt-6 border-t border-[#E5E7EB] pt-4 text-xs text-[#6B7280]">
                <p className="font-medium text-[#1F2937]">Related Documents</p>
                <div className="mt-2 flex flex-col gap-1.5">
                  <Link href="/privacy-policy" className="hover:text-[#6B8F71]">
                    Privacy Policy
                  </Link>
                  <Link href="/terms" className="hover:text-[#6B8F71]">
                    Terms &amp; Conditions
                  </Link>
                  <Link href="/refund-policy" className="hover:text-[#6B8F71]">
                    Refund Policy
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* Content Sections */}
          <article className="space-y-8 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8 lg:col-span-8">
            {document.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 space-y-3 border-b border-[#E5E7EB] pb-6 last:border-b-0 last:pb-0"
              >
                <h2 className="text-lg font-bold text-[#1F2937] sm:text-xl">
                  {section.title}
                </h2>
                {section.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm leading-relaxed text-[#374151] sm:text-base"
                  >
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="space-y-2 pt-1">
                    {section.bullets.map((bullet, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2.5 text-sm text-[#374151]"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B8F71]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </article>
        </div>
      </div>
    </div>
  );
}

