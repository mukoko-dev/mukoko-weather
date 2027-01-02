/**
 * Telling the Mukoko account site who is signed in here, so that somebody who
 * opens Security from this app does not sign in a second time. The same file,
 * but for `APP_URL`, is in every Mukoko app; the other half is `handover.rs` in
 * mukoko-dev/nyuchi-identity.
 *
 * 1. The account site sends the browser to `/auth/account` with a `state` and a
 *    PKCE `code_challenge`.
 * 2. If somebody is signed in, the browser goes back with a code: their current
 *    access token, sealed with this app's own key, for one minute and for that
 *    challenge.
 * 3. The account site sends the code back here itself, with the verifier only
 *    it has, and gets the token.
 *
 * So the browser never carries a token anybody can read, and a stolen code is
 * no use without the verifier. The refresh token never leaves this app.
 */

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

/**
 * This app's address, exactly as the account site's own list has it. Fixed, so
 * that a preview or another address of this app answers the same.
 */
const APP_URL = "https://weather.mukoko.com";
/** The account site, live and preview. A browser is sent back nowhere else. */
const SITES = ["https://identity.mukoko.com", "https://id-worker.mukoko.com"];
const CALLBACK = "/auth/callback/app";
const CODE_SECONDS = 60;
/** 32 bytes as base64url, which is what a SHA-256 challenge is. */
const CHALLENGE = /^[A-Za-z0-9_-]{43}$/;
const STATE = /^[A-Za-z0-9_-]{16,128}$/;
const VERIFIER = /^[A-Za-z0-9_-]{43,128}$/;
const IV_BYTES = 12;
const TAG_BYTES = 16;

export interface SignedIn {
  accessToken: string;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
}

export interface Ask {
  site: string;
  state: string;
  challenge: string;
}

interface Sealed {
  challenge: string;
  /** Seconds since 1970. */
  exp: number;
  /** What the account site gets: the shape of WorkOS's own answer. */
  answer: {
    access_token: string;
    user: {
      id: string;
      email: string;
      first_name: string | null;
      last_name: string | null;
    };
  };
}

/** What the account site asks, or `null` for anything it would not send. */
export function readAsk(params: URLSearchParams): Ask | null {
  const site = params.get("site") ?? "";
  const state = params.get("state") ?? "";
  const challenge = params.get("code_challenge") ?? "";
  const good =
    SITES.includes(site) && STATE.test(state) && CHALLENGE.test(challenge);
  return good ? { site, state, challenge } : null;
}

/**
 * Back to the account site, saying which app answers: with a code, or without
 * one when nobody is signed in.
 */
export function backTo(ask: Ask, code: string | null): string {
  const url = new URL(CALLBACK, ask.site);
  url.searchParams.set("state", ask.state);
  url.searchParams.set("iss", APP_URL);
  if (code) url.searchParams.set("code", code);
  return url.href;
}

/** A key of its own, made from the app's cookie key, so neither opens the other's. */
function keyFrom(secret: string): Buffer {
  if (secret.length < 32) throw new Error("the cookie key is not set");
  return Buffer.from(
    hkdfSync("sha256", secret, "", "mukoko account handover v1", 32),
  );
}

export function sealCode(
  secret: string,
  challenge: string,
  who: SignedIn,
  now = Date.now(),
): string {
  const sealed: Sealed = {
    challenge,
    exp: Math.floor(now / 1000) + CODE_SECONDS,
    answer: {
      access_token: who.accessToken,
      user: {
        id: who.user.id,
        email: who.user.email,
        first_name: who.user.firstName,
        last_name: who.user.lastName,
      },
    },
  };
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(secret), iv);
  const text = Buffer.concat([
    cipher.update(JSON.stringify(sealed), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), text]).toString("base64url");
}

/** What a code holds, for whoever has its verifier while it lasts; otherwise `null`. */
export function openCode(
  secret: string,
  code: unknown,
  verifier: unknown,
  now = Date.now(),
): Sealed["answer"] | null {
  if (typeof code !== "string" || typeof verifier !== "string") return null;
  if (!VERIFIER.test(verifier)) return null;
  const key = keyFrom(secret);
  const raw = Buffer.from(code, "base64url");
  if (raw.length <= IV_BYTES + TAG_BYTES) return null;
  let sealed: Sealed;
  try {
    const open = createDecipheriv(
      "aes-256-gcm",
      key,
      raw.subarray(0, IV_BYTES),
      {
        authTagLength: TAG_BYTES,
      },
    );
    open.setAuthTag(raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const text = Buffer.concat([
      open.update(raw.subarray(IV_BYTES + TAG_BYTES)),
      open.final(),
    ]);
    sealed = JSON.parse(text.toString("utf8")) as Sealed;
  } catch {
    return null;
  }
  const given = createHash("sha256").update(verifier).digest();
  const wanted = Buffer.from(sealed.challenge, "base64url");
  const mine = given.length === wanted.length && timingSafeEqual(given, wanted);
  return mine && sealed.exp * 1000 > now ? sealed.answer : null;
}
