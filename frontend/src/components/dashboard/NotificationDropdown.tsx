"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useStudent } from "@/providers/StudentProvider";
import { cn } from "@/lib/utils";
import {
  notificationService,
  type NotificationItem,
} from "@/lib/services/dashboard.service";

interface NotificationDropdownProps {
  allNotificationsHref?: string;
}

export function NotificationDropdown({
  allNotificationsHref = "/student/notifications",
}: NotificationDropdownProps) {
  const { notifications: fallbackNotifications, markNotificationRead: fallbackMarkRead, markAllNotificationsRead: fallbackMarkAllRead } =
    useStudent();

  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[] | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await notificationService.getNotifications({ limit: 10 });
      setLiveNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Fallback to local store
      const localUnread = fallbackNotifications?.filter((n) => !n.isRead).length || 0;
      setUnreadCount(localUnread);
    }
  }, [fallbackNotifications]);

  useEffect(() => {
    let active = true;
    const syncNotifications = () => {
      notificationService
        .getNotifications({ limit: 10 })
        .then((res) => {
          if (!active) return;
          setLiveNotifications(res.notifications || []);
          setUnreadCount(res.unreadCount || 0);
        })
        .catch(() => {
          if (!active) return;
          const localUnread = fallbackNotifications?.filter((n) => !n.isRead).length || 0;
          setUnreadCount(localUnread);
        });
    };

    syncNotifications();
    const interval = setInterval(syncNotifications, 10000);
    const onFocus = () => syncNotifications();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fallbackNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setLiveNotifications((prev) =>
        prev ? prev.map((n) => (n._id === id || n.id === id ? { ...n, isRead: true } : n)) : null
      );
      setUnreadCount((c) => Math.max(0, c - 1));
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
      setUnreadCount(0);
    } catch {
      fallbackMarkAllRead();
    }
  };

  // Derived list: prioritize live backend notifications if loaded (even if empty)
  const recent =
    liveNotifications !== null
      ? liveNotifications.slice(0, 6)
      : fallbackNotifications.slice(0, 6).map((n) => ({
          _id: n.id,
          id: n.id,
          recipient: "",
          title: n.title,
          message: n.message,
          type: n.type,
          href: n.href,
          isRead: n.isRead,
          createdAt: n.date,
        }));

  return (
    <DropdownMenu onOpenChange={(open) => open && loadNotifications()}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] bg-white text-[#374151] transition-colors hover:bg-[#F9FAF9] hover:text-[#1F2937]"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#1F2937]">Notifications</span>
            {unreadCount > 0 && (
              <Badge className="bg-[#FEF2F2] text-[#DC2626] border-[#FCA5A5] hover:bg-[#FEE2E2] text-[10px] px-1.5 py-0">
                {unreadCount} new
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6B8F71] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        <div className="max-h-72 divide-y divide-[#E5E7EB] dark:divide-[#282E38] overflow-y-auto">
          {recent.length === 0 ? (
            <p className="p-4 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              No notifications yet.
            </p>
          ) : (
            recent.map((item) => {
              const itemId = item._id || item.id || "";
              const itemDate = item.createdAt
                ? new Date(item.createdAt).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                  })
                : "";

              return (
                <DropdownMenuItem
                  key={itemId}
                  asChild
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-none px-4 py-3 cursor-pointer",
                    !item.isRead && "bg-[#FEF2F2]/30 dark:bg-[#151921]"
                  )}
                  onClick={() => handleMarkRead(itemId)}
                >
                  <Link href={item.href || allNotificationsHref} className="w-full">
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xs font-semibold text-[#1F2937] dark:text-[#E5E7EB] line-clamp-1">
                        {item.title}
                      </span>
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#EF4444] shrink-0 ml-1.5" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6B7280] dark:text-[#9CA3AF] line-clamp-2">
                      {item.message}
                    </p>
                    {itemDate && (
                      <span className="mt-1 text-[10px] text-[#9CA3AF]">
                        {itemDate}
                      </span>
                    )}
                  </Link>
                </DropdownMenuItem>
              );
            })
          )}
        </div>

        <DropdownMenuSeparator className="my-0" />
        <div className="p-2 text-center">
          <Link
            href={allNotificationsHref}
            className="block rounded-[6px] py-1.5 text-xs font-semibold text-[#6B8F71] hover:bg-[#EEF3EE] dark:text-[#8EB495] dark:hover:bg-[#233728] dark:hover:text-[#FFFFFF]"
          >
            View All Notifications
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
