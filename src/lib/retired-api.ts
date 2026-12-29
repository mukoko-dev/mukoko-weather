/**
 * The rewrite in `next.config.ts` that sends every retired `/api/py/*` path to
 * `src/app/api/retired/route.ts` (a 404 problem document).
 *
 * The weather-station upload URL `/api/py/stations/ingest` is excluded by a
 * negative lookahead, so that no rule or route of this app can ever match it:
 * `vercel.json` rewrites it to the stations Worker, and the rewrite there must
 * not have to win a race against anything here.
 */
export const RETIRED_API_SOURCE = "/api/py/:path((?!stations/ingest$).*)";
/** `/api/py` itself, with nothing after it. */
export const RETIRED_API_ROOT = "/api/py";
export const RETIRED_API_DESTINATION = "/api/retired";

/** The same pattern as an anchored RegExp, for the tests. */
export const RETIRED_API_RE = /^\/api\/py\/((?!stations\/ingest$).*)$/;

/**
 * A 404 problem document (RFC 9457) for a route that was removed, whose
 * `detail` says where the same thing is now. A program that calls a removed
 * route gets the answer it needs to fix itself instead of the app's HTML
 * not-found page. Only a read is worth keeping: a write never is.
 */
export function retiredProblem(detail: string, cacheable: boolean): Response {
  return new Response(
    JSON.stringify({
      type: "about:blank",
      title: "Not Found",
      status: 404,
      detail,
    }),
    {
      status: 404,
      headers: {
        "Content-Type": "application/problem+json",
        "Cache-Control": cacheable ? "public, max-age=300" : "no-store",
      },
    },
  );
}
