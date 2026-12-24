/** The two addresses a person may keep on their Mukoko profile. */
export type AddressKind = "home" | "work";

export const isAddressKind = (kind: unknown): kind is AddressKind =>
  kind === "home" || kind === "work";

/** The longest address the Servers API keeps. */
export const MAX_ADDRESS = 300;

export interface MyAddresses {
  home: string;
  work: string;
  /** False for a child: a child's profile has no addresses. */
  canSave: boolean;
}

/**
 * What to ask a map for, best first: the street without its number, then the
 * suburb and town alone. Other apps only ever use the area an address is in,
 * so the map is never told which house it is.
 */
export function areasOf(address: string): string[] {
  const parts = address
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 2) return [];
  const named = parts
    .map((part) =>
      part
        .replace(/\S*\d\S*/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
  return [...new Set([named.join(", "), named.slice(1).join(", ")])].filter(
    (area) => area.length > 2,
  );
}
