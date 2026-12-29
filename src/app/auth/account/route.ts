/**
 * Where the Mukoko account site asks who is signed in here, so that opening
 * Security from this app needs no second sign-in (`src/lib/account-handover.ts`).
 *
 * GET is the person's browser, on its way: it goes back with a code, or without
 * one. POST is the account site itself, with the code and its verifier.
 *
 * The proxy gives this path an access token with most of its life left.
 */

import { withAuth } from "@workos-inc/authkit-nextjs";
import { backTo, openCode, readAsk, sealCode } from "@/lib/account-handover";

const cookieKey = () => process.env.WORKOS_COOKIE_PASSWORD ?? "";
const NO_STORE = { "cache-control": "no-store" };

export const GET = async (request: Request) => {
  const ask = readAsk(new URL(request.url).searchParams);
  if (!ask) return new Response("Bad request", { status: 400 });
  let code: string | null = null;
  try {
    const { user, accessToken } = await withAuth();
    if (user && accessToken) {
      code = sealCode(cookieKey(), ask.challenge, {
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      });
    }
  } catch (error) {
    // They sign in on the account site instead. The reason, never the person.
    console.error(
      "[account] could not say who is signed in:",
      error instanceof Error ? error.message : "unknown",
    );
  }
  return new Response(null, {
    status: 302,
    headers: { ...NO_STORE, location: backTo(ask, code) },
  });
};

export const POST = async (request: Request) => {
  const body: unknown = await request.json().catch(() => null);
  const { code, code_verifier } = (body ?? {}) as Record<string, unknown>;
  let answer: ReturnType<typeof openCode> = null;
  try {
    answer = openCode(cookieKey(), code, code_verifier);
  } catch {
    return Response.json(
      { error: "not_configured" },
      { status: 503, headers: NO_STORE },
    );
  }
  return answer
    ? Response.json(answer, { headers: NO_STORE })
    : Response.json(
        { error: "invalid_grant" },
        { status: 400, headers: NO_STORE },
      );
};
