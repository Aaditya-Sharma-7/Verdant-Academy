export type NotificationType =
  | "Course Update"
  | "Announcement"
  | "Purchase"
  | "Reminder";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  href?: string;
}

