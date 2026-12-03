"use client";

import React, { useMemo, useState } from "react";
import {
  Eye,
  Search,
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
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import type { AdminPaymentTransaction } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminPaymentsView() {
  const { payments } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewingPayment, setViewingPayment] = useState<AdminPaymentTransaction | null>(null);

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        p.transactionId.toLowerCase().includes(search.toLowerCase()) ||
        p.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.userName.toLowerCase().includes(search.toLowerCase()) ||
        p.userEmail.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || p.status.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [payments, search, statusFilter]);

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
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Payment Transactions</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review raw payment logs, gateway reference strings, and settlement status across channels.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {filtered.length} Transactions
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
            placeholder="Search transaction ID, user, order..."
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
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Success">Success</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Failed">Failed</SelectItem>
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

      {/* Payments Table (SRS 16.11) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Transaction ID</th>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Payment Method</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((tx) => (
                  <tr key={tx.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Transaction ID */}
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#1F2937]">
                      {tx.transactionId}
                    </td>

                    {/* User */}
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1F2937]">{tx.userName}</p>
                      <p className="text-xs text-[#6B7280]">{tx.userEmail}</p>
                    </td>

                    {/* Order ID */}
                    <td className="px-4 py-3.5 font-mono text-xs text-[#374151]">
                      {tx.orderNumber}
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5 font-bold text-[#1F2937]">
                      ₹{tx.amount}
                    </td>

                    {/* Payment Method */}
                    <td className="px-4 py-3.5 text-xs text-[#374151]">
                      {tx.paymentMethod}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {tx.date}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          tx.status === "Success"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : tx.status === "Failed"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : "bg-[#FEFCE8] text-[#CA8A04]"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setViewingPayment(tx)}
                        aria-label={`View transaction ${tx.transactionId}`}
                        className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No Payment Transactions"
            description="No transactions match your current query."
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

      {/* Transaction Details Modal */}
      <Dialog open={Boolean(viewingPayment)} onOpenChange={() => setViewingPayment(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Gateway Transaction #{viewingPayment?.transactionId}</DialogTitle>
            <DialogDescription>
              Raw processor event log and authorization payload.
            </DialogDescription>
          </DialogHeader>
          {viewingPayment && (
            <div className="space-y-3 py-2 text-xs">
              <div className="grid grid-cols-2 gap-2.5 rounded-[8px] bg-[#F9FAF9] p-3">
                <div>
                  <span className="text-[#6B7280]">Account Holder</span>
                  <p className="font-semibold text-[#1F2937]">{viewingPayment.userName}</p>
                  <p className="text-[11px] text-[#6B7280]">{viewingPayment.userEmail}</p>
                </div>
                <div>
                  <span className="text-[#6B7280]">Amount Captured</span>
                  <p className="text-sm font-bold text-[#1F2937]">₹{viewingPayment.amount} INR</p>
                </div>
              </div>

              <div className="space-y-2 rounded-[8px] border border-[#E5E7EB] p-3 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Order Reference:</span>
                  <span className="font-semibold text-[#1F2937]">{viewingPayment.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Gateway Provider:</span>
                  <span className="text-[#1F2937]">{viewingPayment.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Processor Token:</span>
                  <span className="truncate max-w-[200px] text-[#374151]">{viewingPayment.referenceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Timestamp:</span>
                  <span className="text-[#1F2937]">{viewingPayment.date}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingPayment(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

