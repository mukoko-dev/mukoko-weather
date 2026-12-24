"use client";

import { useEffect } from "react";
import { MziziSidebar } from "@/components/ui/mzizi-sidebar";
import { useSidebar } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { sidebarSections } from "@/lib/sidebar-nav";

/** Mzizi's sidebar with this app's pages. Loaded when it is first opened. */
export function SiteSidebar({ slug }: { slug: string | null }) {
  const { setOpenMobile } = useSidebar();
  // Mzizi's sidebar closes itself when the page changes, and counts its own
  // first render as one. It is only ever loaded because it was opened, so it
  // is opened again here (a parent's effect runs after its child's).
  useEffect(() => setOpenMobile(true), [setOpenMobile]);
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
