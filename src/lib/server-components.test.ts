import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A component drawn on the server cannot call a React hook: the build and the
 * unit tests pass, and the page then fails for the reader. Follow the imports
 * from every page, layout and loading file up to the first "use client", and
 * check that nothing on the server side calls one of our language hooks.
 */
const SRC = resolve(__dirname, "..");
const ENTRY =
  /\/(page|layout|loading|not-found|template|default|route|opengraph-image)\.tsx?$/;
const IMPORT =
  /(?:^|\n)\s*(?:import|export)\s+(?!type\b)[\s\S]*?\sfrom\s*["']([^"']+)["']/g;
const HOOK = /\b(useTranslate|useLanguage)\s*\(/;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function resolveImport(from: string, name: string): string | null {
  const base = name.startsWith("@/")
    ? join(SRC, name.slice(2))
    : name.startsWith(".")
      ? resolve(dirname(from), name)
      : null;
  if (!base) return null;
  const file = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
    .map((end) => base + end)
    .find((path) => existsSync(path) && statSync(path).isFile());
  return file && /\.tsx?$/.test(file) ? file : null;
}

function isClient(source: string): boolean {
  return source
    .split("\n")
    .some((line) => line === '"use client";' || line === "'use client';");
}

function serverFiles(): Map<string, string> {
  const files = new Map<string, string>();
  const queue = walk(join(SRC, "app")).filter((path) => ENTRY.test(path));
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    const source = readFileSync(file, "utf8");
    if (isClient(source)) continue;
    files.set(file, source);
    for (const [, name] of source.matchAll(IMPORT)) {
      const next = resolveImport(file, name);
      if (next) queue.push(next);
    }
  }
  return files;
}

describe("components drawn on the server", () => {
  const files = serverFiles();

  it("follows the pages into their components", () => {
    const names = [...files.keys()].map((file) => relative(SRC, file));
    expect(names).toContain("app/[location]/agriculture/loading.tsx");
    expect(names).toContain("components/layout/PageShell.tsx");
  });

  it("never call a language hook", () => {
    const broken = [...files]
      .filter(([, source]) => HOOK.test(source))
      .map(([file]) => relative(SRC, file));
    expect(broken).toEqual([]);
  });
});
