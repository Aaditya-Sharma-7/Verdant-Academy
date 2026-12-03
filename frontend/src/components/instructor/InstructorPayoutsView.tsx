"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, Loader2, RefreshCw, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  instructorService,
  type InstructorPayoutItem,
} from "@/lib/services/instructor.service";
import {
  payoutRequestSchema,
  type PayoutRequestFormValues,
} from "@/validations";
import { formatINR } from "@/lib/currency";

export function InstructorPayoutsView() {
  const [availableBalance, setAvailableBalance] = useState(0);
  const [payouts, setPayouts] = useState<InstructorPayoutItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPayouts = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await instructorService.getInstructorPayouts();
      setAvailableBalance(res.availableBalance || 0);
      setPayouts(res.payouts || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load payout history.";
      console.error("Failed to load payouts:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    instructorService
      .getInstructorPayouts()
      .then((res) => {
        if (!active) return;
        setAvailableBalance(res.availableBalance || 0);
        setPayouts(res.payouts || []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load payout history.";
        console.error("Failed to load payouts:", err);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PayoutRequestFormValues>({
    resolver: zodResolver(payoutRequestSchema),
    defaultValues: {
      amount: Math.min(500, Math.max(25, availableBalance)),
      method: "Direct Bank Transfer",
    },
  });

  const onSubmit = async (values: PayoutRequestFormValues) => {
    try {
      setIsSubmitting(true);
      const newPayout = await instructorService.requestPayout(
        values.amount,
        values.method
      );
      toast.success(
        `Payout request of ${formatINR(newPayout.amount)} submitted successfully.`
      );
      setModalOpen(false);
      reset();
      await loadPayouts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit payout request.";
      console.error("Payout request failed:", err);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Payouts
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review payout requests and historical withdrawal records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadPayouts}
            disabled={isLoading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            type="button"
            disabled={availableBalance < 25}
            onClick={() => {
              reset({
                amount: Math.min(500, availableBalance),
                method: "Direct Bank Transfer",
              });
              setModalOpen(true);
            }}
          >
            <ArrowUpRight className="h-4 w-4" />
            Request Payout
          </Button>
        </div>
      </div>

      {/* Balance Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-[#6B8F71] text-white">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#3B5941]">
              Available Balance for Payout
            </p>
            <p className="text-3xl font-bold text-[#1F2937]">
              {formatINR(availableBalance)}
            </p>
          </div>
        </div>
        <p className="text-xs text-[#374151]">
          Destination method: <strong>Direct Bank Transfer</strong>
        </p>
      </div>

      {isLoading ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white p-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B8F71]" />
          <p className="mt-3 text-sm text-[#6B7280]">Loading payout history...</p>
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={loadPayouts} className="mt-3">
            Retry
          </Button>
        </div>
      ) : payouts.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-6 w-6" />}
          title="No payout history yet"
          description="When your course earnings clear and you submit a withdrawal request, your payouts will be logged here."
        />
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#E5E7EB] bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-5 py-3.5">Payout ID</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Request Date</th>
                <th className="px-4 py-3.5">Method</th>
                <th className="px-5 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {payouts.map((p) => (
                <tr key={p.id} className="hover:bg-[#F9FAF9]/70">
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-[#1F2937]">
                    {p.id}
                  </td>
                  <td className="px-4 py-4 font-bold text-[#1F2937]">
                    {formatINR(p.amount)}
                  </td>
                  <td className="px-4 py-4 text-xs text-[#6B7280]">
                    {p.requestDate}
                  </td>
                  <td className="px-4 py-4 text-xs text-[#374151]">{p.method}</td>
                  <td className="px-5 py-4 text-right">
                    <Badge
                      variant={p.status === "Paid" ? "success" : p.status === "Approved" ? "secondary" : "default"}
                    >
                      {p.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Request Payout Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request Payout</DialogTitle>
            <DialogDescription>
              Available balance: {formatINR(availableBalance)}. Minimum withdrawal is ₹25.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pay-amount">Amount (INR ₹)</Label>
              <Input
                id="pay-amount"
                type="number"
                min={25}
                max={availableBalance}
                {...register("amount", { valueAsNumber: true })}
              />
              {errors.amount && (
                <p className="text-xs text-[#DC2626]">
                  {errors.amount.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pay-method">Payout Destination / Method</Label>
              <Input id="pay-method" {...register("method")} />
              {errors.method && (
                <p className="text-xs text-[#DC2626]">
                  {errors.method.message}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Payout Request"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
