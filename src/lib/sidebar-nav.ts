/**
 * What the sidebar holds: the pages the header and the bottom bar don't. The
 * sidebar is Mzizi's and the same in every Mukoko app; the list is this app's.
 */
import type { SidebarSection } from "@/components/ui/mzizi-sidebar";
import { bunduAppsFor } from "@/components/ui/mzizi-footer";
import type { FLAGS } from "@/lib/feature-flags";
import {
  Clock,
  Globe,
  HelpCircle,
  Plane,
  Shield,
  Sparkles,
  Sprout,
  Wind,
} from "@/lib/icons";
import { navDestination } from "@/lib/nav-destinations";

/**
 * @param slug the place on screen. Farming and Air and sky are about a place,
 *   so without one they are left out rather than pointed at a guessed city.
 */
export function sidebarSections(
  slug: string | null,
  isEnabled: (flag: keyof typeof FLAGS) => boolean,
): SidebarSection[] {
  return [
    {
      label: "Weather",
      items: [
        ...(slug
          ? [
              { label: "Farming", href: `/${slug}/agriculture`, icon: Sprout },
              { label: "Air and sky", href: `/${slug}/atmosphere`, icon: Wind },
            ]
          : []),
        {
          label: "Past weather",
          href: navDestination("history").href,
          icon: Clock,
        },
        { label: "Countries", href: "/explore/country", icon: Globe },
        {
          label: "Aviation",
          href: navDestination("aviation").href,
          icon: Plane,
        },
        ...(isEnabled("shamwari_chat")
          ? [
              {
                label: "Ask Shamwari",
                href: navDestination("shamwari").href,
                icon: Sparkles,
              },
            ]
          : []),
      ],
    },
    {
      label: "Mukoko apps",
      items: bunduAppsFor()
        .filter((app) => app.id !== "weather")
        .map(({ name, href, icon }) => ({ label: name, href, icon })),
    },
    {
      label: "About",
      items: [
        { label: "Help", href: navDestination("help").href, icon: HelpCircle },
        {
          label: "Privacy",
          href: navDestination("privacy").href,
          icon: Shield,
        },
      ],
    },
  ];
}
