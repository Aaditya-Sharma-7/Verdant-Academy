"use client";

import React, { useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  BarChart3,
  Briefcase,
  Code2,
  Cpu,
  Edit2,
  FolderKanban,
  Megaphone,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Terminal,
  Trash2,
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
import { useAdmin } from "@/providers/AdminProvider";
import type { AdminCategory } from "@/types";

/**
 * Maps category metadata to a prominent, semantic Lucide category icon.
 * Ensures consistent, clean, and crisp icons across the Category Management cards.
 */
function getCategoryIcon(cat: { slug?: string; image?: string; name?: string }) {
  const identifier = `${cat.slug || ""} ${cat.image || ""} ${cat.name || ""}`.toLowerCase();

  if (
    identifier.includes("web") ||
    identifier.includes("code") ||
    identifier.includes("frontend") ||
    identifier.includes("fullstack")
  ) {
    return Code2;
  }
  if (
    identifier.includes("design") ||
    identifier.includes("ui") ||
    identifier.includes("ux") ||
    identifier.includes("creative")
  ) {
    return Palette;
  }
  if (
    identifier.includes("data") ||
    identifier.includes("science") ||
    identifier.includes("analytics") ||
    identifier.includes("stats")
  ) {
    return BarChart3;
  }
  if (
    identifier.includes("cloud") ||
    identifier.includes("devops") ||
    identifier.includes("cyber") ||
    identifier.includes("security") ||
    identifier.includes("network")
  ) {
    return ShieldCheck;
  }
  if (
    identifier.includes("business") ||
    identifier.includes("management") ||
    identifier.includes("finance") ||
    identifier.includes("strategy")
  ) {
    return Briefcase;
  }
  if (
    identifier.includes("mobile") ||
    identifier.includes("ios") ||
    identifier.includes("android") ||
    identifier.includes("app")
  ) {
    return Smartphone;
  }
  if (
    identifier.includes("programming") ||
    identifier.includes("terminal") ||
    identifier.includes("systems") ||
    identifier.includes("backend")
  ) {
    return Terminal;
  }
  if (identifier.includes("marketing") || identifier.includes("growth")) {
    return Megaphone;
  }
  if (identifier.includes("ai") || identifier.includes("hardware") || identifier.includes("cpu")) {
    return Cpu;
  }
  return FolderKanban;
}

export function AdminCategoriesView() {
  const { categories, addCategory, updateCategory, deleteCategory, toggleCategoryStatus } = useAdmin();

  const [search, setSearch] = useState("");
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<AdminCategory | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Form states for create / edit
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formImage, setFormImage] = useState("/categories/web-development.svg");
  const [formStatus, setFormStatus] = useState<"Active" | "Hidden">("Active");

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenCreate = () => {
    setFormName("");
    setFormSlug("");
    setFormDesc("");
    setFormImage("/categories/web-development.svg");
    setFormStatus("Active");
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (cat: AdminCategory) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormSlug(cat.slug);
    setFormDesc(cat.description);
    setFormImage(cat.image);
    setFormStatus(cat.status);
  };

  const handleSaveCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSlug.trim()) return;
    addCategory({
      name: formName.trim(),
      slug: formSlug.trim().toLowerCase().replace(/\s+/g, "-"),
      description: formDesc.trim(),
      image: formImage,
      status: formStatus,
    });
    setCreateModalOpen(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    updateCategory(editingCategory.id, {
      name: formName.trim(),
      slug: formSlug.trim().toLowerCase().replace(/\s+/g, "-"),
      description: formDesc.trim(),
      image: formImage,
      status: formStatus,
    });
    setEditingCategory(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Category Management</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Organize platform taxonomy, create domain sectors, and control public catalog categorization.
          </p>
        </div>
        <Button onClick={handleOpenCreate} size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories by name..."
            className="h-9 pl-9"
          />
        </div>
        <span className="text-xs text-[#6B7280]">{filtered.length} categories available</span>
      </div>

      {/* Categories Cards Grid (SRS 16.9) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-col justify-between rounded-[12px] border border-[#E5E7EB] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#3B5941] shadow-2xs">
                  {Boolean(cat.image) &&
                  !cat.image?.startsWith("/categories/") &&
                  (cat.image?.startsWith("http") ||
                    cat.image?.startsWith("data:") ||
                    cat.image?.startsWith("/uploads/") ||
                    /\.(png|jpg|jpeg|webp)$/i.test(cat.image || "")) ? (
                    <AdminImage
                      src={cat.image}
                      alt={cat.name}
                      width={32}
                      height={32}
                      fallbackType="category"
                      className="h-7 w-7 rounded-[6px] object-cover"
                    />
                  ) : (
                    React.createElement(getCategoryIcon(cat), {
                      className: "h-6 w-6 text-[#3B5941]",
                      "aria-hidden": "true",
                    })
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge
                    onClick={() => toggleCategoryStatus(cat.id)}
                    className={`cursor-pointer text-[10px] ${
                      cat.status === "Active"
                        ? "bg-[#EEF3EE] text-[#16A34A]"
                        : "bg-[#F3F4F6] text-[#6B7280]"
                    }`}
                  >
                    {cat.status}
                  </Badge>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-[#1F2937]">{cat.name}</h3>
                <p className="font-mono text-[11px] text-[#6B7280]">/{cat.slug}</p>
                <p className="mt-2 text-xs leading-relaxed text-[#4B5563] line-clamp-2">
                  {cat.description}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-xs">
              <span className="font-medium text-[#6B7280]">{cat.courseCount} Courses</span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenEdit(cat)}
                  aria-label={`Edit ${cat.name}`}
                  className="h-7 w-7 p-0 text-[#6B7280] hover:text-[#1F2937]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCategoryToDelete(cat)}
                  aria-label={`Delete ${cat.name}`}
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
          title="No Categories Match"
          description="Try adjusting your category search term or add a new category."
          actionLabel="Clear Search"
          onAction={() => setSearch("")}
        />
      )}

      {/* Create / Edit Category Modal */}
      <Dialog
        open={createModalOpen || Boolean(editingCategory)}
        onOpenChange={(open) => {
          if (!open) {
            setCreateModalOpen(false);
            setEditingCategory(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Edit Category" : "Add New Category"}
            </DialogTitle>
            <DialogDescription>
              Specify the taxonomy title, slug route, thumbnail icon, and visibility status.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={editingCategory ? handleSaveEdit : handleSaveCreate}
            className="space-y-3.5 py-2"
          >
            <div>
              <label className="text-xs font-semibold text-[#374151]">Category Name</label>
              <Input
                value={formName}
                onChange={(e) => {
                  setFormName(e.target.value);
                  if (!editingCategory) {
                    setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-"));
                  }
                }}
                placeholder="e.g. Artificial Intelligence"
                required
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">URL Slug</label>
              <Input
                value={formSlug}
                onChange={(e) => setFormSlug(e.target.value)}
                placeholder="e.g. artificial-intelligence"
                required
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Description</label>
              <textarea
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Brief summary of tracks inside this category..."
                rows={3}
                required
                className="mt-1 w-full rounded-[8px] border border-[#E5E7EB] p-2.5 text-xs text-[#1F2937] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Icon Preset</label>
                <div className="mt-1 flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#3B5941]">
                    {React.createElement(
                      getCategoryIcon({
                        slug: formSlug,
                        image: formImage,
                        name: formName,
                      }),
                      {
                        className: "h-5 w-5 text-[#3B5941]",
                        "aria-hidden": "true",
                      }
                    )}
                  </div>
                  <Select
                    value={formImage}
                    onValueChange={(val) => setFormImage(val)}
                  >
                    <SelectTrigger className="h-9 w-full text-xs">
                      <SelectValue placeholder="Select icon style" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="/categories/web-development.svg">Web Development</SelectItem>
                      <SelectItem value="/categories/ui-ux-design.svg">UI/UX Design</SelectItem>
                      <SelectItem value="/categories/data-science.svg">Data Science</SelectItem>
                      <SelectItem value="/categories/cybersecurity.svg">Cybersecurity & Cloud</SelectItem>
                      <SelectItem value="/categories/business.svg">Business & Strategy</SelectItem>
                      <SelectItem value="/categories/programming.svg">Mobile Development</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151] dark:text-[#E5E7EB]">Status</label>
                <div className="mt-1">
                  <Select
                    value={formStatus}
                    onValueChange={(val) => setFormStatus(val as "Active" | "Hidden")}
                  >
                    <SelectTrigger className="h-9 w-full text-xs">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active (Visible)</SelectItem>
                      <SelectItem value="Hidden">Hidden (Archived)</SelectItem>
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
                  setEditingCategory(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingCategory ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for Category Delete */}
      <ConfirmationDialog
        open={Boolean(categoryToDelete)}
        onOpenChange={(open) => !open && setCategoryToDelete(null)}
        title={`Delete category "${categoryToDelete?.name}"?`}
        description="Deleting this category will remove it from navigation filters. Courses in this category will become unassigned."
        confirmLabel="Delete Category"
        variant="destructive"
        onConfirm={() => {
          if (categoryToDelete) {
            deleteCategory(categoryToDelete.id);
            setCategoryToDelete(null);
          }
        }}
      />
    </div>
  );
}

