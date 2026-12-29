"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { navDestination } from "@/lib/nav-destinations";
import { useEffect, useId, useRef, useState } from "react";
import { settingsHref } from "@/lib/identity-links";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface LocationsMenuProps {
  editing: boolean;
  onToggleEditing: () => void;
}

/**
 * The "⋯" menu in the Locations header: Edit list, and links to Settings,
 * Explore, History and Aviation.
 */
export function LocationsMenu({
  editing,
  onToggleEditing,
}: LocationsMenuProps) {
  const tr = useTranslate();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const itemClass =
    "press-scale flex w-full items-center rounded-[var(--radius-sm)] px-3 py-3 min-h-[var(--touch-target-min)] text-left text-text-primary hover:bg-surface-dim";

  return (
    <div ref={wrapRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={tr("More: edit list, settings, Explore, History, Aviation")}
        onClick={() => setOpen((v) => !v)}
        className="press-scale bg-surface-card"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </Button>
      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={tr("Weather menu")}
          className="absolute right-0 top-full z-30 mt-2 w-56 rounded-[var(--radius-card)] border border-border bg-surface-card p-1 text-sm shadow-lg"
        >
          <li role="none">
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              onClick={() => {
                setOpen(false);
                onToggleEditing();
              }}
            >
              {tr(editing ? "Done editing" : "Edit list")}
            </button>
          </li>
          <li role="none">
            <Link
              href={settingsHref()}
              role="menuitem"
              prefetch={false}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              {tr("Settings")}
            </Link>
          </li>
          {(["explore", "history", "aviation"] as const).map((id) => {
            const d = navDestination(id);
            return (
              <li key={id} role="none">
                <Link
                  href={d.href}
                  role="menuitem"
                  prefetch={false}
                  className={itemClass}
                  onClick={() => setOpen(false)}
                >
                  {tr(d.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
