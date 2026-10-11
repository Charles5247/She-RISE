"use client";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useNotifications } from "@/lib/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";

export function NotificationBell() {
  const { tr } = useLanguage();
  const { data, error } = useNotifications();
  const count = data?.unreadCount ?? 0;
  return (
    <Link
      className="sr-notification-bell"
      href="/notifications"
      aria-label={
        error
          ? tr("Notifications, refresh unavailable")
          : `${tr("Notifications")}${count ? `, ${count} ${tr("unread")}` : ""}`
      }
    >
      <Bell size={22} />
      {count > 0 && (
        <span className="sr-unread-badge" aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
