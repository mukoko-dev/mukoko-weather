"use client";

import { Button } from "@/components/ui/button";
import { Monitor, Moon, Sun } from "@/lib/icons";
import { useAppStore } from "@/lib/store";
import type { ThemePreference } from "@/lib/theme";
import { useTranslate } from "@/components/i18n/LanguageProvider";

const NEXT: Record<
  ThemePreference,
  { theme: ThemePreference; icon: typeof Sun; label: string }
> = {
  system: {
    theme: "light",
    icon: Monitor,
    label: "Theme: matches your device. Switch to light",
  },
  light: { theme: "dark", icon: Sun, label: "Theme: light. Switch to dark" },
  dark: {
    theme: "system",
    icon: Moon,
    label: "Theme: dark. Switch to match your device",
  },
};

/** The light and dark button at the foot of Mzizi's sidebar. */
export function ThemeToggle() {
  const tr = useTranslate();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const { theme: next, icon: Icon, label } = NEXT[theme];
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(next)}
      aria-label={tr(label)}
      title={tr(label)}
    >
      <Icon size={20} />
    </Button>
  );
}
