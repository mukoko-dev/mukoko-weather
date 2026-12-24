// Vendored from the Mzizi registry (`mzizi-icons`, 4.61.0) and only
// reformatted: change it there, not here.
import * as React from "react";
import type { LucideProps } from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   NYUCHI ICONS — N1 Vertical Node
   Mzizi's own icon set for React. Import icons from here, not lucide-react.
   
   Usage:
     import { icons, Icon } from "@/lib/icons"
     <Icon name="success" size="md" />
     <icons.ArrowRight className="size-4" />

   No "use client": the module only exports icons and defines
   stateless components, so a Server Component may import it. Next's
   flight loader rejects `export * from "lucide-react"` inside a client
   boundary when a server module imports it (#543), and a client
   component that imports this module still gets client copies.
   ═══════════════════════════════════════════════════════════════ */

// ── Icon Size System ────────────────────────────────────────────

export const ICON_SIZES = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

export type IconSize = keyof typeof ICON_SIZES;

// ── Mzizi's own icons, under the names everyone already imports ──
// `import { Bell } from "@/lib/icons"` draws Mzizi's bell. The names are Lucide's, so nothing that
// imports them has to change. The set is drawn once, in site-icons.ts, and the region below is
// written from it: edit the glyph there and run `pnpm icons:sync`.

/** The props every icon takes. The same as Lucide's, so an icon fits wherever a `LucideIcon` does. */
type MziziIconProps = LucideProps;

/**
 * One stroke icon: a 24px grid at 1.75 weight, round caps and joins, in `currentColor`. Hidden from
 * assistive technology unless it is named (`aria-label`, `aria-labelledby`, `role` or `title`) or
 * has children, as Lucide's icons are.
 */
function glyph(name: string, d: string) {
  const Glyph = React.forwardRef<SVGSVGElement, MziziIconProps>(function Glyph(
    {
      size = 24,
      color = "currentColor",
      strokeWidth = 1.75,
      absoluteStrokeWidth,
      children,
      ...props
    },
    ref,
  ) {
    const named =
      children != null ||
      "title" in props ||
      props.role != null ||
      props["aria-label"] != null ||
      props["aria-labelledby"] != null;
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={
          absoluteStrokeWidth
            ? (Number(strokeWidth) * 24) / Number(size)
            : strokeWidth
        }
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={named ? undefined : "true"}
        data-icon={name}
        {...props}
      >
        <path d={d} />
        {children}
      </svg>
    );
  });
  Glyph.displayName = name;
  return Glyph;
}

// BEGIN GENERATED: icons (pnpm icons:sync)

