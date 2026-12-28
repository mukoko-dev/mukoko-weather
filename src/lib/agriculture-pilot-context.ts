// Pure test/preview seam. No production entry point should import this module.
type MappingSource = {
  repository: string;
  path: string;
  blobSha: string;
};

export type PilotCropContext = {
  fixtureVersion: 1;
  synthetic: true;
  place: { id: string };
  crop: {
    conceptId: string;
    conceptUri: string;
    match: "skos:exactMatch";
  };
  provenance: {
    mapping: MappingSource;
    calendar: {
      method: "synthetic";
      usableForFarmAdvice: false;
      validFrom: string;
      validUntil: string;
    };
  };
  calendar: { plantingMonths: number[]; harvestMonths: number[] };
};

const MAIZE_CROP = "c_12332";
const MAPPING = {
  repository: "bundu-labs/bundu-standards",
  path: "register/mappings/agrovoc-mapping.csv",
  blobSha: "40e56d75c9d0f386b375f85cb329f1a970eaebc3",
} satisfies MappingSource;
const DEMO_PLACE = "00000000-0000-4000-8000-000000000001";

function object(input: unknown): Record<string, unknown> | null {
  return typeof input === "object" && input !== null && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null;
}

function months(input: unknown): input is number[] {
  return (
    Array.isArray(input) &&
    input.length > 0 &&
    input.length <= 12 &&
    new Set(input).size === input.length &&
    input.every((month) => Number.isInteger(month) && month >= 1 && month <= 12)
  );
}

function utcMillis(input: unknown): number {
  if (typeof input !== "string") return NaN;
  const ms = Date.parse(input);
  return Number.isFinite(ms) && new Date(ms).toISOString() === input ? ms : NaN;
}

export function selectPilotCropContext(
  input: unknown,
  request: {
    mode: "test" | "preview" | "production";
    placeId: string;
    cropConceptId: string;
    nowMs: number;
  },
): PilotCropContext | null {
  if (
    (request.mode !== "test" && request.mode !== "preview") ||
    request.placeId !== DEMO_PLACE ||
    request.cropConceptId !== MAIZE_CROP ||
    !Number.isFinite(request.nowMs)
  )
    return null;

  const context = object(input);
  const place = object(context?.place);
  const crop = object(context?.crop);
  const provenance = object(context?.provenance);
  const mapping = object(provenance?.mapping);
  const source = object(provenance?.calendar);
  const calendar = object(context?.calendar);
  const from = utcMillis(source?.validFrom);
  const until = utcMillis(source?.validUntil);
  if (
    context?.fixtureVersion !== 1 ||
    context.synthetic !== true ||
    place?.id !== request.placeId ||
    crop?.conceptId !== request.cropConceptId ||
    crop.conceptUri !== "http://aims.fao.org/aos/agrovoc/c_12332" ||
    crop.match !== "skos:exactMatch" ||
    mapping?.repository !== MAPPING.repository ||
    mapping.path !== MAPPING.path ||
    mapping.blobSha !== MAPPING.blobSha ||
    source?.method !== "synthetic" ||
    source.usableForFarmAdvice !== false ||
    !(request.nowMs >= from && request.nowMs < until) ||
    !months(calendar?.plantingMonths) ||
    !months(calendar.harvestMonths)
  )
    return null;

  return {
    fixtureVersion: 1,
    synthetic: true,
    place: { id: request.placeId },
    crop: {
      conceptId: MAIZE_CROP,
      conceptUri: "http://aims.fao.org/aos/agrovoc/c_12332",
      match: "skos:exactMatch",
    },
    provenance: {
      mapping: { ...MAPPING },
      calendar: {
        method: "synthetic",
        usableForFarmAdvice: false,
        validFrom: new Date(from).toISOString(),
        validUntil: new Date(until).toISOString(),
      },
    },
    calendar: {
      plantingMonths: [...calendar.plantingMonths],
      harvestMonths: [...calendar.harvestMonths],
    },
  };
}
