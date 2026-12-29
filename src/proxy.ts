import { NextFetchEvent, NextRequest, NextResponse } from "next/server";
import { authkit, handleAuthkitProxy } from "@workos-inc/authkit-nextjs";
import {
  LOCATION_NOT_FOUND_REWRITE,
  LOCATION_SLUG_RE,
  classifyLocationPath,
  isRenderableLocation,
} from "@/lib/location-gate";
import { LEGACY_TO_CANONICAL } from "@/lib/slug-migration";
import { isBareNameCandidate, resolveBareName } from "@/lib/bare-name";
import { resolveLocationSlug } from "@/lib/places";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { SHELL_ANONYMOUS, SHELL_HEADER } from "@/lib/sw-navigation";
import {
  COUCH_ACCESS_TOKEN_REFRESH_BUFFER_SECONDS,
  COUCH_SESSION_PATH,
} from "@/lib/couch-session-timing";
// Constants only: the cookie name is read by the home page and display (last-location.ts).
import {
  LAST_LOCATION_COOKIE,
  LAST_LOCATION_MAX_AGE_S,
} from "@/lib/last-location";
import type { Locale } from "@/lib/i18n";
import {
  asLanguage,
  LANGUAGE_COOKIE,
  LANGUAGE_COOKIE_MAX_AGE_S,
  LANGUAGE_HEADER,
  LANGUAGE_PARAM,
} from "@/lib/language";

/** Opens a page in the language its link asks for, `?lang=zh` (issue #694). */
function linkLanguage(request: NextRequest): Locale | null {
  return isFeatureEnabled("multi_language")
    ? asLanguage(request.nextUrl.searchParams.get(LANGUAGE_PARAM))
    : null;
}

/** The gate needs DB errors to throw, not to read as "not found". */
const strictResolve = (slug: string) =>
  resolveLocationSlug(slug, { strict: true });

/**
 * AuthKit options per path. Two ask for more. The WorkOS access token that the
 * CouchDB sync's credential route exchanges must have life left, because the
 * credential it yields never outlives that token (`couch-session-timing.ts`).
 * And the one handed to the Mukoko account site is all that site has until it
 * asks again, so it gets at least four of a token's five minutes.
 * Every other path keeps AuthKit's own refresh buffer.
 */
function authkitOptionsFor(pathname: string) {
  if (pathname === "/auth/account") return { refreshBufferSeconds: 240 };
  return pathname === COUCH_SESSION_PATH
    ? { refreshBufferSeconds: COUCH_ACCESS_TOKEN_REFRESH_BUFFER_SECONDS }
    : {};
}

/**
 * Top-level routes that are NOT location slugs. Every directory under
 * src/app (other than [location]) must be listed — src/proxy.test.ts fails
 * when one is missing. (The loading skeleton needs no list: it reads its slug from the loader.)
 */
export const KNOWN_ROUTES = new Set([
  "explore",
  "locations",
  "shamwari",
  "history",
  "aviation",
  "about",
  "help",
  "privacy",
  "terms",
  "status",
  "embed",
  "display",
  "offline",
  "profile",
  "settings",
  "developers",
  "releases",
  "api",
  // WorkOS AuthKit routes — never confuse with location slugs
  "auth",
  "callback",
]);

/**
 * Edge middleware — WorkOS AuthKit session refresh + lastLocation cookie bookkeeping.
 *
 * Two responsibilities:
 * 1. Refresh the WorkOS session via `authkit(request)` — runs every request
 *    so `withAuth()` on the server side always sees a fresh session.
 * 2. Location pages (GET /{slug}/*): set the lastLocation cookie on the
 *    response so the home page has a cached fallback location to show.
 *
 * NOTE: the home page (GET /) is deliberately NOT redirected here. Device GPS
 * only exists in the browser — the edge has no way to check whether a
 * returning visitor has travelled since their last visit. An instant
 * edge redirect straight to the cached lastLocation would skip that check
 * entirely and strand travelers on their old city every time they open the
 * app. That GPS refresh happens client-side instead, in
 * CurrentLocationHome's mount effect — see src/app/CurrentLocationHome.tsx.
 */
