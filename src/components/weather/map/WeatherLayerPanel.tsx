"use client";

import {
  createElement,
  useCallback,
  useEffect,
  useRef,
  type FocusEvent,
} from "react";
import {
  Cloud,
  CloudRain,
  Droplets,
  Flame,
  Layers,
  Satellite,
  SatelliteDish,
  Leaf,
  Thermometer,
  Wind,
  type LucideIcon,
} from "@/lib/icons";
import {
  AIR_QUALITY_LAYER_ID,
  MAP_CHIPS,
  WILDFIRE_LAYER_ID,
  type MapChip,
} from "@/lib/map-layers";
import type { MapModel } from "@/lib/map-sources";
import { cn, getScrollBehavior } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * One Lucide icon per layer, same size and stroke as the map's top controls.
 * Keyed by layer id so layers added to the chip list elsewhere (satellite,
 * model fields) work with no edit here: an unknown id gets the generic
 * Layers icon. Icons are decorative; every chip keeps its text label.
 */
export const CHIP_ICONS: Record<string, LucideIcon> = {
  [AIR_QUALITY_LAYER_ID]: Leaf,
  precipitationIntensity: CloudRain,
  temperature: Thermometer,
  windSpeed: Wind,
  cloudCover: Cloud,
  humidity: Droplets,
  satellite: Satellite,
  satelliteRain: SatelliteDish,
  [WILDFIRE_LAYER_ID]: Flame,
  modelTemperature: Thermometer,
  modelPrecipitation: CloudRain,
  modelWind: Wind,
};

export function chipIcon(id: string): LucideIcon {
  return CHIP_ICONS[id] ?? Layers;
}

