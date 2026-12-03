"use client";

import React, { useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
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
import type { AdminPayoutRequest } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminPayoutsView() {
  const { payouts, approvePayout, rejectPayout, markPayoutPaid } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [payoutToApprove, setPayoutToApprove] = useState<AdminPayoutRequest | null>(null);
  const [payoutToPay, setPayoutToPay] = useState<AdminPayoutRequest | null>(null);
  const [payoutToReject, setPayoutToReject] = useState<AdminPayoutRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [viewingPayout, setViewingPayout] = useState<AdminPayoutRequest | null>(null);

  const filtered = useMemo(() => {
    return payouts.filter((p) => {
      const matchSearch =
        p.payoutNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.instructorName.toLowerCase().includes(search.toLowerCase()) ||
        p.instructorEmail.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || p.status.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [payouts, search, statusFilter]);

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
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Instructor Payouts</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Audit instructor balance withdrawals, verify bank/wire destinations, and execute disbursements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-[#FEFCE8] text-[#CA8A04] text-xs">
            {payouts.filter((p) => p.status === "Pending").length} Pending Payouts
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
            placeholder="Search payout ID, instructor..."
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
                <SelectValue placeholder="All Payouts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payouts</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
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

      {/* Payouts Table (SRS 16.16) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Payout ID</th>
                  <th className="px-4 py-3.5">Instructor</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Request Date</th>
                  <th className="px-4 py-3.5">Payment Method</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Payout ID */}
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#1F2937]">
                      {p.payoutNumber}
                    </td>

                    {/* Instructor */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <AdminImage
                          src={p.instructorAvatar}
                          alt={p.instructorName}
                          width={32}
                          height={32}
                          fallbackType="avatar"
                          className="h-8 w-8 rounded-full border border-[#D5E1D7] object-cover"
                        />
                        <div>
                          <p className="font-semibold text-[#1F2937]">{p.instructorName}</p>
                          <p className="text-xs text-[#6B7280]">{p.instructorEmail}</p>
                        </div>
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5 font-bold text-[#1F2937]">
                      ₹{p.amount.toLocaleString("en-IN")}
                    </td>

                    {/* Request Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {p.requestDate}
                    </td>

                    {/* Payment Method */}
                    <td className="px-4 py-3.5 text-xs text-[#374151]">
                      {p.paymentMethod}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.status === "Paid"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : p.status === "Approved"
                            ? "bg-[#EEF3EE] text-[#3B5941]"
                            : p.status === "Rejected"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : "bg-[#FEFCE8] text-[#CA8A04]"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>

                    {/* Actions: Approve, Reject, Mark as Paid (SRS 16.16) */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingPayout(p)}
                          aria-label={`View payout ${p.payoutNumber}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        {p.status === "Pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setPayoutToApprove(p)}
                              aria-label={`Approve payout ${p.payoutNumber}`}
                              className="h-8 w-8 p-0 text-[#16A34A] hover:bg-[#EEF3EE]"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setPayoutToReject(p);
                                setRejectReason("");
                              }}
                              aria-label={`Reject payout ${p.payoutNumber}`}
                              className="h-8 w-8 p-0 text-[#DC2626] hover:bg-[#FEF2F2]"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}

                        {p.status === "Approved" && (
                          <Button
                            size="sm"
                            onClick={() => setPayoutToPay(p)}
                            className="h-8 text-xs font-semibold"
                          >
                            Mark as Paid
                          </Button>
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
            title="No Payout Requests"
            description="No instructor payout requests match your current filters."
            actionLabel="Reset Filters"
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

      {/* View Details Modal */}
      <Dialog open={Boolean(viewingPayout)} onOpenChange={() => setViewingPayout(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Payout Request #{viewingPayout?.payoutNumber}</DialogTitle>
            <DialogDescription>
              Instructor banking coordinates and transfer audit history.
            </DialogDescription>
          </DialogHeader>
          {viewingPayout && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                <span className="text-[#6B7280]">Instructor Account</span>
                <p className="mt-1 font-bold text-[#1F2937]">{viewingPayout.instructorName}</p>
                <p className="text-[#6B7280]">{viewingPayout.instructorEmail}</p>
              </div>

              <div className="space-y-2 rounded-[8px] border border-[#E5E7EB] p-3 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Requested Amount:</span>
                  <span className="font-bold text-[#1F2937]">₹{viewingPayout.amount} INR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Disbursement Channel:</span>
                  <span className="text-[#1F2937]">{viewingPayout.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Account / Routing:</span>
                  <span className="text-[#374151]">{viewingPayout.accountDetails}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Request Date:</span>
                  <span className="text-[#1F2937]">{viewingPayout.requestDate}</span>
                </div>
                {viewingPayout.processedDate && (
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Settled Date:</span>
                    <span className="text-[#16A34A]">{viewingPayout.processedDate}</span>
                  </div>
                )}
              </div>

              {viewingPayout.note && (
                <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-[#DC2626]">
                  <span className="font-semibold">Rejection Note:</span>
                  <p className="mt-0.5">{viewingPayout.note}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingPayout(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog: Approve Payout */}
      <ConfirmationDialog
        open={Boolean(payoutToApprove)}
        onOpenChange={(open) => !open && setPayoutToApprove(null)}
        title={`Approve Payout of ₹${payoutToApprove?.amount}?`}
        description={`Approving will queue ₹${payoutToApprove?.amount} INR for bank transmission to ${payoutToApprove?.instructorName}.`}
        confirmLabel="Approve Payout"
        variant="default"
        onConfirm={() => {
          if (payoutToApprove) {
            approvePayout(payoutToApprove.id);
            setPayoutToApprove(null);
          }
        }}
      />

      {/* Confirmation Dialog: Mark as Paid */}
      <ConfirmationDialog
        open={Boolean(payoutToPay)}
        onOpenChange={(open) => !open && setPayoutToPay(null)}
        title={`Confirm Funds Transferred for ${payoutToPay?.payoutNumber}?`}
        description={`This confirms that the bank or wire transfer of ₹${payoutToPay?.amount} INR has been sent to ${payoutToPay?.instructorName}.`}
        confirmLabel="Confirm Transfer Sent"
        variant="default"
        onConfirm={() => {
          if (payoutToPay) {
            markPayoutPaid(payoutToPay.id);
            setPayoutToPay(null);
          }
        }}
      />

      {/* Dialog: Reject Payout */}
      <Dialog open={Boolean(payoutToReject)} onOpenChange={() => setPayoutToReject(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Payout Request</DialogTitle>
            <DialogDescription>
              Specify the reason for withholding or declining this payout to {payoutToReject?.instructorName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-[#374151]">Rejection Reason Note</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Account name does not match verified tax profile."
              rows={3}
              className="w-full rounded-[8px] border border-[#E5E7EB] p-2.5 text-xs text-[#1F2937] focus:outline-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayoutToReject(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (payoutToReject) {
                  rejectPayout(payoutToReject.id, rejectReason);
                  setPayoutToReject(null);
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

