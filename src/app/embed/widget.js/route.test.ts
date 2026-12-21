import { describe, expect, it } from "vitest";
import { DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT } from "./route";

describe("the /embed/widget.js route", () => {
  it("answers every method with a 404 problem document that names the documented embeds", async () => {
    for (const handler of [GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS]) {
      const res = handler();
      expect(res.status).toBe(404);
      expect(res.headers.get("Content-Type")).toBe("application/problem+json");
      const body = await res.json();
      expect(body.status).toBe(404);
      expect(body.title).toBe("Not Found");
      expect(body.detail).toContain("/embed/widget.js");
      expect(body.detail).toContain("https://weather.mukoko.com/embed/widget?");
      expect(body.detail).toContain("https://weather.mukoko.com/embed");
      expect(body.detail).toContain(
        "https://weather.mukoko.com/api/embed/current",
      );
    }
  });

  it("caches a read for five minutes and never a write", () => {
    for (const handler of [GET, HEAD])
      expect(handler().headers.get("Cache-Control")).toBe(
        "public, max-age=300",
      );
    for (const handler of [POST, PUT, PATCH, DELETE, OPTIONS])
      expect(handler().headers.get("Cache-Control")).toBe("no-store");
  });
});
