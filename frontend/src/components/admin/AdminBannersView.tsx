"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  AlertCircle,
  Edit2,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  bannerService,
  type BannerItem,
} from "@/lib/services/dashboard.service";
import type { AdminBanner, BannerStatus } from "@/types";

export function AdminBannersView() {
  const {
    banners: fallbackBanners,
    createBanner: fallbackCreate,
    updateBanner: fallbackUpdate,
    deleteBanner: fallbackDelete,
    toggleBannerStatus: fallbackToggle,
  } = useAdmin();

  const [liveBanners, setLiveBanners] = useState<BannerItem[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<AdminBanner | null>(null);
  const [bannerToDelete, setBannerToDelete] = useState<AdminBanner | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formImage, setFormImage] = useState("/courses/modern-nextjs-fullstack-architecture.svg");
  const [formButtonText, setFormButtonText] = useState("Browse Courses");
  const [formButtonLink, setFormButtonLink] = useState("/courses");
  const [formStatus, setFormStatus] = useState<BannerStatus>("Active");

  const loadBanners = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await bannerService.getAdminBanners();
      setLiveBanners(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reach banners API";
      console.warn("Falling back to local admin banners:", msg);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    bannerService
      .getAdminBanners()
      .then((data) => {
        if (!active) return;
        setLiveBanners(data || []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to reach banners API";
        console.warn("Falling back to local admin banners:", msg);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Combined list prioritizing live database
  const bannersList = useMemo<AdminBanner[]>(() => {
    if (liveBanners !== null) {
      return liveBanners.map((b) => ({
        id: b._id || b.id || "",
        title: b.title,
        description: b.description || "",
        image: b.image || "/courses/modern-nextjs-fullstack-architecture.svg",
        buttonText: b.buttonText || "Learn More",
        buttonLink: b.buttonLink || "/courses",
        status: (b.status as BannerStatus) || "Active",
        createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
      }));
    }
    return fallbackBanners;
  }, [liveBanners, fallbackBanners]);

  const filtered = bannersList.filter(
    (b) =>
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenCreate = () => {
    setFormTitle("");
    setFormDesc("");
    setFormImage("/courses/modern-nextjs-fullstack-architecture.svg");
    setFormButtonText("Browse Courses");
    setFormButtonLink("/courses");
    setFormStatus("Active");
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (b: AdminBanner) => {
    setEditingBanner(b);
    setFormTitle(b.title);
    setFormDesc(b.description);
    setFormImage(b.image);
    setFormButtonText(b.buttonText);
    setFormButtonLink(b.buttonLink);
    setFormStatus(b.status);
  };

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    try {
      const created = await bannerService.createBanner({
        title: formTitle.trim(),
        description: formDesc.trim(),
        image: formImage,
        buttonText: formButtonText.trim(),
        buttonLink: formButtonLink.trim(),
        status: formStatus,
      });
      setLiveBanners((prev) => (prev ? [created, ...prev] : [created]));
    } catch {
      fallbackCreate({
        title: formTitle.trim(),
        description: formDesc.trim(),
        image: formImage,
        buttonText: formButtonText.trim(),
        buttonLink: formButtonLink.trim(),
        status: formStatus,
      });
    }
    setCreateModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner) return;
    try {
      const updated = await bannerService.updateBanner(editingBanner.id, {
        title: formTitle.trim(),
        description: formDesc.trim(),
        image: formImage,
        buttonText: formButtonText.trim(),
        buttonLink: formButtonLink.trim(),
        status: formStatus,
      });
      setLiveBanners((prev) =>
        prev
          ? prev.map((b) => (b._id === editingBanner.id || b.id === editingBanner.id ? updated : b))
          : null
      );
    } catch {
      fallbackUpdate(editingBanner.id, {
        title: formTitle.trim(),
        description: formDesc.trim(),
        image: formImage,
        buttonText: formButtonText.trim(),
        buttonLink: formButtonLink.trim(),
        status: formStatus,
      });
    }
    setEditingBanner(null);
  };

  const handleToggleStatus = async (id: string) => {
    try {
      const updated = await bannerService.toggleBannerStatus(id);
      setLiveBanners((prev) =>
        prev ? prev.map((b) => (b._id === id || b.id === id ? updated : b)) : null
      );
    } catch {
      fallbackToggle(id);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await bannerService.deleteBanner(id);
      setLiveBanners((prev) =>
        prev ? prev.filter((b) => b._id !== id && b.id !== id) : null
      );
    } catch {
      fallbackDelete(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Promotional Banners</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Manage featured marketing slides, seasonal announcements, and hero spotlight cards.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadBanners}
            disabled={isLoading}
            className="h-9 px-2 text-[#6B7280]"
            title="Refresh banners"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          <Button onClick={handleOpenCreate} size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            Create Banner
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-[8px] border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Connected using local storage mode ({error}).</span>
          </div>
          <button
            type="button"
            onClick={loadBanners}
            className="font-semibold underline hover:text-[#991B1B]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search banners..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      {/* Banners Table */}
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="No banners found"
            description="Create your first marketing banner to display on platform landing pages."
            actionLabel="Create Banner"
            onAction={handleOpenCreate}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="py-3.5 pl-6 pr-4">Banner Content</th>
                  <th className="py-3.5 pr-4">Button Action</th>
                  <th className="py-3.5 pr-4">Status</th>
                  <th className="py-3.5 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-[#F9FAF9]">
                    <td className="py-4 pl-6 pr-4">
                      <div className="flex items-center gap-3">
                        <AdminImage
                          src={item.image}
                          alt={item.title}
                          width={64}
                          height={40}
                          fallbackType="banner"
                          className="h-10 w-16 rounded-[6px] border border-[#E5E7EB] object-cover shrink-0"
                        />
                        <div className="max-w-xs sm:max-w-md">
                          <p className="font-semibold text-[#1F2937] truncate">{item.title}</p>
                          <p className="text-xs text-[#6B7280] line-clamp-1">{item.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 pr-4">
                      <span className="inline-flex items-center rounded-md border border-[#D5E1D7] bg-[#EEF3EE] px-2 py-0.5 text-xs font-semibold text-[#3B5941]">
                        {item.buttonText} → {item.buttonLink}
                      </span>
                    </td>
                    <td className="py-4 pr-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.status === "Active"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : "bg-[#F3F4F6] text-[#6B7280]"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 pr-6 text-right space-x-1.5 whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleStatus(item.id)}
                        className="h-8 px-2 text-xs text-[#6B7280] hover:text-[#1F2937]"
                        title={item.status === "Active" ? "Deactivate" : "Activate"}
                      >
                        <Power className="h-3.5 w-3.5 mr-1" />
                        {item.status === "Active" ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(item)}
                        className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        title="Edit"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setBannerToDelete(item)}
                        className="h-8 w-8 p-0 text-[#DC2626] hover:bg-[#FEF2F2]"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Promotional Banner</DialogTitle>
            <DialogDescription>
              Create a marketing card displayed on platform landing and course views.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCreate} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Title</label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Seasonal Masterclass Enrollment"
                required
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Description</label>
              <Input
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Get 20% off all architectural engineering tracks."
                required
                className="mt-1 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Button Text</label>
                <Input
                  value={formButtonText}
                  onChange={(e) => setFormButtonText(e.target.value)}
                  required
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151]">Button Link</label>
                <Input
                  value={formButtonLink}
                  onChange={(e) => setFormButtonLink(e.target.value)}
                  required
                  className="mt-1 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Status</label>
              <Select value={formStatus} onValueChange={(val: BannerStatus) => setFormStatus(val)}>
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Banner</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={Boolean(editingBanner)} onOpenChange={(open) => !open && setEditingBanner(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Promotional Banner</DialogTitle>
            <DialogDescription>Modify banner title, links, and publication state.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Title</label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                required
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Description</label>
              <Input
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                required
                className="mt-1 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Button Text</label>
                <Input
                  value={formButtonText}
                  onChange={(e) => setFormButtonText(e.target.value)}
                  required
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151]">Button Link</label>
                <Input
                  value={formButtonLink}
                  onChange={(e) => setFormButtonLink(e.target.value)}
                  required
                  className="mt-1 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Status</label>
              <Select value={formStatus} onValueChange={(val: BannerStatus) => setFormStatus(val)}>
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingBanner(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={Boolean(bannerToDelete)}
        onOpenChange={(open) => !open && setBannerToDelete(null)}
        title="Delete Banner?"
        description={`Are you sure you want to delete "${bannerToDelete?.title ?? ""}"?`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (bannerToDelete) handleDelete(bannerToDelete.id);
        }}
      />
    </div>
  );
}