/** The decorative icon for a layer id (see CHIP_ICONS). */
export function LayerIcon({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  return createElement(chipIcon(id), { className, "aria-hidden": true });
}

/**
 * Keeps a focused chip inside its sideways-scrolling row. The browser only
 * scrolls a focused chip into view when it is wholly out of sight: one that is
 * half visible (the Cloud chip, or Wildfires on a wide sheet) stays half
 * hidden under the edge fade, so a keyboard user would tab to a chip they
 * cannot read. `inline: "nearest"` brings it in by the least distance and
 * honours the row's scroll padding; `block: "nearest"` never moves the sheet.
 * Reduced motion jumps instead of gliding.
 */
export function scrollChipIntoView(event: FocusEvent<HTMLButtonElement>) {
  event.currentTarget.scrollIntoView({
    inline: "nearest",
    block: "nearest",
    behavior: getScrollBehavior(),
  });
}

/**
 * How far to scroll a chip row sideways (CSS px, forward positive) so a chip
 * sits wholly inside it, clear of the row's own padding at both ends (the edge
 * fade at the end). 0 when it already does. Pure: boxes are `getBoundingClientRect`
 * edges, the insets the row's padding.
 */
export function chipScrollDelta(
  row: { left: number; right: number },
  chip: { left: number; right: number },
  inset: { start: number; end: number },
): number {
  const past = chip.right - (row.right - inset.end);
  if (past > 0) return past;
  const before = row.left + inset.start - chip.left;
  return before > 0 ? -before : 0;
}

interface WeatherLayerPanelProps {
  /**
   * The chip shown as pressed: the layer on screen (always one: the map shows
   * exactly one layer at a time).
   */
  activeLayer: string;
  /**
   * The layer the person chose, when it is not the one on screen (a Tomorrow.io
   * layer that is busy, with the default shown instead). A tap is compared with
   * THIS, so the chip pressed for the fallback can still be chosen. Defaults to
   * `activeLayer`.
   */
  chosenLayer?: string;
  onLayerChange: (layerId: string) => void;
  /**
   * A tap on the chosen layer's own chip while it is busy: look again. It is
   * not a change of layer, so it is not tracked as one.
   */
  onRecheck?: () => void;
  /**
   * Whether the panel is on screen. The chip row cannot be measured while its
   * sheet is folded (`hidden`), so the active chip is brought into view each
   * time the panel shows. Defaults to true.
   */
  visible?: boolean;
  locationSlug: string;
  /** Chips to offer (defaults to MAP_CHIPS; the dashboard adds flagged ones). */
  chips?: readonly MapChip[];
  /**
   * Model picker for the model-field chips. Rendered as a second chip row
   * only when given; `activeModel` is an Open-Meteo model id.
   */
  models?: readonly MapModel[];
  activeModel?: string;
  onModelChange?: (modelId: string) => void;
}

/**
 * Bottom-sheet layer chips. Every chip is labelled (no icon-only controls) and
 * single-select, so only one overlay is shown at a time. Each chip is a
 * 45px-minimum touch target (`--touch-target-min`).
 */
export function WeatherLayerPanel({
  activeLayer,
  chosenLayer,
  onLayerChange,
  onRecheck,
  visible = true,
  locationSlug,
  chips = MAP_CHIPS,
  models,
  activeModel,
  onModelChange,
}: WeatherLayerPanelProps) {
  const tr = useTranslate();
  const handleSelect = useCallback(
    (id: string) => {
      if (id === (chosenLayer ?? activeLayer)) {
        // Already chosen. If it is not on screen it is busy: look again.
        if (id !== activeLayer) onRecheck?.();
        return;
      }
      onLayerChange(id);
      trackEvent("map_layer_changed", { layer: id, location: locationSlug });
    },
    [activeLayer, chosenLayer, onLayerChange, onRecheck, locationSlug],
  );

  // Brings the active chip into view when the layer changes and each time the
  // panel shows: the layer the map opens on (Satellite) is the sixth chip, off
  // screen on a phone, so the visitor would see no chip selected. Only the row
  // moves (never the sheet). A folded sheet is `hidden`, so its row has no size:
  // nothing is measured until it shows again.
  //
  // Instant, to an absolute position, never smooth and never `scrollBy`. The
  // layer can change twice in a moment (the stored layer, then the fallback for
  // it); a smooth scroll still under way makes the next measurement find the
  // chip "in view" where it is passing, and a relative one is added to where the
  // earlier scroll was going, not to where the row is.
  const layerRow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    const row = layerRow.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !chip) return;
    const rowBox = row.getBoundingClientRect();
    if (rowBox.width === 0) return;
    const pad = getComputedStyle(row);
    const delta = chipScrollDelta(rowBox, chip.getBoundingClientRect(), {
      start: parseFloat(pad.paddingInlineStart) || 0,
      end: parseFloat(pad.paddingInlineEnd) || 0,
    });
    if (delta !== 0)
      row.scrollTo({ left: row.scrollLeft + delta, behavior: "instant" });
  }, [activeLayer, visible]);

  const chipRow = (
    <div
      ref={layerRow}
      role="group"
      aria-label={tr("Map layers")}
      data-map-layers
      // mzizi-spacing-exempt: full-bleed sideways scroller; -mx-4 reaches into the sheet's own padding (ps-4 puts it back at the start, pe-6 clears the 1.5rem edge fade at the end) so chips scroll to the card's edge and overlap no target
      className="scrollbar-hide scroll-fade-x scroll-px-6 -mx-4 flex gap-2 overflow-x-auto ps-4 pe-6 pb-1"
    >
      {chips.map((chip) => {
        const isActive = chip.id === activeLayer;
        return (
          <button
            key={chip.id}
            type="button"
            onClick={() => handleSelect(chip.id)}
            onFocus={scrollChipIntoView}
            aria-pressed={isActive}
            className={cn(
              "quail inline-flex shrink-0 items-center gap-2 px-4 text-sm font-medium",
              isActive && "font-semibold",
            )}
          >
            <LayerIcon id={chip.id} className="h-4 w-4" />
            {tr(chip.label)}
          </button>
        );
      })}
    </div>
  );

  if (!models || models.length === 0 || !onModelChange) return chipRow;

  return (
    <>
      {chipRow}
      <div
        role="group"
        aria-label={tr("Forecast model")}
        // mzizi-spacing-exempt: the same full-bleed sideways scroller as the layer chips above
        className="scrollbar-hide scroll-fade-x scroll-px-6 -mx-4 mt-1 flex gap-2 overflow-x-auto ps-4 pe-6 pb-1"
      >
        {models.map((model) => {
          const isActive = model.id === activeModel;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => {
                if (!isActive) onModelChange(model.id);
              }}
              onFocus={scrollChipIntoView}
              aria-pressed={isActive}
              className={cn(
                "quail shrink-0 px-4 text-sm font-medium",
                isActive && "font-semibold",
              )}
            >
              {tr(model.label)}
            </button>
          );
        })}
      </div>
    </>
  );
}
