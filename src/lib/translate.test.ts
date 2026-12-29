import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createTranslator, english, inContext } from "./translate";

const tr = createTranslator({
  "Feels like": "体感温度",
  Tonight: "今晚",
  Mon: "周一",
  Rain: "雨",
  "Go indoors.": "请进入室内。",
  "Rain is likely.": "可能下雨。",
  "Rain in about {#n} hours": "约{n}小时后有雨",
  "{day}, between {from} and {to}": "{day}{from}至{to}",
  "{day} {#n}: {sky}": "{day}{n}日：{sky}",
  "Weather in {*place}": "{place}的天气",
  "Weather in {*place} is unavailable": "暂无{place}的天气",
});

describe("english", () => {
  it("returns exactly what it is given", () => {
    const node = { some: "element" };
    expect(english("Feels like")).toBe("Feels like");
    expect(english(node)).toBe(node);
  });
});

describe("the translator's own code", () => {
  it("has no lookbehind, which stops the whole page on an older iPhone", () => {
    const source = readFileSync(join(__dirname, "translate.ts"), "utf8");
    expect(source).not.toMatch(/\(\?<[=!]/);
  });
});

describe("createTranslator", () => {
  it("translates a phrase the catalog holds", () => {
    expect(tr("Feels like")).toBe("体感温度");
  });

  it("leaves a phrase it does not hold in English", () => {
    expect(tr("Dew point")).toBe("Dew point");
    expect(tr("toString")).toBe("toString");
  });

  it("finds a phrase written with a heading's capitals", () => {
    expect(tr("Feels Like")).toBe("体感温度");
  });

  it("returns anything but a string as it is", () => {
    const node = { some: "element" };
    expect(tr(node)).toBe(node);
    expect(tr(12)).toBe(12);
    expect(tr(null)).toBeNull();
    expect(tr(undefined)).toBeUndefined();
  });

  it("keeps the spaces around a phrase, which join it to what is beside it", () => {
    expect(tr(" Rain ")).toBe(" 雨 ");
    expect(tr(" ")).toBe(" ");
  });

  it("fills a sentence's blanks, and translates what it knows in them", () => {
    expect(tr("Rain in about 3 hours")).toBe("约 3 小时后有雨");
    expect(tr("Tonight, between 22:00 and 06:00")).toBe("今晚 22:00 至 06:00");
    expect(tr("Weather in Harare")).toBe("Harare 的天气");
  });

  it("leaves a sentence alone when a word in it is unknown, unless a name goes there", () => {
    expect(tr("Tonight, between dusk and dawn")).toBe(
      "Tonight, between dusk and dawn",
    );
    expect(tr("Tue 9: Rain")).toBe("Tue 9: Rain");
    expect(tr("Weather in Phuket Island")).toBe("Phuket Island 的天气");
  });

  it("takes only a number for a number blank", () => {
    expect(tr("Rain in about a few hours")).toBe("Rain in about a few hours");
    expect(tr("Mon 9: Rain")).toBe("周一 9 日：雨");
  });

  it("prefers the entry that says the most", () => {
    expect(tr("Weather in Harare is unavailable")).toBe("暂无 Harare 的天气");
  });

  it("never reads a value as a replacement pattern", () => {
    expect(tr("Weather in $& $1")).toBe("$& $1 的天气");
  });

  it("translates two sentences only when it knows both", () => {
    expect(tr("Rain is likely. Go indoors.")).toBe("可能下雨。请进入室内。");
    expect(tr("Rain is likely. Wear a hat.")).toBe(
      "Rain is likely. Wear a hat.",
    );
  });

  it("translates facts joined by a dot only when it knows them all", () => {
    expect(tr("Tonight · Rain")).toBe("今晚 · 雨");
    expect(tr("Tonight · Hail")).toBe("Tonight · Hail");
  });

  it("puts a space between Chinese and the letters or numbers beside it", () => {
    expect(tr("Rain in about 3 hours")).toBe("约 3 小时后有雨");
    expect(tr("Weather in Harare")).toBe("Harare 的天气");
  });

  it("is safe to apply twice", () => {
    expect(tr(tr("Feels like"))).toBe("体感温度");
  });

  it("keeps a name's entry from swallowing the sentence beside it", () => {
    const both = createTranslator({
      "Dry in {*place}": "{place}干燥",
      "Dry in {*place}.": "{place}干燥。",
      "Go indoors.": "请进入室内。",
    });
    expect(both("Dry in Mt. Darwin")).toBe("Mt. Darwin 干燥");
    expect(both("Dry in Harare. Go indoors.")).toBe(
      "Harare 干燥。请进入室内。",
    );
  });

  it("never takes a whole sentence for a name", () => {
    const zones = createTranslator({ "{*name} time": "{name}时间" });
    expect(zones("Harare time")).toBe("Harare 时间");
    const text = "Good, mainly PM2.5. Better than yesterday at this time";
    expect(zones(text)).toBe(text);
  });

  it("translates a list item by item", () => {
    const crops = createTranslator({
      "; ": "；",
      Maize: "玉米",
      Beans: "豆类",
      growing: "生长期",
      "{crop}: {phase} from {date}": "{crop}：{date}起{phase}",
      "{#d} Apr": "4月{d}日",
    });
    expect(crops("Maize: growing from 1 Apr; Beans: growing from 2 Apr")).toBe(
      "玉米：4 月 1 日起生长期；豆类：4 月 2 日起生长期",
    );
  });

  it("takes words that are already translated", () => {
    expect(tr("今晚, between 22:00 and 06:00")).toBe("今晚 22:00 至 06:00");
  });
});

describe("inContext", () => {
  const sun = createTranslator({ Sun: "周日", "Sun [sky]": "日照" });

  it("tells apart two meanings of one English word", () => {
    expect(sun("Sun")).toBe("周日");
    expect(inContext(sun, "Sun", "sky")).toBe("日照");
  });

  it("shows the word itself in English, or when only one meaning is known", () => {
    expect(inContext(english, "Sun", "sky")).toBe("Sun");
    expect(inContext(tr, "Rain", "sky")).toBe("雨");
  });
});
