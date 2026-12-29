/**
 * The interest each activity belongs to, so a person meets one list across the
 * Mukoko apps: they pick Agriculture in Mukoko News or Events, and here Maize
 * farming sits under Agriculture.
 *
 * The interests are the 40 of `engagement.interestCategories`; only the ones
 * with an activity under them are here. Which interest an activity belongs to
 * is decided in the Servers API (`servers_core::interests`, served at
 * `GET /v1/interests`), and this is a copy of it, kept in the app so the picker
 * also works offline. Change it there first.
 *
 * An activity never becomes an interest: `football` and `education` are the id
 * of one of each. The weather category of an activity still decides its colour,
 * its suitability rules and the advice it gets.
 */

import type { Activity } from "./activities";
import { SHARED_INTERESTS } from "./shared-interests";

export interface Interest {
  id: string;
  label: string;
}

/** In the order every Mukoko app lists them. */
const INTERESTS: readonly Interest[] = [
  { id: "technology", label: "Technology" },
  { id: "business", label: "Business" },
  { id: "agriculture", label: "Agriculture" },
  { id: "football", label: "Football" },
  { id: "other-sports", label: "Other Sports" },
  { id: "fitness-wellness", label: "Fitness & Wellness" },
  { id: "african-culture", label: "African Culture" },
  { id: "food-cuisine", label: "Food & Cuisine" },
  { id: "travel-tourism", label: "Travel & Tourism" },
  { id: "education", label: "Education" },
  { id: "science-research", label: "Science & Research" },
  { id: "relationships-family", label: "Relationships & Family" },
  { id: "spirituality-faith", label: "Spirituality & Faith" },
  { id: "visual-arts", label: "Visual Arts" },
  { id: "environment-climate", label: "Environment & Climate" },
  { id: "housing-urban-development", label: "Housing & Urban Development" },
  { id: "wildlife-conservation", label: "Wildlife & Conservation" },
  { id: "automotive-transport", label: "Automotive & Transport" },
];

const INTEREST_OF: Readonly<Record<string, string>> = {
  aquaculture: "agriculture",
  beekeeping: "agriculture",
  "cotton-farming": "agriculture",
  "crop-farming": "agriculture",
  gardening: "agriculture",
  harvest: "agriculture",
  horticulture: "agriculture",
  irrigation: "agriculture",
  livestock: "agriculture",
  planting: "agriculture",
  "tobacco-farming": "agriculture",
  forestry: "environment-climate",
  energy: "business",
  logistics: "business",
  manufacturing: "business",
  mining: "business",
  construction: "housing-urban-development",
  commuting: "automotive-transport",
  driving: "automotive-transport",
  flying: "automotive-transport",
  shipping: "automotive-transport",
  trucking: "automotive-transport",
  camping: "travel-tourism",
  fishing: "travel-tourism",
  hiking: "travel-tourism",
  safari: "travel-tourism",
  birdwatching: "wildlife-conservation",
  conservation: "wildlife-conservation",
  "wildlife-research": "wildlife-conservation",
  photography: "visual-arts",
  stargazing: "science-research",
  football: "football",
  athletics: "other-sports",
  coaching: "other-sports",
  cricket: "other-sports",
  cycling: "other-sports",
  golf: "other-sports",
  "horse-riding": "other-sports",
  netball: "other-sports",
  rugby: "other-sports",
  tennis: "other-sports",
  "health-wellness": "fitness-wellness",
  running: "fitness-wellness",
  swimming: "fitness-wellness",
  walking: "fitness-wellness",
  barbecue: "food-cuisine",
  "market-day": "food-cuisine",
  picnic: "food-cuisine",
  potjie: "food-cuisine",
  festivals: "african-culture",
  "outdoor-events": "african-culture",
  "church-gathering": "spirituality-faith",
  weddings: "relationships-family",
  "drone-flying": "technology",
  education: "education",
};

/** For an activity added to the database and not placed above yet. */
const BY_CATEGORY: Readonly<Record<string, string>> = {
  farming: "agriculture",
  mining: "business",
  travel: "automotive-transport",
  tourism: "travel-tourism",
  sports: "other-sports",
  casual: "african-culture",
};

/** The id of the interest an activity belongs to. */
export function interestOf(
  activity: Pick<Activity, "id" | "category">,
): string {
  return (
    INTEREST_OF[activity.id] ??
    BY_CATEGORY[activity.category] ??
    BY_CATEGORY.casual
  );
}

export interface InterestGroup<T> extends Interest {
  activities: T[];
}

/** Where each activity stands in the list every Mukoko app shares. */
const SHARED_ORDER: ReadonlyMap<string, number> = new Map(
  SHARED_INTERESTS.flatMap((i) => i.activities).map((a, n) => [a.id, n]),
);

const orderOf = (a: { id: string }): number =>
  SHARED_ORDER.get(a.id) ?? SHARED_ORDER.size;

/**
 * The activities under their interests; an interest with none is left out.
 * The order is the shared list's, whatever order they came in, because the
 * database sends them by name. One the shared list lacks goes last.
 */
export function groupByInterest<T extends Pick<Activity, "id" | "category">>(
  activities: readonly T[],
): InterestGroup<T>[] {
  return INTERESTS.map((interest) => ({
    ...interest,
    activities: activities
      .filter((a) => interestOf(a) === interest.id)
      .sort((a, b) => orderOf(a) - orderOf(b)),
  })).filter((group) => group.activities.length > 0);
}
