"use client";

import React, { useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  Eye,
  EyeOff,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import type { AdminReview } from "@/types";

const ITEMS_PER_PAGE = 6;

export function AdminReviewsView() {
  const { reviews, toggleReviewVisibility, deleteReview } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [viewingReview, setViewingReview] = useState<AdminReview | null>(null);
  const [reviewToDelete, setReviewToDelete] = useState<AdminReview | null>(null);

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      const matchSearch =
        r.studentName.toLowerCase().includes(search.toLowerCase()) ||
        r.courseTitle.toLowerCase().includes(search.toLowerCase()) ||
        r.comment.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || r.status.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [reviews, search, statusFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Student Reviews Moderation</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review course testimonials, filter inappropriate remarks, and maintain feedback integrity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {filtered.length} Total Reviews
          </Badge>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col flex-wrap gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by student, course, comment..."
            className="h-9 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Status:</span>
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[135px] text-xs">
                <SelectValue placeholder="All Reviews" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Reviews</SelectItem>
                <SelectItem value="Published">Published</SelectItem>
                <SelectItem value="Hidden">Hidden (Flagged)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(search || statusFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setCurrentPage(1);
              }}
              className="h-9 text-xs text-[#6B7280]"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Reviews Table (SRS 16.14) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Course</th>
                  <th className="px-4 py-3.5">Rating</th>
                  <th className="px-4 py-3.5">Review Comment</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((rev) => (
                  <tr key={rev.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Student */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <AdminImage
                          src={rev.studentAvatar}
                          alt={rev.studentName}
                          width={32}
                          height={32}
                          fallbackType="avatar"
                          className="h-8 w-8 rounded-full border border-[#D5E1D7] object-cover"
                        />
                        <div>
                          <p className="font-semibold text-[#1F2937]">{rev.studentName}</p>
                          <p className="text-[11px] text-[#6B7280]">{rev.studentEmail}</p>
                        </div>
                      </div>
                    </td>

                    {/* Course Title */}
                    <td className="max-w-[180px] truncate px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                      {rev.courseTitle}
                    </td>

                    {/* Rating */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 font-semibold text-[#3B5941]">
                        <Star className="h-3.5 w-3.5 fill-[#6B8F71] text-[#6B8F71]" />
                        <span>{rev.rating}</span>
                      </div>
                    </td>

                    {/* Comment */}
                    <td className="max-w-[280px] truncate px-4 py-3.5 text-xs text-[#4B5563]">
                      {rev.comment}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {rev.date}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                          rev.status === "Published"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : "bg-[#FEF2F2] text-[#DC2626]"
                        }`}
                      >
                        {rev.status}
                      </span>
                    </td>

                    {/* Actions: View, Hide/Approve, Delete (SRS 16.14) */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingReview(rev)}
                          aria-label="View full review"
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleReviewVisibility(rev.id)}
                          aria-label={rev.status === "Published" ? "Hide review" : "Approve review"}
                          className={`h-8 w-8 p-0 ${
                            rev.status === "Published"
                              ? "text-[#6B7280] hover:text-[#DC2626]"
                              : "text-[#16A34A] hover:text-[#16A34A]"
                          }`}
                        >
                          {rev.status === "Published" ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setReviewToDelete(rev)}
                          aria-label="Delete review"
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No Reviews Found"
            description="No student reviews matched your search criteria."
            actionLabel="Reset Search"
            onAction={() => {
              setSearch("");
              setStatusFilter("all");
              setCurrentPage(1);
            }}
          />
        )}

        {totalPages > 1 && (
          <div className="border-t border-[#E5E7EB] p-4">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* View Review Modal */}
      <Dialog open={Boolean(viewingReview)} onOpenChange={() => setViewingReview(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Student Review Dossier</DialogTitle>
            <DialogDescription>
              Complete testimonial text, rating, and publication status.
            </DialogDescription>
          </DialogHeader>
          {viewingReview && (
            <div className="space-y-3 py-2 text-xs">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <div className="flex items-center gap-3">
                  <AdminImage
                    src={viewingReview.studentAvatar}
                    alt={viewingReview.studentName}
                    width={40}
                    height={40}
                    fallbackType="avatar"
                    className="h-10 w-10 rounded-full border border-[#D5E1D7] object-cover"
                  />
                  <div>
                    <p className="font-bold text-[#1F2937]">{viewingReview.studentName}</p>
                    <p className="text-[11px] text-[#6B7280]">{viewingReview.studentEmail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 font-bold text-[#3B5941]">
                  <Star className="h-4 w-4 fill-[#6B8F71] text-[#6B8F71]" />
                  <span>{viewingReview.rating} / 5</span>
                </div>
              </div>

              <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                <span className="text-[#6B7280]">Reviewed Course</span>
                <p className="font-semibold text-[#1F2937]">{viewingReview.courseTitle}</p>
                <p className="text-[10px] text-[#9CA3AF]">Submitted on {viewingReview.date}</p>
              </div>

              <div className="rounded-[8px] border border-[#E5E7EB] p-3 leading-relaxed text-[#374151]">
                {viewingReview.comment}
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="outline" onClick={() => setViewingReview(null)}>
              Close
            </Button>
            {viewingReview && (
              <Button
                variant={viewingReview.status === "Published" ? "outline" : "default"}
                onClick={() => {
                  toggleReviewVisibility(viewingReview.id);
                  setViewingReview(null);
                }}
              >
                {viewingReview.status === "Published" ? "Hide from Course Page" : "Approve & Publish"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog: Delete Review */}
      <ConfirmationDialog
        open={Boolean(reviewToDelete)}
        onOpenChange={(open) => !open && setReviewToDelete(null)}
        title="Delete Review Permanently?"
        description="Are you sure you want to remove this student review? It will be deleted from public rating calculations."
        confirmLabel="Delete Review"
        variant="destructive"
        onConfirm={() => {
          if (reviewToDelete) {
            deleteReview(reviewToDelete.id);
            setReviewToDelete(null);
          }
        }}
      />
    </div>
  );
}

