/**
 * Footer: source-level checks (Vitest runs in Node without a DOM renderer).
 * Covers the credits its forecasts owe, and the mobile touch targets: the
 * credit links are small inline controls and carry the .dik-dik class.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const source = readFileSync(resolve(__dirname, "Footer.tsx"), "utf-8");
const shared = readFileSync(
  resolve(__dirname, "../ui/mzizi-footer.tsx"),
  "utf-8",
);

function linkBlock(marker: string): string {
  const idx = source.indexOf(marker);
  expect(idx).toBeGreaterThan(-1);
  return source.slice(idx, idx + 260);
}

describe("Footer touch targets", () => {
  it("credit links carry .dik-dik", () => {
    expect(source).toMatch(/const CREDIT_LINK =\s*"dik-dik /);
  });

  it("the footer's own links are 45px tall to a finger", () => {
    expect(shared).toMatch(/FOOTER_LINK = cn\(\s*"[^"]*min-h-\[45px\]/);
  });

  it("credits every forecast model provider (issue #246, CC BY 4.0)", () => {
    expect(source).toContain("Weather data: ECMWF, NOAA, DWD, ECCC");
    // Every member of the model blend is credited (CC BY 4.0, Open-Meteo).
    for (const provider of ["Météo-France", "UK Met Office", "CMA", "JMA"]) {
      expect(source).toContain(provider);
    }
    expect(source).toContain("Open-Meteo.com");
    expect(source).toContain(
      'href="https://creativecommons.org/licenses/by/4.0/"',
    );
    expect(source).toContain("insights enrichment by");
  });

  it("credits MET Norway, the failover forecast: source, licence link, and that changes were made", () => {
    // api.met.no/doc/TermsOfService: credit the source, link the CC BY 4.0
    // licence and indicate that changes were made.
    expect(source).toContain("when Open-Meteo is unavailable");
    expect(source).toContain("MET Norway");
    expect(source).toContain("converted to our format");
    const credit = source.slice(source.indexOf("MET Norway") - 200);
    expect(credit.slice(0, 900)).toContain(
      'href="https://creativecommons.org/licenses/by/4.0/"',
    );
    expect(linkBlock('href="https://www.met.no/en"')).toContain("CREDIT_LINK");
  });

  it("Tomorrow.io and Open-Meteo are linked as credits", () => {
    expect(linkBlock('href="https://www.tomorrow.io"')).toContain(
      "CREDIT_LINK",
    );
    expect(linkBlock('href="https://open-meteo.com"')).toContain("CREDIT_LINK");
  });

  it("keeps the footer contentinfo landmark", () => {
    // A <footer> outside any section is one by itself.
    expect(source).toContain("<MziziFooter");
    expect(shared).toContain("<footer");
  });

  it("marks Weather in the row of apps and names the company once, in Mzizi", () => {
    expect(source).toContain('currentApp="weather"');
    expect(source).not.toMatch(
      /Nyuchi Africa|twitter\.com|nyuchi\/mukoko-weather/,
    );
  });
});
