/**
 * The photo in the two bars: what they show before the account answers (the
 * server's HTML), and that both share one request. The effect itself is run in
 * a real browser by the PR's runtime check.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  user: null as null | Record<string, string | null>,
}));
vi.mock("@workos-inc/authkit-nextjs/components", () => ({
  useAuth: () => ({ user: auth.user }),
}));

import { accountPicture, useProfilePicture } from "./use-profile-picture";

const PHOTO = "https://profile-images.mukoko.com/person/p1/avatar-1.jpg";
const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });
const Show = () => createElement("i", null, useProfilePicture() ?? "none");
const shown = () =>
  renderToStaticMarkup(createElement(Show)).replace(/<.?i>/g, "");

let ask: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  auth.user = null;
  ask = vi.spyOn(globalThis, "fetch");
});
afterEach(() => vi.restoreAllMocks());

describe("before the account answers", () => {
  it("shows the session's picture, and only one that may be shown", () => {
    expect(shown()).toBe("none");
    auth.user = { id: "u", profilePictureUrl: PHOTO };
    expect(shown()).toBe(PHOTO);
    auth.user = { id: "u", profilePictureUrl: "javascript:alert(1)" };
    expect(shown()).toBe("none");
    expect(ask).not.toHaveBeenCalled();
  });
});

describe("accountPicture", () => {
  it("asks once for both bars", async () => {
    ask.mockResolvedValue(answer({ picture: PHOTO }));
    const both = await Promise.all([accountPicture("a"), accountPicture("a")]);
    expect(both).toEqual([PHOTO, PHOTO]);
    expect(await accountPicture("a")).toBe(PHOTO);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask.mock.calls[0][0]).toBe("/api/profile/picture");
  });

  it("asks again for another person, and after a failure", async () => {
    ask.mockResolvedValueOnce(answer({}, 503));
    await expect(accountPicture("b")).rejects.toThrow("503");
    ask.mockResolvedValueOnce(answer({ picture: null }));
    expect(await accountPicture("b")).toBeNull();
    ask.mockResolvedValueOnce(answer({ picture: 7 }));
    expect(await accountPicture("c")).toBeNull();
    expect(ask).toHaveBeenCalledTimes(3);
  });
});
