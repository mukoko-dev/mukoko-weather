import { retiredProblem } from "@/lib/retired-api";

/**
 * `/api/locations`, removed with the Python backend (#333). A server-side
 * client (user agent `node`, US data-centre addresses) still asked for it
 * 13,691 times in the week to 2026-11-29 and got the app's HTML not-found page.
 * Every method answers a 404 problem document that names the replacements, so
 * whoever owns that client can fix it from the response alone (#627).
 */
const DETAIL =
  "/api/locations was removed. Search places at https://weather-api.mukoko.com/v1/search?q=<name>, or fetch one place at https://weather-api.mukoko.com/v1/locations?slug=<slug> (see https://weather.mukoko.com/developers).";

const retired = (cacheable: boolean): Response =>
  retiredProblem(DETAIL, cacheable);

export const GET = () => retired(true);
export const HEAD = () => retired(true);
export const POST = () => retired(false);
export const PUT = () => retired(false);
export const PATCH = () => retired(false);
export const DELETE = () => retired(false);
export const OPTIONS = () => retired(false);
