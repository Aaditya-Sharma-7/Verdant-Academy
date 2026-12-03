"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, DollarSign, Loader2, RefreshCw, Wallet } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { SearchBar } from "@/components/common/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  instructorService,
  type InstructorEarningsStats,
  type InstructorTransactionItem,
} from "@/lib/services/instructor.service";
import { formatINR } from "@/lib/currency";

export function InstructorEarningsView() {
  const [stats, setStats] = useState<InstructorEarningsStats>({
    totalEarnings: 0,
    availableBalance: 0,
    pendingBalance: 0,
    totalWithdrawn: 0,
  });
  const [transactions, setTransactions] = useState<InstructorTransactionItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEarnings = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await instructorService.getInstructorEarnings({
        search,
        status: statusFilter,
      });
      if (res.stats) {
        setStats(res.stats);
      }
      setTransactions(res.transactions || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load instructor earnings.";
      console.error("Failed to load earnings:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEarnings();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadEarnings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Earnings &amp; Transactions
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Track cleared earnings, pending holding balances, and course transactions.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadEarnings}
          disabled={isLoading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Earnings"
          value={formatINR(stats.totalEarnings)}
          subtitle="Lifetime course revenue"
          icon={<DollarSign className="h-5 w-5" />}
          href="/instructor/earnings"
        />
        <StatCard
          title="Available Balance"
          value={formatINR(stats.availableBalance)}
          subtitle="Ready for payout"
          icon={<Wallet className="h-5 w-5" />}
          href="/instructor/payouts"
        />
        <StatCard
          title="Pending Balance"
          value={formatINR(stats.pendingBalance)}
          subtitle="14-day clearance window"
          icon={<Clock className="h-5 w-5" />}
          href="/instructor/earnings"
        />
        <StatCard
          title="Total Withdrawn"
          value={formatINR(stats.totalWithdrawn)}
          subtitle="Completed payouts"
          icon={<CheckCircle2 className="h-5 w-5" />}
          href="/instructor/payouts"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 sm:max-w-sm">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by Transaction ID or course..."
            ariaLabel="Search transactions"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]" aria-label="Filter transaction status">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Cleared">Cleared</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white p-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B8F71]" />
          <p className="mt-3 text-sm text-[#6B7280]">Loading transaction records...</p>
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={loadEarnings} className="mt-3">
            Retry
          </Button>
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="h-6 w-6" />}
          title={search || statusFilter !== "all" ? "No matching transactions found" : "No earnings or transactions yet"}
          description={
            search || statusFilter !== "all"
              ? "Try resetting your search or transaction status filter."
              : "When students enroll in and purchase your paid courses, your revenue transactions will appear here."
          }
          actionLabel={search || statusFilter !== "all" ? "Reset Filters" : undefined}
          onAction={
            search || statusFilter !== "all"
              ? () => {
                  setSearch("");
                  setStatusFilter("all");
                }
              : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#E5E7EB] bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-5 py-3.5">Transaction ID</th>
                <th className="px-4 py-3.5">Course</th>
                <th className="px-4 py-3.5">Student</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {transactions.map((txn) => (
                <tr key={txn.id} className="hover:bg-[#F9FAF9]/70">
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-[#1F2937]">
                    {txn.id}
                  </td>
                  <td className="max-w-[240px] truncate px-4 py-4 font-medium text-[#1F2937]">
                    {txn.courseTitle}
                  </td>
                  <td className="px-4 py-4 text-xs text-[#6B7280]">
                    {txn.studentName}
                  </td>
                  <td className="px-4 py-4 font-semibold text-[#1F2937]">
                    {formatINR(txn.amount)}
                  </td>
                  <td className="px-4 py-4 text-xs text-[#6B7280]">{txn.date}</td>
                  <td className="px-5 py-4 text-right">
                    <Badge
                      variant={txn.status === "Cleared" ? "success" : "secondary"}
                    >
                      {txn.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