export default async function proxy(
  request: NextRequest,
  event?: NextFetchEvent,
) {
  const { pathname } = request.nextUrl;

  // This request renders in the link's language; the cookie set below keeps it
  // for the pages after it.
  const language = linkLanguage(request);
  if (language) request.headers.set(LANGUAGE_HEADER, language);

  // Always refresh the AuthKit session first so subsequent withAuth() reads
  // are fresh. The returned headers must be merged onto every outbound
  // response via handleAuthkitProxy.
  //
  // The location gate (below) doesn't depend on the session, so its lookup
  // runs alongside the refresh instead of after it.
  const path = classifyLocationPath(pathname, KNOWN_ROUTES);
  const [{ headers, session }, renderable] = await Promise.all([
    authkit(request, authkitOptionsFor(pathname)),
    path.kind === "slug"
      ? isRenderableLocation(path.slug, strictResolve, {
          // A lookup that outlives the timeout keeps running after the
          // response, so it can still cache its answer.
          keepAlive: (pending) => event?.waitUntil(pending),
        })
      : Promise.resolve(null),
  ]);

  // ── Unknown location slug → real 404 with a server-rendered page (#263) ──
  // A notFound() thrown while the page renders gives a 404 with an EMPTY
  // server HTML body in Next 16 (the not-found page only appears after
  // hydration). Rewriting to an unmatched internal path makes Next render
  // the root not-found page on the server, with a 404, like any unknown URL.
  // A failed lookup (null) lets the request through to the page as before.
  //
  // Cost: seed slugs and smart-slug spots (almost all traffic) pass with no
  // lookup. Other slugs are looked up here AND again by the page, because a
  // proxy result can't be handed to the render; positive answers are cached
  // per instance for 10 minutes to keep that second lookup the only one.
  //
  // A slug in the wrong case (`/Harare`) is redirected to its lowercase,
  // canonical URL rather than 404'd: it used to render through the
  // resolver's case-insensitive name lookup.
  if (path.kind === "redirect") {
    return handleAuthkitProxy(request, headers, {
      redirect: new URL(path.location + request.nextUrl.search, request.url),
      redirectStatus: 308,
    });
  }
  // ── Bare place name (/koh-samui) → the canonical spot URL (#317) ────────
  // The coordinate is the identity and the name in a URL is cosmetic, so a
  // single-segment slug we hold nothing for is forward-geocoded by the Rust
  // places Worker (Open-Meteo, with its KV cache and hourly D1 budgets) and
  // redirected to `{name}--{geohash}`, which renders from its slug alone.
  // The Worker sees this server's address, not the visitor's, so each visitor
  // is also capped here (see bare-name.ts). Render-only: nothing is stored. When nothing is found, or the geocoder is
  // over budget, slow or down, the 404 below is exactly what it was. No
  // lastLocation cookie rides on the redirect (the spot URL sets its own).
  if (
    path.kind === "slug" &&
    renderable === false &&
    isBareNameCandidate(path.slug)
  ) {
    const target = await resolveBareName(path.slug, {
      visitor:
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown",
      keepAlive: (pending) => event?.waitUntil(pending),
    });
    if (target) {
      const sub = pathname.split("/").filter(Boolean)[1];
      const redirect = handleAuthkitProxy(request, headers, {
        redirect: new URL(
          `/${target}${sub ? `/${sub}` : ""}${request.nextUrl.search}`,
          request.url,
        ),
        redirectStatus: 308,
      });
      // A geocoder answer can improve; browsers must not pin it for good.
      redirect.headers.set("cache-control", "private, max-age=600");
      return redirect;
    }
  }
  // A paused feature route (FLAGS.shamwari_chat) is a real 404. Its page calls
  // notFound(), but shamwari/loading.tsx flushes a 200 shell first, so the
  // status has to be decided here (production served 200 for a paused page).
  const pausedRoute =
    !isFeatureEnabled("shamwari_chat") &&
    (pathname === "/shamwari" || pathname.startsWith("/shamwari/"));
  const unknownLocation =
    pausedRoute || path.kind === "unknown" || renderable === false;

  // ── Default response with AuthKit session cookies attached ───────────────
  const response = unknownLocation
    ? rewriteWithAuthkit(request, headers, LOCATION_NOT_FOUND_REWRITE)
    : handleAuthkitProxy(request, headers);

  if (language) {
    setCookieBesideAuthkit(
      response,
      LANGUAGE_COOKIE,
      language,
      LANGUAGE_COOKIE_MAX_AGE_S,
    );
  }

  // ── Legacy lastLocation cookie → canonical (home page, once) ────────────
  // A cookie set before the canonical-slug move holds `harare`. The home
  // page still resolves it (the resolver accepts both), so this only tidies
  // the cookie; table only, no lookup, idempotent.
  if (pathname === "/") {
    const stored = request.cookies.get(LAST_LOCATION_COOKIE)?.value;
    const canonical = stored ? LEGACY_TO_CANONICAL.get(stored) : undefined;
    if (canonical) setLastLocationCookie(response, canonical);
  }

  // ── Location pages: persist slug in cookie (30 days) ────────────────────
  // Only the first path segment — sub-routes like /{slug}/forecast set "{slug}".
  // Deliberately still set for a slug the gate just 404'd: whether a 404 slug
  // may overwrite the cookie is an open owner decision (#238).
  const slug = pathname.slice(1).split("/")[0];
  // Only when it changes: a repeat visit to the same place sets no cookie, so
  // its response can be kept by the service worker (a response that sets a
  // cookie never is) and the cookie is not re-sent for nothing.
  const cookieChanged =
    request.cookies.get(LAST_LOCATION_COOKIE)?.value !== slug;
  if (
    slug &&
    cookieChanged &&
    LOCATION_SLUG_RE.test(slug) &&
    !KNOWN_ROUTES.has(slug)
  ) {
    setLastLocationCookie(response, slug);
  }

  // ── The app shell the service worker may keep (src/lib/sw-navigation.ts) ──
  // A service worker cannot see a session cookie or a Set-Cookie header, so
  // the server says it: this page is `/` or `/{slug}` exactly, nobody is
  // signed in, and the response sets no cookie. A signed-in visitor's page
  // (their name is in the HTML) is never marked, so it is never stored.
  const isPlacePage =
    pathname === "/" ||
    (path.kind === "slug" && pathname.split("/").filter(Boolean).length === 1);
  if (
    isPlacePage &&
    !unknownLocation &&
    // Strict: an answer without a session is "unknown", never "anonymous".
    session !== undefined &&
    !session.user &&
    response.headers.getSetCookie().length === 0
  ) {
    response.headers.set(SHELL_HEADER, SHELL_ANONYMOUS);
  }

  return response;
}

