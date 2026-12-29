/**
 * What a person can say they care about: the 40 interests, each with the
 * activities that belong to it. The same list, with the same names, in Mukoko
 * News, Events and Weather, so a pick made in one means the same in the others.
 *
 * This is a copy, so both tabs open at once and work offline. The list is kept
 * in the Servers API (`servers_core::interests`, `GET /v1/interests`): change
 * it there first, then here. This file is the same in every app.
 *
 * An activity is never an interest: `football` and `education` are the id of
 * one of each, and a person's two lists are saved apart.
 */

export interface PickOption {
  id: string;
  label: string;
}

export interface SharedInterest extends PickOption {
  activities: PickOption[];
}

export const SHARED_INTERESTS: readonly SharedInterest[] = [
  {
    id: "technology",
    label: "Technology",
    activities: [{ id: "drone-flying", label: "Drone Flying" }],
  },
  { id: "ai-machine-learning", label: "AI & Machine Learning", activities: [] },
  { id: "crypto-web3", label: "Crypto & Web3", activities: [] },
  {
    id: "business",
    label: "Business",
    activities: [
      { id: "mining", label: "Mining" },
      { id: "manufacturing", label: "Manufacturing" },
      { id: "energy", label: "Energy & Utilities" },
      { id: "logistics", label: "Warehousing" },
    ],
  },
  {
    id: "fintech-mobile-money",
    label: "Fintech & Mobile Money",
    activities: [],
  },
  {
    id: "agriculture",
    label: "Agriculture",
    activities: [
      { id: "crop-farming", label: "Maize & Crop Farming" },
      { id: "livestock", label: "Cattle Herding & Livestock" },
      { id: "tobacco-farming", label: "Tobacco Farming" },
      { id: "cotton-farming", label: "Cotton Farming" },
      { id: "horticulture", label: "Horticulture & Market Gardening" },
      { id: "gardening", label: "Communal Gardening (Nhimbe)" },
      { id: "irrigation", label: "Irrigation" },
      { id: "planting", label: "Planting Season Prep" },
      { id: "harvest", label: "Harvest (Kukohwa)" },
      { id: "beekeeping", label: "Beekeeping (Mukoko)" },
      { id: "aquaculture", label: "Fish Farming" },
    ],
  },
  { id: "investment", label: "Investment", activities: [] },
  { id: "real-estate", label: "Real Estate", activities: [] },
  { id: "music", label: "Music", activities: [] },
  { id: "film-tv", label: "Film & TV", activities: [] },
  { id: "gaming-esports", label: "Gaming & Esports", activities: [] },
  {
    id: "celebrity-pop-culture",
    label: "Celebrity & Pop Culture",
    activities: [],
  },
  {
    id: "football",
    label: "Football",
    activities: [{ id: "football", label: "Soccer (Football)" }],
  },
  {
    id: "other-sports",
    label: "Other Sports",
    activities: [
      { id: "cycling", label: "Cycling" },
      { id: "netball", label: "Netball" },
      { id: "golf", label: "Golf" },
      { id: "cricket", label: "Cricket" },
      { id: "tennis", label: "Tennis" },
      { id: "rugby", label: "Rugby" },
      { id: "horse-riding", label: "Horse Riding" },
      { id: "athletics", label: "Athletics" },
      { id: "coaching", label: "Coaching & Training" },
    ],
  },
  {
    id: "fitness-wellness",
    label: "Fitness & Wellness",
    activities: [
      { id: "running", label: "Running" },
      { id: "swimming", label: "Swimming" },
      { id: "walking", label: "Walking" },
      { id: "health-wellness", label: "Health & Wellness" },
    ],
  },
  {
    id: "african-culture",
    label: "African Culture",
    activities: [
      { id: "outdoor-events", label: "Outdoor Events" },
      { id: "festivals", label: "Festivals (Mbira & Cultural)" },
    ],
  },
  { id: "fashion-style", label: "Fashion & Style", activities: [] },
  {
    id: "food-cuisine",
    label: "Food & Cuisine",
    activities: [
      { id: "barbecue", label: "Braai" },
      { id: "potjie", label: "Potjie (Three-Legged Pot)" },
      { id: "market-day", label: "Market Day (Musika)" },
      { id: "picnic", label: "Picnic" },
    ],
  },
  {
    id: "travel-tourism",
    label: "Travel & Tourism",
    activities: [
      { id: "safari", label: "Safari & Game Drives" },
      { id: "camping", label: "Camping" },
      { id: "fishing", label: "Fishing (Kariba)" },
      { id: "hiking", label: "Hiking" },
    ],
  },
  { id: "politics-governance", label: "Politics & Governance", activities: [] },
  { id: "world-news", label: "World News", activities: [] },
  { id: "local-news", label: "Local News", activities: [] },
  {
    id: "education",
    label: "Education",
    activities: [{ id: "education", label: "School & Education" }],
  },
  {
    id: "science-research",
    label: "Science & Research",
    activities: [{ id: "stargazing", label: "Stargazing" }],
  },
  { id: "history", label: "History", activities: [] },
  { id: "languages-learning", label: "Languages & Learning", activities: [] },
  {
    id: "relationships-family",
    label: "Relationships & Family",
    activities: [{ id: "weddings", label: "Weddings & Ceremonies" }],
  },
  { id: "parenting", label: "Parenting", activities: [] },
  {
    id: "spirituality-faith",
    label: "Spirituality & Faith",
    activities: [{ id: "church-gathering", label: "Church Gathering" }],
  },
  {
    id: "visual-arts",
    label: "Visual Arts",
    activities: [{ id: "photography", label: "Photography" }],
  },
  { id: "literature-books", label: "Literature & Books", activities: [] },
  { id: "comedy-humour", label: "Comedy & Humour", activities: [] },
  {
    id: "environment-climate",
    label: "Environment & Climate",
    activities: [{ id: "forestry", label: "Forestry" }],
  },
  { id: "diaspora-migration", label: "Diaspora & Migration", activities: [] },
  {
    id: "housing-urban-development",
    label: "Housing & Urban Development",
    activities: [{ id: "construction", label: "Construction" }],
  },
  {
    id: "wildlife-conservation",
    label: "Wildlife & Conservation",
    activities: [
      { id: "birdwatching", label: "Birdwatching" },
      { id: "conservation", label: "Conservation" },
      { id: "wildlife-research", label: "Wildlife Research" },
    ],
  },
  {
    id: "automotive-transport",
    label: "Automotive & Transport",
    activities: [
      { id: "driving", label: "Driving" },
      { id: "commuting", label: "Commuting" },
      { id: "flying", label: "Flying" },
      { id: "trucking", label: "Cross-Border Trucking" },
      { id: "shipping", label: "Marine & Ferry" },
    ],
  },
  {
    id: "mental-health-wellness",
    label: "Mental Health & Wellness",
    activities: [],
  },
  { id: "african-identity", label: "African Identity", activities: [] },
  { id: "maker-culture-diy", label: "Maker Culture & DIY", activities: [] },
];

