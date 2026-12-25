"use client";

import { MziziSidebar } from "@/components/ui/mzizi-sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { sidebarSections } from "@/lib/sidebar-nav";

/** Mzizi's sidebar with this app's pages. Loaded when it is first opened. */
export function SiteSidebar({ slug }: { slug: string | null }) {
  return (
    <TooltipProvider>
      <MziziSidebar
        appName="Mukoko Weather"
        brand="mukoko"
        sections={sidebarSections(slug, isFeatureEnabled)}
        collapsible="offcanvas"
      />
    </TooltipProvider>
  );
}
