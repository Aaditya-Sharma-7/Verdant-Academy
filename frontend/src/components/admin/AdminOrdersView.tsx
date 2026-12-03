"use client";

import React, { useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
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
import type { AdminOrder } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminOrdersView() {
  const { orders } = useAdmin();

  const [search, setSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewingOrder, setViewingOrder] = useState<AdminOrder | null>(null);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchSearch =
        o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        o.studentName.toLowerCase().includes(search.toLowerCase()) ||
        o.studentEmail.toLowerCase().includes(search.toLowerCase()) ||
        o.items.some((item) => item.title.toLowerCase().includes(search.toLowerCase()));
      const matchPayment =
        paymentStatusFilter === "all" || o.paymentStatus.toLowerCase() === paymentStatusFilter.toLowerCase();
      const matchOrder =
        orderStatusFilter === "all" || o.orderStatus.toLowerCase() === orderStatusFilter.toLowerCase();
      return matchSearch && matchPayment && matchOrder;
    });
  }, [orders, search, paymentStatusFilter, orderStatusFilter]);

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
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Platform Orders</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Track student checkout purchases, monitor payment gateways, and review invoice details.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {filtered.length} Orders Recorded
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
            placeholder="Search order ID, student, course..."
            className="h-9 pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Payment Status Filter */}
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Payment:</span>
            <Select
              value={paymentStatusFilter}
              onValueChange={(val) => {
                setPaymentStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[130px] text-xs">
                <SelectValue placeholder="All Payments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payments</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Refunded">Refunded</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Order Status Filter */}
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Order:</span>
            <Select
              value={orderStatusFilter}
              onValueChange={(val) => {
                setOrderStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[130px] text-xs">
                <SelectValue placeholder="All Orders" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Orders</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Processing">Processing</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(search || paymentStatusFilter !== "all" || orderStatusFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setPaymentStatusFilter("all");
                setOrderStatusFilter("all");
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

      {/* Orders Table (SRS 16.10) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Course(s)</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Order Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((order) => (
                  <tr key={order.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Order ID */}
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#1F2937]">
                      {order.orderNumber}
                    </td>

                    {/* Student */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <AdminImage
                          src={order.studentAvatar}
                          alt={order.studentName}
                          width={28}
                          height={28}
                          fallbackType="avatar"
                          className="h-7 w-7 rounded-full border border-[#D5E1D7] object-cover"
                        />
                        <div>
                          <p className="font-semibold text-[#1F2937]">{order.studentName}</p>
                          <p className="text-[11px] text-[#6B7280]">{order.studentEmail}</p>
                        </div>
                      </div>
                    </td>

                    {/* Course Title(s) */}
                    <td className="max-w-[220px] truncate px-4 py-3.5 text-xs text-[#374151]">
                      {order.items.map((i) => i.title).join(", ")}
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5 font-bold text-[#1F2937]">
                      ₹{order.totalAmount}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {order.createdAt}
                    </td>

                    {/* Payment Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                          order.paymentStatus === "Completed"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : order.paymentStatus === "Refunded"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : "bg-[#FEFCE8] text-[#CA8A04]"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>

                    {/* Order Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                          order.orderStatus === "Completed"
                            ? "bg-[#EEF3EE] text-[#3B5941]"
                            : order.orderStatus === "Cancelled"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : "bg-[#F3F4F6] text-[#374151]"
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setViewingOrder(order)}
                        aria-label={`View order ${order.orderNumber}`}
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
            title="No Orders Found"
            description="No orders match your active search terms or status filters."
            actionLabel="Reset Search"
            onAction={() => {
              setSearch("");
              setPaymentStatusFilter("all");
              setOrderStatusFilter("all");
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

      {/* Order Details Modal (SRS 16.10) */}
      <Dialog open={Boolean(viewingOrder)} onOpenChange={() => setViewingOrder(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Order Receipt #{viewingOrder?.orderNumber}</DialogTitle>
            <DialogDescription>
              Detailed breakdown of items purchased, student billing, and fulfillment status.
            </DialogDescription>
          </DialogHeader>
          {viewingOrder && (
            <div className="space-y-4 py-2 text-xs">
              {/* Customer and Gateway Info */}
              <div className="grid grid-cols-2 gap-3 rounded-[8px] bg-[#F9FAF9] p-3">
                <div>
                  <span className="text-[#6B7280]">Customer Name</span>
                  <p className="font-semibold text-[#1F2937]">{viewingOrder.studentName}</p>
                  <p className="text-[11px] text-[#6B7280]">{viewingOrder.studentEmail}</p>
                </div>
                <div>
                  <span className="text-[#6B7280]">Payment Method</span>
                  <p className="font-semibold text-[#1F2937]">{viewingOrder.paymentMethod}</p>
                  <p className="text-[11px] text-[#6B7280]">{viewingOrder.createdAt}</p>
                </div>
              </div>

              {/* Items List */}
              <div>
                <h4 className="font-semibold text-[#374151]">Purchased Courses</h4>
                <div className="mt-2 divide-y divide-[#E5E7EB] rounded-[8px] border border-[#E5E7EB]">
                  {viewingOrder.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3">
                      <div className="flex items-center gap-3">
                        <AdminImage
                          src={item.thumbnail}
                          alt={item.title}
                          width={48}
                          height={32}
                          fallbackType="course"
                          className="h-8 w-12 rounded-[4px] border border-[#E5E7EB] object-cover"
                        />
                        <span className="max-w-[260px] truncate font-medium text-[#1F2937]">
                          {item.title}
                        </span>
                      </div>
                      <span className="font-semibold text-[#1F2937]">₹{item.price}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Invoice Summary */}
              <div className="rounded-[8px] bg-[#F9FAF9] p-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Subtotal</span>
                  <span>₹{viewingOrder.subtotal}</span>
                </div>
                {viewingOrder.discount > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <span>Discount Applied</span>
                    <span>-${viewingOrder.discount}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E5E7EB] pt-1.5 font-bold text-[#1F2937]">
                  <span>Total Amount Paid</span>
                  <span>₹{viewingOrder.totalAmount} INR</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingOrder(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

