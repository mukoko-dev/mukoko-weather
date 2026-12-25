/**
 * A call to the Nyuchi Servers API as the person who is signed in: this app's
 * own key beside that person's own access token. It carries what belongs to
 * one person, so nothing is cached and nothing is logged: no key, no token and
 * no body.
 *
 * The key is `SERVERS_API_PERSON_KEY` (`nyk_<id>.nys_<secret>`, scope
 * `addresses` and nothing else). Server only.
 */

const DEFAULT_BASE_URL = "https://api.nyuchiservers.com";
const REQUEST_TIMEOUT_MS = 10_000;

const personKey = () => process.env.SERVERS_API_PERSON_KEY?.trim() ?? "";

/** False until this app has its key: what needs it is then left out. */
export const canCallAsPerson = () => personKey() !== "";

export async function callAsPerson<T>(
  accessToken: string,
  method: "GET" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const base = process.env.SERVERS_API_URL?.trim() || DEFAULT_BASE_URL;
  const res = await fetch(`${base.replace(/\/+$/, "")}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      "x-nyuchi-internal-key": personKey(),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`The Servers API answered ${res.status}.`);
  return (await res.json()) as T;
}
