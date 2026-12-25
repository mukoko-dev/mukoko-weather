"use client";

import { useCallback, type MouseEvent } from "react";
import { useRouter } from "next/navigation";

/**
 * Mzizi's rows and buttons are plain links. Inside the app a plain press on
 * one is a page change without a reload; a new tab, a download, sign-in and
 * other sites stay the browser's own business.
 */
export function inAppHref(event: {
  target: EventTarget | null;
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
}): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = (event.target as Element | null)?.closest?.("a[href]");
  const href = link?.getAttribute("href");
  if (!link || !href?.startsWith("/") || href.startsWith("//")) return null;
  if (link.hasAttribute("target") || link.hasAttribute("download")) return null;
  if (/^\/(auth|api)(\/|\?|$)/.test(href)) return null;
  return href;
}

/** The click handler for an element that holds Mzizi's plain links. */
export function useInAppLinks() {
  const router = useRouter();
  return useCallback(
    (event: MouseEvent) => {
      const href = inAppHref(event);
      if (!href) return;
      event.preventDefault();
      router.push(href);
    },
    [router],
  );
}
