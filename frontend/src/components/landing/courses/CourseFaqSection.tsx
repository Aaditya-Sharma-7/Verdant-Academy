"use client";

import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { CourseFaq } from "@/types";

interface CourseFaqSectionProps {
  faqs?: CourseFaq[];
}

export function CourseFaqSection({ faqs }: CourseFaqSectionProps) {
  if (!Array.isArray(faqs) || faqs.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1F2937]">
          Frequently Asked Questions
        </h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Common questions about enrollment, curriculum, and course access.
        </p>
      </div>

      <Accordion type="single" collapsible className="space-y-3">
        {faqs.map((faq, idx) => (
          <AccordionItem key={idx} value={`faq-${idx}`}>
            <AccordionTrigger className="text-left text-sm font-semibold text-[#1F2937]">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="text-sm leading-relaxed text-[#374151]">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
