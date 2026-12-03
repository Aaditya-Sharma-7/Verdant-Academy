"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Search,
  X,
  XCircle,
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
import type { AdminRefundRequest } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminRefundsView() {
  const { refunds, approveRefund, rejectRefund } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [viewingRefund, setViewingRefund] = useState<AdminRefundRequest | null>(null);
  const [refundToApprove, setRefundToApprove] = useState<AdminRefundRequest | null>(null);
  const [refundToReject, setRefundToReject] = useState<AdminRefundRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const filtered = useMemo(() => {
    return refunds.filter((r) => {
      const matchSearch =
        r.refundNumber.toLowerCase().includes(search.toLowerCase()) ||
        r.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        r.studentName.toLowerCase().includes(search.toLowerCase()) ||
        r.courseTitle.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || r.status.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [refunds, search, statusFilter]);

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
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Refund Requests</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review student refund claims, verify policy compliance, and disburse reimbursements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-[#FEFCE8] text-[#CA8A04] text-xs">
            {refunds.filter((r) => r.status === "Pending").length} Pending Requests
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
            placeholder="Search refund ID, student, course..."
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
              <SelectTrigger className="h-9 min-w-[130px] text-xs">
                <SelectValue placeholder="All Requests" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Requests</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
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

      {/* Refunds Table (SRS 16.12) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Refund ID</th>
                  <th className="px-4 py-3.5">Order Ref</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Course</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Request Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((ref) => (
                  <tr key={ref.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Refund ID */}
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#1F2937]">
                      {ref.refundNumber}
                    </td>

                    {/* Order Number */}
                    <td className="px-4 py-3.5 font-mono text-xs text-[#6B7280]">
                      {ref.orderNumber}
                    </td>

                    {/* Student */}
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1F2937]">{ref.studentName}</p>
                      <p className="text-xs text-[#6B7280]">{ref.studentEmail}</p>
                    </td>

                    {/* Course */}
                    <td className="max-w-[200px] truncate px-4 py-3.5 text-xs text-[#374151]">
                      {ref.courseTitle}
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5 font-bold text-[#1F2937]">
                      ₹{ref.amount}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {ref.date}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ref.status === "Approved"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : ref.status === "Rejected"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : "bg-[#FEFCE8] text-[#CA8A04]"
                        }`}
                      >
                        {ref.status}
                      </span>
                    </td>

                    {/* Actions: View, Approve, Reject (SRS 16.12) */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingRefund(ref)}
                          aria-label={`View refund ${ref.refundNumber}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        {ref.status === "Pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRefundToApprove(ref)}
                              aria-label={`Approve refund ${ref.refundNumber}`}
                              className="h-8 w-8 p-0 text-[#16A34A] hover:bg-[#EEF3EE]"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setRefundToReject(ref);
                                setRejectReason("");
                              }}
                              aria-label={`Reject refund ${ref.refundNumber}`}
                              className="h-8 w-8 p-0 text-[#DC2626] hover:bg-[#FEF2F2]"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No Refund Requests"
            description="No requests match your current filters."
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

      {/* View Request Modal */}
      <Dialog open={Boolean(viewingRefund)} onOpenChange={() => setViewingRefund(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Refund Request #{viewingRefund?.refundNumber}</DialogTitle>
            <DialogDescription>
              Buyer stated reason and administrative resolution note.
            </DialogDescription>
          </DialogHeader>
          {viewingRefund && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                <span className="text-[#6B7280]">Customer & Course</span>
                <p className="mt-1 font-bold text-[#1F2937]">{viewingRefund.studentName} ({viewingRefund.studentEmail})</p>
                <p className="text-[#4B5563]">{viewingRefund.courseTitle}</p>
                <p className="mt-1 font-mono text-[11px] text-[#6B7280]">Order ID: {viewingRefund.orderNumber} · Amount: ₹{viewingRefund.amount} INR</p>
              </div>

              <div className="rounded-[8px] border border-[#E5E7EB] p-3">
                <span className="font-semibold text-[#374151]">Student Stated Reason</span>
                <p className="mt-1 leading-relaxed text-[#4B5563]">{viewingRefund.reason}</p>
              </div>

              {viewingRefund.adminNote && (
                <div className="rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] p-3">
                  <span className="font-semibold text-[#3B5941]">Administrative Decision Note</span>
                  <p className="mt-0.5 text-[#374151]">{viewingRefund.adminNote}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="outline" onClick={() => setViewingRefund(null)}>
              Close
            </Button>
            {viewingRefund?.status === "Pending" && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="text-[#DC2626] hover:bg-[#FEF2F2]"
                  onClick={() => {
                    setRefundToReject(viewingRefund);
                    setViewingRefund(null);
                  }}
                >
                  Reject
                </Button>
                <Button
                  onClick={() => {
                    setRefundToApprove(viewingRefund);
                    setViewingRefund(null);
                  }}
                >
                  Approve Refund
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog: Approve Refund */}
      <ConfirmationDialog
        open={Boolean(refundToApprove)}
        onOpenChange={(open) => !open && setRefundToApprove(null)}
        title={`Approve Refund ${refundToApprove?.refundNumber}?`}
        description={`Approving this will credit ₹${refundToApprove?.amount} INR back to ${refundToApprove?.studentName} and mark the order as Refunded.`}
        confirmLabel="Approve & Credit"
        variant="default"
        onConfirm={() => {
          if (refundToApprove) {
            approveRefund(refundToApprove.id);
            setRefundToApprove(null);
          }
        }}
      />

      {/* Dialog: Reject Refund */}
      <Dialog open={Boolean(refundToReject)} onOpenChange={() => setRefundToReject(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Refund Request</DialogTitle>
            <DialogDescription>
              Explain to {refundToReject?.studentName} why this request is ineligible under platform refund policy.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-[#374151]">Rejection Reason Note</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Request was submitted beyond the 30-day refund guarantee window."
              rows={3}
              className="w-full rounded-[8px] border border-[#E5E7EB] p-2.5 text-xs text-[#1F2937] focus:outline-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundToReject(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (refundToReject) {
                  rejectRefund(refundToReject.id, rejectReason);
                  setRefundToReject(null);
                }
              }}
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

