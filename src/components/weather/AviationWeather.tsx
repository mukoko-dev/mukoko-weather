"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getFlightCategoryClass } from "@/lib/flight-category-styles";
import { workerData } from "@/lib/worker-data";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface CloudLayer {
  cover: string;
  base_ft: number | null;
}

interface MetarObs {
  time: string;
  temp: number | null;
  dewp: number | null;
  wind_dir: number | null;
  wind_speed: number | null;
  wind_variable: boolean;
  visibility: string | null;
  clouds: CloudLayer[];
  weather: string | null;
  pressure_hpa: number | null;
  flight_category: string;
  change: string | null;
  raw: string;
}

/** One airport the nearest-report search considered. */
export interface NearestCandidate {
  icao: string;
  name: string;
  distanceKm: number;
  /** Has a METAR within the search's max age. */
  reported: boolean;
  observedAt: string | null;
  ageMinutes: number | null;
}

/** Response of GET /v1/aviation/nearest-metar (the Rust Worker). */
interface NearestResponse {
  status: "ok" | "no_recent_report" | "no_airports" | "unavailable";
  message: string | null;
  searchRadiusKm: number;
  maxAgeMinutes: number;
  icao: string | null;
  name: string | null;
  distanceKm: number | null;
  observedAt: string | null;
  ageMinutes: number | null;
  metar: MetarObs[];
  taf: string | null;
  source: string;
  candidates: NearestCandidate[];
}

/** Response of GET /v1/metar?icao= (the Rust Worker). */
interface StationResponse {
  icao: string;
  metar: MetarObs[];
  taf: string | null;
  source: string;
}

/** The station the card is currently showing. */
interface ReportView {
  icao: string;
  name: string | null;
  distanceKm: number | null;
  ageMinutes: number | null;
  metar: MetarObs[];
  taf: string | null;
}

interface Props {
  slug: string;
  lat: number;
  lon: number;
}

function formatWind(obs: MetarObs): string {
  if (obs.wind_variable) return `Variable ${obs.wind_speed ?? 0}kt`;
  if (obs.wind_dir === null && obs.wind_speed === null) return "—";
  return `${obs.wind_dir ?? "VRB"}° ${obs.wind_speed ?? 0}kt`;
}

/**
 * Cloud-cover codes that constitute a *ceiling* for aviation — the lowest
 * BKN (broken) or OVC (overcast) layer. FEW/SCT layers do not form a ceiling.
 */
const CEILING_COVERS = new Set(["BKN", "OVC"]);

/** Ranking of cloud-cover codes by density (sky clear → overcast). */
const COVER_RANK: Record<string, number> = {
  SKC: 0,
  CLR: 0,
  NCD: 0,
  NSC: 0,
  FEW: 1,
  SCT: 2,
  BKN: 3,
  OVC: 4,
  VV: 5,
};

const COVER_LABELS: Record<string, string> = {
  SKC: "Sky clear",
  CLR: "Clear",
  NCD: "No cloud",
  NSC: "No sig. cloud",
  FEW: "Few",
  SCT: "Scattered",
  BKN: "Broken",
  OVC: "Overcast",
  VV: "Vertical vis.",
};

/**
 * Cloud ceiling in feet — the lowest broken/overcast layer base. Returns null
 * when no BKN/OVC layer is present (aviation "unlimited" ceiling). Critical for
 * VFR/MVFR/IFR/LIFR flight-category determination.
 */
export function deriveCeilingFt(clouds: CloudLayer[]): number | null {
  let ceiling: number | null = null;
  for (const c of clouds) {
    if (CEILING_COVERS.has(c.cover) && c.base_ft !== null) {
      if (ceiling === null || c.base_ft < ceiling) ceiling = c.base_ft;
    }
  }
  return ceiling;
}

/**
 * Lowest cloud base (feet) across *all* reported layers, or null when the sky
 * is clear / no bases are reported.
 */
export function deriveCloudBaseFt(clouds: CloudLayer[]): number | null {
  let base: number | null = null;
  for (const c of clouds) {
    if (c.base_ft !== null && (base === null || c.base_ft < base))
      base = c.base_ft;
  }
  return base;
}

/** Human-readable overall cloud cover, taken from the densest reported layer. */
export function summarizeCloudCover(clouds: CloudLayer[]): string {
  if (!clouds.length) return "Clear";
  let densest = clouds[0];
  for (const c of clouds) {
    if ((COVER_RANK[c.cover] ?? -1) > (COVER_RANK[densest.cover] ?? -1))
      densest = c;
  }
  return COVER_LABELS[densest.cover] ?? densest.cover;
}

