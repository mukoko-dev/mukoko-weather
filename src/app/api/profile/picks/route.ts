/**
 * The interests and activities on the signed-in person's profile, for the two
 * tabs every Mukoko app has.
 *
 *   GET /api/profile/picks → { interests: string[], activities: string[] }
 *   PUT /api/profile/picks ← { kind, id, on }: adds or removes ONE of them
 *
 * The person is the verified AuthKit session, never an id in the request. As in
 * `/api/profile/preferences`, a session cookie with no resolved user is `503`,
 * because AuthKit could not say who it is. A read that failed is never answered
 * as an empty list. Nothing a person chose is logged.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  currentSession,
  hasSessionCookie,
  problemResponse,
  readBoundedText,
  sameOriginJsonRefusal,
} from "@/lib/api-route-guards";
import { logWarn } from "@/lib/observability";
import { canPick, isPickKind } from "@/lib/person-picks";
import { readPicks, savePick } from "@/lib/person-picks-store";
import { checkUserRateLimit } from "@/lib/user-rate-limit";

export const dynamic = "force-dynamic";

/** Per person and minute. A write is one press, and people press fast. */
const LIMITS = { read: 60, write: 120 } as const;
const MAX_BODY_BYTES = 1024;
const MAX_ID_CHARS = 80;
const PRIVATE_NO_STORE = "private, no-store";

const problem = (
  status: number,
  code: string,
  detail: string,
  retryAfterSeconds?: number,
) =>
  problemResponse(status, code, detail, {
    retryAfterSeconds,
    cacheControl: PRIVATE_NO_STORE,
  });

const noRecord = () =>
  problem(
    404,
    "person_not_found",
    "There is no account record to save to yet.",
  );

async function signedIn(
  req: Request,
  action: keyof typeof LIMITS,
): Promise<string | Response> {
  const { userId } = await currentSession();
  if (!userId) {
    return hasSessionCookie(req)
      ? problem(
          503,
          "session_unavailable",
          "Your sign-in could not be checked just now. Try again shortly.",
          30,
        )
      : problem(401, "unauthorized", "Sign in to use your saved choices.");
  }
  const limit = await checkUserRateLimit(
    `person-picks-${action}`,
    userId,
    LIMITS[action],
    60,
  );
  return limit.allowed
    ? userId
    : problem(
        429,
        "rate_limited",
        "Too many requests. Try again shortly.",
        limit.retryAfterSeconds,
      );
}

function storeFailure(action: string, error: unknown): Response {
  // The error's class only: driver errors can echo a connection string.
  logWarn({
    source: "unhandled",
    message: "Person picks store failed",
    meta: {
      action,
      errorName: error instanceof Error ? error.name : typeof error,
    },
  });
  return problem(
    503,
    "store_unavailable",
    "Your choices are temporarily unavailable.",
    30,
  );
}

export async function GET(req: NextRequest): Promise<Response> {
  const who = await signedIn(req, "read");
  if (who instanceof Response) return who;
  try {
    const picks = await readPicks(who);
    if (!picks) return noRecord();
    return NextResponse.json(picks, {
      headers: { "Cache-Control": PRIVATE_NO_STORE },
    });
  } catch (error) {
    return storeFailure("read", error);
  }
}

/** `{ kind, id, on }`, or null when the body is anything else. */
function parsePick(text: string) {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;
  const { kind, id, on } = body as Record<string, unknown>;
  if (!isPickKind(kind) || typeof on !== "boolean") return null;
  if (typeof id !== "string" || !id || id.length > MAX_ID_CHARS) return null;
  // Anything can be removed, so a pick the list no longer has is not stuck.
  return on && !canPick(kind, id) ? null : { kind, id, on };
}

export async function PUT(req: NextRequest): Promise<Response> {
  const refusal = sameOriginJsonRefusal(req);
  if (refusal) {
    return refusal === "unsupported_media_type"
      ? problem(415, refusal, "Send the request as application/json.")
      : problem(403, refusal, "Cross-site requests are not allowed.");
  }
  const who = await signedIn(req, "write");
  if (who instanceof Response) return who;

  const text = await readBoundedText(req, MAX_BODY_BYTES);
  if (text === null) {
    return problem(413, "payload_too_large", "The request body is too large.");
  }
  const pick = parsePick(text);
  if (!pick) {
    return problem(400, "invalid_body", "The request was not accepted.");
  }
  try {
    const saved = await savePick(who, pick.kind, pick.id, pick.on);
    if (!saved) return noRecord();
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": PRIVATE_NO_STORE },
    });
  } catch (error) {
    return storeFailure("write", error);
  }
}
