"use client";

import { useMemo, useState } from "react";
import { InstructorCard } from "@/components/landing/instructors/InstructorCard";
import { SearchBar } from "@/components/common/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Instructor } from "@/types";

interface InstructorsDirectoryClientProps {
  instructors: Instructor[];
}

export function InstructorsDirectoryClient({
  instructors,
}: InstructorsDirectoryClientProps) {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [sortBy, setSortBy] = useState<"students" | "rating" | "courses">(
    "students"
  );

  const specialties = useMemo(
    () => Array.from(new Set(instructors.map((i) => i.specialty))),
    [instructors]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = instructors.filter((inst) => {
      if (specialty !== "all" && inst.specialty !== specialty) return false;
      if (!q) return true;
      const haystack = [
        inst.name,
        inst.title,
        inst.shortBio,
        inst.specialty,
        ...inst.skills,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "courses") return b.coursesCount - a.coursesCount;
      return b.studentsCount - a.studentsCount;
    });
  }, [instructors, query, specialty, sortBy]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 sm:max-w-md">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search instructors by name, role, or skill..."
            ariaLabel="Search instructors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select value={specialty} onValueChange={setSpecialty}>
            <SelectTrigger className="w-[185px]" aria-label="Filter by specialty">
              <SelectValue placeholder="All Specialties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Specialties</SelectItem>
              {specialties.map((sp) => (
                <SelectItem key={sp} value={sp}>
                  {sp}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(v) =>
              setSortBy(v as "students" | "rating" | "courses")
            }
          >
            <SelectTrigger className="w-[175px]" aria-label="Sort instructors">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="students">Most Students</SelectItem>
              <SelectItem value="rating">Highest Rated</SelectItem>
              <SelectItem value="courses">Most Courses</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No instructors match your search"
          description="Try clearing your specialty filter or searching with another skill keyword."
          actionLabel="Reset Search & Filters"
          onAction={() => {
            setQuery("");
            setSpecialty("all");
            setSortBy("students");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((instructor) => (
            <InstructorCard key={instructor.id} instructor={instructor} />
          ))}
        </div>
      )}
    </div>
  );
}

