"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HelpCircle } from "lucide-react";
import { SearchBar } from "@/components/common/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FAQ_CATEGORIES, FAQ_ITEMS } from "@/data/faq";
import type { FAQCategory } from "@/types";
import { cn } from "@/lib/utils";

export function FaqExplorer() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FAQCategory | "All">(
    "All"
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [search, selectedCategory]);

  return (
    <div className="space-y-8">
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-5">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search questions about courses, payments, certificates, or refunds..."
          ariaLabel="Search frequently asked questions"
        />

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="FAQ categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "All"}
            onClick={() => setSelectedCategory("All")}
            className={cn(
              "rounded-[8px] border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
              selectedCategory === "All"
                ? "border-[#6B8F71] bg-[#6B8F71] text-white"
                : "border-[#E5E7EB] bg-[#F9FAF9] text-[#374151] hover:border-[#D5E1D7] hover:bg-[#EEF3EE]"
            )}
          >
            All Topics ({FAQ_ITEMS.length})
          </button>

          {FAQ_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-[8px] border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "border-[#6B8F71] bg-[#6B8F71] text-white"
                    : "border-[#E5E7EB] bg-[#F9FAF9] text-[#374151] hover:border-[#D5E1D7] hover:bg-[#EEF3EE]"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-6 w-6" />}
          title="No matching questions found"
          description="Try a different search keyword or reset the selected FAQ category."
          actionLabel="Show All FAQs"
          onAction={() => {
            setSearch("");
            setSelectedCategory("All");
          }}
        />
      ) : (
        <Accordion type="multiple" className="space-y-3">
          {filtered.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger>
                <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
                  <span className="rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] px-2 py-0.5 text-[11px] font-medium text-[#3B5941]">
                    {item.category}
                  </span>
                  <span>{item.question}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <div className="flex flex-col items-center justify-between gap-4 rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] p-6 sm:flex-row">
        <div>
          <h3 className="text-base font-semibold text-[#1F2937]">
            Still have a question?
          </h3>
          <p className="mt-1 text-sm text-[#374151]">
            Our support team is happy to answer any specific curriculum or account inquiry.
          </p>
        </div>
        <Button asChild>
          <Link href="/contact">Contact Support</Link>
        </Button>
      </div>
    </div>
  );
}

