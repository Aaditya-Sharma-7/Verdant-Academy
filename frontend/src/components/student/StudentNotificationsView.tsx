"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, Bell, Check, CheckCheck, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useStudent } from "@/providers/StudentProvider";
import { cn } from "@/lib/utils";
import {
  notificationService,
  type NotificationItem,
} from "@/lib/services/dashboard.service";
import type { NotificationType } from "@/types";

const TYPES: ("All" | NotificationType)[] = [
  "All",
  "Course Update",
  "Announcement",
  "Purchase",
  "Reminder",
];

export function StudentNotificationsView({
  subtitle = "Stay updated on course announcements, lesson additions, purchases, and study reminders.",
}: {
  subtitle?: string;
} = {}) {
  const {
    notifications: fallbackNotifications,
    markNotificationRead: fallbackMarkRead,
    markAllNotificationsRead: fallbackMarkAllRead,
    deleteNotification: fallbackDelete,
  } = useStudent();

  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<"All" | NotificationType>("All");
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await notificationService.getNotifications();
      setLiveNotifications(res.notifications || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load notifications from server";
      console.warn("Falling back to local notification storage:", msg);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    notificationService
      .getNotifications()
      .then((res) => {
        if (!active) return;
        setLiveNotifications(res.notifications || []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load notifications from server";
        console.warn("Falling back to local notification storage:", msg);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Combined notifications (live prioritized)
  const notificationsList = useMemo(() => {
    if (liveNotifications !== null) {
      return liveNotifications.map((n) => ({
        id: n._id || n.id || "",
        type: (n.type as NotificationType) || "Course Update",
        title: n.title,
        message: n.message,
        href: n.href,
        isRead: n.isRead,
        date: n.createdAt
          ? new Date(n.createdAt).toLocaleDateString([], {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "",
      }));
    }
    return fallbackNotifications;
  }, [liveNotifications, fallbackNotifications]);

  const unreadCount = notificationsList.filter((n) => !n.isRead).length;

  const filtered = useMemo(() => {
    if (typeFilter === "All") return notificationsList;
    return notificationsList.filter((n) => n.type === typeFilter);
  }, [notificationsList, typeFilter]);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setLiveNotifications((prev) =>
        prev ? prev.map((n) => (n._id === id || n.id === id ? { ...n, isRead: true } : n)) : null
      );
    } catch {
      fallbackMarkRead(id);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setLiveNotifications((prev) =>
        prev ? prev.map((n) => ({ ...n, isRead: true })) : null
      );
    } catch {
      fallbackMarkAllRead();
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationService.deleteNotification(id);
      setLiveNotifications((prev) =>
        prev ? prev.filter((n) => n._id !== id && n.id !== id) : null
      );
    } catch {
      fallbackDelete(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={loadNotifications}
            disabled={isLoading}
            className="h-9 px-2 text-[#6B7280]"
            title="Refresh notifications"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>

          {unreadCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-4 w-4 text-[#6B8F71]" />
              Mark All as Read ({unreadCount})
            </Button>
          )}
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
            onClick={loadNotifications}
            className="font-semibold underline hover:text-[#991B1B]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Type Filter Pills */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter notifications">
        {TYPES.map((type) => {
          const active = typeFilter === type;
          return (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTypeFilter(type)}
              className={cn(
                "rounded-[8px] border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                active
                  ? "border-[#6B8F71] bg-[#6B8F71] text-white"
                  : "border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#EEF3EE]"
              )}
            >
              {type}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications in this category"
          description="You are all caught up. Switch filters or check back later for new updates."
          actionLabel={typeFilter !== "All" ? "Show All Notifications" : undefined}
          onAction={typeFilter !== "All" ? () => setTypeFilter("All") : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={cn(
                "flex flex-col gap-4 rounded-[12px] border p-5 sm:flex-row sm:items-start sm:justify-between",
                item.isRead
                  ? "border-[#E5E7EB] bg-white"
                  : "border-[#D5E1D7] bg-[#EEF3EE]/60"
              )}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.isRead ? "outline" : "solid"}>
                    {item.type}
                  </Badge>
                  {!item.isRead && (
                    <span className="text-[11px] font-semibold text-[#16A34A]">
                      Unread
                    </span>
                  )}
                  <span className="text-xs text-[#6B7280]">· {item.date}</span>
                </div>
                <h2 className="text-sm font-semibold text-[#1F2937] sm:text-base">
                  {item.title}
                </h2>
                <p className="text-sm text-[#374151]">{item.message}</p>
                {item.href && (
                  <Link
                    href={item.href}
                    onClick={() => {
                      if (!item.isRead) handleMarkRead(item.id);
                    }}
                    className="inline-block pt-1 text-xs font-semibold text-[#6B8F71] hover:underline"
                  >
                    Open related view →
                  </Link>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!item.isRead && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleMarkRead(item.id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark Read
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete notification ${item.title}`}
                  onClick={() => setConfirmDelete({ id: item.id, title: item.title })}
                  className="text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title="Delete notification?"
        description={`Remove "${confirmDelete?.title ?? ""}" from your notification feed?`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (confirmDelete) handleDelete(confirmDelete.id);
        }}
      />
    </div>
  );
}
