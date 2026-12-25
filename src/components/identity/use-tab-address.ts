"use client";

/**
 * The tab and the open section of a Profile or Settings page, kept in the
 * address: every tab can be linked to, and Back returns to the one before.
 * Tabs change without asking the server for the page again.
 */

import { useCallback, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function useTabAddress<T extends string>(
  tabs: readonly { id: T }[],
): {
  tab: T;
  section: string | null;
  openTab: (id: string) => void;
  openSection: (id: string) => void;
  closeSection: () => void;
} {
  const pathname = usePathname() ?? "/";
  const params = useSearchParams();
  const asked = params?.get("tab");
  const tab = tabs.find((t) => t.id === asked)?.id ?? tabs[0].id;
  const section = params?.get("section") ?? null;
  // Whether this page put the open section in the history: then Back closes it.
  const openedHere = useRef(false);

  const address = useCallback(
    (nextTab: string, nextSection?: string) => {
      const query = new URLSearchParams();
      if (nextTab !== tabs[0].id) query.set("tab", nextTab);
      if (nextSection) query.set("section", nextSection);
      const search = query.toString();
      return search ? `${pathname}?${search}` : pathname;
    },
    [pathname, tabs],
  );

  const openTab = (id: string) => {
    if (id === tab && !section) return;
    openedHere.current = false;
    window.history.pushState(null, "", address(id));
  };

  const openSection = (id: string) => {
    openedHere.current = true;
    window.history.pushState(null, "", address(tab, id));
  };

  const closeSection = () => {
    if (openedHere.current) {
      openedHere.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, "", address(tab));
    }
  };

  return { tab, section, openTab, openSection, closeSection };
}