/** Format a feet altitude for display, e.g. 2500 → "2,500 ft". */
function formatFt(ft: number | null): string {
  return ft === null ? "—" : `${ft.toLocaleString("en-GB")} ft`;
}

/** "10:00" — short enough for the sidebar table's time column (the full
 *  timestamp and the raw METAR ride on the row's title). */
function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** Human age of a report: "just now", "35 min ago", "2 h ago". */
export function formatAge(minutes: number | null): string {
  if (minutes === null) return "time unknown";
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} h ago`;
}

/** Whole minutes between an ISO timestamp and `nowMs`, or null if unparseable. */
export function minutesSince(iso: string | null, nowMs: number): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((nowMs - t) / 60_000));
}

/**
 * The one-line station summary, e.g.
 * "FVRG Harare (Robert Gabriel Mugabe Intl) · 12 km · 35 min ago".
 */
export function formatReportLine(view: ReportView): string {
  const parts = [view.icao];
  if (view.name) parts.push(view.name);
  let line = parts.join(" ");
  if (view.distanceKm !== null) line += ` · ${Math.round(view.distanceKm)} km`;
  line += ` · ${formatAge(view.ageMinutes)}`;
  return line;
}

/** A loaded response, tagged with the request key it answers. */
interface Loaded<T> {
  key: string;
  ok: boolean;
  data?: T;
}

/** A station the user picked from the chip row. */
interface Pick {
  key: string;
  icao: string;
  name: string | null;
  distanceKm: number | null;
}

/** METAR rows shown before "Show all" in the sidebar card. */
const METAR_PREVIEW_ROWS = 6;

export function AviationWeather({ slug, lat, lon }: Props) {
  const tr = useTranslate();
  const coordKey = `${lat},${lon}`;

  // The user may pick one of the nearby stations. The pick is keyed by the
  // coordinates it was made for, so moving to another location resets it to
  // the nearest reporting station without a setState-in-effect.
  const [pick, setPick] = useState<Pick | null>(null);
  // The sidebar shows the latest few METARs; the rest are one tap away.
  const [showAllMetar, setShowAllMetar] = useState(false);
  const picked = pick?.key === coordKey ? pick : null;
  const pickedIcao = picked?.icao ?? null;

  // Two slots: the nearest search (kept while a chip is picked, so the chip
  // row stays populated) and the picked station's report.
  const [nearest, setNearest] = useState<Loaded<NearestResponse> | null>(null);
  const [station, setStation] = useState<
    (Loaded<StationResponse> & { ageMinutes: number | null }) | null
  >(null);

  const requestKey = pickedIcao
    ? `${coordKey}|${pickedIcao}`
    : `${coordKey}|nearest`;

  useEffect(() => {
    let cancelled = false;
    // Shared reads: the nearest-airport search is keyed by the 0.05 degree
    // cell and a picked station by its ICAO code, so remounting the section
    // (LazySection) or revisiting a place costs no second call.
    (pickedIcao
      ? workerData.json<StationResponse>("metar", { icao: pickedIcao })
      : workerData.json<NearestResponse>("aviation/nearest-metar", { lat, lon })
    )
      .then((d: NearestResponse | StationResponse) => {
        if (cancelled) return;
        if (pickedIcao) {
          const data = d as StationResponse;
          setStation({
            key: requestKey,
            ok: true,
            data,
            ageMinutes: minutesSince(data.metar[0]?.time ?? null, Date.now()),
          });
        } else {
          setNearest({ key: requestKey, ok: true, data: d as NearestResponse });
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (pickedIcao)
          setStation({ key: requestKey, ok: false, ageMinutes: null });
        else setNearest({ key: requestKey, ok: false });
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, pickedIcao, lat, lon]);

  const nearestCurrent =
    nearest?.key === `${coordKey}|nearest` ? nearest : null;
  const stationCurrent = picked && station?.key === requestKey ? station : null;
  const loading = picked ? stationCurrent === null : nearestCurrent === null;

  const headingId = `aviation-heading-${slug}`;

  // Resolve the displayed view, the message, and the candidate list.
  let view: ReportView | null = null;
  let message: string | null = null;
  let failed = false;
  const candidates: NearestCandidate[] = nearestCurrent?.data?.candidates ?? [];

  if (picked) {
    if (stationCurrent && !stationCurrent.ok) failed = true;
    else if (stationCurrent?.data) {
      view = {
        icao: stationCurrent.data.icao,
        name: picked.name,
        distanceKm: picked.distanceKm,
        ageMinutes: stationCurrent.ageMinutes,
        metar: stationCurrent.data.metar,
        taf: stationCurrent.data.taf,
      };
    }
  } else if (nearestCurrent) {
    const n = nearestCurrent.data;
    if (!nearestCurrent.ok || !n) failed = true;
    else if (n.status === "ok" && n.icao) {
      view = {
        icao: n.icao,
        name: n.name,
        distanceKm: n.distanceKm,
        ageMinutes: n.ageMinutes,
        metar: n.metar,
        taf: n.taf,
      };
    } else {
      message = n.message;
    }
  }

  // Airport picker — shown when the search found more than one airport. Chips
  // for airports with no recent report are disabled rather than hidden, so the
  // user can see why a station is unavailable.
  const picker =
    candidates.length > 1 ? (
      // Reserved-height, single-line row: its height is fixed at the touch
      // target minimum whatever the chip count, so the DB-backed station list
      // replacing the static seed (or a different count) can't reflow the card
      // (CLS). Chips never wrap — the row scrolls sideways instead.
      <div
        className="mt-4 flex min-h-[var(--touch-target-min)] items-center gap-2 overflow-x-auto"
        role="group"
        aria-label={tr("Nearby aviation stations")}
      >
        {candidates.map((s) => {
          const active = view?.icao === s.icao;
          // Mzizi chip: the shared .quail pill; aria-pressed paints the
          // selected state, so no hand-rolled border or radius here.
          const weight = active ? "font-semibold" : "font-medium";
          const title = s.reported
            ? `${s.name} · ${formatAge(s.ageMinutes)}`
            : `${s.name} · no METAR in the last 3 hours`;
          return (
            <button
              key={s.icao}
              type="button"
              onClick={() =>
                setPick({
                  key: coordKey,
                  icao: s.icao,
                  name: s.name,
                  distanceKm: s.distanceKm,
                })
              }
              disabled={!s.reported}
              aria-pressed={active}
              className={`quail inline-flex shrink-0 items-center gap-1 text-sm ${weight}`}
              title={tr(title)}
            >
              <span className="font-mono text-sm font-bold">{s.icao}</span>
              <span className="text-sm opacity-70">
                {tr(`${Math.round(s.distanceKm)}km`)}
              </span>
            </button>
          );
        })}
      </div>
    ) : null;

  return (
    <section aria-labelledby={headingId}>
      <div className="baobab">
        <h2 id={headingId} className="giraffe">
          {tr(view ? `Aviation Weather · ${view.icao}` : "Aviation Weather")}
        </h2>

        {view && (
          <p className="mt-0.5 text-sm text-text-tertiary">
            {tr(picked ? "Station" : "Nearest report")}:{" "}
            {tr(formatReportLine(view))}
          </p>
        )}

        {picker}

        {loading && (
          <div className="mt-4" role="status" aria-label={tr("Loading")}>
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-3/4 mb-4" />
            <Skeleton className="h-32 w-full rounded-[var(--radius-card)]" />
          </div>
        )}

        {!loading && failed && (
          <p className="mt-4 text-sm text-text-tertiary">
            {tr("Aviation data temporarily unavailable.")}
          </p>
        )}

        {!loading && !failed && !view && message && (
          <p className="mt-4 text-sm text-text-tertiary">{tr(message)}</p>
        )}

        {!loading && !failed && view && (
          <>
            {/* Clouds & Ceiling — prominent aviation summary for the latest METAR.
            Cloud ceiling (lowest BKN/OVC layer) is the driver of the VFR/MVFR/
            IFR/LIFR flight category (computed server-side in _metar.py). */}
            {view.metar.length > 0 &&
              (() => {
                const latest = view.metar[0];
                const ceiling = deriveCeilingFt(latest.clouds);
                const base = deriveCloudBaseFt(latest.clouds);
                const cover = summarizeCloudCover(latest.clouds);
                return (
                  <div
                    className="mt-4 acacia"
                    aria-labelledby={`clouds-heading-${view.icao}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        id={`clouds-heading-${view.icao}`}
                        className="text-sm font-semibold text-text-secondary uppercase tracking-wide"
                      >
                        {tr("Clouds & Ceiling")}
                      </h3>
                      <span
                        className={`inline-flex items-center justify-center rounded-[var(--radius-badge)] px-2 py-0.5 text-sm font-bold min-w-[3rem] ${getFlightCategoryClass(latest.flight_category)}`}
                        aria-label={tr(
                          `Flight category: ${latest.flight_category}`,
                        )}
                      >
                        {latest.flight_category}
                      </span>
                    </div>
                    <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-3">
                      <div className="flex flex-col justify-between">
                        <dt className="text-sm text-text-tertiary">
                          {tr("Cloud Cover")}
                        </dt>
                        <dd className="mt-0.5 text-base font-semibold text-text-primary">
                          {tr(cover)}
                        </dd>
                      </div>
                      <div className="flex flex-col justify-between">
                        <dt className="text-sm text-text-tertiary">
                          {tr("Cloud Base")}
                        </dt>
                        <dd className="mt-0.5 text-base font-semibold text-text-primary">
                          {tr(formatFt(base))}
                        </dd>
                      </div>
                      <div className="flex flex-col justify-between">
                        <dt className="text-sm text-text-tertiary">
                          {tr("Ceiling")}
                        </dt>
                        <dd className="mt-0.5 text-base font-semibold text-text-primary">
                          {tr(
                            ceiling === null ? "Unlimited" : formatFt(ceiling),
                          )}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-sm text-text-tertiary">
                      {tr(
                        "Ceiling is the lowest broken (BKN) or overcast (OVC) layer — the primary driver of the flight category.",
                      )}
                    </p>
                  </div>
                );
              })()}

            {/* TAF */}
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wide mb-2">
                TAF
              </h3>
              {view.taf ? (
                <pre className="font-mono text-sm text-text-primary bg-surface-base rounded-[var(--radius-input)] p-3 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
                  {view.taf}
                </pre>
              ) : (
                <p className="text-sm text-text-tertiary">
                  {tr("No TAF available for this station.")}
                </p>
              )}
            </div>

            {/* METAR table */}
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wide mb-2">
                METAR
              </h3>
              {view.metar.length === 0 ? (
                <p className="text-sm text-text-tertiary">
                  {tr("No recent METAR observations.")}
                </p>
              ) : (
                <>
                  {/* Compact sidebar table: four short columns that fit the
                      card width without a sideways scroll. The columns take
                      their width from what is in them (not fixed shares), so
                      a long category badge (MVFR, LIFR) never runs into the
                      temperature beside it; only a long wind wraps. The full decode
                      (visibility, weather, clouds, pressure, raw) rides on each
                      row's title and lives on the /aviation planner. */}
                  <table
                    className="w-full border-collapse text-sm"
                    aria-label={tr(`METAR observations for ${view.icao}`)}
                  >
                    <thead>
                      <tr className="bg-surface-base text-left text-text-secondary">
                        <th className="px-1 py-1.5 font-semibold">
                          {tr("Time")}
                        </th>
                        <th className="px-1 py-1.5 font-semibold">
                          {tr("Cat")}
                        </th>
                        <th className="px-1 py-1.5 font-semibold">
                          <abbr title={tr("Temperature / dew point")}>
                            {tr("T / Dp")}
                          </abbr>
                        </th>
                        <th className="px-1 py-1.5 font-semibold">
                          {tr("Wind")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(showAllMetar
                        ? view.metar
                        : view.metar.slice(0, METAR_PREVIEW_ROWS)
                      ).map((obs, i) => (
                        <tr
                          key={i}
                          title={`${obs.time} · ${obs.raw}`}
                          className="border-t border-surface-dim"
                        >
                          <td className="px-1 py-1.5 whitespace-nowrap tabular-nums text-text-secondary">
                            {formatShortTime(obs.time)}
                          </td>
                          <td className="px-1 py-1.5">
                            <span
                              className={`inline-flex items-center justify-center rounded-[var(--radius-badge)] px-2 py-0.5 text-sm font-bold ${getFlightCategoryClass(obs.flight_category)}`}
                              aria-label={tr(
                                `Flight category: ${obs.flight_category}`,
                              )}
                            >
                              {obs.flight_category}
                            </span>
                          </td>
                          <td className="px-1 py-1.5 whitespace-nowrap tabular-nums text-text-primary">
                            {tr(
                              obs.temp !== null
                                ? `${Math.round(obs.temp)}°`
                                : "—",
                            )}
                            {"/"}
                            {tr(
                              obs.dewp !== null
                                ? `${Math.round(obs.dewp)}°`
                                : "—",
                            )}
                          </td>
                          <td className="px-1 py-1.5 tabular-nums text-text-primary">
                            {tr(formatWind(obs))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {view.metar.length > METAR_PREVIEW_ROWS && (
                    <button
                      type="button"
                      onClick={() => setShowAllMetar((v) => !v)}
                      aria-expanded={showAllMetar}
                      className="dikdik mt-2 min-h-[var(--touch-target-min)]"
                    >
                      {tr(
                        showAllMetar
                          ? "Show fewer"
                          : `Show all ${view.metar.length} observations`,
                      )}
                    </button>
                  )}
                </>
              )}
            </div>

            <p className="mt-3 text-sm text-text-tertiary">
              {tr("METAR data from ")}
              <span className="font-medium">
                {tr("Aviation Weather Center (NOAA)")}
              </span>
              {" · "}
              {view.icao}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
