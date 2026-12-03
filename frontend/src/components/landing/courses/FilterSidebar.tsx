"use client";

import { RotateCcw } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CATEGORIES } from "@/data/categories";
import type {
  CourseFilterCriteria,
  DurationBucket,
  OtherFlag,
} from "@/lib/services/course.service";
import type { CourseLevel } from "@/types";

export type { CourseFilterCriteria as CourseFilterState, DurationBucket, OtherFlag };

interface FilterSidebarProps {
  filters: CourseFilterCriteria;
  onChange: (next: CourseFilterCriteria) => void;
  onReset: () => void;
  hideCategoryFilter?: boolean;
}

const LEVELS: CourseLevel[] = ["Beginner", "Intermediate", "Advanced"];

const DURATIONS: { value: DurationBucket; label: string }[] = [
  { value: "0-3", label: "0–3 Hours" },
  { value: "3-6", label: "3–6 Hours" },
  { value: "6-12", label: "6–12 Hours" },
  { value: "12+", label: "12+ Hours" },
];

const RATINGS = [
  { value: 4.5, label: "4.5 & up" },
  { value: 4.0, label: "4.0 & up" },
  { value: 3.5, label: "3.5 & up" },
];

const OTHER_OPTIONS: { value: OtherFlag; label: string }[] = [
  { value: "featured", label: "Featured Courses" },
  { value: "bestseller", label: "Best Selling" },
  { value: "new", label: "New Courses" },
];

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((i) => i !== item)
    : [...list, item];
}

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  hideCategoryFilter = false,
}: FilterSidebarProps) {
  const activeCount =
    (hideCategoryFilter ? 0 : filters.categories.length) +
    filters.levels.length +
    (filters.price !== "all" ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    filters.durations.length +
    filters.other.length;

  return (
    <aside
      aria-label="Course filters"
      className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-5"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1F2937]">
          Filters {activeCount > 0 ? `(${activeCount})` : ""}
        </h2>
        {activeCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 px-2 text-xs text-[#6B8F71]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
      </div>

      {!hideCategoryFilter && (
        <>
          <Separator />
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#1F2937]">Category</h3>
            <div className="space-y-2.5">
              {CATEGORIES.map((cat) => {
                const checked = filters.categories.includes(cat.slug);
                return (
                  <div key={cat.id} className="flex items-center gap-2.5">
                    <Checkbox
                      id={`cat-${cat.slug}`}
                      checked={checked}
                      onCheckedChange={() =>
                        onChange({
                          ...filters,
                          categories: toggleItem(filters.categories, cat.slug),
                        })
                      }
                    />
                    <Label
                      htmlFor={`cat-${cat.slug}`}
                      className="cursor-pointer text-sm font-normal text-[#374151]"
                    >
                      {cat.name}
                    </Label>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <Separator />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1F2937]">Level</h3>
        <div className="space-y-2.5">
          {LEVELS.map((level) => {
            const checked = filters.levels.includes(level);
            return (
              <div key={level} className="flex items-center gap-2.5">
                <Checkbox
                  id={`lvl-${level}`}
                  checked={checked}
                  onCheckedChange={() =>
                    onChange({
                      ...filters,
                      levels: toggleItem(filters.levels, level),
                    })
                  }
                />
                <Label
                  htmlFor={`lvl-${level}`}
                  className="cursor-pointer text-sm font-normal text-[#374151]"
                >
                  {level}
                </Label>
              </div>
            );
          })}
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1F2937]">Price</h3>
        <div className="space-y-2">
          {(
            [
              { value: "all", label: "All Prices" },
              { value: "free", label: "Free" },
              { value: "paid", label: "Paid" },
            ] as const
          ).map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-[#374151]"
            >
              <input
                type="radio"
                name="price-filter"
                checked={filters.price === opt.value}
                onChange={() => onChange({ ...filters, price: opt.value })}
                className="h-4 w-4 accent-[#6B8F71]"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1F2937]">Rating</h3>
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
            <input
              type="radio"
              name="rating-filter"
              checked={filters.minRating === null}
              onChange={() => onChange({ ...filters, minRating: null })}
              className="h-4 w-4 accent-[#6B8F71]"
            />
            Any Rating
          </label>
          {RATINGS.map((r) => (
            <label
              key={r.value}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-[#374151]"
            >
              <input
                type="radio"
                name="rating-filter"
                checked={filters.minRating === r.value}
                onChange={() => onChange({ ...filters, minRating: r.value })}
                className="h-4 w-4 accent-[#6B8F71]"
              />
              {r.label}
            </label>
          ))}
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1F2937]">Duration</h3>
        <div className="space-y-2.5">
          {DURATIONS.map((d) => {
            const checked = filters.durations.includes(d.value);
            return (
              <div key={d.value} className="flex items-center gap-2.5">
                <Checkbox
                  id={`dur-${d.value}`}
                  checked={checked}
                  onCheckedChange={() =>
                    onChange({
                      ...filters,
                      durations: toggleItem(filters.durations, d.value),
                    })
                  }
                />
                <Label
                  htmlFor={`dur-${d.value}`}
                  className="cursor-pointer text-sm font-normal text-[#374151]"
                >
                  {d.label}
                </Label>
              </div>
            );
          })}
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1F2937]">Highlights</h3>
        <div className="space-y-2.5">
          {OTHER_OPTIONS.map((opt) => {
            const checked = filters.other.includes(opt.value);
            return (
              <div key={opt.value} className="flex items-center gap-2.5">
                <Checkbox
                  id={`other-${opt.value}`}
                  checked={checked}
                  onCheckedChange={() =>
                    onChange({
                      ...filters,
                      other: toggleItem(filters.other, opt.value),
                    })
                  }
                />
                <Label
                  htmlFor={`other-${opt.value}`}
                  className="cursor-pointer text-sm font-normal text-[#374151]"
                >
                  {opt.label}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
