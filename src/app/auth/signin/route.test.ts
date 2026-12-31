/**
 * Tests for the /auth/signin sanitizeReturnPath open-redirect guard.
 *
 * The sign-in route echoes a `returnTo` query param into the WorkOS sign-in
 * state so gated pages can send the user back where they started. That value
 * is attacker-controllable, so it must never resolve to an off-origin URL.
 */
import { beforeEach, describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

const { getSignInUrl } = vi.hoisted(() => ({ getSignInUrl: vi.fn() }));
vi.mock("@workos-inc/authkit-nextjs", () => ({ getSignInUrl }));

import { GET } from "./route";
import { sanitizeReturnPath } from "./sanitize";

describe("sanitizeReturnPath", () => {
  it("accepts a plain in-app path", () => {
    expect(sanitizeReturnPath("/aviation")).toBe("/aviation");
  });

  it("accepts a path with a query string", () => {
    expect(sanitizeReturnPath("/history?days=30")).toBe("/history?days=30");
  });

  it("returns undefined for null / empty input", () => {
    expect(sanitizeReturnPath(null)).toBeUndefined();
    expect(sanitizeReturnPath("")).toBeUndefined();
  });

  it("rejects absolute URLs (scheme present)", () => {
    expect(sanitizeReturnPath("https://evil.com")).toBeUndefined();
    expect(sanitizeReturnPath("http://evil.com/aviation")).toBeUndefined();
  });

  it("rejects protocol-relative URLs (leading //)", () => {
    expect(sanitizeReturnPath("//evil.com")).toBeUndefined();
    expect(sanitizeReturnPath("//evil.com/path")).toBeUndefined();
  });

  it("rejects backslash protocol-relative bypass (/\\evil.com)", () => {
    // Browsers normalise the backslash to a forward slash, turning this into
    // //evil.com — a protocol-relative external redirect.
    expect(sanitizeReturnPath("/\\evil.com")).toBeUndefined();
    expect(sanitizeReturnPath("/\\/evil.com")).toBeUndefined();
  });

  it("rejects values that do not start with a slash", () => {
    expect(sanitizeReturnPath("evil.com")).toBeUndefined();
    expect(sanitizeReturnPath("javascript:alert(1)")).toBeUndefined();
  });
});

describe("GET /auth/signin", () => {
  beforeEach(() => {
    getSignInUrl.mockReset();
  });

  const request = (returnTo?: string) => {
    const url = new URL("https://weather.mukoko.com/auth/signin");
    if (returnTo !== undefined) url.searchParams.set("returnTo", returnTo);
    return new NextRequest(url);
  };

  it("keeps the requested local path and leaves PKCE/state creation to the SDK", async () => {
    const provider = "https://accounts.example.org/?state=synthetic";
    getSignInUrl.mockResolvedValueOnce(provider);
    const res = await GET(request("/profile?tab=places"));
    expect(getSignInUrl).toHaveBeenCalledWith({
      returnTo: "/profile?tab=places",
    });
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(provider);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("starts a fresh authorization for every visit, including retries", async () => {
    getSignInUrl
      .mockResolvedValueOnce("https://accounts.example.org/?state=first")
      .mockResolvedValueOnce("https://accounts.example.org/?state=second");
    const first = await GET(request());
    const second = await GET(request());
    expect(getSignInUrl).toHaveBeenCalledTimes(2);
    expect(first.headers.get("location")).not.toBe(
      second.headers.get("location"),
    );
    expect(first.headers.get("cache-control")).toBe("private, no-store");
    expect(second.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each([
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
  ])(
    "drops redirect target %j before creating the OAuth flow",
    async (target) => {
      getSignInUrl.mockResolvedValueOnce("https://accounts.example.org/");
      await GET(request(target));
      expect(getSignInUrl).toHaveBeenCalledWith(undefined);
    },
  );
});
