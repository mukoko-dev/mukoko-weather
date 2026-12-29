import { retiredProblem } from "@/lib/retired-api";

/**
 * `/embed/widget.js`: a script that this app has never served. Pages outside
 * mukoko still ask for it (80 times in the week to 2026-11-29, #630) and got
 * the app's HTML not-found page, which tells a program nothing. Every method
 * answers a 404 problem document that names the two documented ways to embed
 * the widget, so whoever owns the page can fix it from the response alone: the
 * iframe on `/embed`, or the JSON at `/api/embed/current`.
 *
 * The proxy's matcher skips any path with a dot, so this request reaches the
 * route directly and never becomes a location slug.
 */
const DETAIL =
  "/embed/widget.js does not exist. To embed the weather widget, put an iframe on your page, for example " +
  '<iframe src="https://weather.mukoko.com/embed/widget?type=current&location=harare">, ' +
  "copied from https://weather.mukoko.com/embed. Or read the JSON at https://weather.mukoko.com/api/embed/current (see https://weather.mukoko.com/developers).";

const retired = (cacheable: boolean): Response =>
  retiredProblem(DETAIL, cacheable);

export const GET = () => retired(true);
export const HEAD = () => retired(true);
export const POST = () => retired(false);
export const PUT = () => retired(false);
export const PATCH = () => retired(false);
export const DELETE = () => retired(false);
export const OPTIONS = () => retired(false);
