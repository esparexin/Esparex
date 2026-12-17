"use client";
import React, { useState } from "react";
import { type Notification } from "@/lib/api/user/notifications";

export interface NotificationDrawerProps {
  notifications: Notification[];
  unreadCount: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  onMarkRead?: (id: string) => Promise<void>;
  onMarkAllRead?: () => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onSelect?: (notification: Notification) => void;
}

export function useNotificationDrawerModel({
  notifications,
  unreadCount,
  open,
  onOpenChange,
  trigger,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onSelect,
}: NotificationDrawerProps) {

  const [swipedId, setSwipedId] = useState<string | null>(null);

  const handleTouchStart = (id: string, e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    const startX = touch.clientX;

    const handleTouchMove = (moveEvent: TouchEvent) => {
      const moveTouch = moveEvent.touches[0];
      if (!moveTouch) return;
      const currentX = moveTouch.clientX;
      const diffX = startX - currentX;

      if (diffX > 40) {
        setSwipedId(id);
      } else if (diffX < -40) {
        setSwipedId(null);
      }
    };

    const handleTouchEnd = () => {
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };

    window.addEventListener("touchmove", handleTouchMove);
    window.addEventListener("touchend", handleTouchEnd);
  };

    return {
        notifications, unreadCount, open, onOpenChange, trigger, onMarkRead, onMarkAllRead, onDelete,
        onSelect, swipedId, setSwipedId, handleTouchStart,
    };
}
