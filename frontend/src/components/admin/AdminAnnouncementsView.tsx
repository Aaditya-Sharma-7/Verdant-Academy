"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Edit2,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  X,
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
  announcementService,
  type AnnouncementItem,
} from "@/lib/services/dashboard.service";
import type {
  AdminAnnouncement,
  AnnouncementAudience,
  AnnouncementStatus,
} from "@/types";

export function AdminAnnouncementsView() {
  const {
    announcements: fallbackAnnouncements,
    createAnnouncement: fallbackCreate,
    updateAnnouncement: fallbackUpdate,
    deleteAnnouncement: fallbackDelete,
    toggleAnnouncementStatus: fallbackToggle,
  } = useAdmin();

  const [liveAnnouncements, setLiveAnnouncements] = useState<AnnouncementItem[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("all");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<AdminAnnouncement | null>(null);
  const [announcementToDelete, setAnnouncementToDelete] = useState<AdminAnnouncement | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAudience, setFormAudience] = useState<AnnouncementAudience>("All Users");
  const [formStatus, setFormStatus] = useState<AnnouncementStatus>("Published");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);

  const loadAnnouncements = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await announcementService.getAdminAnnouncements();
      setLiveAnnouncements(res.announcements || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reach announcements API";
      console.warn("Falling back to local admin announcements:", msg);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    announcementService
      .getAdminAnnouncements()
      .then((res) => {
        if (!active) return;
        setLiveAnnouncements(res.announcements || []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to reach announcements API";
        console.warn("Falling back to local admin announcements:", msg);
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
  const announcementsList = useMemo<AdminAnnouncement[]>(() => {
    if (liveAnnouncements !== null) {
      return liveAnnouncements.map((a) => ({
        id: a._id || a.id || "",
        title: a.title,
        description: a.content || "",
        targetAudience: (a.targetAudience as AnnouncementAudience) || "All Users",
        publishDate: a.publishDate || (a.createdAt ? a.createdAt.split("T")[0] : ""),
        status: (a.status as AnnouncementStatus) || "Published",
      }));
    }
    return fallbackAnnouncements;
  }, [liveAnnouncements, fallbackAnnouncements]);

  const filtered = useMemo(() => {
    return announcementsList.filter((a) => {
      const matchSearch =
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.description.toLowerCase().includes(search.toLowerCase());
      const matchAudience =
        audienceFilter === "all" || a.targetAudience.toLowerCase() === audienceFilter.toLowerCase();
      return matchSearch && matchAudience;
    });
  }, [announcementsList, search, audienceFilter]);

  const handleOpenCreate = () => {
    setFormTitle("");
    setFormDesc("");
    setFormAudience("All Users");
    setFormStatus("Published");
    setFormDate(new Date().toISOString().split("T")[0]);
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (a: AdminAnnouncement) => {
    setEditingAnnouncement(a);
    setFormTitle(a.title);
    setFormDesc(a.description);
    setFormAudience(a.targetAudience);
    setFormStatus(a.status);
    setFormDate(a.publishDate);
  };

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    try {
      const created = await announcementService.createAnnouncement({
        title: formTitle.trim(),
        content: formDesc.trim(),
        targetAudience: formAudience,
        status: formStatus,
      });
      setLiveAnnouncements((prev) => (prev ? [created, ...prev] : [created]));
    } catch {
      fallbackCreate({
        title: formTitle.trim(),
        description: formDesc.trim(),
        targetAudience: formAudience,
        publishDate: formDate,
        status: formStatus,
      });
    }
    setCreateModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnnouncement) return;
    try {
      const updated = await announcementService.updateAnnouncement(editingAnnouncement.id, {
        title: formTitle.trim(),
        content: formDesc.trim(),
        targetAudience: formAudience,
        status: formStatus,
      });
      setLiveAnnouncements((prev) =>
        prev
          ? prev.map((a) => (a._id === editingAnnouncement.id || a.id === editingAnnouncement.id ? updated : a))
          : null
      );
    } catch {
      fallbackUpdate(editingAnnouncement.id, {
        title: formTitle.trim(),
        description: formDesc.trim(),
        targetAudience: formAudience,
        publishDate: formDate,
        status: formStatus,
      });
    }
    setEditingAnnouncement(null);
  };

  const handleToggleStatus = async (id: string, currentStatus: AnnouncementStatus) => {
    const nextStatus = currentStatus === "Published" ? "Draft" : "Published";
    try {
      const updated = await announcementService.updateAnnouncement(id, { status: nextStatus });
      setLiveAnnouncements((prev) =>
        prev ? prev.map((a) => (a._id === id || a.id === id ? updated : a)) : null
      );
    } catch {
      fallbackToggle(id);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await announcementService.deleteAnnouncement(id);
      setLiveAnnouncements((prev) =>
        prev ? prev.filter((a) => a._id !== id && a.id !== id) : null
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
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">System Announcements</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Broadcast maintenance alerts, system updates, and platform notices to targeted user groups.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadAnnouncements}
            disabled={isLoading}
            className="h-9 px-2 text-[#6B7280]"
            title="Refresh announcements"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          <Button onClick={handleOpenCreate} size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            Create Announcement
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
            onClick={loadAnnouncements}
            className="font-semibold underline hover:text-[#991B1B]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col flex-wrap gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search announcements..."
            className="pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-3">
          <Select value={audienceFilter} onValueChange={setAudienceFilter}>
            <SelectTrigger className="w-[160px] text-xs">
              <SelectValue placeholder="Audience" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Audiences</SelectItem>
              <SelectItem value="all users">All Users</SelectItem>
              <SelectItem value="students only">Students Only</SelectItem>
              <SelectItem value="instructors only">Instructors Only</SelectItem>
            </SelectContent>
          </Select>

          {(search || audienceFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setAudienceFilter("all");
              }}
              className="text-xs text-[#6B7280]"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Announcements Table */}
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="No announcements found"
            description="Create your first platform announcement or refine your current search filters."
            actionLabel="Create Announcement"
            onAction={handleOpenCreate}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="py-3.5 pl-6 pr-4">Title & Content</th>
                  <th className="py-3.5 pr-4">Audience</th>
                  <th className="py-3.5 pr-4">Date</th>
                  <th className="py-3.5 pr-4">Status</th>
                  <th className="py-3.5 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-[#F9FAF9]">
                    <td className="py-4 pl-6 pr-4 max-w-md">
                      <p className="font-semibold text-[#1F2937]">{item.title}</p>
                      <p className="line-clamp-2 mt-1 text-xs text-[#6B7280]">{item.description}</p>
                    </td>
                    <td className="py-4 pr-4">
                      <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-medium text-[#374151]">
                        {item.targetAudience}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-xs text-[#6B7280]">{item.publishDate}</td>
                    <td className="py-4 pr-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.status === "Published"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : "bg-[#FEFCE8] text-[#CA8A04]"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 pr-6 text-right space-x-1.5 whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleStatus(item.id, item.status)}
                        className="h-8 px-2 text-xs text-[#6B7280] hover:text-[#1F2937]"
                        title={item.status === "Published" ? "Unpublish" : "Publish"}
                      >
                        <Power className="h-3.5 w-3.5 mr-1" />
                        {item.status === "Published" ? "Unpublish" : "Publish"}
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
                        onClick={() => setAnnouncementToDelete(item)}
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
            <DialogTitle>New Announcement</DialogTitle>
            <DialogDescription>
              Draft an alert or announcement to publish on the platform.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCreate} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Title</label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Scheduled Maintenance Notice"
                required
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Content</label>
              <textarea
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Platform will undergo maintenance from 02:00 to 04:00 UTC."
                rows={3}
                required
                className="mt-1 w-full rounded-md border border-[#D1D5DB] p-2 text-xs focus:outline-hidden focus:ring-1 focus:ring-[#6B8F71]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Target Audience</label>
                <Select
                  value={formAudience}
                  onValueChange={(val: AnnouncementAudience) => setFormAudience(val)}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Users">All Users</SelectItem>
                    <SelectItem value="Students Only">Students Only</SelectItem>
                    <SelectItem value="Instructors Only">Instructors Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151]">Initial Status</label>
                <Select
                  value={formStatus}
                  onValueChange={(val: AnnouncementStatus) => setFormStatus(val)}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Published">Published</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={Boolean(editingAnnouncement)} onOpenChange={(open) => !open && setEditingAnnouncement(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Announcement</DialogTitle>
            <DialogDescription>
              Update parameters or publication status for this announcement.
            </DialogDescription>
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
              <label className="text-xs font-semibold text-[#374151]">Content</label>
              <textarea
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                rows={3}
                required
                className="mt-1 w-full rounded-md border border-[#D1D5DB] p-2 text-xs focus:outline-hidden focus:ring-1 focus:ring-[#6B8F71]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Target Audience</label>
                <Select
                  value={formAudience}
                  onValueChange={(val: AnnouncementAudience) => setFormAudience(val)}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Users">All Users</SelectItem>
                    <SelectItem value="Students Only">Students Only</SelectItem>
                    <SelectItem value="Instructors Only">Instructors Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151]">Status</label>
                <Select
                  value={formStatus}
                  onValueChange={(val: AnnouncementStatus) => setFormStatus(val)}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Published">Published</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingAnnouncement(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={Boolean(announcementToDelete)}
        onOpenChange={(open) => !open && setAnnouncementToDelete(null)}
        title="Delete Announcement?"
        description={`Are you sure you want to delete "${announcementToDelete?.title ?? ""}"?`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (announcementToDelete) handleDelete(announcementToDelete.id);
        }}
      />
    </div>
  );
}
