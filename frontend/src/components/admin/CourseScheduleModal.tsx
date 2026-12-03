"use client";

import React, { useState } from "react";
import { Calendar, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { addOneYearDateString, toDateInputValue } from "@/lib/utils";

interface CourseScheduleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseTitle: string;
  mode: "approve" | "edit";
  initialStartDate?: string;
  initialExpiresAt?: string;
  onConfirm: (dates: { startDate: string; expiresAt: string }) => Promise<void> | void;
}

function CourseScheduleForm({
  courseTitle,
  mode,
  initialStartDate,
  initialExpiresAt,
  onClose,
  onConfirm,
}: {
  courseTitle: string;
  mode: "approve" | "edit";
  initialStartDate?: string;
  initialExpiresAt?: string;
  onClose: () => void;
  onConfirm: (dates: { startDate: string; expiresAt: string }) => Promise<void> | void;
}) {
  const defaultStart = toDateInputValue(initialStartDate);
  const defaultExpiry = initialExpiresAt
    ? toDateInputValue(initialExpiresAt)
    : addOneYearDateString(defaultStart);

  const [startDate, setStartDate] = useState(defaultStart);
  const [expiresAt, setExpiresAt] = useState(defaultExpiry);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!startDate || !expiresAt) {
      setError("Both starting date and expiry date are required.");
      return;
    }

    const startObj = new Date(`${startDate}T00:00:00.000Z`);
    const expiryObj = new Date(`${expiresAt}T23:59:59.999Z`);

    if (expiryObj <= startObj) {
      setError("Expiry date must be after the starting date.");
      return;
    }

    if (mode === "approve" && expiryObj <= new Date()) {
      setError("Expiry date must be in the future when approving a course.");
      return;
    }

    try {
      setSubmitting(true);
      await onConfirm({ startDate, expiresAt });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save schedule.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-2">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="course-start-date">Starting Date</Label>
          <Input
            id="course-start-date"
            type="date"
            value={startDate}
            onChange={(e) => {
              const val = e.target.value;
              setStartDate(val);
              if (mode === "approve" && val) {
                setExpiresAt(addOneYearDateString(val));
              }
            }}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="course-expiry-date">Expiry Date</Label>
          <Input
            id="course-expiry-date"
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            required
          />
        </div>
      </div>

      <p className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-2 text-xs text-[#6B7280]">
        Students and instructors will see both dates for &ldquo;{courseTitle}&rdquo;. Once the expiry date passes, the course is automatically removed from the public catalog.
      </p>

      {error && (
        <p className="text-xs font-medium text-[#DC2626]">{error}</p>
      )}

      <DialogFooter className="gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
          {mode === "approve" ? "Approve & Publish" : "Save Dates"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CourseScheduleModal({
  open,
  onOpenChange,
  courseTitle,
  mode,
  initialStartDate,
  initialExpiresAt,
  onConfirm,
}: CourseScheduleModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#6B8F71]" />
            {mode === "approve" ? "Approve & Set Course Dates" : "Edit Course Validity Dates"}
          </DialogTitle>
          <DialogDescription>
            {mode === "approve"
              ? `Set the starting and expiry dates for "${courseTitle}" before publishing it to the catalog.`
              : `Update starting and expiry dates for "${courseTitle}".`}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <CourseScheduleForm
            key={`${courseTitle}-${mode}-${initialStartDate ?? ""}-${initialExpiresAt ?? ""}`}
            courseTitle={courseTitle}
            mode={mode}
            initialStartDate={initialStartDate}
            initialExpiresAt={initialExpiresAt}
            onClose={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
