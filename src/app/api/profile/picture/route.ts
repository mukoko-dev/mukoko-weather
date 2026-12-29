/**
 * The photo on the signed-in person's Mukoko account, for the header and the
 * phone's bottom bar.
 *
 *   GET /api/profile/picture → { picture: string | null }
 *
 * The person is the verified AuthKit session, never an id in the request. As in
 * `/api/profile/picks`, a session cookie with no resolved user is `503`, and a
 * read that failed is never answered as "no photo".
 */

import { NextRequest, NextResponse } from "next/server";
import {
  currentSession,
  hasSessionCookie,
  problemResponse,
} from "@/lib/api-route-guards";
import { logWarn } from "@/lib/observability";
import { getMyPicture } from "@/lib/profile";
import { checkUserRateLimit } from "@/lib/user-rate-limit";

export const dynamic = "force-dynamic";

/** Per person and minute: one page load asks once. */
const READS_PER_MINUTE = 60;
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

export async function GET(req: NextRequest): Promise<Response> {
  const { userId } = await currentSession();
  if (!userId) {
    return hasSessionCookie(req)
      ? problem(
          503,
          "session_unavailable",
          "Your sign-in could not be checked just now. Try again shortly.",
          30,
        )
      : problem(401, "unauthorized", "Sign in to see your photo.");
  }
  const limit = await checkUserRateLimit(
    "person-picture-read",
    userId,
    READS_PER_MINUTE,
    60,
  );
  if (!limit.allowed) {
    return problem(
      429,
      "rate_limited",
      "Too many requests. Try again shortly.",
      limit.retryAfterSeconds,
    );
  }
  try {
    return NextResponse.json(
      { picture: await getMyPicture(userId) },
      { headers: { "Cache-Control": PRIVATE_NO_STORE } },
    );
  } catch (error) {
    // The error's class only: driver errors can echo a connection string.
    logWarn({
      source: "mongodb",
      message: "The person's photo could not be read",
      meta: { errorName: error instanceof Error ? error.name : typeof error },
    });
    return problem(
      503,
      "store_unavailable",
      "Your photo is temporarily unavailable.",
      30,
    );
  }
}
