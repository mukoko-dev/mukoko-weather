"use client";

import type { HourlyWeather } from "@/lib/weather";
import {
  currentHourIndex,
  locationClockLabel,
  resolveOffsetSeconds,
} from "@/lib/location-time";
import { HumidityCloudChart } from "@/components/weather/charts/HumidityCloudChart";
import { WindSpeedChart } from "@/components/weather/charts/WindSpeedChart";
import { PressureChart } from "@/components/weather/charts/PressureChart";
import { UVIndexChart } from "@/components/weather/charts/UVIndexChart";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface Props {
  hourly: HourlyWeather;
  /** The location's UTC offset (payload `utc_offset_seconds`). */
  utcOffsetSeconds?: number;
}

interface AtmosphericDataPoint {
  label: string;
  humidity: number;
  cloudCover: number;
  pressure: number;
  windSpeed: number;
  windGusts: number;
  uvIndex: number;
}

/** Prepare 24-hour atmospheric data slice starting from the current hour */
export function prepareAtmosphericData(
  hourly: HourlyWeather,
  offsetSeconds?: number | null,
  now: Date = new Date(),
): AtmosphericDataPoint[] {
  // The LOCATION's current hour and labels — never the viewer's clock.
  const offset = resolveOffsetSeconds(offsetSeconds, now);
  const start = currentHourIndex(hourly.time, offset, now);

  const points: AtmosphericDataPoint[] = [];
  for (let i = 0; i < 24 && start + i < hourly.time.length; i++) {
    const idx = start + i;
    points.push({
      label: i === 0 ? "Now" : locationClockLabel(hourly.time[idx], offset),
      humidity: hourly.relative_humidity_2m[idx],
      cloudCover: hourly.cloud_cover[idx],
      pressure: Math.round(hourly.surface_pressure[idx]),
      windSpeed: Math.round(hourly.wind_speed_10m[idx]),
      windGusts: Math.round(hourly.wind_gusts_10m[idx]),
      uvIndex: hourly.uv_index[idx],
    });
  }
  return points;
}

export function AtmosphericDetails({ hourly, utcOffsetSeconds }: Props) {
  const tr = useTranslate();
  const data = prepareAtmosphericData(hourly, utcOffsetSeconds);
  if (data.length < 2) return null;

  return (
    <section aria-labelledby="atmospheric-details-heading">
      <div className="acacia">
        <h2
          id="atmospheric-details-heading"
          className="text-lg font-semibold text-text-primary font-heading"
        >
          {tr("Atmospheric Details")}
        </h2>
        <p className="mt-1 text-base text-text-tertiary">
          {tr("24-hour hourly trends")}
        </p>

        <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-base font-medium text-text-secondary">
              {tr("Humidity & Cloud Cover")}
            </h3>
            <HumidityCloudChart data={data} labelKey="label" />
          </div>

          <div>
            <h3 className="mb-2 text-base font-medium text-text-secondary">
              {tr("Wind Speed & Gusts")}
            </h3>
            <WindSpeedChart data={data} labelKey="label" />
          </div>

          <div>
            <h3 className="mb-2 text-base font-medium text-text-secondary">
              {tr("Barometric Pressure")}
            </h3>
            <PressureChart data={data} labelKey="label" />
          </div>

          <div>
            <h3 className="mb-2 text-base font-medium text-text-secondary">
              {tr("UV Index")}
            </h3>
            <UVIndexChart data={data} labelKey="label" />
          </div>
        </div>
      </div>
    </section>
  );
}
