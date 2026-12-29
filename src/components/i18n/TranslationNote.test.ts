import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TranslationNote } from "./LanguageLinks";

const reader = vi.hoisted(() => ({ language: "en" }));
vi.mock("./LanguageProvider", () => ({
  useLanguage: () => reader.language,
  useTranslate: () => (value: unknown) => value,
}));

describe("TranslationNote", () => {
  beforeEach(() => {
    reader.language = "en";
  });

  it("says nothing to a reader of English", () => {
    expect(renderToStaticMarkup(createElement(TranslationNote))).toBe("");
  });

  it("tells every other reader that a machine wrote the words", () => {
    reader.language = "zh";
    expect(renderToStaticMarkup(createElement(TranslationNote))).toContain(
      "Translated by machine",
    );
  });
});
