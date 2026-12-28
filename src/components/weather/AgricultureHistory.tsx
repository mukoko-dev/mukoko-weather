"use client";

import {
  DEGRADED_NOTE,
  HISTORY_FAILED_NOTE,
  historyFetchOptions,
  readHistoryAnswer,
} from "@/lib/history-api";
import { Skeleton } from "@/components/ui/skeleton";
import { StatGrid } from "./StatGrid";
import { useEffect, useState } from "react";
import {
  formatAnomaly,
  formatMm,
  formatTempC,
  summarizeHistory,
  type HistorySummary,
} from "@/lib/agriculture";
import { workerData } from "@/lib/worker-data";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * The past 30 days against climate normals: recorded rain and mean
 * highs/lows from the Worker's `/v1/history`, today's 1991–2020 normal high/low from
 * the Worker's `/v1/normals`, and the forecast model's own 30-day rain total as a
 * cross-check when few days are recorded. Failures fall back to what is known.
 */

interface Props {
  slug: string;
  lat: number;
  lon: number;
  /** The forecast model's past-30-day rain (from the Worker's /v1/agriculture). */
  modelRain30dMm: number | null;
}

interface Normals {
  available: boolean;
  normalHigh?: number | null;
  normalLow?: number | null;
}

const WINDOW_DAYS = 30;

/** What the card shows of the history answer. */
interface HistoryState {
  summary: HistorySummary;
  /** Part of the range could not be loaded (not the archive lag): retry may help. */
  degraded: boolean;
  /** The request itself failed. */
  failed: boolean;
}

/** "YYYY-MM-DD" for `n` days ago (the normals API only uses month and day). */
function isoDaysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}

function averageNormals(a: Normals, b: Normals): Normals {
  if (!a.available || !b.available) return b.available ? b : a;
  const avg = (x?: number | null, y?: number | null) =>
    typeof x === "number" && typeof y === "number"
      ? Math.round(((x + y) / 2) * 10) / 10
      : (x ?? y ?? null);
  return {
    available: true,
    normalHigh: avg(a.normalHigh, b.normalHigh),
    normalLow: avg(a.normalLow, b.normalLow),
  };
}

export function AgricultureHistory({ slug, lat, lon, modelRain30dMm }: Props) {
  const tr = useTranslate();
  const [history, setHistory] = useState<HistoryState | null>(null);
  const [normals, setNormals] = useState<Normals | null>(null);
  // Bumped by "Try again": reruns the effect below.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    // Shared read; "Try again" (`attempt` > 0) reads again past a remembered
    // failure.
    workerData
      .json<unknown>(
        "history",
        { location: slug, days: 30 },
        { ...historyFetchOptions(30), force: attempt > 0 },
      )
      .then((json) => readHistoryAnswer(json))
      .then((answer) => {
        if (live) {
          setHistory({
            summary: summarizeHistory(answer.data as never[]),
            degraded: answer.degraded,
            failed: false,
          });
        }
      })
      .catch(
        () =>
          live &&
          setHistory({
            summary: summarizeHistory([]),
            degraded: false,
            failed: true,
          }),
      );
    // Normals are for one calendar day, and temperatures slope across a
    // 30-day window, so compare against the mean of the normals at both ends
    // of it. Sequential on purpose: the first call builds the cell's table
    // (cached afterwards), the second reads it.
    const getNormals = async (date: string): Promise<Normals> => {
      const res = await workerData.read<Normals>(
        "normals",
        { lat, lon, date },
        { force: attempt > 0 },
      );
      return res.ok && res.data ? res.data : { available: false };
    };
    (async () => {
      const end = await getNormals(isoDaysAgo(0));
      const start = end.available
        ? await getNormals(isoDaysAgo(WINDOW_DAYS - 1))
        : end;
      return averageNormals(start, end);
    })()
      .then((n) => live && setNormals(n))
      .catch(() => live && setNormals({ available: false }));
    return () => {
      live = false;
    };
  }, [slug, lat, lon, attempt]);

  const normalHigh = normals?.available ? normals.normalHigh : null;
  const normalLow = normals?.available ? normals.normalLow : null;
  const summary = history?.summary;
  const highAnomaly = formatAnomaly(summary?.meanHigh, normalHigh);
  const lowAnomaly = formatAnomaly(summary?.meanLow, normalLow);
  const loading = history === null || summary === undefined;
  // Say what is wrong, honestly: an unreadable store or a failed request is
  // not "no data", and the numbers above may then be partial.
  const trouble = history?.failed
    ? HISTORY_FAILED_NOTE
    : history?.degraded
      ? DEGRADED_NOTE
      : null;
  const normalsPending = normals === null;

  return (
    <section aria-labelledby="agri-history" className="acacia space-y-3">
      <h2 id="agri-history" className="giraffe">
        {tr("Past 30 days against normal")}
      </h2>
      {loading ? (
        <div
          role="status"
          aria-label={tr("Loading history")}
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-16 rounded-[var(--radius-card)] bg-surface-dim"
            />
          ))}
        </div>
      ) : (
        <>
          <StatGrid
            columns={4}
            items={[
              {
                label: "Rain on file",
                value: summary.rainMm != null ? formatMm(summary.rainMm) : "—",
                hint: `${summary.days} days stored (forecast or archive, not a gauge)`,
              },
              {
                label: "Rain (forecast model)",
                value: formatMm(modelRain30dMm),
              },
              {
                label: "Mean high",
                value: formatTempC(summary.meanHigh),
                hint: `Normal ${normalsPending ? "…" : formatTempC(normalHigh)}${highAnomaly ? ` · ${highAnomaly}` : ""}`,
              },
              {
                label: "Mean low",
                value: formatTempC(summary.meanLow),
                hint: `Normal ${normalsPending ? "…" : formatTempC(normalLow)}${lowAnomaly ? ` · ${lowAnomaly}` : ""}`,
              },
            ]}
          />
          <p className="dove">
            {tr(
              "Normals: 1991–2020 average over the same 30 days (ERA5 via Open-Meteo).",
            )}
          </p>
          {trouble && (
            <div
              className="flex flex-wrap items-center gap-3"
              role="status"
              data-history-trouble
            >
              <p className="dove">{tr(trouble)}</p>
              <button
                type="button"
                className="impala-sm"
                onClick={() => {
                  setHistory(null);
                  setAttempt((n) => n + 1);
                }}
              >
                {tr("Try again")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
