"use client";

import { useState, useEffect, useCallback } from "react";
import { useAppStore } from "@/lib/store";
import { trackEvent } from "@/lib/analytics";
import { CloudSunIcon, MegaphoneIcon } from "@/lib/weather-icons";
import {
  getReportTypeInfo,
  showsVerified,
  unverifiedLabel,
} from "@/lib/report-types";
import { loadReports, reportsUpvoteUrl } from "@/lib/reports-api";
import { LoadingNotice } from "@/components/ui/loading-notice";
import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/i18n";
import { useTranslate } from "@/components/i18n/LanguageProvider";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Report {
  id: string;
  reportType: string;
  severity: string;
  description?: string;
  reportedAt: string;
  upvotes: number;
  verified: boolean;
  locationName?: string;
}

const SEVERITY_CLASSES: Record<string, string> = {
  mild: "bg-severity-low/10 text-severity-low",
  moderate: "bg-severity-moderate/10 text-severity-moderate",
  severe: "bg-severity-severe/10 text-severity-severe",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function RecentReports({ locationSlug }: { locationSlug: string }) {
  const tr = useTranslate();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const openReportModal = useAppStore((s) => s.openReportModal);

  useEffect(() => {
    if (!locationSlug) return;

    // Shared with the report lane: one call for both.
    let alive = true;
    loadReports<Report>(locationSlug)
      .then((data) => {
        if (alive) setReports(data?.reports || []);
      })
      .catch(() => {
        // Supplementary: an empty list, not an error card.
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [locationSlug]);

  const handleUpvote = useCallback(
    async (reportId: string) => {
      try {
        const res = await fetch(reportsUpvoteUrl(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reportId }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.upvoted) {
            setReports((prev) =>
              prev.map((r) =>
                r.id === reportId ? { ...r, upvotes: r.upvotes + 1 } : r,
              ),
            );
            trackEvent("report_upvoted", { reportId, location: locationSlug });
          }
        }
      } catch {
        // Silently fail — upvoting is non-critical
      }
    },
    [locationSlug],
  );

  // Don't render section if no reports and not loading
  if (!loading && reports.length === 0) {
    return (
      <section aria-labelledby="community-reports-heading">
        {/* Calm card grammar: a quiet card whose whole border takes the copper
            (community) mineral, slightly raised; never a one-side stripe. */}
        <div className="acacia border-mineral-copper/40 shadow-md">
          <h2 id="community-reports-heading" className="giraffe">
            {tr("Community Reports")}
          </h2>
          <p className="gazelle mt-1">
            {tr("No reports in the last 24 hours. Be the first!")}
          </p>
          <button
            type="button"
            onClick={() => openReportModal()}
            className="kudu-sm mt-[var(--space-stack)]"
          >
            <span aria-hidden="true">
              <MegaphoneIcon size={18} />
            </span>
            {tr("Report Weather")}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="community-reports-heading"
      className="space-y-[var(--space-stack)]"
    >
      <div className="flex items-center justify-between">
        <h2 id="community-reports-heading" className="giraffe">
          {tr("Community Reports")}
          {reports.length > 0 && (
            <span className="ml-2 rounded-full bg-mineral-copper/10 px-2 py-0.5 text-base font-medium text-mineral-copper">
              {reports.length}
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={() => openReportModal()}
          className="kudu-sm"
        >
          <span aria-hidden="true">
            <MegaphoneIcon size={18} />
          </span>
          {tr("Report Weather")}
        </button>
      </div>

      {loading && (
        <LoadingNotice
          className="py-4"
          label={tr("Loading reports...")}
          textClassName="text-base text-text-secondary"
          spinnerClassName="border-mineral-copper"
        />
      )}

      {!loading && reports.length > 0 && (
        <div className="space-y-2">
          {reports.map((report) => {
            const typeInfo = getReportTypeInfo(report.reportType);
            const TypeIcon = typeInfo?.icon ?? CloudSunIcon;
            // A type no forecast can confirm (a wildfire) is only ever what
            // people nearby said: never "Verified".
            const unverified = unverifiedLabel(report.reportType);
            return (
              <div
                key={report.id}
                className="flex items-center gap-3 rounded-[var(--radius-card)] border border-mineral-copper/25 bg-surface-card p-3 shadow-sm"
              >
                <span
                  className="shrink-0 text-text-secondary"
                  aria-hidden="true"
                >
                  <TypeIcon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-medium text-text-primary">
                      {tr(typeInfo?.label ?? report.reportType)}
                    </span>
                    <span
                      className={`rounded-[var(--radius-badge)] px-1.5 py-0.5 text-base font-bold uppercase ${SEVERITY_CLASSES[report.severity] || ""}`}
                    >
                      {tr(report.severity)}
                    </span>
                    {showsVerified(report.reportType, report.verified) && (
                      <span
                        className="rounded-[var(--radius-badge)] bg-severity-low/10 px-1.5 py-0.5 text-base font-bold text-severity-low"
                        title={tr("Verified against API data")}
                      >
                        {tr("Verified")}
                      </span>
                    )}
                  </div>
                  {unverified && (
                    <p className="mt-0.5 text-base font-medium text-text-secondary">
                      {tr(unverified)}
                    </p>
                  )}
                  {report.description && (
                    <p className="mt-0.5 text-base text-text-secondary line-clamp-1">
                      {tr(report.description)}
                    </p>
                  )}
                  <p className="mt-0.5 text-base text-text-tertiary">
                    {tr(formatRelative(new Date(report.reportedAt)))}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleUpvote(report.id)}
                  className="w-auto min-w-12 gap-1 px-2 text-text-tertiary hover:bg-mineral-copper/10 hover:text-mineral-copper"
                  aria-label={tr(`Upvote report (${report.upvotes} votes)`)}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 7-7 7 7" />
                    <path d="M12 19V5" />
                  </svg>
                  {report.upvotes > 0 && <span>{report.upvotes}</span>}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
