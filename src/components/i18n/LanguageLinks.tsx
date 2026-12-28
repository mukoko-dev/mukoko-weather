"use client";

import { isFeatureEnabled } from "@/lib/feature-flags";
import { LANGUAGE_PARAM, LANGUAGES, OFFERED_LANGUAGES } from "@/lib/language";
import { useLanguage, useTranslate } from "./LanguageProvider";

/**
 * The other languages, at the foot of every page: a reader who lands in a
 * language they do not read finds their own under its own name. Plain links to
 * this page with `?lang=`, so they work before the page's scripts load and a
 * search engine can follow them.
 */
export function LanguageLinks({ className }: { className?: string }) {
  const tr = useTranslate();
  const current = useLanguage();
  if (!isFeatureEnabled("multi_language")) return null;
  return (
    <nav aria-label={tr("Language")} className={className}>
      <ul className="flex flex-wrap gap-x-4">
        {LANGUAGES.filter((l) => OFFERED_LANGUAGES.includes(l.code)).map(
          (l) => (
            <li key={l.code}>
              <a
                href={`?${LANGUAGE_PARAM}=${l.code}`}
                lang={l.tag}
                hrefLang={l.tag}
                aria-current={l.code === current ? "true" : undefined}
                className="dik-dik transition-colors hover:text-text-secondary aria-[current]:font-semibold aria-[current]:text-text-primary"
              >
                {l.name}
              </a>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
