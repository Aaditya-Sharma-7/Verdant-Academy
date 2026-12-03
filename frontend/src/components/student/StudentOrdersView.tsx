"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Receipt } from "lucide-react";
import { SearchBar } from "@/components/common/SearchBar";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { useCurrency } from "@/providers/CurrencyProvider";
import type { Order } from "@/types";

const PAGE_SIZE = 4;

export function StudentOrdersView() {
  const { orders } = useStudent();
  const { formatPrice } = useCurrency();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.orderStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        order.id,
        order.paymentMethod,
        ...order.items.map((i) => i.courseTitle),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
          Order History
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Review your course purchases, applied coupons, and payment receipts.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 sm:max-w-sm">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by Order ID or course name..."
            ariaLabel="Search orders"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[180px]" aria-label="Filter order status">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
            <SelectItem value="Processing">Processing</SelectItem>
            <SelectItem value="Refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {paginated.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No orders found"
          description="No orders match your current filters, or you have not completed a course purchase yet."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch("");
            setStatusFilter("all");
            setPage(1);
          }}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-[12px] border border-[#E5E7EB] bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                <tr>
                  <th className="px-5 py-3.5">Order ID</th>
                  <th className="px-5 py-3.5">Course</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Payment Status</th>
                  <th className="px-5 py-3.5">Order Status</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F9FAF9]/70">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-[#1F2937]">
                      {order.id}
                    </td>
                    <td className="px-5 py-4">
                      <p className="max-w-[240px] truncate font-medium text-[#1F2937]">
                        {order.items[0]?.courseTitle}
                      </p>
                      {order.items.length > 1 && (
                        <p className="text-xs text-[#6B7280]">
                          +{order.items.length - 1} more course
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#6B7280]">
                      {order.date}
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#1F2937]">
                      {formatPrice(order.amount)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        variant={
                          order.paymentStatus === "Paid"
                            ? "success"
                            : order.paymentStatus === "Refunded"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {order.paymentStatus}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        variant={
                          order.orderStatus === "Completed"
                            ? "default"
                            : order.orderStatus === "Refunded"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {order.orderStatus}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 inline-flex items-center justify-center"
                        title="View order details"
                        aria-label={`View order ${order.id}`}
                        onClick={() => setSelectedOrder(order)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Order Details Modal */}
      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle>Order {selectedOrder.id}</DialogTitle>
                <DialogDescription>
                  Placed on {selectedOrder.date} · {selectedOrder.paymentMethod}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="divide-y divide-[#E5E7EB] rounded-[10px] border border-[#E5E7EB]">
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.courseId}
                      className="flex items-center justify-between gap-3 p-3 text-sm"
                    >
                      <Link
                        href={`/courses/${item.courseSlug}`}
                        className="font-medium text-[#1F2937] hover:text-[#6B8F71]"
                      >
                        {item.courseTitle}
                      </Link>
                      <span className="font-semibold text-[#1F2937]">
                        {formatPrice(item.price)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 text-sm">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Subtotal</span>
                    <span>{formatPrice(selectedOrder.subtotal)}</span>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>
                        Coupon ({selectedOrder.couponCode ?? "Applied"})
                      </span>
                      <span>-{formatPrice(selectedOrder.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E5E7EB] pt-2 font-bold text-[#1F2937]">
                    <span>Total Paid</span>
                    <span>{formatPrice(selectedOrder.amount)}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

