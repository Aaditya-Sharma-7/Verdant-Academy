"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, MessageSquareReply, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/common/RatingStars";
import { SearchBar } from "@/components/common/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  instructorService,
  type InstructorReviewItem,
} from "@/lib/services/instructor.service";

export function InstructorReviewsView() {
  const [reviews, setReviews] = useState<InstructorReviewItem[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [replyFilter, setReplyFilter] = useState<"all" | "unreplied" | "replied">("all");
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReplying, setIsReplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await instructorService.getInstructorReviews({
        search,
        courseId: courseFilter,
        replyFilter,
      });
      setReviews(res.reviews || []);
      if (res.courses && res.courses.length > 0) {
        setCourses(res.courses);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load reviews.";
      console.error("Failed to load reviews:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [search, courseFilter, replyFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReviews();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadReviews]);

  const handleSubmitReply = async (e: React.FormEvent, reviewId: string) => {
    e.preventDefault();
    const text = draftReplies[reviewId] ?? "";
    if (!text.trim()) return;

    try {
      setIsReplying(true);
      const updated = await instructorService.replyToReview(reviewId, text);
      toast.success("Reply submitted successfully.");
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, reply: updated.reply, repliedAt: updated.repliedAt }
            : r
        )
      );
      setDraftReplies((p) => ({ ...p, [reviewId]: "" }));
      setOpenReplyId(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit reply.";
      console.error("Failed to post reply:", err);
      toast.error(msg);
    } finally {
      setIsReplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Student Reviews ({reviews.length})
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Read learner feedback and respond directly to student reviews.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadReviews}
          disabled={isLoading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex-1 lg:max-w-sm">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search reviews by student or course..."
            ariaLabel="Search instructor reviews"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select value={courseFilter} onValueChange={setCourseFilter}>
            <SelectTrigger className="w-[210px]" aria-label="Filter by course">
              <SelectValue placeholder="All Courses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Courses</SelectItem>
              {courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={replyFilter}
            onValueChange={(v) =>
              setReplyFilter(v as "all" | "unreplied" | "replied")
            }
          >
            <SelectTrigger className="w-[155px]" aria-label="Filter reply status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Reviews</SelectItem>
              <SelectItem value="unreplied">Needs Reply</SelectItem>
              <SelectItem value="replied">Replied</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white p-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B8F71]" />
          <p className="mt-3 text-sm text-[#6B7280]">Loading student reviews...</p>
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={loadReviews} className="mt-3">
            Retry
          </Button>
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          title={search || courseFilter !== "all" || replyFilter !== "all" ? "No reviews match your filters" : "No student reviews yet"}
          description={
            search || courseFilter !== "all" || replyFilter !== "all"
              ? "Clear your search or switch course/reply filters."
              : "When enrolled learners review your courses, their ratings and testimonials will appear here."
          }
          actionLabel={search || courseFilter !== "all" || replyFilter !== "all" ? "Reset Filters" : undefined}
          onAction={
            search || courseFilter !== "all" || replyFilter !== "all"
              ? () => {
                  setSearch("");
                  setCourseFilter("all");
                  setReplyFilter("all");
                }
              : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Image
                    src={rev.studentAvatar || "/students/student-1.svg"}
                    alt={rev.studentName}
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-full border border-[#E5E7EB] object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {rev.studentName}
                    </p>
                    <p className="text-xs font-medium text-[#6B8F71]">
                      {rev.courseTitle}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <RatingStars rating={rev.rating} showValue={false} size="sm" />
                  <p className="mt-0.5 text-xs text-[#6B7280]">{rev.date}</p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#374151]">
                {rev.comment}
              </p>

              {rev.reply ? (
                <div className="rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE] p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <Badge>Your Reply</Badge>
                    <span className="text-xs text-[#6B7280]">
                      {rev.repliedAt}
                    </span>
                  </div>
                  <p className="mt-2 text-[#1F2937]">{rev.reply}</p>
                </div>
              ) : openReplyId === rev.id ? (
                <form
                  onSubmit={(e) => handleSubmitReply(e, rev.id)}
                  className="space-y-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4"
                >
                  <Textarea
                    rows={3}
                    value={draftReplies[rev.id] ?? ""}
                    onChange={(e) =>
                      setDraftReplies((p) => ({
                        ...p,
                        [rev.id]: e.target.value,
                      }))
                    }
                    placeholder={`Write a helpful reply to ${rev.studentName}...`}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isReplying}
                      onClick={() => setOpenReplyId(null)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={isReplying}>
                      <Send className="h-3.5 w-3.5" />
                      {isReplying ? "Posting..." : "Post Reply"}
                    </Button>
                  </div>
                </form>
              ) : (
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOpenReplyId(rev.id)}
                  >
                    <MessageSquareReply className="h-3.5 w-3.5" />
                    Reply to Review
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
