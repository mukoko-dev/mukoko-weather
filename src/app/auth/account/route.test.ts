import { createHash, randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const withAuth = vi.hoisted(() => vi.fn());
vi.mock("@workos-inc/authkit-nextjs", () => ({ withAuth }));

import { openCode, sealCode } from "@/lib/account-handover";
import { GET, POST } from "./route";

const KEY = "k".repeat(40);
const TOKEN = "header.payload.signature";
const STATE = "a-state-of-this-browser";
const SITE = "https://identity.mukoko.com";
const verifier = randomBytes(48).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const user = {
  id: "user_1",
  email: "tariro@example.org",
  firstName: "Tariro",
  lastName: null,
};

const ask = (over: Record<string, string> = {}) =>
  GET(
    new Request(
      `https://app.example.org/auth/account?${new URLSearchParams({
        site: SITE,
        state: STATE,
        code_challenge: challenge,
        ...over,
      })}`,
    ),
  );
const redeem = (body: unknown) =>
  POST(
    new Request("https://app.example.org/auth/account", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const sentBack = (res: Response) =>
  new URL(res.headers.get("location")!).searchParams;
const codeOf = (res: Response) => sentBack(res).get("code");

beforeEach(() => {
  vi.stubEnv("WORKOS_COOKIE_PASSWORD", KEY);
  withAuth.mockReset().mockResolvedValue({ user, accessToken: TOKEN });
});

describe("/auth/account", () => {
  it("hands the sign-in over to whoever holds the verifier, and shows no token", async () => {
    const res = await ask();
    const to = new URL(res.headers.get("location")!);
    expect(to.origin + to.pathname).toBe(`${SITE}/auth/callback/app`);
    expect(to.searchParams.get("state")).toBe(STATE);
    expect(to.href).not.toContain(TOKEN);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const got = await redeem({ code: codeOf(res), code_verifier: verifier });
    expect(got.status).toBe(200);
    expect(got.headers.get("cache-control")).toBe("no-store");
    expect(await got.json()).toEqual({
      access_token: TOKEN,
      user: {
        id: "user_1",
        email: "tariro@example.org",
        first_name: "Tariro",
        last_name: null,
      },
    });
  });

  it("goes back without a code when nobody is signed in, or when it cannot tell", async () => {
    withAuth.mockResolvedValueOnce({ user: null });
    expect(codeOf(await ask())).toBeNull();
    vi.spyOn(console, "error").mockImplementation(() => {});
    withAuth.mockRejectedValueOnce(new Error("no session"));
    expect(codeOf(await ask())).toBeNull();
    vi.stubEnv("WORKOS_COOKIE_PASSWORD", "");
    expect(codeOf(await ask())).toBeNull();
  });

  it("says which app answers, with a code or without, as the account site lists it", async () => {
    const listed = ["https://weather.mukoko.com"];
    expect(sentBack(await ask()).getAll("iss")).toEqual(listed);
    withAuth.mockResolvedValueOnce({ user: null });
    expect(sentBack(await ask()).getAll("iss")).toEqual(listed);
  });

  it("sends nobody to a site that is not ours", async () => {
    for (const [name, value] of [
      ["site", "https://identity.mukoko.com.example.org"],
      ["site", "http://identity.mukoko.com"],
      ["site", ""],
      ["state", "short"],
      ["code_challenge", "plain"],
    ]) {
      const res = await ask({ [name]: value });
      expect(res.status).toBe(400);
      expect(res.headers.get("location")).toBeNull();
    }
    expect(withAuth).not.toHaveBeenCalled();
  });

  it("refuses a code without its verifier, an altered one, and anything else", async () => {
    const code = codeOf(await ask())!;
    const other = randomBytes(48).toString("base64url");
    const altered = (code[0] === "A" ? "B" : "A") + code.slice(1);
    for (const body of [
      { code, code_verifier: other },
      { code },
      { code: altered, code_verifier: verifier },
      { code: "", code_verifier: verifier },
      { code: [code], code_verifier: verifier },
      null,
      "not json",
    ]) {
      const res = await redeem(body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_grant" });
    }
  });

  it("lets a code last one minute, under this app's key only", () => {
    const now = 1_800_000_000_000;
    const code = sealCode(KEY, challenge, { accessToken: TOKEN, user }, now);
    expect(openCode(KEY, code, verifier, now + 59_000)).not.toBeNull();
    expect(openCode(KEY, code, verifier, now + 60_000)).toBeNull();
    expect(openCode("x".repeat(40), code, verifier, now)).toBeNull();
  });
});