const ArrowRightGlyph = /* @__PURE__ */ glyph(
  "arrow-right",
  "M17 8l4 4m0 0l-4 4m4-4H3",
);
const ArrowUpRightGlyph = /* @__PURE__ */ glyph(
  "arrow-up-right",
  "M7 17L17 7M17 7H7M17 7v10",
);
const CheckGlyph = /* @__PURE__ */ glyph("check", "M5 13l4 4L19 7");
const ChevronDownGlyph = /* @__PURE__ */ glyph(
  "chevron-down",
  "M19 9l-7 7-7-7",
);
const ChevronRightGlyph = /* @__PURE__ */ glyph(
  "chevron-right",
  "M9 5l7 7-7 7",
);
const ExternalGlyph = /* @__PURE__ */ glyph(
  "external",
  "M11 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M15 4h5v5M20 4l-8.5 8.5",
);
const CloseGlyph = /* @__PURE__ */ glyph("close", "M6 18L18 6M6 6l12 12");
const MenuGlyph = /* @__PURE__ */ glyph("menu", "M4 6h16M4 12h16M4 18h16");
const PlusGlyph = /* @__PURE__ */ glyph("plus", "M12 5v14M5 12h14");
const MinusGlyph = /* @__PURE__ */ glyph("minus", "M5 12h14");
const MoreGlyph = /* @__PURE__ */ glyph(
  "more",
  "M4.6 11.6h0.8v0.8h-0.8zM11.6 11.6h0.8v0.8h-0.8zM18.6 11.6h0.8v0.8h-0.8z",
);
const SearchGlyph = /* @__PURE__ */ glyph(
  "search",
  "M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.6 15.6l5 5",
);
const CodeGlyph = /* @__PURE__ */ glyph(
  "code",
  "M8.5 7l-5 5 5 5M15.5 7l5 5-5 5",
);
const TerminalGlyph = /* @__PURE__ */ glyph(
  "terminal",
  "M4 17l6-5-6-5M12 19h8",
);
const HomeGlyph = /* @__PURE__ */ glyph(
  "home",
  "M3 11l9-7 9 7M5 10v8a2 2 0 002 2h3v-6h4v6h3a2 2 0 002-2v-8",
);
const UserGlyph = /* @__PURE__ */ glyph(
  "user",
  "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0",
);
const UsersGlyph = /* @__PURE__ */ glyph(
  "users",
  "M9 11a4 4 0 100-8 4 4 0 000 8zM2 20a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M18 13.5a7 7 0 014 6.5",
);
const BuildingGlyph = /* @__PURE__ */ glyph(
  "building",
  "M4 21V5a2 2 0 012-2h8a2 2 0 012 2v16M16 9h2a2 2 0 012 2v10M3 21h18M8 7h4M8 11h4M8 15h4",
);
const NewspaperGlyph = /* @__PURE__ */ glyph(
  "newspaper",
  "M4 5h13v14a2 2 0 002 2H6a2 2 0 01-2-2V5zM17 9h3v10a2 2 0 01-2 2M8 9h5M8 13h5M8 17h3",
);
const CalendarGlyph = /* @__PURE__ */ glyph(
  "calendar",
  "M6 6h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2zM4 10h16M8 3v4M16 3v4",
);
const GlobeGlyph = /* @__PURE__ */ glyph(
  "globe",
  "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18",
);
const TruckGlyph = /* @__PURE__ */ glyph(
  "truck",
  "M4 6h8a2 2 0 012 2v8H4a2 2 0 01-2-2V8a2 2 0 012-2zM14 9h4l4 4v1a2 2 0 01-2 2h-6M6 19a2 2 0 100-4 2 2 0 000 4zM18 19a2 2 0 100-4 2 2 0 000 4z",
);
const BagGlyph = /* @__PURE__ */ glyph(
  "bag",
  "M5 8h14l-.86 11.15A2 2 0 0116.15 21h-8.3a2 2 0 01-1.99-1.85L5 8zM9 8V6a3 3 0 016 0v2",
);
const CloudGlyph = /* @__PURE__ */ glyph(
  "cloud",
  "M7 18a4 4 0 01-.5-7.97A6 6 0 0118 9a4.5 4.5 0 01-.5 9H7z",
);
const KeyGlyph = /* @__PURE__ */ glyph(
  "key",
  "M8 15a4 4 0 100-8 4 4 0 000 8zM12 11h9M18 11v3M15 11v2",
);
const ShieldCheckGlyph = /* @__PURE__ */ glyph(
  "shield-check",
  "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4",
);
const ChartGlyph = /* @__PURE__ */ glyph(
  "chart",
  "M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3",
);
const SparklesGlyph = /* @__PURE__ */ glyph(
  "sparkles",
  "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z",
);
const SlidersGlyph = /* @__PURE__ */ glyph(
  "sliders",
  "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4",
);
const HelpGlyph = /* @__PURE__ */ glyph(
  "help",
  "M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01",
);
const InfoGlyph = /* @__PURE__ */ glyph(
  "info",
  "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01",
);
const WarningGlyph = /* @__PURE__ */ glyph(
  "warning",
  "M12 3.5l9.5 16.5h-19L12 3.5zM12 10v4M12 17h.01",
);
const PanelLeftGlyph = /* @__PURE__ */ glyph(
  "panel-left",
  "M6 4h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2zM9 4v16",
);
const ChevronsUpDownGlyph = /* @__PURE__ */ glyph(
  "chevrons-up-down",
  "M8 9l4-4 4 4M8 15l4 4 4-4",
);
const LogInGlyph = /* @__PURE__ */ glyph(
  "log-in",
  "M15 4h2a2 2 0 012 2v12a2 2 0 01-2 2h-2M10 8l4 4-4 4M14 12H4",
);
const LaptopGlyph = /* @__PURE__ */ glyph(
  "laptop",
  "M6 5h12a1.5 1.5 0 011.5 1.5V16h-15V6.5A1.5 1.5 0 016 5zM2.5 19h19",
);
const LogOutGlyph = /* @__PURE__ */ glyph(
  "log-out",
  "M9 4H7a2 2 0 00-2 2v12a2 2 0 002 2h2M15 8l4 4-4 4M19 12H9",
);
const BookGlyph = /* @__PURE__ */ glyph(
  "book",
  "M4 5a2 2 0 012-2h11a2 2 0 012 2v12H6a2 2 0 00-2 2V5zM4 19a2 2 0 002 2h11a2 2 0 002-2v-2",
);
const InboxGlyph = /* @__PURE__ */ glyph(
  "inbox",
  "M3 13l3-8h12l3 8v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4zM3 13h5l1 3h6l1-3h5",
);
const ActivityGlyph = /* @__PURE__ */ glyph(
  "activity",
  "M3 12h4l3-8 4 16 3-8h4",
);
const WalletGlyph = /* @__PURE__ */ glyph(
  "wallet",
  "M16.5 7.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.5a2 2 0 0 0-2-2H6.5M20 11.5h-3.8a2.2 2.2 0 0 0 0 4.4H20",
);
const MapPinGlyph = /* @__PURE__ */ glyph(
  "map-pin",
  "M12 21s7-6.1 7-11a7 7 0 10-14 0c0 4.9 7 11 7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
);
const ListGlyph = /* @__PURE__ */ glyph(
  "list",
  "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
);
const FileGlyph = /* @__PURE__ */ glyph(
  "file",
  "M14 3H8a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2V7l-4-4zM14 3v4h4M9 13h6M9 17h6",
);
const WorkflowGlyph = /* @__PURE__ */ glyph(
  "workflow",
  "M5 4h4a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM15 14h4a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM7 10v4a3 3 0 0 0 3 3h3.5",
);
const BadgeCheckGlyph = /* @__PURE__ */ glyph(
  "badge-check",
  "M9 12l2 2 4-4M12 3l2.4 1.8 3-.3.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.3L12 21l-2.4-1.8-3 .3-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .3L12 3z",
);
const MessageGlyph = /* @__PURE__ */ glyph(
  "message",
  "M6 5h12a2 2 0 012 2v7a2 2 0 01-2 2H8l-4 4V7a2 2 0 012-2z",
);
const HeartGlyph = /* @__PURE__ */ glyph(
  "heart",
  "M12 20s-8.5-4.9-8.5-11a4.7 4.7 0 018.5-2.8A4.7 4.7 0 0120.5 9c0 6.1-8.5 11-8.5 11z",
);
const FlameGlyph = /* @__PURE__ */ glyph(
  "flame",
  "M12 21a6 6 0 006-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 006 6z",
);
const TargetGlyph = /* @__PURE__ */ glyph(
  "target",
  "M12 21a9 9 0 100-18 9 9 0 000 18zM12 15a3 3 0 100-6 3 3 0 000 6z",
);
const ClipboardGlyph = /* @__PURE__ */ glyph(
  "clipboard",
  "M10 3h4a1 1 0 011 1v1a1 1 0 01-1 1h-4a1 1 0 01-1-1V4a1 1 0 011-1zM7 4.5a2 2 0 00-2 2V19a2 2 0 002 2h10a2 2 0 002-2V6.5a2 2 0 00-2-2M9 12h6M9 16h4",
);
const ServerGlyph = /* @__PURE__ */ glyph(
  "server",
  "M6 4h12a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2zM6 14h12a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2a2 2 0 012-2zM8 7h.01M8 17h.01",
);
const TrashGlyph = /* @__PURE__ */ glyph(
  "trash",
  "M4 7h16M10 11v6M14 11v6M6 7l.87 12.14A2 2 0 008.86 21h6.28a2 2 0 001.99-1.86L18 7M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2",
);
const ImageGlyph = /* @__PURE__ */ glyph(
  "image",
  "M6 5h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2zM4 15l4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 100-.01",
);
const LayersGlyph = /* @__PURE__ */ glyph(
  "layers",
  "M12 4.5l9 5-9 5-9-5 9-5zM3 14.5l9 5 9-5",
);
const MailGlyph = /* @__PURE__ */ glyph(
  "mail",
  "M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2zM3 8l9 6 9-6",
);
const GridGlyph = /* @__PURE__ */ glyph(
  "grid",
  "M5.5 4h4A1.5 1.5 0 0111 5.5v4A1.5 1.5 0 019.5 11h-4A1.5 1.5 0 014 9.5v-4A1.5 1.5 0 015.5 4zM14.5 4h4A1.5 1.5 0 0120 5.5v4a1.5 1.5 0 01-1.5 1.5h-4A1.5 1.5 0 0113 9.5v-4A1.5 1.5 0 0114.5 4zM5.5 13h4a1.5 1.5 0 011.5 1.5v4A1.5 1.5 0 019.5 20h-4A1.5 1.5 0 014 18.5v-4A1.5 1.5 0 015.5 13zM14.5 13h4a1.5 1.5 0 011.5 1.5v4a1.5 1.5 0 01-1.5 1.5h-4a1.5 1.5 0 01-1.5-1.5v-4a1.5 1.5 0 011.5-1.5z",
);
const DownloadGlyph = /* @__PURE__ */ glyph(
  "download",
  "M12 4v11m0 0l-4-4m4 4l4-4M5 20h14",
);
const UploadGlyph = /* @__PURE__ */ glyph(
  "upload",
  "M12 20V9m0 0l-4 4m4-4l4 4M5 4h14",
);
const CopyGlyph = /* @__PURE__ */ glyph(
  "copy",
  "M11 9h7a2 2 0 012 2v7a2 2 0 01-2 2h-7a2 2 0 01-2-2v-7a2 2 0 012-2zM5 15a1 1 0 01-1-1V5a1 1 0 011-1h9a1 1 0 011 1",
);
const SunGlyph = /* @__PURE__ */ glyph(
  "sun",
  "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66 5.66l1.41 1.41M4.93 4.93l1.41 1.41m11.32 0l1.41-1.41M4.93 19.07l1.41-1.41M12 17a5 5 0 100-10 5 5 0 000 10z",
);
const MoonGlyph = /* @__PURE__ */ glyph(
  "moon",
  "M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z",
);
const SparkleGlyph = /* @__PURE__ */ glyph(
  "sparkle",
  "M12 4l2.1 5.9L20 12l-5.9 2.1L12 20l-2.1-5.9L4 12l5.9-2.1L12 4z",
);
const ShieldGlyph = /* @__PURE__ */ glyph(
  "shield",
  "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z",
);
const StarGlyph = /* @__PURE__ */ glyph(
  "star",
  "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z",
);
const TrendingUpGlyph = /* @__PURE__ */ glyph(
  "trending-up",
  "M3 16.5l4.9-4.9a1.6 1.6 0 0 1 2.2 0l2.3 2.3a1.6 1.6 0 0 0 2.2 0L21 7.5M15.8 7H21v5.2",
);
const HistoryGlyph = /* @__PURE__ */ glyph(
  "history",
  "M4.7 9.2A8 8 0 1 1 12 20a8 8 0 0 1-7.3-4.8M4 4.6v4.6h4.6M12 8v4.2l2.8 1.8",
);
const PhoneGlyph = /* @__PURE__ */ glyph(
  "phone",
  "M5 4h3.5l1.5 4.5-2.2 1.4a11 11 0 006.3 6.3l1.4-2.2 4.5 1.5V19a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z",
);
const AwardGlyph = /* @__PURE__ */ glyph(
  "award",
  "M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 13.9L7 21l5-2.5 5 2.5-1.5-7.1",
);
const BanGlyph = /* @__PURE__ */ glyph(
  "ban",
  "M12 21a9 9 0 100-18 9 9 0 000 18zM5.6 5.6l12.8 12.8",
);
const FlowerGlyph = /* @__PURE__ */ glyph(
  "flower",
  "M12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM12 9.5a3 3 0 113-3c0 1.4-1.3 2.4-3 3zM12 9.5a3 3 0 10-3-3c0 1.4 1.3 2.4 3 3zM12 14.5a3 3 0 103 3c0-1.4-1.3-2.4-3-3zM12 14.5a3 3 0 11-3 3c0-1.4 1.3-2.4 3-3z",
);
const ArrowLeftGlyph = /* @__PURE__ */ glyph(
  "arrow-left",
  "M7 8l-4 4m0 0l4 4m-4-4h18",
);
const ArrowUpGlyph = /* @__PURE__ */ glyph(
  "arrow-up",
  "M8 7l4-4m0 0l4 4m-4-4v18",
);
const ArrowDownGlyph = /* @__PURE__ */ glyph(
  "arrow-down",
  "M8 17l4 4m0 0l4-4m-4 4V3",
);
const ArrowDownLeftGlyph = /* @__PURE__ */ glyph(
  "arrow-down-left",
  "M17 7L7 17M17 17H7M7 7v10",
);
const ArrowsLeftRightGlyph = /* @__PURE__ */ glyph(
  "arrows-left-right",
  "M4 9.5h16L15.5 5M20 14.5H4L8.5 19",
);
const ArrowsUpDownGlyph = /* @__PURE__ */ glyph(
  "arrows-up-down",
  "M9.5 20V4L5 8.5M14.5 4v16l4.5-4.5",
);
const ChevronLeftGlyph = /* @__PURE__ */ glyph(
  "chevron-left",
  "M15 5l-7 7 7 7",
);
const ChevronUpGlyph = /* @__PURE__ */ glyph("chevron-up", "M5 15l7-7 7 7");
const MoreVerticalGlyph = /* @__PURE__ */ glyph(
  "more-vertical",
  "M11.6 4.6h0.8v0.8h-0.8zM11.6 11.6h0.8v0.8h-0.8zM11.6 18.6h0.8v0.8h-0.8z",
);
const LinkGlyph = /* @__PURE__ */ glyph(
  "link",
  "M10.5 16H7.5a4 4 0 0 1 0-8H11a4 4 0 0 1 4 4M13.5 8h3a4 4 0 0 1 0 8H13a4 4 0 0 1-4-4",
);
const FilterGlyph = /* @__PURE__ */ glyph(
  "filter",
  "M5.4 4.5h13.2a1.2 1.2 0 0 1 0.9 2L14 12.8v5a1 1 0 0 1-0.55 0.9l-2 1A1 1 0 0 1 10 18.8v-6L4.5 6.5a1.2 1.2 0 0 1 0.9-2z",
);
const ShareGlyph = /* @__PURE__ */ glyph(
  "share",
  "M6 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.5 12c4.2 0 2.8-6 7-6M8.5 12c4.2 0 2.8 6 7 6",
);
const ShareUpGlyph = /* @__PURE__ */ glyph(
  "share-up",
  "M12 15V3.5M8 7l4-3.5L16 7M8 10.5H7a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5a2 2 0 0 0-2-2h-1",
);
const PencilGlyph = /* @__PURE__ */ glyph(
  "pencil",
  "M15.3 5a2.1 2.1 0 0 1 3 0l0.7 0.7a2.1 2.1 0 0 1 0 3L8.9 18.8 4 20l1.2-4.9L15.3 5zM13.2 7.1l3.7 3.7",
);
const EditGlyph = /* @__PURE__ */ glyph(
  "edit",
  "M11 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M17.3 4.3a1.7 1.7 0 0 1 2.4 2.4l-6.6 6.6-3.3 0.9 0.9-3.3 6.6-6.6z",
);
const SaveGlyph = /* @__PURE__ */ glyph(
  "save",
  "M6 4h9.2a2 2 0 0 1 1.4 0.6l2.8 2.8a2 2 0 0 1 0.6 1.4V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 4v3.5a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V4M8 20v-5a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 15v5",
);
const RefreshGlyph = /* @__PURE__ */ glyph(
  "refresh",
  "M4.2 10.5a8 8 0 0 1 14-3.7L20 8.8M20 4.3v4.5h-4.5M19.8 13.5a8 8 0 0 1-14 3.7L4 15.2M4 19.7v-4.5h4.5",
);
const RotateCcwGlyph = /* @__PURE__ */ glyph(
  "rotate-ccw",
  "M4.7 9.2A8 8 0 1 1 12 20a8 8 0 0 1-7.3-4.8M4 4.6v4.6h4.6",
);
const SendGlyph = /* @__PURE__ */ glyph(
  "send",
  "M19.4 3.6L3.9 9.4a0.8 0.8 0 0 0 0 1.5l6.4 2.8 2.8 6.4a0.8 0.8 0 0 0 1.5 0l5.8-15.5a0.8 0.8 0 0 0-1-1zM10.3 13.7l3.7-3.7",
);
const ReplyGlyph = /* @__PURE__ */ glyph(
  "reply",
  "M9 6.5L4 11.5l5 5M4 11.5h9.5a6.5 6.5 0 0 1 6.5 6.5v0.5",
);
const ForwardGlyph = /* @__PURE__ */ glyph(
  "forward",
  "M15 6.5L20 11.5l-5 5M20 11.5h-9.5a6.5 6.5 0 0 0-6.5 6.5v0.5",
);
const PlayGlyph = /* @__PURE__ */ glyph(
  "play",
  "M7.5 5.8v12.4a1.2 1.2 0 0 0 1.8 1l10-6.2a1.2 1.2 0 0 0 0-2L9.3 4.8a1.2 1.2 0 0 0-1.8 1z",
);
const PauseGlyph = /* @__PURE__ */ glyph(
  "pause",
  "M7.3 5h1.4a1.3 1.3 0 0 1 1.3 1.3v11.4a1.3 1.3 0 0 1-1.3 1.3h-1.4a1.3 1.3 0 0 1-1.3-1.3v-11.4a1.3 1.3 0 0 1 1.3-1.3zM15.3 5h1.4a1.3 1.3 0 0 1 1.3 1.3v11.4a1.3 1.3 0 0 1-1.3 1.3h-1.4a1.3 1.3 0 0 1-1.3-1.3v-11.4a1.3 1.3 0 0 1 1.3-1.3z",
);
const SquareGlyph = /* @__PURE__ */ glyph(
  "square",
  "M7.5 5h9a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-9a2.5 2.5 0 0 1-2.5-2.5v-9a2.5 2.5 0 0 1 2.5-2.5z",
);
const SkipForwardGlyph = /* @__PURE__ */ glyph(
  "skip-forward",
  "M5.5 6.6v10.8a0.9 0.9 0 0 0 1.4 0.75l8.2-5.4a0.9 0.9 0 0 0 0-1.5L6.9 5.85a0.9 0.9 0 0 0-1.4 0.75zM19 5.5v13",
);
const SkipBackGlyph = /* @__PURE__ */ glyph(
  "skip-back",
  "M18.5 6.6v10.8a0.9 0.9 0 0 1-1.4 0.75l-8.2-5.4a0.9 0.9 0 0 1 0-1.5L17.1 5.85a0.9 0.9 0 0 1 1.4 0.75zM5 5.5v13",
);
const VolumeGlyph = /* @__PURE__ */ glyph(
  "volume",
  "M4 10.5v3a1 1 0 0 0 1 1h2.6l3.8 3.4a0.7 0.7 0 0 0 1.1-0.5V6.6a0.7 0.7 0 0 0-1.1-0.5L7.6 9.5H5a1 1 0 0 0-1 1zM16 9.4a3.7 3.7 0 0 1 0 5.2M18.6 6.8a7.4 7.4 0 0 1 0 10.4",
);
const VolumeOffGlyph = /* @__PURE__ */ glyph(
  "volume-off",
  "M4 10.5v3a1 1 0 0 0 1 1h2.6l3.8 3.4a0.7 0.7 0 0 0 1.1-0.5V6.6a0.7 0.7 0 0 0-1.1-0.5L7.6 9.5H5a1 1 0 0 0-1 1zM16.5 9.8l4.4 4.4M20.9 9.8l-4.4 4.4",
);
const MaximizeGlyph = /* @__PURE__ */ glyph(
  "maximize",
  "M14.5 4H20v5.5M20 4l-6.2 6.2M9.5 20H4v-5.5M4 20l6.2-6.2",
);
const MinimizeGlyph = /* @__PURE__ */ glyph(
  "minimize",
  "M19.7 10.2h-5.9V4.3M13.8 10.2L20 4M4.3 13.8h5.9v5.9M10.2 13.8L4 20",
);
const CheckCircleGlyph = /* @__PURE__ */ glyph(
  "check-circle",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.3 12.3l2.6 2.6 4.8-5.3",
);
const CloseCircleGlyph = /* @__PURE__ */ glyph(
  "close-circle",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.3 9.3l5.4 5.4M14.7 9.3l-5.4 5.4",
);
const AlertCircleGlyph = /* @__PURE__ */ glyph(
  "alert-circle",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5v5M12 16h0.01",
);
const CloseOctagonGlyph = /* @__PURE__ */ glyph(
  "close-octagon",
  "M9.2 3.5h5.6a2 2 0 0 1 1.4 0.6l3.7 3.7a2 2 0 0 1 0.6 1.4v5.6a2 2 0 0 1-0.6 1.4l-3.7 3.7a2 2 0 0 1-1.4 0.6H9.2a2 2 0 0 1-1.4-0.6l-3.7-3.7a2 2 0 0 1-0.6-1.4V9.2a2 2 0 0 1 0.6-1.4l3.7-3.7a2 2 0 0 1 1.4-0.6zM9.5 9.5l5 5M14.5 9.5l-5 5",
);
const LoaderGlyph = /* @__PURE__ */ glyph(
  "loader",
  "M12 3.5a8.5 8.5 0 1 0 8.5 8.5",
);
const ClockGlyph = /* @__PURE__ */ glyph(
  "clock",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.2l3.2 1.9",
);
const TimerGlyph = /* @__PURE__ */ glyph(
  "timer",
  "M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM9.5 3h5M12 13.5l2.8-2.8",
);
const HourglassGlyph = /* @__PURE__ */ glyph(
  "hourglass",
  "M6 3.5h12M6 20.5h12M7.5 3.5v2.8c0 3 4.5 3.7 4.5 5.7s-4.5 2.7-4.5 5.7v2.8M16.5 3.5v2.8c0 3-4.5 3.7-4.5 5.7s4.5 2.7 4.5 5.7v2.8",
);
const ThumbsUpGlyph = /* @__PURE__ */ glyph(
  "thumbs-up",
  "M7.5 11.2l3.4-6.7a1.9 1.9 0 0 1 3.5 1.4L13.5 10h4.6a2.2 2.2 0 0 1 2.1 2.7l-1.3 5.6a2.2 2.2 0 0 1-2.1 1.7H7.5M4.5 10.7h2a1 1 0 0 1 1 1v7.3a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-7.3a1 1 0 0 1 1-1z",
);
const ThumbsDownGlyph = /* @__PURE__ */ glyph(
  "thumbs-down",
  "M16.5 12.8l-3.4 6.7a1.9 1.9 0 0 1-3.5-1.4L10.5 14h-4.6a2.2 2.2 0 0 1-2.1-2.7l1.3-5.6a2.2 2.2 0 0 1 2.1-1.7H16.5M19.5 13.3h-2a1 1 0 0 1-1-1v-7.3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v7.3a1 1 0 0 1-1 1z",
);
const FlagGlyph = /* @__PURE__ */ glyph(
  "flag",
  "M5.5 21V4.2M5.5 5c4.3-2.4 8 2.2 13.5 0v9c-5.5 2.2-9.2-2.4-13.5 0",
);
const BookmarkGlyph = /* @__PURE__ */ glyph(
  "bookmark",
  "M8 3.5h8a2 2 0 0 1 2 2v13.6a0.8 0.8 0 0 1-1.3 0.6L12 16l-4.7 3.7a0.8 0.8 0 0 1-1.3-0.6V5.5a2 2 0 0 1 2-2z",
);
const MessageCircleGlyph = /* @__PURE__ */ glyph(
  "message-circle",
  "M5.1 16.7A8.3 8.3 0 1 1 12 20.3a8.4 8.4 0 0 1-3.5-0.75L4 20.5l1.1-3.8z",
);
const BellGlyph = /* @__PURE__ */ glyph(
  "bell",
  "M6 11a6 6 0 0 1 12 0v3.2c0 0.8 0.3 1.5 0.9 2.1l0.4 0.4a0.8 0.8 0 0 1-0.6 1.3H5.3a0.8 0.8 0 0 1-0.6-1.3l0.4-0.4c0.6-0.6 0.9-1.3 0.9-2.1V11zM10 21h4",
);
const BellOffGlyph = /* @__PURE__ */ glyph(
  "bell-off",
  "M9.2 5.7A6 6 0 0 1 18 11v3M6.3 9.2A6 6 0 0 0 6 11v3.2c0 0.8-0.3 1.5-0.9 2.1l-0.4 0.4a0.8 0.8 0 0 0 0.6 1.3H15M10 21h4M4 4l16 16",
);
const VideoGlyph = /* @__PURE__ */ glyph(
  "video",
  "M6 6.5h6.5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-6.5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM15.5 11l3.9-2.7a1 1 0 0 1 1.6 0.8v5.8a1 1 0 0 1-1.6 0.8L15.5 13",
);
const AtSignGlyph = /* @__PURE__ */ glyph(
  "at-sign",
  "M12 15.7a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4zM15.7 8.3v4.6a2.65 2.65 0 0 0 5.3 0V12a9 9 0 1 0-3.7 7.3",
);
const RssGlyph = /* @__PURE__ */ glyph(
  "rss",
  "M5 4.5A14.5 14.5 0 0 1 19.5 19M5 10.5a8.5 8.5 0 0 1 8.5 8.5M6 18h0.01",
);
const HashGlyph = /* @__PURE__ */ glyph(
  "hash",
  "M10 4L7.5 20M16.5 4L14 20M4.5 9h16M3.5 15h16",
);
const UserPlusGlyph = /* @__PURE__ */ glyph(
  "user-plus",
  "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 20a7 7 0 0 1 14 0M19 8v6M16 11h6",
);
const UserCheckGlyph = /* @__PURE__ */ glyph(
  "user-check",
  "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 20a7 7 0 0 1 14 0M16.5 11.3l1.9 1.9 3.3-3.9",
);
const UserXGlyph = /* @__PURE__ */ glyph(
  "user-x",
  "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 20a7 7 0 0 1 14 0M17 9l4.5 4.5M21.5 9L17 13.5",
);
const LockGlyph = /* @__PURE__ */ glyph(
  "lock",
  "M7.2 10.5h9.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-9.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2zM8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2",
);
const UnlockGlyph = /* @__PURE__ */ glyph(
  "unlock",
  "M7.2 10.5h9.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-9.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2zM8 10.5V7.2a4 4 0 0 1 7.7-1.5M12 14.5v2",
);
const FingerprintGlyph = /* @__PURE__ */ glyph(
  "fingerprint",
  "M5.2 9.5a7.2 7.2 0 0 1 13.9 1.8c0.1 2.2 0 4.2-0.4 6.2M4.7 13.5c0.1 1.3 0 2.5-0.4 3.6M8.3 19.5c0.6-2.3 0.6-4.7 0.5-7.7a3.2 3.2 0 0 1 6.4-0.3c0.1 3.2-0.1 6-0.9 8.8M12 11.8c0.1 3.4 0 6.2-0.8 9",
);
const CreditCardGlyph = /* @__PURE__ */ glyph(
  "credit-card",
  "M5.2 5.5h13.6a2.2 2.2 0 0 1 2.2 2.2v8.6a2.2 2.2 0 0 1-2.2 2.2h-13.6a2.2 2.2 0 0 1-2.2-2.2v-8.6a2.2 2.2 0 0 1 2.2-2.2zM3 10h18M7 14.5h3.5",
);
const BanknoteGlyph = /* @__PURE__ */ glyph(
  "banknote",
  "M4.5 6h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM12 14.7a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4zM6 12h0.01M18 12h0.01",
);
const CoinsGlyph = /* @__PURE__ */ glyph(
  "coins",
  "M8.7 13.9a5.2 5.2 0 1 0 0-10.4 5.2 5.2 0 0 0 0 10.4zM17 10.2a5.5 5.5 0 1 1-6.8 6.8M8.7 7v3.4",
);
const ReceiptGlyph = /* @__PURE__ */ glyph(
  "receipt",
  "M5.5 5a1.5 1.5 0 0 1 1.5-1.5h10A1.5 1.5 0 0 1 18.5 5v15.5l-2.2-1.6-2.1 1.6-2.2-1.6-2.2 1.6-2.1-1.6-2.2 1.6V5zM9 8.5h6M9 12.5h6",
);
const CartGlyph = /* @__PURE__ */ glyph(
  "cart",
  "M3 4h1.4a1.5 1.5 0 0 1 1.5 1.2l1.7 8.7a2 2 0 0 0 2 1.6h7.5a2 2 0 0 0 1.9-1.5L20.5 8h-14M10 20.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM17 20.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z",
);
const BasketGlyph = /* @__PURE__ */ glyph(
  "basket",
  "M4.6 10h14.8a1 1 0 0 1 1 1.2l-1.5 7.2a2 2 0 0 1-2 1.6H7.1a2 2 0 0 1-2-1.6l-1.5-7.2a1 1 0 0 1 1-1.2zM7.5 10l3-6M16.5 10l-3-6M10 13.5v3M14 13.5v3",
);
const TrendingDownGlyph = /* @__PURE__ */ glyph(
  "trending-down",
  "M3 7.5l4.9 4.9a1.6 1.6 0 0 0 2.2 0l2.3-2.3a1.6 1.6 0 0 1 2.2 0L21 16.5M15.8 17H21v-5.2",
);
const LineChartGlyph = /* @__PURE__ */ glyph(
  "line-chart",
  "M4 4v14a2 2 0 0 0 2 2h14M8 14.5c1.5-3.5 2.8-4.5 4-3s2.5 1.5 3.5-0.5 2-3.5 4-4.5",
);
const PieChartGlyph = /* @__PURE__ */ glyph(
  "pie-chart",
  "M10.5 4.6a8 8 0 1 0 8.9 8.9h-7.4a1.5 1.5 0 0 1-1.5-1.5V4.6zM14.5 3.6a8 8 0 0 1 5.9 5.9h-4.9a1 1 0 0 1-1-1V3.6z",
);
const CandlestickGlyph = /* @__PURE__ */ glyph(
  "candlestick",
  "M6.3 7.5h1.9a1.3 1.3 0 0 1 1.3 1.3v4.4a1.3 1.3 0 0 1-1.3 1.3h-1.9a1.3 1.3 0 0 1-1.3-1.3v-4.4a1.3 1.3 0 0 1 1.3-1.3zM15.8 9.5h1.9a1.3 1.3 0 0 1 1.3 1.3v4.4a1.3 1.3 0 0 1-1.3 1.3h-1.9a1.3 1.3 0 0 1-1.3-1.3v-4.4a1.3 1.3 0 0 1 1.3-1.3zM7.25 4v3.5M7.25 14.5V19M16.75 5v4.5M16.75 16.5V20",
);
const FileBlankGlyph = /* @__PURE__ */ glyph(
  "file-blank",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4",
);
const FileArchiveGlyph = /* @__PURE__ */ glyph(
  "file-archive",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M10 6.5h0.01M10 9.5h0.01M10 12.5h0.01M9.8 15h0.4a0.8 0.8 0 0 1 0.8 0.8v1.4a0.8 0.8 0 0 1-0.8 0.8h-0.4a0.8 0.8 0 0 1-0.8-0.8v-1.4a0.8 0.8 0 0 1 0.8-0.8z",
);
const FileAudioGlyph = /* @__PURE__ */ glyph(
  "file-audio",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M10 17.9a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zM11.4 16.5v-5l2.9 1.2",
);
const FileCheckGlyph = /* @__PURE__ */ glyph(
  "file-check",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M9.3 14.3l1.9 1.9 3.5-3.8",
);
const FileCodeGlyph = /* @__PURE__ */ glyph(
  "file-code",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M10.2 11.8L8.3 14.2l1.9 2.4M13.8 11.8l1.9 2.4-1.9 2.4",
);
const FileImageGlyph = /* @__PURE__ */ glyph(
  "file-image",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M6 17.5l2.8-2.7a1 1 0 0 1 1.4 0l1.8 1.7 1.3-1.2a1 1 0 0 1 1.4 0L18 18.5M10 10.5h0.01",
);
const FileSheetGlyph = /* @__PURE__ */ glyph(
  "file-sheet",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M10 11.5h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM9 14.5h6M12 11.5v6",
);
const FileVideoGlyph = /* @__PURE__ */ glyph(
  "file-video",
  "M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M10.3 12.3v4.4a0.4 0.4 0 0 0 0.6 0.35l3.7-2.2a0.4 0.4 0 0 0 0-0.7l-3.7-2.2a0.4 0.4 0 0 0-0.6 0.35z",
);
const FolderGlyph = /* @__PURE__ */ glyph(
  "folder",
  "M5.5 5.5h3.3a2 2 0 0 1 1.6 0.8l0.6 0.8a2 2 0 0 0 1.6 0.8h5.9A2.5 2.5 0 0 1 21 10.4V16a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16V8a2.5 2.5 0 0 1 2.5-2.5z",
);
const FolderOpenGlyph = /* @__PURE__ */ glyph(
  "folder-open",
  "M3.5 16V7a2 2 0 0 1 2-2H9a2 2 0 0 1 1.5 0.7l1 1.1a2 2 0 0 0 1.5 0.7h4a2 2 0 0 1 2 2V11M7.2 11h12.5a1.3 1.3 0 0 1 1.2 1.7l-1.5 4.9a2 2 0 0 1-1.9 1.4H5a1.5 1.5 0 0 1-1.4-2l1.7-4.7A2 2 0 0 1 7.2 11z",
);
const ArchiveGlyph = /* @__PURE__ */ glyph(
  "archive",
  "M4.8 4.5h14.4a1.3 1.3 0 0 1 1.3 1.3v1.9a1.3 1.3 0 0 1-1.3 1.3h-14.4a1.3 1.3 0 0 1-1.3-1.3v-1.9a1.3 1.3 0 0 1 1.3-1.3zM5 9v8.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4",
);
const PaperclipGlyph = /* @__PURE__ */ glyph(
  "paperclip",
  "M19.5 11.3l-7.3 7.3a4.7 4.7 0 0 1-6.7-6.7l7.6-7.5a3.15 3.15 0 0 1 4.4 4.4l-7.5 7.5a1.55 1.55 0 0 1-2.2-2.2l6.7-6.7",
);
const CameraGlyph = /* @__PURE__ */ glyph(
  "camera",
  "M5 7.5h1.9a1.5 1.5 0 0 0 1.3-0.75l0.7-1.3A2 2 0 0 1 10.6 4.5h2.8a2 2 0 0 1 1.7 0.95l0.7 1.3a1.5 1.5 0 0 0 1.3 0.75H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2zM12 16.3a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z",
);
const MicGlyph = /* @__PURE__ */ glyph(
  "mic",
  "M12 3h0a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h0a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
);
const FilmGlyph = /* @__PURE__ */ glyph(
  "film",
  "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8.5 4v16M15.5 4v16M4 9.3h4.5M4 14.7h4.5M15.5 9.3H20M15.5 14.7H20",
);
const MusicGlyph = /* @__PURE__ */ glyph(
  "music",
  "M6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM16.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 17.5V7a1.5 1.5 0 0 1 1.2-1.5l7-1.4A1.5 1.5 0 0 1 19 5.6v9.9",
);
const TypeGlyph = /* @__PURE__ */ glyph(
  "type",
  "M5 7.5V6a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 6v1.5M12 4.5v15M9.5 19.5h5",
);
const BoldGlyph = /* @__PURE__ */ glyph(
  "bold",
  "M8.5 5H13a3.5 3.5 0 0 1 0 7H7M7 12h7a3.5 3.5 0 0 1 0 7H8.5A1.5 1.5 0 0 1 7 17.5v-11A1.5 1.5 0 0 1 8.5 5",
);
const ItalicGlyph = /* @__PURE__ */ glyph(
  "italic",
  "M11 5h6M7 19h6M14.3 5L9.7 19",
);
const Heading2Glyph = /* @__PURE__ */ glyph(
  "heading-2",
  "M4 6v12M11.5 6v12M4 12h7.5M15.7 10.7a2.4 2.4 0 0 1 4.7 0.6c0 2.7-4.7 3.7-4.7 6.7h5",
);
const ListOrderedGlyph = /* @__PURE__ */ glyph(
  "list-ordered",
  "M11.5 7H20M11.5 17H20M4.5 5.2L6.2 4v6M4.2 15.3a1.75 1.75 0 0 1 3.4 0.6c0 1.7-3.4 2.3-3.4 4.1H8",
);
const AlignLeftGlyph = /* @__PURE__ */ glyph(
  "align-left",
  "M4 6h16M4 12h10M4 18h13",
);
const QuoteGlyph = /* @__PURE__ */ glyph(
  "quote",
  "M9.5 6.5C6.3 7.6 4.5 10 4.5 13.5v2.3a1.7 1.7 0 0 0 1.7 1.7h2.1a1.7 1.7 0 0 0 1.7-1.7v-2.1A1.7 1.7 0 0 0 8.3 12H4.7M19 6.5c-3.2 1.1-5 3.5-5 7v2.3a1.7 1.7 0 0 0 1.7 1.7h2.1a1.7 1.7 0 0 0 1.7-1.7v-2.1a1.7 1.7 0 0 0-1.7-1.7h-3.6",
);
const NavigationGlyph = /* @__PURE__ */ glyph(
  "navigation",
  "M19.3 3.9L4.1 10.2a0.8 0.8 0 0 0 0.1 1.5l6.2 1.9 1.9 6.2a0.8 0.8 0 0 0 1.5 0.1l6.3-15.2a0.6 0.6 0 0 0-0.8-0.8z",
);
const CompassGlyph = /* @__PURE__ */ glyph(
  "compass",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.7 8.3l-2.1 5.3-5.3 2.1 2.1-5.3 5.3-2.1z",
);
const MapGlyph = /* @__PURE__ */ glyph(
  "map",
  "M9 4.5L4.9 6.2A1.5 1.5 0 0 0 4 7.6v10.5a1 1 0 0 0 1.4 0.9L9 17.5l6 2.5 4.1-1.7a1.5 1.5 0 0 0 0.9-1.4V6.4a1 1 0 0 0-1.4-0.9L15 7 9 4.5zM9 4.5v13M15 7v13",
);
const MonitorGlyph = /* @__PURE__ */ glyph(
  "monitor",
  "M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM12 16v4M8.5 20h7",
);
const SmartphoneGlyph = /* @__PURE__ */ glyph(
  "smartphone",
  "M9 3h6a2.5 2.5 0 0 1 2.5 2.5v13a2.5 2.5 0 0 1-2.5 2.5h-6a2.5 2.5 0 0 1-2.5-2.5v-13a2.5 2.5 0 0 1 2.5-2.5zM11 17.5h2",
);
const TabletGlyph = /* @__PURE__ */ glyph(
  "tablet",
  "M7 3h10a2.5 2.5 0 0 1 2.5 2.5v13a2.5 2.5 0 0 1-2.5 2.5h-10a2.5 2.5 0 0 1-2.5-2.5v-13a2.5 2.5 0 0 1 2.5-2.5zM10.5 17.5h3",
);
const WifiGlyph = /* @__PURE__ */ glyph(
  "wifi",
  "M3 9.8a13 13 0 0 1 18 0M6.2 13.2a8.4 8.4 0 0 1 11.6 0M9.3 16.5a4 4 0 0 1 5.4 0M12 19.5h0.01",
);
const WifiOffGlyph = /* @__PURE__ */ glyph(
  "wifi-off",
  "M3 9.8a13 13 0 0 1 4.6-2.9M12.5 6.2A13 13 0 0 1 21 9.8M6.2 13.2a8.4 8.4 0 0 1 4.3-2.2M9.3 16.5a4 4 0 0 1 5.4 0M12 19.5h0.01M4 4l16 16",
);
const BatteryGlyph = /* @__PURE__ */ glyph(
  "battery",
  "M4.7 7.5h12.1a2.2 2.2 0 0 1 2.2 2.2v4.6a2.2 2.2 0 0 1-2.2 2.2h-12.1a2.2 2.2 0 0 1-2.2-2.2v-4.6a2.2 2.2 0 0 1 2.2-2.2zM22 11v2M6.5 11v2M10.3 11v2",
);
const SettingsGlyph = /* @__PURE__ */ glyph(
  "settings",
  "M10.39 5.29L10.27 3.47Q10.31 2.9 11.04 2.85L12.96 2.85Q13.69 2.9 13.73 3.47L13.61 5.29Q14.47 6.04 15.61 6.12L15.61 6.12 16.8 4.75Q17.24 4.38 17.79 4.85L19.15 6.21Q19.62 6.76 19.25 7.2L17.88 8.39Q17.96 9.53 18.71 10.39L18.71 10.39 20.53 10.27Q21.1 10.31 21.15 11.04L21.15 12.96Q21.1 13.69 20.53 13.73L18.71 13.61Q17.96 14.47 17.88 15.61L17.88 15.61 19.25 16.8Q19.62 17.24 19.15 17.79L17.79 19.15Q17.24 19.62 16.8 19.25L15.61 17.88Q14.47 17.96 13.61 18.71L13.61 18.71 13.73 20.53Q13.69 21.1 12.96 21.15L11.04 21.15Q10.31 21.1 10.27 20.53L10.39 18.71Q9.53 17.96 8.39 17.88L8.39 17.88 7.2 19.25Q6.76 19.62 6.21 19.15L4.85 17.79Q4.38 17.24 4.75 16.8L6.12 15.61Q6.04 14.47 5.29 13.61L5.29 13.61 3.47 13.73Q2.9 13.69 2.85 12.96L2.85 11.04Q2.9 10.31 3.47 10.27L5.29 10.39Q6.04 9.53 6.12 8.39L6.12 8.39 4.75 7.2Q4.38 6.76 4.85 6.21L6.21 4.85Q6.76 4.38 7.2 4.75L8.39 6.12Q9.53 6.04 10.39 5.29zM12 14.7a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4z",
);
const WrenchGlyph = /* @__PURE__ */ glyph(
  "wrench",
  "M19.9 7.3a5.2 5.2 0 0 1-6.7 6.5l-5.7 5.7a2.12 2.12 0 0 1-3-3l5.7-5.7a5.2 5.2 0 0 1 6.5-6.7l-3.1 3.1 0.6 2.6 2.6 0.6 3.1-3.1z",
);
const DatabaseGlyph = /* @__PURE__ */ glyph(
  "database",
  "M12 9c4.1 0 7.5-1.3 7.5-3S16.1 3 12 3 4.5 4.3 4.5 6s3.4 3 7.5 3zM4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3",
);
const CloudOffGlyph = /* @__PURE__ */ glyph(
  "cloud-off",
  "M6 9.9A4 4 0 0 0 7 18h9.5M10 6.2A6 6 0 0 1 18 9a4.5 4.5 0 0 1 2.8 7.5M4 4l16 16",
);
const ZapGlyph = /* @__PURE__ */ glyph(
  "zap",
  "M12.7 3.3L5.2 12.7a0.8 0.8 0 0 0 0.6 1.3H11l-0.9 6.2a0.4 0.4 0 0 0 0.7 0.3l7.5-9.2a0.8 0.8 0 0 0-0.6-1.3H13l0.4-6.4a0.4 0.4 0 0 0-0.7-0.3z",
);
const EyeGlyph = /* @__PURE__ */ glyph(
  "eye",
  "M2.8 12.6a1.2 1.2 0 0 1 0-1.2C5 7.7 8.2 5.8 12 5.8s7 1.9 9.2 5.6a1.2 1.2 0 0 1 0 1.2C19 16.3 15.8 18.2 12 18.2s-7-1.9-9.2-5.6zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z",
);
const EyeOffGlyph = /* @__PURE__ */ glyph(
  "eye-off",
  "M9.5 6.1A9.6 9.6 0 0 1 12 5.8c3.8 0 7 1.9 9.2 5.6a1.2 1.2 0 0 1 0 1.2 13 13 0 0 1-2.1 2.7M6 8a12.6 12.6 0 0 0-3.2 3.4 1.2 1.2 0 0 0 0 1.2c2.2 3.7 5.4 5.6 9.2 5.6a10 10 0 0 0 3.8-0.7M10 10a2.8 2.8 0 0 0 4 4M4 4l16 16",
);
const ScanGlyph = /* @__PURE__ */ glyph(
  "scan",
  "M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5M7.5 12h9",
);
const QrCodeGlyph = /* @__PURE__ */ glyph(
  "qr-code",
  "M5.5 4h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM15.5 4h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM5.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM14 14h2.5v2.5M20 14h0.01M14 20h0.01M17.5 20H20v-2.5M7 7h0.01M17 7h0.01M7 17h0.01",
);
const BotGlyph = /* @__PURE__ */ glyph(
  "bot",
  "M7.5 8h9a3.5 3.5 0 0 1 3.5 3.5v5a3.5 3.5 0 0 1-3.5 3.5h-9a3.5 3.5 0 0 1-3.5-3.5v-5a3.5 3.5 0 0 1 3.5-3.5zM12 8V5M12 4h0.01M9 13.2v1.3M15 13.2v1.3M1.8 13v2.5M22.2 13v2.5",
);
const CloudSunGlyph = /* @__PURE__ */ glyph(
  "cloud-sun",
  "M8.5 19.5a3.3 3.3 0 0 1-0.3-6.6 5 5 0 0 1 9.6-0.9 3.8 3.8 0 0 1-0.3 7.5h-9zM5 11.5a4.5 4.5 0 0 1 7.3-4.7M9 2v1.2M3.3 4.3l0.9 0.9M1.5 10h1.2M14.7 4.3l-0.9 0.9",
);
const DashboardGlyph = /* @__PURE__ */ glyph(
  "dashboard",
  "M5.5 4h13a1.5 1.5 0 0 1 1.5 1.5v2.5a1.5 1.5 0 0 1-1.5 1.5h-13a1.5 1.5 0 0 1-1.5-1.5v-2.5a1.5 1.5 0 0 1 1.5-1.5zM5.5 12.5h3.5a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-3.5a1.5 1.5 0 0 1-1.5-1.5v-4.5a1.5 1.5 0 0 1 1.5-1.5zM15 12.5h3.5a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-3.5a1.5 1.5 0 0 1-1.5-1.5v-4.5a1.5 1.5 0 0 1 1.5-1.5z",
);
const LayoutListGlyph = /* @__PURE__ */ glyph(
  "layout-list",
  "M5.5 5h2.5a1.5 1.5 0 0 1 1.5 1.5v2.5a1.5 1.5 0 0 1-1.5 1.5h-2.5a1.5 1.5 0 0 1-1.5-1.5v-2.5a1.5 1.5 0 0 1 1.5-1.5zM5.5 13.5h2.5a1.5 1.5 0 0 1 1.5 1.5v2.5a1.5 1.5 0 0 1-1.5 1.5h-2.5a1.5 1.5 0 0 1-1.5-1.5v-2.5a1.5 1.5 0 0 1 1.5-1.5zM13 6.5h7M13 9.5h4.5M13 15h7M13 18h4.5",
);
const ColumnsGlyph = /* @__PURE__ */ glyph(
  "columns",
  "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 4v16",
);
const RowsGlyph = /* @__PURE__ */ glyph(
  "rows",
  "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4 12h16",
);
const PanelRightGlyph = /* @__PURE__ */ glyph(
  "panel-right",
  "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM15 4v16",
);
const SidebarOpenGlyph = /* @__PURE__ */ glyph(
  "sidebar-open",
  "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 4v16M13.3 9.5l2.5 2.5-2.5 2.5",
);
const SidebarCloseGlyph = /* @__PURE__ */ glyph(
  "sidebar-close",
  "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 4v16M15.8 9.5L13.3 12l2.5 2.5",
);
const GripGlyph = /* @__PURE__ */ glyph(
  "grip",
  "M5.6 5.6h0.8v0.8h-0.8zM11.6 5.6h0.8v0.8h-0.8zM17.6 5.6h0.8v0.8h-0.8zM5.6 11.6h0.8v0.8h-0.8zM11.6 11.6h0.8v0.8h-0.8zM17.6 11.6h0.8v0.8h-0.8zM5.6 17.6h0.8v0.8h-0.8zM11.6 17.6h0.8v0.8h-0.8zM17.6 17.6h0.8v0.8h-0.8z",
);
const GripVerticalGlyph = /* @__PURE__ */ glyph(
  "grip-vertical",
  "M8.6 5.6h0.8v0.8h-0.8zM14.6 5.6h0.8v0.8h-0.8zM8.6 11.6h0.8v0.8h-0.8zM14.6 11.6h0.8v0.8h-0.8zM8.6 17.6h0.8v0.8h-0.8zM14.6 17.6h0.8v0.8h-0.8z",
);
const MoveGlyph = /* @__PURE__ */ glyph(
  "move",
  "M12 3.5v17M3.5 12h17M9.3 6.2L12 3.5l2.7 2.7M9.3 17.8l2.7 2.7 2.7-2.7M6.2 9.3L3.5 12l2.7 2.7M17.8 9.3l2.7 2.7-2.7 2.7",
);
const TicketGlyph = /* @__PURE__ */ glyph(
  "ticket",
  "M5 6h14a2 2 0 0 1 2 2v1.7a2.3 2.3 0 0 0 0 4.6V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.7a2.3 2.3 0 0 0 0-4.6V8a2 2 0 0 1 2-2zM14.5 9.5v0.01M14.5 12v0.01M14.5 14.5v0.01",
);
const BookOpenGlyph = /* @__PURE__ */ glyph(
  "book-open",
  "M12 7.2C10.2 5.6 7.7 4.9 4.9 5a1 1 0 0 0-0.9 1v11a1 1 0 0 0 1 1c2.8-0.1 5.2 0.5 7 2 1.8-1.5 4.2-2.1 7-2a1 1 0 0 0 1-1V6a1 1 0 0 0-0.9-1c-2.8-0.1-5.3 0.6-7.1 2.2zM12 7.2V20",
);
const RepeatGlyph = /* @__PURE__ */ glyph(
  "repeat",
  "M4.5 11.5V10A3.5 3.5 0 0 1 8 6.5h11.5M16.5 3.5l3 3-3 3M19.5 12.5V14a3.5 3.5 0 0 1-3.5 3.5H4.5M7.5 20.5l-3-3 3-3",
);
const CheckCheckGlyph = /* @__PURE__ */ glyph(
  "check-check",
  "M2.5 12.8l3.7 3.7L14 8M11.3 15.5l1 1L20.5 8",
);
const GiftGlyph = /* @__PURE__ */ glyph(
  "gift",
  "M4.7 8h14.6a1.2 1.2 0 0 1 1.2 1.2v1.8a1.2 1.2 0 0 1-1.2 1.2h-14.6a1.2 1.2 0 0 1-1.2-1.2v-1.8a1.2 1.2 0 0 1 1.2-1.2zM5 12.2v6.3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.3M12 8v12.5M12 8c-0.4-2.7-1.7-4.2-3.5-4.2a2.1 2.1 0 0 0 0 4.2H12zM12 8c0.4-2.7 1.7-4.2 3.5-4.2a2.1 2.1 0 0 1 0 4.2H12z",
);
const PackageGlyph = /* @__PURE__ */ glyph(
  "package",
  "M11 3.6a2 2 0 0 1 2 0l6 3.4a2 2 0 0 1 1 1.75v6.5A2 2 0 0 1 19 17l-6 3.4a2 2 0 0 1-2 0L5 17a2 2 0 0 1-1-1.75v-6.5A2 2 0 0 1 5 7l6-3.4zM4.4 7.7L12 12l7.6-4.3M12 12v8.6M8 5.3l7.8 4.5",
);
const PaletteGlyph = /* @__PURE__ */ glyph(
  "palette",
  "M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2.2-1.1 1.7-2.4-0.5-1.4 0.4-2.7 1.9-2.7h1.9a3 3 0 0 0 3-3c0-5-3.8-8.9-8.5-8.9zM7.5 12.5h0.01M9.5 8.3h0.01M14.5 8.3h0.01",
);
const TagGlyph = /* @__PURE__ */ glyph(
  "tag",
  "M4 5.5A1.5 1.5 0 0 1 5.5 4h5.7a2 2 0 0 1 1.4 0.6l7 7a2 2 0 0 1 0 2.8l-5.2 5.2a2 2 0 0 1-2.8 0l-7-7a2 2 0 0 1-0.6-1.4V5.5zM8.2 8.2h0.01",
);
const ZoomInGlyph = /* @__PURE__ */ glyph(
  "zoom-in",
  "M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.6 15.6l5 5M10.5 7.8v5.4M7.8 10.5h5.4",
);
const ZoomOutGlyph = /* @__PURE__ */ glyph(
  "zoom-out",
  "M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.6 15.6l5 5M7.8 10.5h5.4",
);
const PickaxeGlyph = /* @__PURE__ */ glyph(
  "pickaxe",
  "M8.2 4.4c6 0.2 11.2 5.4 11.4 11.4-1.7-3.2-3.6-5.5-5.6-7.2l-0.6-0.6C11.7 6 9.8 5 8.2 4.4zM13.3 10.7L4.5 19.5",
);
const SproutGlyph = /* @__PURE__ */ glyph(
  "sprout",
  "M12 20.5V12M12 14c0-3.6-2.4-6-7.5-6 0 4 2.7 6 7.5 6zM12 11c0-4 2.6-6.7 7.5-6.7 0 4.5-2.8 6.7-7.5 6.7zM8 20.5h8",
);
const GemGlyph = /* @__PURE__ */ glyph(
  "gem",
  "M7.7 4.5h8.6a1.5 1.5 0 0 1 1.2 0.6l3.1 4.2a1.2 1.2 0 0 1-0.1 1.5l-7.6 8.7a1.2 1.2 0 0 1-1.8 0l-7.6-8.7a1.2 1.2 0 0 1-0.1-1.5l3.1-4.2a1.5 1.5 0 0 1 1.2-0.6zM3.3 10h17.4M9 10l3 9.7M15 10l-3 9.7M9 10l3-5.5 3 5.5",
);
const WheatGlyph = /* @__PURE__ */ glyph(
  "wheat",
  "M12 21V9.5M12 9.5c-2-1.7-2-4.5 0-6.3 2 1.8 2 4.6 0 6.3zM12 15c-3.2 0.2-5.2-1.6-5.5-4.8 3.2-0.2 5.2 1.6 5.5 4.8zM12 15c3.2 0.2 5.2-1.6 5.5-4.8-3.2-0.2-5.2 1.6-5.5 4.8zM12 19.5c-2.2 0-3.9-0.8-4.9-2.5M12 19.5c2.2 0 3.9-0.8 4.9-2.5",
);
const LeafGlyph = /* @__PURE__ */ glyph(
  "leaf",
  "M6.7 17.3C3.3 11 8 4.8 19.3 4.5c0.6 11.3-5.7 16.3-12.6 12.8zM4 20c2-4.2 5-7.3 9.5-9.5",
);
const FuelGlyph = /* @__PURE__ */ glyph(
  "fuel",
  "M5.5 20V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14M4 20h11M5.5 10.5h8M13.5 13h1a2 2 0 0 1 2 2v1.7a1.5 1.5 0 0 0 3 0V9.3a2 2 0 0 0-0.6-1.4L16.7 5.7",
);
const WavesGlyph = /* @__PURE__ */ glyph(
  "waves",
  "M3 7c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0 3-1.6 4.5 0 3 1.6 4.5 0M3 12c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0 3-1.6 4.5 0 3 1.6 4.5 0M3 17c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0 3-1.6 4.5 0 3 1.6 4.5 0",
);
const LandmarkGlyph = /* @__PURE__ */ glyph(
  "landmark",
  "M11.2 3.9a1.5 1.5 0 0 1 1.6 0l6.9 4.3a0.7 0.7 0 0 1-0.4 1.3H4.7a0.7 0.7 0 0 1-0.4-1.3l6.9-4.3zM6.5 9.5v7M12 9.5v7M17.5 9.5v7M4 20h16M5 16.5h14",
);
const BrainGlyph = /* @__PURE__ */ glyph(
  "brain",
  "M12 5.8a3 3 0 0 0-5.4 0.5 3.2 3.2 0 0 0-2.4 4.6 3.4 3.4 0 0 0 0.5 5 3.1 3.1 0 0 0 3.7 3.5 2.6 2.6 0 0 0 3.6-0.9M12 5.8a3 3 0 0 1 5.4 0.5 3.2 3.2 0 0 1 2.4 4.6 3.4 3.4 0 0 1-0.5 5 3.1 3.1 0 0 1-3.7 3.5 2.6 2.6 0 0 1-3.6-0.9M12 5.8v12.7M12 11.2h-1.2a2.3 2.3 0 0 1-2.3-2.3M12 14.6h1.4a2.3 2.3 0 0 0 2.3-2.3",
);
const ChefHatGlyph = /* @__PURE__ */ glyph(
  "chef-hat",
  "M7.5 15.5v-2.3a4.2 4.2 0 1 1 1.2-7.7 3.9 3.9 0 0 1 6.6 0 4.2 4.2 0 1 1 1.2 7.7v2.3M8 15.5h8a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19v-2A1.5 1.5 0 0 1 8 15.5z",
);
const CpuGlyph = /* @__PURE__ */ glyph(
  "cpu",
  "M8.5 5.5h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3zM11 9.5h2a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 13v-2A1.5 1.5 0 0 1 11 9.5zM9.5 5.5v-3M14.5 5.5v-3M9.5 21.5v-3M14.5 21.5v-3M5.5 9.5h-3M5.5 14.5h-3M21.5 9.5h-3M21.5 14.5h-3",
);
const DnaGlyph = /* @__PURE__ */ glyph(
  "dna",
  "M6.5 3c0 4.5 11 4.5 11 9s-11 4.5-11 9M17.5 3c0 4.5-11 4.5-11 9s11 4.5 11 9M7.6 5h8.8M6.5 12h11M7.6 19h8.8",
);
const FlaskGlyph = /* @__PURE__ */ glyph(
  "flask",
  "M8.5 3.5h7M10 3.5v5L4.8 17.4a2.1 2.1 0 0 0 1.8 3.1h10.8a2.1 2.1 0 0 0 1.8-3.1L14 8.5v-5M6.9 14c1.7-1.1 3.4-1.1 5.1 0s3.4 1.1 5.1 0",
);
const RulerGlyph = /* @__PURE__ */ glyph(
  "ruler",
  "M4.5 7h15a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM6.5 7v4.5M10.2 7v2.7M13.9 7v4.5M17.6 7v2.7",
);
const ScaleGlyph = /* @__PURE__ */ glyph(
  "scale",
  "M12 3.5v17M8 20.5h8M5.5 7c2.4 0 4.4-0.3 6.5-1.3 2.1 1 4.1 1.3 6.5 1.3M5.5 7l-3 6.5h6L5.5 7zM18.5 7l-3 6.5h6L18.5 7zM2.5 13.5a3 3 0 0 0 6 0M15.5 13.5a3 3 0 0 0 6 0",
);
const BriefcaseGlyph = /* @__PURE__ */ glyph(
  "briefcase",
  "M5.5 7.5h13a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2zM8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3.5 12.8h17M12 11.5v2.6",
);
const CloudRainGlyph = /* @__PURE__ */ glyph(
  "cloud-rain",
  "M7.5 14.5a3.8 3.8 0 0 1-0.4-7.6 5.7 5.7 0 0 1 10.9-1 4.3 4.3 0 0 1-0.5 8.6h-10zM8 17.5l-1 3M12.5 17.5l-1 3M17 17.5l-1 3",
);
const CloudDrizzleGlyph = /* @__PURE__ */ glyph(
  "cloud-drizzle",
  "M7.5 14.5a3.8 3.8 0 0 1-0.4-7.6 5.7 5.7 0 0 1 10.9-1 4.3 4.3 0 0 1-0.5 8.6h-10zM8 17.5v1.2M12 19.8v1.2M16 17.5v1.2",
);
const CloudSnowGlyph = /* @__PURE__ */ glyph(
  "cloud-snow",
  "M7.5 14.5a3.8 3.8 0 0 1-0.4-7.6 5.7 5.7 0 0 1 10.9-1 4.3 4.3 0 0 1-0.5 8.6h-10zM8 18h0.01M12 18h0.01M16 18h0.01M10 21h0.01M14 21h0.01",
);
const CloudLightningGlyph = /* @__PURE__ */ glyph(
  "cloud-lightning",
  "M7.5 14.5a3.8 3.8 0 0 1-0.4-7.6 5.7 5.7 0 0 1 10.9-1 4.3 4.3 0 0 1-0.5 8.6h-10zM12.8 16.8l-2.3 2.6h3l-2.3 2.6",
);
const CloudFogGlyph = /* @__PURE__ */ glyph(
  "cloud-fog",
  "M7.5 14.5a3.8 3.8 0 0 1-0.4-7.6 5.7 5.7 0 0 1 10.9-1 4.3 4.3 0 0 1-0.5 8.6h-10zM5 17.7h14M7.5 21h9",
);
const CloudMoonGlyph = /* @__PURE__ */ glyph(
  "cloud-moon",
  "M8.5 19.5a3.3 3.3 0 0 1-0.3-6.6 5 5 0 0 1 9.6-0.9 3.8 3.8 0 0 1-0.3 7.5h-9zM4.6 11.2A4.3 4.3 0 0 1 6.9 3.2a4.2 4.2 0 0 0 4.6 3.6",
);
const MicOffGlyph = /* @__PURE__ */ glyph(
  "mic-off",
  "M9 9v2a3 3 0 0 0 4.6 2.5M15 10.5V6a3 3 0 0 0-5.7-1.3M5.5 11.5a6.5 6.5 0 0 0 10.4 5.2M18.5 11.5a6.5 6.5 0 0 1-0.6 2.7M12 18v3M4 4l16 16",
);
const CameraOffGlyph = /* @__PURE__ */ glyph(
  "camera-off",
  "M8.5 6.1l0.4-0.65A2 2 0 0 1 10.6 4.5h2.8a2 2 0 0 1 1.7 0.95l0.7 1.3a1.5 1.5 0 0 0 1.3 0.75H19a2 2 0 0 1 2 2V16M5.5 7.5H5a2 2 0 0 0-2 2V17a2 2 0 0 0 2 2h12M9.6 10.7a3.3 3.3 0 0 0 4.6 4.6M4 4l16 16",
);
const PhoneOffGlyph = /* @__PURE__ */ glyph(
  "phone-off",
  "M5 4h3.5l1.5 4.5-2.2 1.4a11 11 0 006.3 6.3l1.4-2.2 4.5 1.5V19a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2zM20 4L4 20",
);
const VideoOffGlyph = /* @__PURE__ */ glyph(
  "video-off",
  "M9.5 6.5h3a3 3 0 0 1 3 3v3M15.5 11l3.9-2.7a1 1 0 0 1 1.6 0.8v5.8a1 1 0 0 1-1.6 0.8L16.8 13.9M5 6.7A3 3 0 0 0 3 9.5v5a3 3 0 0 0 3 3h6.5a3 3 0 0 0 1.9-0.7M4 4l16 16",
);
const PinGlyph = /* @__PURE__ */ glyph(
  "pin",
  "M9 3.5h6M10 3.5v5.2L7 12.4a0.8 0.8 0 0 0 0.6 1.3h8.8a0.8 0.8 0 0 0 0.6-1.3L14 8.7V3.5M12 13.7v6.8",
);
const ArrowDownRightGlyph = /* @__PURE__ */ glyph(
  "arrow-down-right",
  "M7 7l10 10M17 7v10H7",
);
const CircleGlyph = /* @__PURE__ */ glyph(
  "circle",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
);
const CircleUserGlyph = /* @__PURE__ */ glyph(
  "circle-user",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6.2 18.9a6.3 6.3 0 0 1 11.6 0",
);
const RadioTowerGlyph = /* @__PURE__ */ glyph(
  "radio-tower",
  "M12 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM12 10.5l-4 10M12 10.5l4 10M9.4 17h5.2M8.2 5.2a5.4 5.4 0 0 0 0 7.6M15.8 5.2a5.4 5.4 0 0 1 0 7.6M5.4 2.9a9 9 0 0 0 0 12.2M18.6 2.9a9 9 0 0 1 0 12.2",
);
const ArrowUpCircleGlyph = /* @__PURE__ */ glyph(
  "arrow-up-circle",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.2V8M8.5 11.3L12 7.8l3.5 3.5",
);
const CloudUploadGlyph = /* @__PURE__ */ glyph(
  "cloud-upload",
  "M8 16.5H7a4 4 0 0 1-0.4-8 5.9 5.9 0 0 1 11.3-1 4.5 4.5 0 0 1-0.6 9H16M12 20.5V12M9 14.8l3-3 3 3",
);
const TrophyGlyph = /* @__PURE__ */ glyph(
  "trophy",
  "M8.5 4h7a1 1 0 0 1 1 1v5a4.5 4.5 0 0 1-9 0V5a1 1 0 0 1 1-1zM7.5 5.5H5a1 1 0 0 0-1 1c0 2.4 1.4 4 3.6 4.3M16.5 5.5H19a1 1 0 0 1 1 1c0 2.4-1.4 4-3.6 4.3M12 14.5v6M8.5 20.5h7",
);
const ShieldAlertGlyph = /* @__PURE__ */ glyph(
  "shield-alert",
  "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-0.7-8-4.5-8-9V6l8-3zM12 8v4.5M12 15.8h0.01",
);
const MessageWarningGlyph = /* @__PURE__ */ glyph(
  "message-warning",
  "M6 5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8l-4 4V7a2 2 0 0 1 2-2zM12 7.8v3M12 13.3h0.01",
);
const CalendarRangeGlyph = /* @__PURE__ */ glyph(
  "calendar-range",
  "M6 6h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4M8 14h5M11 17.3h5",
);
const CalendarPlusGlyph = /* @__PURE__ */ glyph(
  "calendar-plus",
  "M6 6h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4M12 12.8v5.4M9.3 15.5h5.4",
);
const CalendarClockGlyph = /* @__PURE__ */ glyph(
  "calendar-clock",
  "M20 11V8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4.5M4 10h16M8 3v4M16 3v4M17 21.7a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM17 15.6v2l1.4 0.9",
);
const ImagePlusGlyph = /* @__PURE__ */ glyph(
  "image-plus",
  "M12.5 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M4 15l4-4 4 4 3-3 5 5M18.5 3v6M15.5 6h6",
);
const Rows3Glyph = /* @__PURE__ */ glyph(
  "rows-3",
  "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4 9.3h16M4 14.7h16",
);
const AccessibilityGlyph = /* @__PURE__ */ glyph(
  "accessibility",
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.3h0.01M7.8 10c2.7 0.9 5.7 0.9 8.4 0M12 10.7v3.3M12 14l-2 3.7M12 14l2 3.7",
);
const MountainGlyph = /* @__PURE__ */ glyph(
  "mountain",
  "M3.3 18.1L9 7.1a1.2 1.2 0 0 1 2.1 0l2.9 5.6 1.3-2a1.1 1.1 0 0 1 1.9 0.1l3.6 7.2a1 1 0 0 1-0.9 1.5H4.2a1 1 0 0 1-0.9-1.4z",
);
const VoteGlyph = /* @__PURE__ */ glyph(
  "vote",
  "M5.5 13h13a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-4.5A1.5 1.5 0 0 1 5.5 13zM7 13V5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 17 5v8M9.6 8.2l1.7 1.7 3.1-3.4M9 16.8h6",
);
const UtensilsGlyph = /* @__PURE__ */ glyph(
  "utensils",
  "M7 3.5v17M4 3.5V8a3 3 0 0 0 6 0V3.5M17 20.5V3.7c-2.3 0.8-3.5 3-3.5 6.3v2a1.5 1.5 0 0 0 1.5 1.5h2",
);
const LightbulbGlyph = /* @__PURE__ */ glyph(
  "lightbulb",
  "M9 16.5c0-1.6-0.7-2.5-1.6-3.6a6 6 0 1 1 9.2 0c-0.9 1.1-1.6 2-1.6 3.6H9zM9.5 19h5M10.7 21.3h2.6",
);
const ShuffleGlyph = /* @__PURE__ */ glyph(
  "shuffle",
  "M4 17.5h2.3a4 4 0 0 0 3.4-1.9l4.2-7.2a4 4 0 0 1 3.4-1.9H20M17.3 3.8L20 6.5l-2.7 2.7M4 6.5h2.3a4 4 0 0 1 3 1.4M14.4 16.2a4 4 0 0 0 2.9 1.3H20M17.3 14.8l2.7 2.7-2.7 2.7",
);
const CornerDownLeftGlyph = /* @__PURE__ */ glyph(
  "corner-down-left",
  "M9 10l-4.5 4.5L9 19M4.5 14.5H17a2.5 2.5 0 0 0 2.5-2.5V5",
);

