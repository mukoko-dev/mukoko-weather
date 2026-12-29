import "@/app/globals.css";
import { Suspense } from "react";
import { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { trail } from "@/components/layout/Breadcrumb";
import { ExploreCard } from "@/components/explore/ExploreCard";
import { CountPill } from "@/components/explore/CountPill";
import { EmptyState } from "@/components/ui/empty-state";
import { getTagCountsAndStats, getFeaturedTagsFromDb } from "@/lib/db";
import { logError } from "@/lib/observability";
import type { TagDoc } from "@/lib/db";
import { CTACard } from "@/components/ui/cta-card";
import { ExploreSearch } from "@/components/explore/ExploreSearch";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { SITE_URL } from "@/lib/site";
import { getTranslate } from "@/lib/language-server";

// Cache for 1 hour; regenerates in the background after expiry (ISR).
// Location data changes rarely — this eliminates cold-start DB latency for visitors.
export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Explore Weather | mukoko weather",
  description:
    "Browse weather locations worldwide by category, country, and province. Discover cities, farming regions, national parks, and more.",
  alternates: {
    canonical: `${SITE_URL}/explore`,
  },
  openGraph: {
    title: "Explore Weather | mukoko weather",
    description:
      "Browse weather locations worldwide by category, country, and province. Discover cities, farming regions, national parks, and more.",
  },
};

export default async function ExplorePage() {
  const tr = await getTranslate();
  let tagCounts: { tag: string; count: number }[] = [];
  let totalLocations = 0;
  let featuredTags: TagDoc[] = [];

  try {
    // Single $facet aggregation replaces separate getTagCounts + getAllLocationsFromDb calls
    const [stats, dbTags] = await Promise.all([
      getTagCountsAndStats(),
      getFeaturedTagsFromDb(),
    ]);
    tagCounts = stats.tags;
    totalLocations = stats.totalLocations;
    featuredTags = dbTags;
  } catch (err) {
    logError({
      source: "mongodb",
      severity: "high",
      message: "Failed to load explore page data",
      error: err,
    });
  }

  // Build a lookup map from DB tags for O(1) access
  const tagMeta = new Map(featuredTags.map((t) => [t.slug, t]));

  return (
    <PageShell
      width="wide"
      breadcrumb={trail({ label: "Explore" })}
      className="animate-fade-in overflow-x-clip"
    >
      <PageHeader
        title={tr("Explore")}
        intro="Browse weather locations worldwide by category, country, and province."
      />

      {/* AI Search */}
      <Suspense fallback={null}>
        <div className="mt-8">
          <ExploreSearch />
        </div>
      </Suspense>

      {/* Shamwari CTA card — paused as a standalone destination, see FLAGS.shamwari_chat */}
      {isFeatureEnabled("shamwari_chat") && (
        <CTACard
          variant="accent"
          as="h2"
          title={tr("Ask Shamwari")}
          description={tr(
            "Chat with our AI weather assistant for real-time insights and activity advice",
          )}
          action={
            <Link href="/shamwari" className="kudu-sm">
              {tr("Start chatting")}
            </Link>
          }
          className="mt-6"
        />
      )}

      {/* Category browse section */}
      <section aria-labelledby="browse-heading" className="mt-8">
        <h2 id="browse-heading" className="eland">
          {tr("Browse by Category")}
        </h2>
        <p className="mt-1 text-base text-text-secondary">
          {tr(`${totalLocations || "265+"} locations worldwide`)}
        </p>

        {tagCounts.length === 0 && (
          <EmptyState className="mt-6">
            {tr("No locations available here yet.")}
          </EmptyState>
        )}

        <div className="herd-grid mt-6">
          {tagCounts.map(({ tag, count }) => {
            const meta = tagMeta.get(tag);
            if (!meta) return null;

            return (
              <ExploreCard
                key={tag}
                href={`/explore/${tag}`}
                as="h3"
                title={tr(meta.label)}
                badge={<CountPill>{count}</CountPill>}
              >
                <p className="mt-2 text-base text-text-secondary line-clamp-2">
                  {tr(meta.description)}
                </p>
              </ExploreCard>
            );
          })}
        </div>

        {/* Country browse card */}
        <CTACard
          title={tr("Browse by Country")}
          description={tr(
            "Explore weather worldwide — grouped by country and province",
          )}
          action={
            <Link href="/explore/country" className="kudu-sm">
              {tr("Browse countries")}
            </Link>
          }
          className="mt-6"
        />
      </section>
    </PageShell>
  );
}
