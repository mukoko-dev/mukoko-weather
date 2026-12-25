import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Mzizi's own parts, taken unchanged from the registry: they use plain
    // links (made in-app by use-in-app-links) and read the screen after mount.
    files: ["src/components/ui/mzizi-sidebar.tsx", "src/hooks/use-mobile.ts"],
    rules: {
      "@next/next/no-html-link-for-pages": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Serwist service worker build artifact
    "public/sw.js",
    "public/sw.js.map",
    // Monorepo sub-apps with their own toolchains (own tsconfig/lint)
    "station-console/**",
    "astro/**",
    "workers/mongo-bridge/**",
  ]),
]);

export default eslintConfig;