export {
  ArrowRightGlyph as ArrowRight,
  ArrowRightGlyph as ArrowRightIcon,
  ArrowUpRightGlyph as ArrowUpRight,
  ArrowUpRightGlyph as ArrowUpRightIcon,
  CheckGlyph as Check,
  CheckGlyph as CheckIcon,
  ChevronDownGlyph as ChevronDown,
  ChevronDownGlyph as ChevronDownIcon,
  ChevronRightGlyph as ChevronRight,
  ChevronRightGlyph as ChevronRightIcon,
  ExternalGlyph as ExternalLink,
  ExternalGlyph as ExternalLinkIcon,
  CloseGlyph as X,
  CloseGlyph as XIcon,
  MenuGlyph as Menu,
  MenuGlyph as MenuIcon,
  PlusGlyph as Plus,
  PlusGlyph as PlusIcon,
  MinusGlyph as Minus,
  MinusGlyph as MinusIcon,
  MoreGlyph as MoreHorizontal,
  MoreGlyph as MoreHorizontalIcon,
  MoreGlyph as Ellipsis,
  MoreGlyph as EllipsisIcon,
  SearchGlyph as Search,
  SearchGlyph as SearchIcon,
  CodeGlyph as Code2,
  CodeGlyph as Code2Icon,
  CodeGlyph as CodeXml,
  CodeGlyph as CodeXmlIcon,
  TerminalGlyph as Terminal,
  TerminalGlyph as TerminalIcon,
  HomeGlyph as Home,
  HomeGlyph as HomeIcon,
  HomeGlyph as House,
  HomeGlyph as HouseIcon,
  UserGlyph as User,
  UserGlyph as UserIcon,
  UsersGlyph as Users,
  UsersGlyph as UsersIcon,
  BuildingGlyph as Building2,
  BuildingGlyph as Building2Icon,
  BuildingGlyph as BuildingComplex,
  BuildingGlyph as BuildingComplexIcon,
  NewspaperGlyph as Newspaper,
  NewspaperGlyph as NewspaperIcon,
  CalendarGlyph as Calendar,
  CalendarGlyph as CalendarIcon,
  GlobeGlyph as Globe,
  GlobeGlyph as GlobeIcon,
  GlobeGlyph as Globe2,
  GlobeGlyph as Globe2Icon,
  GlobeGlyph as Earth,
  GlobeGlyph as EarthIcon,
  TruckGlyph as Truck,
  TruckGlyph as TruckIcon,
  BagGlyph as ShoppingBag,
  BagGlyph as ShoppingBagIcon,
  CloudGlyph as Cloud,
  CloudGlyph as CloudIcon,
  KeyGlyph as Key,
  KeyGlyph as KeyIcon,
  ShieldCheckGlyph as ShieldCheck,
  ShieldCheckGlyph as ShieldCheckIcon,
  ChartGlyph as BarChart3,
  ChartGlyph as BarChart3Icon,
  ChartGlyph as ChartColumn,
  ChartGlyph as ChartColumnIcon,
  SparklesGlyph as Sparkles,
  SparklesGlyph as SparklesIcon,
  SparklesGlyph as Stars,
  SparklesGlyph as StarsIcon,
  SlidersGlyph as SlidersHorizontal,
  SlidersGlyph as SlidersHorizontalIcon,
  HelpGlyph as HelpCircle,
  HelpGlyph as HelpCircleIcon,
  HelpGlyph as CircleHelp,
  HelpGlyph as CircleHelpIcon,
  HelpGlyph as CircleQuestionMark,
  HelpGlyph as CircleQuestionMarkIcon,
  InfoGlyph as Info,
  InfoGlyph as InfoIcon,
  WarningGlyph as AlertTriangle,
  WarningGlyph as AlertTriangleIcon,
  WarningGlyph as TriangleAlert,
  WarningGlyph as TriangleAlertIcon,
  WarningGlyph as TriangleExclamationPoint,
  WarningGlyph as TriangleExclamationPointIcon,
  PanelLeftGlyph as PanelLeft,
  PanelLeftGlyph as PanelLeftIcon,
  PanelLeftGlyph as Sidebar,
  PanelLeftGlyph as SidebarIcon,
  ChevronsUpDownGlyph as ChevronsUpDown,
  ChevronsUpDownGlyph as ChevronsUpDownIcon,
  LogInGlyph as LogIn,
  LogInGlyph as LogInIcon,
  LaptopGlyph as Laptop,
  LaptopGlyph as LaptopIcon,
  LogOutGlyph as LogOut,
  LogOutGlyph as LogOutIcon,
  BookGlyph as Book,
  BookGlyph as BookIcon,
  InboxGlyph as Inbox,
  InboxGlyph as InboxIcon,
  ActivityGlyph as Activity,
  ActivityGlyph as ActivityIcon,
  WalletGlyph as Wallet,
  WalletGlyph as WalletIcon,
  MapPinGlyph as MapPin,
  MapPinGlyph as MapPinIcon,
  ListGlyph as List,
  ListGlyph as ListIcon,
  FileGlyph as FileText,
  FileGlyph as FileTextIcon,
  WorkflowGlyph as Workflow,
  WorkflowGlyph as WorkflowIcon,
  BadgeCheckGlyph as BadgeCheck,
  BadgeCheckGlyph as BadgeCheckIcon,
  BadgeCheckGlyph as Verified,
  BadgeCheckGlyph as VerifiedIcon,
  MessageGlyph as MessageSquare,
  MessageGlyph as MessageSquareIcon,
  HeartGlyph as Heart,
  HeartGlyph as HeartIcon,
  FlameGlyph as Flame,
  FlameGlyph as FlameIcon,
  TargetGlyph as Target,
  TargetGlyph as TargetIcon,
  ClipboardGlyph as ClipboardList,
  ClipboardGlyph as ClipboardListIcon,
  ServerGlyph as Server,
  ServerGlyph as ServerIcon,
  TrashGlyph as Trash2,
  TrashGlyph as Trash2Icon,
  TrashGlyph as Trash,
  TrashGlyph as TrashIcon,
  ImageGlyph as Image,
  ImageGlyph as ImageIcon,
  LayersGlyph as Layers,
  LayersGlyph as LayersIcon,
  LayersGlyph as Layers3,
  LayersGlyph as Layers3Icon,
  MailGlyph as Mail,
  MailGlyph as MailIcon,
  GridGlyph as LayoutGrid,
  GridGlyph as LayoutGridIcon,
  DownloadGlyph as Download,
  DownloadGlyph as DownloadIcon,
  UploadGlyph as Upload,
  UploadGlyph as UploadIcon,
  CopyGlyph as Copy,
  CopyGlyph as CopyIcon,
  SunGlyph as Sun,
  SunGlyph as SunIcon,
  MoonGlyph as Moon,
  MoonGlyph as MoonIcon,
  SparkleGlyph as Sparkle,
  SparkleGlyph as SparkleIcon,
  ShieldGlyph as Shield,
  ShieldGlyph as ShieldIcon,
  StarGlyph as Star,
  StarGlyph as StarIcon,
  TrendingUpGlyph as TrendingUp,
  TrendingUpGlyph as TrendingUpIcon,
  HistoryGlyph as History,
  HistoryGlyph as HistoryIcon,
  HistoryGlyph as RotateCcwClock,
  HistoryGlyph as RotateCcwClockIcon,
  PhoneGlyph as Phone,
  PhoneGlyph as PhoneIcon,
  AwardGlyph as Award,
  AwardGlyph as AwardIcon,
  BanGlyph as Ban,
  BanGlyph as BanIcon,
  FlowerGlyph as Flower2,
  FlowerGlyph as Flower2Icon,
  ArrowLeftGlyph as ArrowLeft,
  ArrowLeftGlyph as ArrowLeftIcon,
  ArrowUpGlyph as ArrowUp,
  ArrowUpGlyph as ArrowUpIcon,
  ArrowDownGlyph as ArrowDown,
  ArrowDownGlyph as ArrowDownIcon,
  ArrowDownLeftGlyph as ArrowDownLeft,
  ArrowDownLeftGlyph as ArrowDownLeftIcon,
  ArrowsLeftRightGlyph as ArrowRightLeft,
  ArrowsLeftRightGlyph as ArrowRightLeftIcon,
  ArrowsLeftRightGlyph as ArrowLeftRight,
  ArrowsLeftRightGlyph as ArrowLeftRightIcon,
  ArrowsUpDownGlyph as ArrowUpDown,
  ArrowsUpDownGlyph as ArrowUpDownIcon,
  ChevronLeftGlyph as ChevronLeft,
  ChevronLeftGlyph as ChevronLeftIcon,
  ChevronUpGlyph as ChevronUp,
  ChevronUpGlyph as ChevronUpIcon,
  MoreVerticalGlyph as MoreVertical,
  MoreVerticalGlyph as MoreVerticalIcon,
  MoreVerticalGlyph as EllipsisVertical,
  MoreVerticalGlyph as EllipsisVerticalIcon,
  LinkGlyph as Link,
  LinkGlyph as LinkIcon,
  LinkGlyph as Link2,
  LinkGlyph as Link2Icon,
  LinkGlyph as LinkHorizontal,
  LinkGlyph as LinkHorizontalIcon,
  FilterGlyph as Filter,
  FilterGlyph as FilterIcon,
  FilterGlyph as Funnel,
  FilterGlyph as FunnelIcon,
  ShareGlyph as Share2,
  ShareGlyph as Share2Icon,
  ShareUpGlyph as Share,
  ShareUpGlyph as ShareIcon,
  PencilGlyph as Pencil,
  PencilGlyph as PencilIcon,
  EditGlyph as Edit,
  EditGlyph as EditIcon,
  EditGlyph as PenBox,
  EditGlyph as PenBoxIcon,
  EditGlyph as PenSquare,
  EditGlyph as PenSquareIcon,
  EditGlyph as SquarePen,
  EditGlyph as SquarePenIcon,
  SaveGlyph as Save,
  SaveGlyph as SaveIcon,
  RefreshGlyph as RefreshCw,
  RefreshGlyph as RefreshCwIcon,
  RotateCcwGlyph as RotateCcw,
  RotateCcwGlyph as RotateCcwIcon,
  SendGlyph as Send,
  SendGlyph as SendIcon,
  ReplyGlyph as Reply,
  ReplyGlyph as ReplyIcon,
  ForwardGlyph as Forward,
  ForwardGlyph as ForwardIcon,
  PlayGlyph as Play,
  PlayGlyph as PlayIcon,
  PauseGlyph as Pause,
  PauseGlyph as PauseIcon,
  SquareGlyph as Square,
  SquareGlyph as SquareIcon,
  SkipForwardGlyph as SkipForward,
  SkipForwardGlyph as SkipForwardIcon,
  SkipBackGlyph as SkipBack,
  SkipBackGlyph as SkipBackIcon,
  VolumeGlyph as Volume2,
  VolumeGlyph as Volume2Icon,
  VolumeOffGlyph as VolumeX,
  VolumeOffGlyph as VolumeXIcon,
  MaximizeGlyph as Maximize2,
  MaximizeGlyph as Maximize2Icon,
  MaximizeGlyph as Expand,
  MaximizeGlyph as ExpandIcon,
  MinimizeGlyph as Minimize2,
  MinimizeGlyph as Minimize2Icon,
  MinimizeGlyph as Shrink,
  MinimizeGlyph as ShrinkIcon,
  CheckCircleGlyph as CheckCircle,
  CheckCircleGlyph as CheckCircleIcon,
  CheckCircleGlyph as CircleCheckBig,
  CheckCircleGlyph as CircleCheckBigIcon,
  CheckCircleGlyph as CheckCircle2,
  CheckCircleGlyph as CheckCircle2Icon,
  CheckCircleGlyph as CircleCheck,
  CheckCircleGlyph as CircleCheckIcon,
  CloseCircleGlyph as XCircle,
  CloseCircleGlyph as XCircleIcon,
  CloseCircleGlyph as CircleX,
  CloseCircleGlyph as CircleXIcon,
  AlertCircleGlyph as AlertCircle,
  AlertCircleGlyph as AlertCircleIcon,
  AlertCircleGlyph as CircleAlert,
  AlertCircleGlyph as CircleAlertIcon,
  AlertCircleGlyph as CircleExclamationPoint,
  AlertCircleGlyph as CircleExclamationPointIcon,
  CloseOctagonGlyph as OctagonX,
  CloseOctagonGlyph as OctagonXIcon,
  CloseOctagonGlyph as XOctagon,
  CloseOctagonGlyph as XOctagonIcon,
  LoaderGlyph as Loader2,
  LoaderGlyph as Loader2Icon,
  LoaderGlyph as LoaderCircle,
  LoaderGlyph as LoaderCircleIcon,
  ClockGlyph as Clock,
  ClockGlyph as ClockIcon,
  TimerGlyph as Timer,
  TimerGlyph as TimerIcon,
  HourglassGlyph as Hourglass,
  HourglassGlyph as HourglassIcon,
  ThumbsUpGlyph as ThumbsUp,
  ThumbsUpGlyph as ThumbsUpIcon,
  ThumbsDownGlyph as ThumbsDown,
  ThumbsDownGlyph as ThumbsDownIcon,
  FlagGlyph as Flag,
  FlagGlyph as FlagIcon,
  BookmarkGlyph as Bookmark,
  BookmarkGlyph as BookmarkIcon,
  MessageCircleGlyph as MessageCircle,
  MessageCircleGlyph as MessageCircleIcon,
  BellGlyph as Bell,
  BellGlyph as BellIcon,
  BellOffGlyph as BellOff,
  BellOffGlyph as BellOffIcon,
  VideoGlyph as Video,
  VideoGlyph as VideoIcon,
  AtSignGlyph as AtSign,
  AtSignGlyph as AtSignIcon,
  RssGlyph as Rss,
  RssGlyph as RssIcon,
  HashGlyph as Hash,
  HashGlyph as HashIcon,
  UserPlusGlyph as UserPlus,
  UserPlusGlyph as UserPlusIcon,
  UserCheckGlyph as UserCheck,
  UserCheckGlyph as UserCheckIcon,
  UserXGlyph as UserX,
  UserXGlyph as UserXIcon,
  LockGlyph as Lock,
  LockGlyph as LockIcon,
  UnlockGlyph as Unlock,
  UnlockGlyph as UnlockIcon,
  UnlockGlyph as LockOpen,
  UnlockGlyph as LockOpenIcon,
  FingerprintGlyph as Fingerprint,
  FingerprintGlyph as FingerprintIcon,
  FingerprintGlyph as FingerprintPattern,
  FingerprintGlyph as FingerprintPatternIcon,
  CreditCardGlyph as CreditCard,
  CreditCardGlyph as CreditCardIcon,
  BanknoteGlyph as Banknote,
  BanknoteGlyph as BanknoteIcon,
  CoinsGlyph as Coins,
  CoinsGlyph as CoinsIcon,
  ReceiptGlyph as Receipt,
  ReceiptGlyph as ReceiptIcon,
  CartGlyph as ShoppingCart,
  CartGlyph as ShoppingCartIcon,
  BasketGlyph as ShoppingBasket,
  BasketGlyph as ShoppingBasketIcon,
  TrendingDownGlyph as TrendingDown,
  TrendingDownGlyph as TrendingDownIcon,
  LineChartGlyph as LineChart,
  LineChartGlyph as LineChartIcon,
  LineChartGlyph as ChartLine,
  LineChartGlyph as ChartLineIcon,
  PieChartGlyph as PieChart,
  PieChartGlyph as PieChartIcon,
  PieChartGlyph as ChartPie,
  PieChartGlyph as ChartPieIcon,
  CandlestickGlyph as ChartCandlestick,
  CandlestickGlyph as ChartCandlestickIcon,
  CandlestickGlyph as CandlestickChart,
  CandlestickGlyph as CandlestickChartIcon,
  FileBlankGlyph as File,
  FileBlankGlyph as FileIcon,
  FileArchiveGlyph as FileArchive,
  FileArchiveGlyph as FileArchiveIcon,
  FileAudioGlyph as FileAudio,
  FileAudioGlyph as FileAudioIcon,
  FileAudioGlyph as FileAudio2,
  FileAudioGlyph as FileAudio2Icon,
  FileAudioGlyph as FileHeadphone,
  FileAudioGlyph as FileHeadphoneIcon,
  FileCheckGlyph as FileCheck,
  FileCheckGlyph as FileCheckIcon,
  FileCodeGlyph as FileCode,
  FileCodeGlyph as FileCodeIcon,
  FileImageGlyph as FileImage,
  FileImageGlyph as FileImageIcon,
  FileSheetGlyph as FileSpreadsheet,
  FileSheetGlyph as FileSpreadsheetIcon,
  FileVideoGlyph as FileVideo,
  FileVideoGlyph as FileVideoIcon,
  FileVideoGlyph as FilePlay,
  FileVideoGlyph as FilePlayIcon,
  FolderGlyph as Folder,
  FolderGlyph as FolderIcon,
  FolderOpenGlyph as FolderOpen,
  FolderOpenGlyph as FolderOpenIcon,
  ArchiveGlyph as Archive,
  ArchiveGlyph as ArchiveIcon,
  PaperclipGlyph as Paperclip,
  PaperclipGlyph as PaperclipIcon,
  CameraGlyph as Camera,
  CameraGlyph as CameraIcon,
  MicGlyph as Mic,
  MicGlyph as MicIcon,
  FilmGlyph as Film,
  FilmGlyph as FilmIcon,
  MusicGlyph as Music,
  MusicGlyph as MusicIcon,
  MusicGlyph as EighthNotes,
  MusicGlyph as EighthNotesIcon,
  TypeGlyph as Type,
  TypeGlyph as TypeIcon,
  BoldGlyph as Bold,
  BoldGlyph as BoldIcon,
  BoldGlyph as LetterB,
  BoldGlyph as LetterBIcon,
  ItalicGlyph as Italic,
  ItalicGlyph as ItalicIcon,
  Heading2Glyph as Heading2,
  Heading2Glyph as Heading2Icon,
  ListOrderedGlyph as ListOrdered,
  ListOrderedGlyph as ListOrderedIcon,
  AlignLeftGlyph as AlignLeft,
  AlignLeftGlyph as AlignLeftIcon,
  AlignLeftGlyph as Text,
  AlignLeftGlyph as TextIcon,
  AlignLeftGlyph as TextAlignStart,
  AlignLeftGlyph as TextAlignStartIcon,
  QuoteGlyph as Quote,
  QuoteGlyph as QuoteIcon,
  NavigationGlyph as Navigation,
  NavigationGlyph as NavigationIcon,
  CompassGlyph as Compass,
  CompassGlyph as CompassIcon,
  MapGlyph as Map,
  MapGlyph as MapIcon,
  MonitorGlyph as Monitor,
  MonitorGlyph as MonitorIcon,
  SmartphoneGlyph as Smartphone,
  SmartphoneGlyph as SmartphoneIcon,
  TabletGlyph as Tablet,
  TabletGlyph as TabletIcon,
  WifiGlyph as Wifi,
  WifiGlyph as WifiIcon,
  WifiOffGlyph as WifiOff,
  WifiOffGlyph as WifiOffIcon,
  BatteryGlyph as Battery,
  BatteryGlyph as BatteryIcon,
  SettingsGlyph as Settings,
  SettingsGlyph as SettingsIcon,
  SettingsGlyph as Cog,
  SettingsGlyph as CogIcon,
  WrenchGlyph as Wrench,
  WrenchGlyph as WrenchIcon,
  DatabaseGlyph as Database,
  DatabaseGlyph as DatabaseIcon,
  CloudOffGlyph as CloudOff,
  CloudOffGlyph as CloudOffIcon,
  ZapGlyph as Zap,
  ZapGlyph as ZapIcon,
  EyeGlyph as Eye,
  EyeGlyph as EyeIcon,
  EyeOffGlyph as EyeOff,
  EyeOffGlyph as EyeOffIcon,
  ScanGlyph as Scan,
  ScanGlyph as ScanIcon,
  QrCodeGlyph as QrCode,
  QrCodeGlyph as QrCodeIcon,
  BotGlyph as Bot,
  BotGlyph as BotIcon,
  CloudSunGlyph as CloudSun,
  CloudSunGlyph as CloudSunIcon,
  DashboardGlyph as LayoutDashboard,
  DashboardGlyph as LayoutDashboardIcon,
  LayoutListGlyph as LayoutList,
  LayoutListGlyph as LayoutListIcon,
  ColumnsGlyph as Columns,
  ColumnsGlyph as ColumnsIcon,
  ColumnsGlyph as Columns2,
  ColumnsGlyph as Columns2Icon,
  RowsGlyph as Rows,
  RowsGlyph as RowsIcon,
  RowsGlyph as Rows2,
  RowsGlyph as Rows2Icon,
  PanelRightGlyph as PanelRight,
  PanelRightGlyph as PanelRightIcon,
  SidebarOpenGlyph as SidebarOpen,
  SidebarOpenGlyph as SidebarOpenIcon,
  SidebarOpenGlyph as PanelLeftOpen,
  SidebarOpenGlyph as PanelLeftOpenIcon,
  SidebarCloseGlyph as SidebarClose,
  SidebarCloseGlyph as SidebarCloseIcon,
  SidebarCloseGlyph as PanelLeftClose,
  SidebarCloseGlyph as PanelLeftCloseIcon,
  GripGlyph as Grip,
  GripGlyph as GripIcon,
  GripVerticalGlyph as GripVertical,
  GripVerticalGlyph as GripVerticalIcon,
  MoveGlyph as Move,
  MoveGlyph as MoveIcon,
  TicketGlyph as Ticket,
  TicketGlyph as TicketIcon,
  BookOpenGlyph as BookOpen,
  BookOpenGlyph as BookOpenIcon,
  RepeatGlyph as Repeat,
  RepeatGlyph as RepeatIcon,
  CheckCheckGlyph as CheckCheck,
  CheckCheckGlyph as CheckCheckIcon,
  GiftGlyph as Gift,
  GiftGlyph as GiftIcon,
  PackageGlyph as Package,
  PackageGlyph as PackageIcon,
  PaletteGlyph as Palette,
  PaletteGlyph as PaletteIcon,
  TagGlyph as Tag,
  TagGlyph as TagIcon,
  ZoomInGlyph as ZoomIn,
  ZoomInGlyph as ZoomInIcon,
  ZoomOutGlyph as ZoomOut,
  ZoomOutGlyph as ZoomOutIcon,
  PickaxeGlyph as Pickaxe,
  PickaxeGlyph as PickaxeIcon,
  SproutGlyph as Sprout,
  SproutGlyph as SproutIcon,
  GemGlyph as Gem,
  GemGlyph as GemIcon,
  WheatGlyph as Wheat,
  WheatGlyph as WheatIcon,
  LeafGlyph as Leaf,
  LeafGlyph as LeafIcon,
  FuelGlyph as Fuel,
  FuelGlyph as FuelIcon,
  WavesGlyph as Waves,
  WavesGlyph as WavesIcon,
  WavesGlyph as WavesHorizontal,
  WavesGlyph as WavesHorizontalIcon,
  LandmarkGlyph as Landmark,
  LandmarkGlyph as LandmarkIcon,
  BrainGlyph as Brain,
  BrainGlyph as BrainIcon,
  ChefHatGlyph as ChefHat,
  ChefHatGlyph as ChefHatIcon,
  CpuGlyph as Cpu,
  CpuGlyph as CpuIcon,
  DnaGlyph as Dna,
  DnaGlyph as DnaIcon,
  FlaskGlyph as FlaskConical,
  FlaskGlyph as FlaskConicalIcon,
  RulerGlyph as Ruler,
  RulerGlyph as RulerIcon,
  ScaleGlyph as Scale,
  ScaleGlyph as ScaleIcon,
  BriefcaseGlyph as Briefcase,
  BriefcaseGlyph as BriefcaseIcon,
  CloudRainGlyph as CloudRain,
  CloudRainGlyph as CloudRainIcon,
  CloudDrizzleGlyph as CloudDrizzle,
  CloudDrizzleGlyph as CloudDrizzleIcon,
  CloudSnowGlyph as CloudSnow,
  CloudSnowGlyph as CloudSnowIcon,
  CloudLightningGlyph as CloudLightning,
  CloudLightningGlyph as CloudLightningIcon,
  CloudFogGlyph as CloudFog,
  CloudFogGlyph as CloudFogIcon,
  CloudMoonGlyph as CloudMoon,
  CloudMoonGlyph as CloudMoonIcon,
  MicOffGlyph as MicOff,
  MicOffGlyph as MicOffIcon,
  CameraOffGlyph as CameraOff,
  CameraOffGlyph as CameraOffIcon,
  PhoneOffGlyph as PhoneOff,
  PhoneOffGlyph as PhoneOffIcon,
  VideoOffGlyph as VideoOff,
  VideoOffGlyph as VideoOffIcon,
  PinGlyph as Pin,
  PinGlyph as PinIcon,
  ArrowDownRightGlyph as ArrowDownRight,
  ArrowDownRightGlyph as ArrowDownRightIcon,
  CircleGlyph as Circle,
  CircleGlyph as CircleIcon,
  CircleUserGlyph as CircleUser,
  CircleUserGlyph as CircleUserIcon,
  CircleUserGlyph as UserCircle,
  CircleUserGlyph as UserCircleIcon,
  RadioTowerGlyph as RadioTower,
  RadioTowerGlyph as RadioTowerIcon,
  ArrowUpCircleGlyph as ArrowUpCircle,
  ArrowUpCircleGlyph as ArrowUpCircleIcon,
  ArrowUpCircleGlyph as CircleArrowUp,
  ArrowUpCircleGlyph as CircleArrowUpIcon,
  CloudUploadGlyph as CloudUpload,
  CloudUploadGlyph as CloudUploadIcon,
  CloudUploadGlyph as UploadCloud,
  CloudUploadGlyph as UploadCloudIcon,
  TrophyGlyph as Trophy,
  TrophyGlyph as TrophyIcon,
  ShieldAlertGlyph as ShieldAlert,
  ShieldAlertGlyph as ShieldAlertIcon,
  ShieldAlertGlyph as ShieldExclamationPoint,
  ShieldAlertGlyph as ShieldExclamationPointIcon,
  MessageWarningGlyph as MessageSquareWarning,
  MessageWarningGlyph as MessageSquareWarningIcon,
  MessageWarningGlyph as MessageSquareAlert,
  MessageWarningGlyph as MessageSquareAlertIcon,
  MessageWarningGlyph as MessageSquareExclamationPoint,
  MessageWarningGlyph as MessageSquareExclamationPointIcon,
  CalendarRangeGlyph as CalendarRange,
  CalendarRangeGlyph as CalendarRangeIcon,
  CalendarPlusGlyph as CalendarPlus,
  CalendarPlusGlyph as CalendarPlusIcon,
  CalendarClockGlyph as CalendarClock,
  CalendarClockGlyph as CalendarClockIcon,
  ImagePlusGlyph as ImagePlus,
  ImagePlusGlyph as ImagePlusIcon,
  Rows3Glyph as Rows3,
  Rows3Glyph as Rows3Icon,
  Rows3Glyph as PanelsTopBottom,
  Rows3Glyph as PanelsTopBottomIcon,
  AccessibilityGlyph as Accessibility,
  AccessibilityGlyph as AccessibilityIcon,
  AccessibilityGlyph as PersonWheelchairMobility,
  AccessibilityGlyph as PersonWheelchairMobilityIcon,
  MountainGlyph as Mountain,
  MountainGlyph as MountainIcon,
  VoteGlyph as Vote,
  VoteGlyph as VoteIcon,
  UtensilsGlyph as Utensils,
  UtensilsGlyph as UtensilsIcon,
  UtensilsGlyph as ForkKnife,
  UtensilsGlyph as ForkKnifeIcon,
  LightbulbGlyph as Lightbulb,
  LightbulbGlyph as LightbulbIcon,
  ShuffleGlyph as Shuffle,
  ShuffleGlyph as ShuffleIcon,
  CornerDownLeftGlyph as CornerDownLeft,
  CornerDownLeftGlyph as CornerDownLeftIcon,
};

