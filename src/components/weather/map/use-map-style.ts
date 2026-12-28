"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { baseMapStyleUrl } from "@/lib/base-map";

/**
 * Resolves the base map style URL based on the user's theme preference.
 * Subscribes to OS `prefers-color-scheme` changes when theme is `"system"`.
 * Used by MapLibreMap for theme-aware base map rendering.
 */
export function useMapStyle(): string {
  return baseMapStyleUrl(useMapIsDark());
}

/**
 * Whether the map should use its dark style: the theme preference, following
 * OS `prefers-color-scheme` changes while it is `"system"`. Shared by
 * useMapStyle and the static MapPreview.
 */
export function useMapIsDark(): boolean {
  const theme = useAppStore((s) => s.theme);
  const [osDark, setOsDark] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches,
  );

  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setOsDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  return theme === "dark" || (theme === "system" && osDark);
}
