"use client";

import { useMemo } from "react";
import type { WeatherData } from "@/lib/weather";
import {
  METRIC_CHART,
  metricDetail,
  metricSeries,
  uvForecastDays,
  type MetricExtras,
  type MetricKind,
  type MetricSeriesPoint,
} from "@/lib/metric-details";
import { resolveOffsetSeconds } from "@/lib/location-time";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { ChartErrorBoundary } from "./ChartErrorBoundary";
import { AveragesDetail } from "./AveragesDetail";
import { UVIndexChart } from "./charts/UVIndexChart";
import { ChartSkeleton } from "@/components/ui/skeleton";
import { WindSpeedChart } from "./charts/WindSpeedChart";
import { FeelsLikeChart } from "./charts/FeelsLikeChart";
import { VisibilityChart } from "./charts/VisibilityChart";
import { PrecipitationChart } from "./charts/PrecipitationChart";
import { HumidityChart } from "./charts/HumidityChart";
import { PressureChart } from "./charts/PressureChart";
import { MetricValue } from "./MetricValue";
import { useTranslate } from "@/components/i18n/LanguageProvider";
import { inContext } from "@/lib/translate";

interface Props {
  /** The tile that was opened; null keeps the modal closed. */
  kind: MetricKind | null;
  data: WeatherData;
  now: Date;
  extras?: MetricExtras;
  /** Place coordinates and slug, for the Averages detail's Worker calls. */
  lat?: number;
  lon?: number;
  slug?: string;
  onClose: () => void;
}

type SeriesRow = MetricSeriesPoint[];

function MetricChart({
  chart,
  series,
}: {
  chart: NonNullable<(typeof METRIC_CHART)[MetricKind]>;
  series: SeriesRow;
}) {
  const common = { data: series, labelKey: "label", maxTicksLimit: 6 };
  switch (chart) {
    case "wind":
      return <WindSpeedChart {...common} />;
    case "uv":
      return <UVIndexChart {...common} />;
    case "feels":
      return <FeelsLikeChart {...common} />;
    case "visibility":
      return <VisibilityChart {...common} aspect="aspect-[16/8]" />;
    case "rain":
      return <PrecipitationChart {...common} aspect="aspect-[16/8]" />;
    case "humidity":
      return <HumidityChart {...common} />;
    case "pressure":
      return <PressureChart {...common} />;
  }
}

/**
 * The detail card behind a Conditions tile: the number, what it means, the next
 * 24 hours as a chart, the related readings and a plain explanation. A bottom
 * sheet on phones, a centred dialog from `sm` (the shared Dialog does both).
 */
export function MetricDetailModal({
  kind,
  data,
  now,
  extras,
  lat,
  lon,
  slug,
  onClose,
}: Props) {
  const tr = useTranslate();
  const detail = useMemo(
    () => (kind ? metricDetail(kind, data, now, extras) : null),
    [kind, data, now, extras],
  );
  const series = useMemo(
    () =>
      kind && METRIC_CHART[kind]
        ? metricSeries(
            data.hourly,
            resolveOffsetSeconds(data.utc_offset_seconds, now),
            now,
            data.elevation,
          )
        : [],
    [kind, data.hourly, data.utc_offset_seconds, data.elevation, now],
  );
  const chart = kind ? METRIC_CHART[kind] : null;
  const uvDays = useMemo(
    () => (kind === "uv" ? uvForecastDays(data.daily) : []),
    [kind, data.daily],
  );

  return (
    <DetailSheet
      open={kind !== null && detail !== null}
      title={inContext(tr, detail?.title ?? "", "sky")}
      onClose={onClose}
      description={tr(detail?.about)}
      header={
        detail && (
          <>
            <MetricValue>{tr(detail.headline)}</MetricValue>
            <p className="gazelle">{tr(detail.sentence)}</p>
          </>
        )
      }
    >
      {detail && (
        <>
          {kind === "averages" && (
            <ChartErrorBoundary name="averages">
              <AveragesDetail data={data} lat={lat} lon={lon} slug={slug} />
            </ChartErrorBoundary>
          )}

          {chart && series.length > 1 && (
            <section aria-label={tr(`${detail.title}, next 24 hours`)}>
              <h3 className="giraffe mb-[var(--space-stack)]">
                {tr("Next 24 hours")}
              </h3>
              <ChartErrorBoundary name={`${detail.title} chart`}>
                <MetricChart chart={chart} series={series} />
              </ChartErrorBoundary>
            </section>
          )}
          {kind === "uv" && uvDays.length > 1 && (
            <section aria-labelledby="uv-days-heading">
              <h3
                id="uv-days-heading"
                className="giraffe mb-[var(--space-stack)]"
              >
                {tr("Peak UV, next days")}
              </h3>
              <ChartErrorBoundary name="UV by day chart">
                <UVIndexChart
                  data={uvDays.map((d) => ({
                    label: d.label,
                    uvIndex: d.peak,
                  }))}
                  labelKey="label"
                  maxTicksLimit={7}
                />
              </ChartErrorBoundary>
              <ul className="mt-[var(--space-stack)] grid grid-cols-2 gap-x-3 gap-y-1 text-sm text-text-secondary">
                {uvDays.map((d) => (
                  <li key={d.date} className="flex justify-between gap-2">
                    <span>{tr(d.label)}</span>
                    <span className="tabular-nums text-text-primary">
                      {d.peak} {tr(d.category)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {chart && series.length <= 1 && <ChartSkeleton />}

          {detail.stats.length > 0 && (
            <dl className="grid grid-cols-2 gap-[var(--space-stack)]">
              {detail.stats.map((s) => (
                <div key={s.label} className="meerkat">
                  <dt className="dove">{tr(s.label)}</dt>
                  <dd className="font-medium text-text-primary">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      )}
    </DetailSheet>
  );
}
