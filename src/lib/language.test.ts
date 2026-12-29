import { describe, expect, it } from "vitest";
import {
  asLanguage,
  chooseLanguage,
  LANGUAGES,
  languageFromHeader,
  languageTag,
  OFFERED_LANGUAGES,
} from "./language";
import { SUPPORTED_LOCALES } from "./i18n";

describe("the languages", () => {
  it("names every supported language in itself, English first", () => {
    expect(LANGUAGES.map((l) => l.code)).toEqual([...SUPPORTED_LOCALES]);
    expect(LANGUAGES.every((l) => l.name.length > 0)).toBe(true);
  });

  it("always offers English", () => {
    expect(OFFERED_LANGUAGES[0]).toBe("en");
  });

  it("marks Chinese pages as Simplified Chinese", () => {
    expect(languageTag("zh")).toBe("zh-Hans");
    expect(languageTag("en")).toBe("en");
  });
});

describe("asLanguage", () => {
  it.each(["zh", "ZH", "zh-CN", "zh-Hans", "zh_SG", " zh "])(
    "reads %j as Chinese",
    (tag) => expect(asLanguage(tag)).toBe("zh"),
  );

  it.each([null, undefined, "", "fr", "<script>", "zhx"])("refuses %j", (tag) =>
    expect(asLanguage(tag)).toBeNull(),
  );
});

describe("languageFromHeader", () => {
  it("follows the reader's own order", () => {
    expect(languageFromHeader("zh-CN,zh;q=0.9,en;q=0.8")).toBe("zh");
    expect(languageFromHeader("en-ZW,en;q=0.9,zh;q=0.8")).toBe("en");
    expect(languageFromHeader("en;q=0.5,zh;q=0.9")).toBe("zh");
  });

  it("skips what the app does not offer, and what the reader refuses", () => {
    expect(languageFromHeader("fr-FR,fr;q=0.9,zh;q=0.5")).toBe("zh");
    expect(languageFromHeader("zh;q=0,fr")).toBeNull();
    expect(languageFromHeader("*")).toBeNull();
    expect(languageFromHeader(null)).toBeNull();
  });
});

describe("chooseLanguage", () => {
  it("is English for everyone while the flag is off", () => {
    expect(
      chooseLanguage({ enabled: false, link: "zh", saved: "zh", accept: "zh" }),
    ).toBe("en");
  });

  it("takes the link, then the saved choice, then the browser's", () => {
    const enabled = true;
    expect(
      chooseLanguage({ enabled, link: "en", saved: "zh", accept: "zh" }),
    ).toBe("en");
    expect(chooseLanguage({ enabled, saved: "en", accept: "zh" })).toBe("en");
    expect(chooseLanguage({ enabled, link: "xx", accept: "zh-CN" })).toBe("zh");
    expect(chooseLanguage({ enabled })).toBe("en");
  });
});
