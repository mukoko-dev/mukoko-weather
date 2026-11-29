/**
 * Public embed API — current weather for the visitor's location.
 *
 * GET /api/embed/current
 *   ?lat=<n>&lon=<n>   — explicit coordinates (highest priority)
 *   ?slug=<location>   — a known location slug
 *   (none)             — derive location from the request IP via Vercel's
 *                        `x-vercel-ip-latitude` / `x-vercel-ip-longitude` headers
 *
 * This route is a thin public shaper: it reads IP-geo headers, calls the Rust
 * weather Worker (`weather-api.mukoko.com`): `/v1/locations` and `/v1/geo`
 * (name lookup) and `/v1/weather` (weather by lat/lon), and returns a compact
 * embed-friendly JSON payload (current conditions + up to 7 daily entries for
 * the forecast cards).
 *
 * It is a PUBLIC embed endpoint: permissive CORS, resilient fallbacks, and
 * cache-control tuned so IP-derived responses are never shared-cached.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  DEFAULT_SITE,
  shapeEmbedResponse,
  type EmbedSource,
  type LocationMeta,
  type WeatherResponse,
} from "./shape";
import { fetchJson } from "@/lib/fetch-json";
import { workerUrl } from "@/lib/weather-api";
import { LOCATION_SLUG_RE } from "@/lib/location-gate";

export const runtime = "edge";

// Harare — used as a last-resort default when no location can be derived.
const DEFAULT_LAT = -17.83;
const DEFAULT_LON = 31.05;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  // Without this a browser repeats the preflight before every request: the
  // news site sent 233,739 of them in one week (Cloudflare analytics,
  // 2026-11-22 to 11-29). A day is the most a browser will honour (Chrome
  // caps it at two hours), so one preflight now serves a whole session.
  "Access-Control-Max-Age": "86400",
};

function parseCoord(value: string | null): number | null {
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest): Promise<Response> {
  const params = req.nextUrl.searchParams;

  const qsLat = parseCoord(params.get("lat"));
  const qsLon = parseCoord(params.get("lon"));
  const slug = (params.get("slug") || "").trim().toLowerCase();

  let lat: number;
  let lon: number;
  let source: EmbedSource;
  let meta: LocationMeta | null = null;

  if (qsLat !== null && qsLon !== null) {
    // 1. Explicit coordinates win.
    lat = qsLat;
    lon = qsLon;
    source = "coords";
  } else if (slug && LOCATION_SLUG_RE.test(slug)) {
    // 2. Known location slug — resolve to coordinates via the Worker's locations API.
    // `/v1/locations?slug=` returns a `{ location: {…} }` WRAPPER (not the
    // bare doc), so unwrap it — reading `loc.lat` directly yields undefined → NaN
    // → a silent Harare fallback for every non-Harare embed.
    const loc = await fetchJson<
      | Record<string, unknown>
      | Record<string, unknown>[]
      | { location?: Record<string, unknown> }
    >(workerUrl("locations", `slug=${encodeURIComponent(slug)}`));
    const doc = Array.isArray(loc)
      ? loc[0]
      : ((loc as { location?: Record<string, unknown> } | null)?.location ??
        (loc as Record<string, unknown> | null) ??
        undefined);
    const dLat = doc ? Number(doc.lat) : NaN;
    const dLon = doc ? Number(doc.lon) : NaN;
    if (doc && Number.isFinite(dLat) && Number.isFinite(dLon)) {
      lat = dLat;
      lon = dLon;
      meta = {
        name: String(doc.name ?? slug),
        province: String(doc.province ?? ""),
        slug: String(doc.slug ?? slug),
        country: String(doc.country ?? ""),
        lat,
        lon,
      };
    } else {
      lat = DEFAULT_LAT;
      lon = DEFAULT_LON;
    }
    source = "slug";
  } else {
    // 3. Derive location from the request IP (Vercel injects these headers).
    const ipLat = parseCoord(req.headers.get("x-vercel-ip-latitude"));
    const ipLon = parseCoord(req.headers.get("x-vercel-ip-longitude"));
    if (ipLat !== null && ipLon !== null) {
      lat = ipLat;
      lon = ipLon;
      source = "ip";
    } else {
      lat = DEFAULT_LAT;
      lon = DEFAULT_LON;
      source = "fallback";
    }
  }

  // Fetch weather (resilient — the internal route never fails, but guard anyway).
  const weather = await fetchJson<WeatherResponse>(
    workerUrl("weather", `lat=${lat}&lon=${lon}`),
  );

  // Resolve a display name if we don't already have one (coords / ip paths).
  if (!meta) {
    const geo = await fetchJson<{ nearest?: Record<string, unknown> }>(
      workerUrl("geo", `lat=${lat}&lon=${lon}`),
    );
    const near = geo?.nearest;
    meta = {
      name: near ? String(near.name ?? "Your location") : "Your location",
      province: near ? String(near.province ?? "") : "",
      slug: near ? String(near.slug ?? "") : "",
      country: near ? String(near.country ?? "") : "",
      lat,
      lon,
    };
  }

  const body = shapeEmbedResponse(weather, meta, source, DEFAULT_SITE);

  // IP-derived responses vary per visitor → must not be shared-cached.
  const cacheControl =
    source === "ip" || source === "fallback"
      ? "private, max-age=300"
      : "public, max-age=300, s-maxage=600, stale-while-revalidate=1800";

  return NextResponse.json(body, {
    headers: { ...CORS_HEADERS, "Cache-Control": cacheControl },
  });
}