const INTEREST_IDS = new Set(SHARED_INTERESTS.map((i) => i.id));
const ACTIVITY_IDS = new Set(
  SHARED_INTERESTS.flatMap((i) => i.activities.map((a) => a.id)),
);

export const isInterestId = (id: string): boolean => INTEREST_IDS.has(id);
export const isActivityId = (id: string): boolean => ACTIVITY_IDS.has(id);

/** The heading for activities whose interest is not chosen. */
export const OTHER_ACTIVITIES: PickOption = {
  id: "other-activities",
  label: "Other activities you chose",
};

/**
 * What the Activities tab shows: the activities of each chosen interest, in
 * list order, then the activities still chosen under an interest that is not.
 * Without that last group they could not be seen or removed.
 */
export function activityGroups(
  interests: readonly string[],
  activities: readonly string[],
): SharedInterest[] {
  const chosen = new Set(interests);
  const picked = new Set(activities);
  const groups = SHARED_INTERESTS.filter(
    (i) => chosen.has(i.id) && i.activities.length > 0,
  );
  const others = SHARED_INTERESTS.filter((i) => !chosen.has(i.id)).flatMap(
    (i) => i.activities.filter((a) => picked.has(a.id)),
  );
  return others.length > 0
    ? [...groups, { ...OTHER_ACTIVITIES, activities: others }]
    : groups;
}
