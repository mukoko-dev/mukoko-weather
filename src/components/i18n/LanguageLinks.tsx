"use client";

import { MziziFooterLanguages } from "@/components/ui/mzizi-footer";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { LANGUAGE_PARAM, LANGUAGES, OFFERED_LANGUAGES } from "@/lib/language";
import { useLanguage, useTranslate } from "./LanguageProvider";

/**
 * Says that a language other than English was translated by machine, wherever
 * a warning can be read. Remove it for a language once a speaker has read
 * its warnings and safety advice.
 */
export function TranslationNote({ className }: { className?: string }) {
  const tr = useTranslate();
  if (useLanguage() === "en") return null;
  return (
    <p className={className} data-slot="translation-note">
      {tr(
        "Translated by machine and not yet checked by a native speaker. For a warning that matters, read the English too.",
      )}
    </p>
  );
}

/**
 * The other languages, at the foot of every page. Links to this page with
 * `?lang=`, so they work before the page's scripts load and a search engine can
 * follow them.
 */
export function LanguageLinks() {
  const tr = useTranslate();
  const current = useLanguage();
  if (!isFeatureEnabled("multi_language")) return null;
  return (
    <MziziFooterLanguages
      label={tr("Language")}
      languages={LANGUAGES.filter((l) =>
        OFFERED_LANGUAGES.includes(l.code),
      ).map((l) => ({
        code: l.tag,
        name: l.name,
        href: `?${LANGUAGE_PARAM}=${l.code}`,
        current: l.code === current,
      }))}
    />
  );
}
