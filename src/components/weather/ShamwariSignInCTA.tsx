"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SparklesIcon } from "@/lib/weather-icons";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * Accent tokens per call site. Static class strings only — Tailwind cannot
 * see dynamically built class names.
 */
const ACCENTS = {
  sodalite: {
    icon: "text-mineral-sodalite",
    surface: "border-mineral-sodalite/40",
  },
  tanzanite: {
    icon: "text-tanzanite",
    surface: "border-tanzanite/40",
  },
  // Farming (agriculture page).
  malachite: {
    icon: "text-mineral-malachite",
    surface: "border-mineral-malachite/40",
  },
} as const;

interface ShamwariSignInCTAProps {
  /** Card heading, e.g. "Shamwari Weather Insight". */
  title: string;
  /** One-line explanation shown under the heading. */
  body: string;
  accent: keyof typeof ACCENTS;
}

/**
 * Sign-in prompt shown to anonymous visitors in place of Shamwari AI output.
 * Uses the `.baobab` fauna surface and `.kudu-sm` button; returns the visitor
 * to the current page after sign-in.
 */
export function ShamwariSignInCTA({
  title,
  body,
  accent,
}: ShamwariSignInCTAProps) {
  const tr = useTranslate();
  const pathname = usePathname() ?? "/";
  const href = `/auth/signin?returnTo=${encodeURIComponent(pathname)}`;
  const tone = ACCENTS[accent];
  return (
    <section aria-label={tr(title)}>
      <div className={`baobab ${tone.surface}`}>
        <div className="flex items-center gap-2">
          <SparklesIcon size={16} className={tone.icon} />
          <h2 className="giraffe">{tr(title)}</h2>
        </div>
        <p className="gazelle mt-3">{tr(body)}</p>
        <div className="mt-4">
          <Link href={href} prefetch={false} className="kudu-sm">
            {tr("Sign in")}
          </Link>
        </div>
      </div>
    </section>
  );
}