/**
 * `response.cookies` was built before AuthKit's Set-Cookie headers were
 * applied, and setting through it rewrites the whole header from its own
 * copy, dropping a refreshed session cookie. So set it (Next's cookie
 * bookkeeping included), then put back whatever AuthKit had sent.
 */
function setCookieBesideAuthkit(
  response: NextResponse,
  name: string,
  value: string,
  maxAge: number,
): void {
  const authkitCookies = response.headers.getSetCookie();
  response.cookies.set(name, value, {
    maxAge,
    path: "/",
    sameSite: "lax",
  });
  const kept = new Set(response.headers.getSetCookie());
  for (const cookie of authkitCookies) {
    if (!kept.has(cookie)) response.headers.append("set-cookie", cookie);
  }
}

function setLastLocationCookie(response: NextResponse, slug: string): void {
  setCookieBesideAuthkit(
    response,
    LAST_LOCATION_COOKIE,
    slug,
    LAST_LOCATION_MAX_AGE_S,
  );
}

/**
 * `handleAuthkitProxy` only builds `next()` and redirect responses. A rewrite
 * takes its output as is (session cookies, the forwarded request headers,
 * and its own PKCE cookie handling) and swaps the `next()` marker for the
 * rewrite. Nothing about AuthKit's headers is re-implemented here, so this
 * path can't drift from every other proxy response.
 */
function rewriteWithAuthkit(
  request: NextRequest,
  authkitHeaders: Headers,
  path: string,
): NextResponse {
  const base = handleAuthkitProxy(request, authkitHeaders);
  // Only a `next()` can become a rewrite; anything else (a redirect AuthKit
  // decided on) goes out unchanged.
  if (!base.headers.has("x-middleware-next")) return base;
  const response = NextResponse.rewrite(new URL(path, request.url));
  for (const [name, value] of base.headers) {
    const lower = name.toLowerCase();
    if (lower === "x-middleware-next" || lower === "set-cookie") continue;
    response.headers.set(name, value);
  }
  for (const cookie of base.headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}

export const config = {
  matcher: [
    // Run on every page path, never on a file. A path with a dot anywhere
    // (/favicon.ico, /sw.js, /vendor/maplibre-gl/x/worker.mjs, a missing
    // /old.png) is a file, never a location slug, and must not run the
    // AuthKit refresh or write the lastLocation cookie. icons/ and vendor/
    // are listed too so a dot-less request under them can't become a slug.
    "/((?!_next/static|_next/image|icons/|vendor/|.*\\..*).*)",
  ],
};
