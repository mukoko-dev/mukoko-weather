"use client";

/**
 * The Interests tab's list and choices, in the shape Mzizi's `InterestPicker`
 * takes. The list is the 40 interests every Mukoko app shows, in the same
 * order (`GET /v1/interests` on the Servers API is where it is decided).
 *
 * For now the choices are kept on this device. Keeping them on the person's
 * profile replaces what is inside this hook; the page does not change.
 */

import { useCallback, useSyncExternalStore } from "react";
import { readStorageJSON, writeStorageJSON } from "./safe-storage";

export interface SharedInterest {
  id: string;
  label: string;
}

export const SHARED_INTERESTS: readonly SharedInterest[] = [
  { id: "technology", label: "Technology" },
  { id: "ai-machine-learning", label: "AI & Machine Learning" },
  { id: "crypto-web3", label: "Crypto & Web3" },
  { id: "business", label: "Business" },
  { id: "fintech-mobile-money", label: "Fintech & Mobile Money" },
  { id: "agriculture", label: "Agriculture" },
  { id: "investment", label: "Investment" },
  { id: "real-estate", label: "Real Estate" },
  { id: "music", label: "Music" },
  { id: "film-tv", label: "Film & TV" },
  { id: "gaming-esports", label: "Gaming & Esports" },
  { id: "celebrity-pop-culture", label: "Celebrity & Pop Culture" },
  { id: "football", label: "Football" },
  { id: "other-sports", label: "Other Sports" },
  { id: "fitness-wellness", label: "Fitness & Wellness" },
  { id: "african-culture", label: "African Culture" },
  { id: "fashion-style", label: "Fashion & Style" },
  { id: "food-cuisine", label: "Food & Cuisine" },
  { id: "travel-tourism", label: "Travel & Tourism" },
  { id: "politics-governance", label: "Politics & Governance" },
  { id: "world-news", label: "World News" },
  { id: "local-news", label: "Local News" },
  { id: "education", label: "Education" },
  { id: "science-research", label: "Science & Research" },
  { id: "history", label: "History" },
  { id: "languages-learning", label: "Languages & Learning" },
  { id: "relationships-family", label: "Relationships & Family" },
  { id: "parenting", label: "Parenting" },
  { id: "spirituality-faith", label: "Spirituality & Faith" },
  { id: "visual-arts", label: "Visual Arts" },
  { id: "literature-books", label: "Literature & Books" },
  { id: "comedy-humour", label: "Comedy & Humour" },
  { id: "environment-climate", label: "Environment & Climate" },
  { id: "diaspora-migration", label: "Diaspora & Migration" },
  { id: "housing-urban-development", label: "Housing & Urban Development" },
  { id: "wildlife-conservation", label: "Wildlife & Conservation" },
  { id: "automotive-transport", label: "Automotive & Transport" },
  { id: "mental-health-wellness", label: "Mental Health & Wellness" },
  { id: "african-identity", label: "African Identity" },
  { id: "maker-culture-diy", label: "Maker Culture & DIY" },
];

const KEY = "mukoko-interests";
const NONE: readonly string[] = [];
const listeners = new Set<() => void>();
let chosen: readonly string[] | null = null;

/** Only ids on the list, in the order of the list. */
export function knownInterests(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) return NONE;
  return SHARED_INTERESTS.map((i) => i.id).filter((id) => raw.includes(id));
}

function read(): readonly string[] {
  chosen ??= knownInterests(readStorageJSON<unknown>(KEY, []));
  return chosen;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSharedInterests() {
  const selected = useSyncExternalStore(subscribe, read, () => NONE);
  const onToggle = useCallback(async (id: string, on: boolean) => {
    const others = read().filter((i) => i !== id);
    const next = knownInterests(on ? [...others, id] : others);
    chosen = next;
    writeStorageJSON(KEY, next);
    for (const listener of listeners) listener();
  }, []);
  return {
    interests: SHARED_INTERESTS as SharedInterest[],
    selected,
    onToggle,
    loading: false,
    failed: false,
    onRetry: undefined as (() => void) | undefined,
  };
}
