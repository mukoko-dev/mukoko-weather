"use client";

import { MziziSidebar } from "@/components/ui/mzizi-sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { sidebarSections } from "@/lib/sidebar-nav";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/** Mzizi's sidebar with this app's pages. Loaded when it is first opened. */
export function SiteSidebar({ slug }: { slug: string | null }) {
  const tr = useTranslate();
  return (
    <TooltipProvider>
      <MziziSidebar
        appName="Mukoko Weather"
        brand="mukoko"
        sections={sidebarSections(slug, isFeatureEnabled).map((section) => ({
          ...section,
          label: tr(section.label),
          items: section.items.map((item) => ({
            ...item,
            label: tr(item.label),
          })),
        }))}
        collapsible="offcanvas"
      />
    </TooltipProvider>
  );
}