// END GENERATED: icons

// ── Lucide, for the names Mzizi has not drawn ───────────────────
// This module installs to lib/icons/index.tsx, the `@/lib/icons` every registry component imports
// from. A name exported above wins over this star export, so Lucide answers only for icons outside
// Mzizi's set (another company's mark, such as `Bluetooth`, or a rare glyph an app asks for) and for
// the `Lucide`-prefixed names (`LucideBell`), which stay Lucide's own drawings. No registry
// component may rely on it: a test holds every icon they import to Mzizi's set.

export * from "lucide-react";

// ── Semantic Icon Aliases ───────────────────────────────────────
// These map domain concepts to specific icons.
// When the design team changes which icon means "success",
// update this mapping and all components follow.

export const semanticIcons = {
  // Status
  success: CheckCircleGlyph,
  error: CloseCircleGlyph,
  warning: WarningGlyph,
  info: InfoGlyph,
  help: HelpGlyph,
  loading: LoaderGlyph,

  // Security & trust
  security: ShieldGlyph,
  verified: ShieldCheckGlyph,
  locked: LockGlyph,
  unlocked: UnlockGlyph,

  // Connectivity
  online: WifiGlyph,
  offline: WifiOffGlyph,
  cloud: CloudGlyph,
  cloudOff: CloudOffGlyph,

  // Fintech
  send: ArrowUpRightGlyph,
  receive: ArrowDownLeftGlyph,
  wallet: WalletGlyph,

  // Platform
  notification: BellGlyph,
  chat: MessageGlyph,
  community: UsersGlyph,
  location: MapPinGlyph,
  search: SearchGlyph,
  home: HomeGlyph,
  settings: SettingsGlyph,
  profile: UserGlyph,
  favorite: StarGlyph,

  // Economy: the topics of a national economy dashboard
  growth: TrendingUpGlyph,
  money: BanknoteGlyph,
  markets: CandlestickGlyph,
  trade: ArrowsLeftRightGlyph,
  mining: PickaxeGlyph,
  minerals: GemGlyph,
  farming: WheatGlyph,
  tobacco: LeafGlyph,
  fuel: FuelGlyph,
  power: ZapGlyph,
  water: WavesGlyph,
  costOfLiving: BasketGlyph,
  government: LandmarkGlyph,
} as const;

