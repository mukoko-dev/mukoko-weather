"use server";

/**
 * The signed-in person's own home and work address, kept once for every
 * Mukoko app by the Servers API (`identity.personAddresses`), never in this
 * app's database. Only the person can read them. No address is ever logged,
 * cached, or sent anywhere with who it belongs to.
 */

import { withAuth } from "@workos-inc/authkit-nextjs";
import {
  areasOf,
  isAddressKind,
  MAX_ADDRESS,
  type AddressKind,
  type MyAddresses,
} from "@/lib/addresses";
import { logError } from "@/lib/observability";
import { checkUserRateLimit } from "@/lib/user-rate-limit";
import { callAsPerson, canCallAsPerson } from "@/lib/servers-api-person";

const PATH = "/v1/identity/person/me/addresses";
const MAP = "https://nominatim.openstreetmap.org/search";
/** OpenStreetMap asks every app to say which one it is. */
const MAP_USER_AGENT = "mukoko-weather/1.0 (+https://weather.mukoko.com)";
const MAP_TIMEOUT_MS = 4_000;

interface Answer {
  data: {
    home: { address: string } | null;
    work: { address: string } | null;
    can_save: boolean;
  };
}

async function session(): Promise<{ id: string; token: string } | null> {
  if (!canCallAsPerson()) return null;
  const { user, accessToken } = await withAuth();
  return user && accessToken ? { id: user.id, token: accessToken } : null;
}

/** Null when they could not be read: never to be taken as "none". */
export async function getMyAddressesAction(): Promise<MyAddresses | null> {
  try {
    const person = await session();
    if (!person) return null;
    const { data } = await callAsPerson<Answer>(person.token, "GET", PATH);
    return {
      home: data.home?.address ?? "",
      work: data.work?.address ?? "",
      canSave: data.can_save,
    };
  } catch {
    logError({
      source: "unhandled",
      severity: "low",
      message: "Addresses: they could not be read",
    });
    return null;
  }
}

/**
 * Roughly where an address is, so that another app can use the area without
 * ever being given the address. The map is asked for the street or suburb, not
 * the house, and nothing about the person. An address it doesn't know is
 * saved without a position.
 */
async function pointOf(
  address: string,
): Promise<{ latitude: number; longitude: number } | null> {
  for (const area of areasOf(address)) {
    const url = new URL(MAP);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("q", area);
    url.searchParams.set("limit", "1");
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": MAP_USER_AGENT },
        cache: "no-store",
        signal: AbortSignal.timeout(MAP_TIMEOUT_MS),
      });
      if (!res.ok) return null;
      const [hit] = (await res.json()) as { lat?: string; lon?: string }[];
      const latitude = Number.parseFloat(hit?.lat ?? "");
      const longitude = Number.parseFloat(hit?.lon ?? "");
      if (Number.isFinite(latitude) && Number.isFinite(longitude))
        return { latitude, longitude };
    } catch {
      return null;
    }
  }
  return null;
}

export async function saveMyAddressAction(
  kind: AddressKind,
  address: string,
): Promise<{ ok: boolean }> {
  if (!isAddressKind(kind) || typeof address !== "string") return { ok: false };
  const text = address.trim();
  if (!text || [...text].length > MAX_ADDRESS) return { ok: false };
  try {
    const person = await session();
    if (
      !person ||
      !(await checkUserRateLimit("address", person.id, 20, 60)).allowed
    )
      return { ok: false };
    const point = await pointOf(text);
    await callAsPerson(person.token, "PUT", `${PATH}/${kind}`, {
      address: text,
      ...point,
    });
    return { ok: true };
  } catch {
    logError({
      source: "unhandled",
      severity: "low",
      message: "Addresses: one could not be saved",
    });
    return { ok: false };
  }
}

export async function removeMyAddressAction(
  kind: AddressKind,
): Promise<{ ok: boolean }> {
  if (!isAddressKind(kind)) return { ok: false };
  try {
    const person = await session();
    if (!person) return { ok: false };
    await callAsPerson(person.token, "DELETE", `${PATH}/${kind}`);
    return { ok: true };
  } catch {
    logError({
      source: "unhandled",
      severity: "low",
      message: "Addresses: one could not be removed",
    });
    return { ok: false };
  }
}
