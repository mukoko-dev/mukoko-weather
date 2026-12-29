import * as React from "react";
import { barHeights } from "./geometry";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export interface MiniBarsProps {
  values: number[];
  /** Value that maps to a full-height bar. Defaults to the series maximum. */
  max?: number;
  /** Index of the bar to emphasise (e.g. "now"). */
  highlightIndex?: number;
  /** Accessible description, e.g. "Rain next 6 hours". */
  label?: string;
}

const VB_W = 100;
const VB_H = 40;

/**
 * Tiny bar sparkline for short series such as next-hours precipitation. The
 * width is the tile's and the height is its own: scaled with the width, a day
 * of rain in the full-row tile stood 345px tall on a laptop.
 */
export function MiniBars({
  values,
  max,
  highlightIndex,
  label = "Bar chart",
}: MiniBarsProps) {
  const tr = useTranslate();
  const heights = barHeights(values, max);
  const n = heights.length || 1;
  const slot = VB_W / n;
  const bar = slot * 0.7;

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      preserveAspectRatio="none"
      className="h-28 w-full"
      role="img"
      aria-label={tr(`${label}: ${values.length} values`)}
    >
      {heights.map((h, i) => {
        const height = Math.max(1, (h / 100) * VB_H);
        return (
          <rect
            key={i}
            x={i * slot + (slot - bar) / 2}
            y={VB_H - height}
            width={bar}
            height={height}
            rx={0.6}
            ry={1.8}
            className={
              i === highlightIndex ? "fill-primary" : "fill-primary/35"
            }
          />
        );
      })}
    </svg>
  );
}
