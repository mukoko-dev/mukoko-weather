"use client";

import { useChromeClaimed } from "@/components/layout/chrome-context";
import { BrandMark } from "@/components/ui/app-brand-mark";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * The header's own height, mark and icon group while a page loads. Renders
 * nothing while the root layout's persistent header is mounted.
 */
export function HeaderSkeleton() {
  const tr = useTranslate();
  if (useChromeClaimed()) return null;
  return (
    <header
      className="sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)]"
      role="banner"
      aria-label={tr("Loading header")}
    >
      <div className="flex h-[63px] items-center justify-between gap-3 px-4 md:h-[70px] md:px-7">
        <BrandMark brand="mukoko" loading="eager" decorative />
        <div
          className="h-[51px] w-[147px] shrink-0 rounded-full bg-primary/10"
          aria-hidden="true"
        />
      </div>
    </header>
  );
}
