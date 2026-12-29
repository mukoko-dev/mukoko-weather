"use client";

import { lazy, Suspense, useRef } from "react";
import { NotificationsBoundary } from "@/components/notifications/NotificationsBoundary";
import { useAppStore } from "@/lib/store";

// The notifications centre (the alerts list and its settings) loads when it
// is first opened, so none of it is in a page's first-load JavaScript.
const NotificationsCentre = lazy(() =>
  import("@/components/notifications/NotificationsCentre").then((m) => ({
    default: m.NotificationsCentre,
  })),
);

/**
 * The ONE place the notifications centre is mounted. The way in is the
 * Notifications row of the profile, and the open state is the store's, so a
 * second mount anywhere would open two. It hangs under the header's right end
 * from `sm` up and is a bottom sheet on phones.
 */
export function NotificationsMount() {
  const open = useAppStore((s) => s.notificationsOpen);
  const close = useAppStore((s) => s.closeNotifications);
  const anchorRef = useRef<HTMLDivElement>(null);
  if (!open) return null;
  return (
    <div
      ref={anchorRef}
      className="fixed right-4 top-[calc(63px+env(safe-area-inset-top,0px))] z-40 md:right-7 md:top-[calc(70px+env(safe-area-inset-top,0px))]"
    >
      <NotificationsBoundary onClose={close}>
        <Suspense>
          <NotificationsCentre anchorRef={anchorRef} />
        </Suspense>
      </NotificationsBoundary>
    </div>
  );
}
