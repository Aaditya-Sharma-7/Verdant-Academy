"use client";

import React, { useMemo, useState } from "react";
import {
  Copy,
  Edit2,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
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
import { useAdmin } from "@/providers/AdminProvider";
import type { AdminCoupon, CouponDiscountType, CouponStatus } from "@/types";

export function AdminCouponsView() {
  const { coupons, createCoupon, updateCoupon, deleteCoupon, toggleCouponStatus } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<AdminCoupon | null>(null);
  const [couponToDelete, setCouponToDelete] = useState<AdminCoupon | null>(null);

  // Form state
  const [formCode, setFormCode] = useState("");
  const [formType, setFormType] = useState<CouponDiscountType>("Percentage");
  const [formValue, setFormValue] = useState(20);
  const [formMinPurchase, setFormMinPurchase] = useState(50);
  const [formExpiry, setFormExpiry] = useState("2026-12-31");
  const [formLimit, setFormLimit] = useState(500);
  const [formStatus, setFormStatus] = useState<CouponStatus>("Active");

  const filtered = useMemo(() => {
    return coupons.filter((c) => {
      const matchSearch = c.code.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || c.status.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [coupons, search, statusFilter]);

  const handleOpenCreate = () => {
    setFormCode("");
    setFormType("Percentage");
    setFormValue(20);
    setFormMinPurchase(50);
    setFormExpiry("2026-12-31");
    setFormLimit(500);
    setFormStatus("Active");
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (c: AdminCoupon) => {
    setEditingCoupon(c);
    setFormCode(c.code);
    setFormType(c.discountType);
    setFormValue(c.discountValue);
    setFormMinPurchase(c.minPurchase);
    setFormExpiry(c.expiryDate);
    setFormLimit(c.usageLimit);
    setFormStatus(c.status);
  };

  const handleSaveCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode.trim()) return;
    createCoupon({
      code: formCode.trim().toUpperCase(),
      discountType: formType,
      discountValue: Number(formValue),
      minPurchase: Number(formMinPurchase),
      expiryDate: formExpiry,
      usageLimit: Number(formLimit),
      status: formStatus,
    });
    setCreateModalOpen(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon) return;
    updateCoupon(editingCoupon.id, {
      code: formCode.trim().toUpperCase(),
      discountType: formType,
      discountValue: Number(formValue),
      minPurchase: Number(formMinPurchase),
      expiryDate: formExpiry,
      usageLimit: Number(formLimit),
      status: formStatus,
    });
    setEditingCoupon(null);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Coupon code ${code} copied to clipboard!`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Discount Coupons</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Generate checkout promo codes, configure percentage or fixed reductions, and track redemption quotas.
          </p>
        </div>
        <Button onClick={handleOpenCreate} size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Create Coupon
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col flex-wrap gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search coupon code..."
            className="h-9 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Status:</span>
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val)}
            >
              <SelectTrigger className="h-9 min-w-[130px] text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Expired">Expired</SelectItem>
                <SelectItem value="Disabled">Disabled</SelectItem>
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
              }}
              className="h-9 text-xs text-[#6B7280]"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Coupons Grid (SRS 16.13) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((coupon) => (
          <div
            key={coupon.id}
            className="flex flex-col justify-between rounded-[12px] border border-[#E5E7EB] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-bold tracking-wider text-[#1F2937]">
                    {coupon.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode(coupon.code)}
                    aria-label={`Copy coupon code ${coupon.code}`}
                    className="text-[#6B7280] hover:text-[#1F2937]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Badge
                  onClick={() => toggleCouponStatus(coupon.id)}
                  className={`cursor-pointer text-[10px] ${
                    coupon.status === "Active"
                      ? "bg-[#EEF3EE] text-[#16A34A]"
                      : coupon.status === "Expired"
                      ? "bg-[#FEFCE8] text-[#CA8A04]"
                      : "bg-[#F3F4F6] text-[#6B7280]"
                  }`}
                >
                  {coupon.status}
                </Badge>
              </div>

              <div className="rounded-[8px] bg-[#F9FAF9] p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Discount Value</span>
                  <span className="font-bold text-[#3B5941]">
                    {coupon.discountType === "Percentage"
                      ? `${coupon.discountValue}% OFF`
                      : `₹${coupon.discountValue} FLAT OFF`}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-[#6B7280]">
                  <span>Min. Purchase:</span>
                  <span className="font-medium text-[#1F2937]">₹{coupon.minPurchase} INR</span>
                </div>
                <div className="mt-1 flex justify-between text-[#6B7280]">
                  <span>Expires:</span>
                  <span className="font-medium text-[#1F2937]">{coupon.expiryDate}</span>
                </div>
              </div>

              {/* Quota Progress */}
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-[11px] text-[#6B7280]">
                  <span>Redemptions</span>
                  <span className="font-medium text-[#1F2937]">
                    {coupon.usageCount} / {coupon.usageLimit} ({Math.round((coupon.usageCount / coupon.usageLimit) * 100)}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                  <div
                    className="h-full bg-[#6B8F71] transition-all"
                    style={{
                      width: `${Math.min(100, (coupon.usageCount / coupon.usageLimit) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-xs">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleCouponStatus(coupon.id)}
                className={`h-7 px-2 text-xs ${
                  coupon.status === "Active" ? "text-[#CA8A04]" : "text-[#16A34A]"
                }`}
              >
                <Power className="mr-1 h-3.5 w-3.5" />
                {coupon.status === "Active" ? "Disable" : "Enable"}
              </Button>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenEdit(coupon)}
                  aria-label={`Edit coupon ${coupon.code}`}
                  className="h-7 w-7 p-0 text-[#6B7280] hover:text-[#1F2937]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCouponToDelete(coupon)}
                  aria-label={`Delete coupon ${coupon.code}`}
                  className="h-7 w-7 p-0 text-[#6B7280] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <EmptyState
          title="No Coupons Match"
          description="Try adjusting your search query or generate a new promotion code."
          actionLabel="Clear Filter"
          onAction={() => setSearch("")}
        />
      )}

      {/* Create / Edit Coupon Modal (SRS 16.13) */}
      <Dialog
        open={createModalOpen || Boolean(editingCoupon)}
        onOpenChange={(open) => {
          if (!open) {
            setCreateModalOpen(false);
            setEditingCoupon(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCoupon ? "Edit Coupon" : "Create Coupon"}</DialogTitle>
            <DialogDescription>
              Set promotional code parameters, usage limits, and expiration rules.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={editingCoupon ? handleSaveEdit : handleSaveCreate}
            className="space-y-3.5 py-2 text-xs"
          >
            <div>
              <label className="font-semibold text-[#374151]">Coupon Code</label>
              <Input
                value={formCode}
                onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                placeholder="e.g. FLASH30"
                required
                className="mt-1 font-mono uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-[#374151] dark:text-[#E5E7EB]">Discount Type</label>
                <div className="mt-1">
                  <Select
                    value={formType}
                    onValueChange={(val) => setFormType(val as CouponDiscountType)}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Discount Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Percentage">Percentage (%)</SelectItem>
                      <SelectItem value="Fixed">Fixed Amount ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="font-semibold text-[#374151]">Discount Value</label>
                <Input
                  type="number"
                  min="1"
                  value={formValue}
                  onChange={(e) => setFormValue(Number(e.target.value))}
                  required
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-[#374151]">Min. Purchase ($)</label>
                <Input
                  type="number"
                  min="0"
                  value={formMinPurchase}
                  onChange={(e) => setFormMinPurchase(Number(e.target.value))}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <label className="font-semibold text-[#374151]">Usage Limit (Redemptions)</label>
                <Input
                  type="number"
                  min="1"
                  value={formLimit}
                  onChange={(e) => setFormLimit(Number(e.target.value))}
                  required
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-[#374151]">Expiry Date</label>
                <Input
                  type="date"
                  value={formExpiry}
                  onChange={(e) => setFormExpiry(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <label className="font-semibold text-[#374151] dark:text-[#E5E7EB]">Initial Status</label>
                <div className="mt-1">
                  <Select
                    value={formStatus}
                    onValueChange={(val) => setFormStatus(val as CouponStatus)}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Initial Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Disabled">Disabled</SelectItem>
                      <SelectItem value="Expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCreateModalOpen(false);
                  setEditingCoupon(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingCoupon ? "Save Changes" : "Create Code"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog: Delete Coupon */}
      <ConfirmationDialog
        open={Boolean(couponToDelete)}
        onOpenChange={(open) => !open && setCouponToDelete(null)}
        title={`Delete coupon "${couponToDelete?.code}"?`}
        description="Are you sure you want to delete this promotional code? Students with active carts will no longer be able to apply it."
        confirmLabel="Delete Coupon"
        variant="destructive"
        onConfirm={() => {
          if (couponToDelete) {
            deleteCoupon(couponToDelete.id);
            setCouponToDelete(null);
          }
        }}
      />
    </div>
  );
}

