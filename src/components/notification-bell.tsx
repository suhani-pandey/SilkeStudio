"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Bell } from "lucide-react";
import { subscribeWithAuth } from "@/lib/supabase/realtime";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { AppointmentNotification } from "@/lib/database.types";

interface NotificationBellProps {
  initialNotifications: AppointmentNotification[];
  filter: string;
  onMarkRead: (id: string) => Promise<void>;
}

export function NotificationBell({
  initialNotifications,
  filter,
  onMarkRead,
}: NotificationBellProps) {
  // Notifications pushed in over realtime since mount, kept separate from the server-provided
  // initialNotifications so this never needs to sync state from props in an effect.
  const [liveNotifications, setLiveNotifications] = useState<AppointmentNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const router = useRouter();

  useEffect(() => {
    return subscribeWithAuth(
      `notifications-${filter}`,
      [{ table: "notifications", event: "INSERT", filter }],
      (payload) => {
        setLiveNotifications((prev) =>
          [payload.new as AppointmentNotification, ...prev].slice(0, 30),
        );
        // The bell updates from its own state; this pulls the pages underneath it — today's
        // list, the calendar — up to date at the same moment, without a manual refresh.
        router.refresh();
      },
    );
  }, [filter, router]);

  const notifications = useMemo(() => {
    const existingIds = new Set(initialNotifications.map((n) => n.id));
    const merged = [
      ...liveNotifications.filter((n) => !existingIds.has(n.id)),
      ...initialNotifications,
    ];
    return merged.map((n) => (readIds.has(n.id) ? { ...n, is_read: true } : n));
  }, [initialNotifications, liveNotifications, readIds]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function handleMarkRead(id: string) {
    setReadIds((prev) => new Set(prev).add(id));
    onMarkRead(id);
  }

  return (
    // Not modal, so the page behind keeps scrolling and nothing on it moves.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-11 w-11"
          aria-label="Notifications"
        >
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <Badge className="absolute top-0.5 right-0.5 h-4.5 min-w-4.5 justify-center rounded-full px-1 text-[0.6875rem] leading-none tabular-nums">
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-88 max-w-[calc(100vw-2rem)] p-2" sideOffset={8}>
        {/* Base UI requires a label to live inside its group. */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-foreground text-base font-medium">
            Notifications
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {notifications.length === 0 && (
            <p className="text-muted-foreground px-2 py-6 text-center text-base">
              No notifications yet.
            </p>
          )}
          <div className="max-h-80 overflow-y-auto">
            {notifications.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className={cn(
                  "relative flex flex-col items-start gap-1 rounded-lg py-2.5 pr-3 pl-6 whitespace-normal",
                  !n.is_read &&
                    "before:bg-highlight before:absolute before:top-4.5 before:left-2 before:size-2 before:rounded-full",
                )}
                closeOnClick={false}
                onClick={() => {
                  if (!n.is_read) handleMarkRead(n.id);
                }}
              >
                <span className="text-base leading-snug">{n.message}</span>
                <span className="text-muted-foreground text-sm">
                  {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