export type SemanticIconName = keyof typeof semanticIcons;

// ── Icon Component ──────────────────────────────────────────────
// Semantic icon component with size presets and consistent styling.

interface IconProps extends Omit<LucideProps, "size"> {
  /** Semantic icon name */
  name: SemanticIconName;
  /** Size preset from the icon size system */
  size?: IconSize;
  /** Override size in pixels */
  sizeOverride?: number;
}

export function Icon({
  name,
  size = "md",
  sizeOverride,
  className,
  ...props
}: IconProps) {
  const IconComponent = semanticIcons[name];
  if (!IconComponent) return null;
  const px = sizeOverride ?? ICON_SIZES[size];
  return (
    <IconComponent width={px} height={px} className={className} {...props} />
  );
}

// ── Custom Nyuchi Icons (brand-specific) ────────────────────────
// Marks rather than icons, so they keep their own colours and weights.

export function MukokoLogo({
  size = 24,
  className,
  ...props
}: { size?: number; className?: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 12a4 4 0 108 0 4 4 0 00-8 0z"
        fill="currentColor"
        opacity="0.2"
      />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}

export function MineralStrip({
  minerals,
  size = 4,
  className,
}: {
  minerals?: string[];
  size?: number;
  className?: string;
}) {
  const defaultMinerals = [
    "var(--color-cobalt,#0047AB)",
    "var(--color-tanzanite,#B388FF)",
    "var(--color-malachite,#64FFDA)",
    "var(--color-gold,#FFD740)",
    "var(--color-terracotta)",
  ];
  const colors = minerals || defaultMinerals;
  return (
    <div
      className={className}
      style={{ display: "flex", gap: 2 }}
      aria-hidden="true"
    >
      {colors.map((c, i) => (
        <div
          key={i}
          style={{
            width: size,
            height: size,
            borderRadius: "50%",
            backgroundColor: c,
          }}
        />
      ))}
    </div>
  );
}

export type { IconProps, LucideProps, MziziIconProps };
