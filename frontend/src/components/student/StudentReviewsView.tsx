"use client";

import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit2, MessageSquareText, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RatingStars } from "@/components/common/RatingStars";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStudent } from "@/providers/StudentProvider";
import { getEnrolledCourseObjects } from "@/lib/services/student.service";
import {
  studentReviewSchema,
  type StudentReviewFormValues,
} from "@/validations";
import { cn } from "@/lib/utils";
import type { StudentReviewEntry } from "@/types";

export function StudentReviewsView() {
  const { enrollments, reviews, addReview, editReview, deleteReview } =
    useStudent();

  const enrolled = getEnrolledCourseObjects(enrollments);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentReviewEntry | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<StudentReviewEntry | null>(
    null
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentReviewFormValues>({
    resolver: zodResolver(studentReviewSchema),
    defaultValues: {
      courseId: enrolled[0]?.course.id ?? "",
      rating: 5,
      comment: "",
    },
  });

  const openAddModal = () => {
    setEditing(null);
    reset({
      courseId: enrolled[0]?.course.id ?? "",
      rating: 5,
      comment: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (rev: StudentReviewEntry) => {
    setEditing(rev);
    reset({
      courseId: rev.courseId,
      rating: rev.rating,
      comment: rev.comment,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: StudentReviewFormValues) => {
    if (editing) {
      editReview(editing.id, values.rating, values.comment);
    } else {
      addReview(values.courseId, values.rating, values.comment);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            My Course Reviews ({reviews.length})
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Share feedback on demo-enrolled courses you have started or completed.
          </p>
        </div>

        {enrolled.length > 0 && (
          <Button type="button" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add Review
          </Button>
        )}
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-6 w-6" />}
          title="No reviews submitted yet"
          description="Leave a review on one of your enrolled courses to help fellow learners."
          actionLabel={enrolled.length > 0 ? "Write a Review" : undefined}
          onAction={enrolled.length > 0 ? openAddModal : undefined}
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-[12px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(31,41,55,0.04)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#1F2937]">
                    {rev.courseTitle}
                  </h2>
                  <div className="mt-1.5 flex items-center gap-3">
                    <RatingStars rating={rev.rating} showValue={false} size="sm" />
                    <span className="text-xs text-[#6B7280]">{rev.date}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    title="Edit review"
                    aria-label="Edit review"
                    onClick={() => openEditModal(rev)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0 text-[#DC2626] hover:bg-[#FEF2F2] hover:border-[#DC2626]/30 hover:text-[#DC2626]"
                    title="Delete review"
                    aria-label="Delete review"
                    onClick={() => setConfirmDelete(rev)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#374151]">
                {rev.comment}
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Review Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Course Review" : "Write a Course Review"}
            </DialogTitle>
            <DialogDescription>
              Only your demo-enrolled courses are eligible for review.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Enrolled Course</Label>
              <Controller
                name="courseId"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={Boolean(editing)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an enrolled course" />
                    </SelectTrigger>
                    <SelectContent>
                      {enrolled.map(({ course }) => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.courseId && (
                <p className="text-xs text-[#DC2626]">
                  {errors.courseId.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Rating</Label>
              <Controller
                name="rating"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => field.onChange(star)}
                        aria-label={`Rate ${star} stars`}
                        className="rounded-[6px] p-1 hover:bg-[#F9FAF9]"
                      >
                        <Star
                          className={cn(
                            "h-6 w-6",
                            star <= field.value
                              ? "fill-[#6B8F71] text-[#6B8F71]"
                              : "text-[#D1D5DB]"
                          )}
                        />
                      </button>
                    ))}
                  </div>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="review-comment">Your Review</Label>
              <Textarea
                id="review-comment"
                rows={4}
                placeholder="What stood out about the instructor, structure, or projects?"
                {...register("comment")}
              />
              {errors.comment && (
                <p className="text-xs text-[#DC2626]">
                  {errors.comment.message}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save Changes" : "Publish Review"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title="Delete this review?"
        description={`Are you sure you want to remove your review for "${confirmDelete?.courseTitle ?? ""}"?`}
        confirmLabel="Delete Review"
        variant="destructive"
        onConfirm={() => {
          if (confirmDelete) deleteReview(confirmDelete.id);
        }}
      />
    </div>
  );
}

