import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The MapLibre worker, copied from node_modules by scripts/copy-maplibre-worker.mjs.
    "public/maplibre/**",
  ]),
  {
    languageOptions: {
      // The Google Maps script defines `google` on window before the map pages use it.
      globals: { google: "readonly" },
    },
  },
  {
    files: ["__tests__/**", "jest.setup.js"],
    languageOptions: {
      globals: {
        jest: "readonly",
        describe: "readonly",
        it: "readonly",
        test: "readonly",
        expect: "readonly",
        beforeAll: "readonly",
        beforeEach: "readonly",
        afterAll: "readonly",
        afterEach: "readonly",
      },
    },
  },
  {
    rules: {
      // An undefined identifier is a runtime crash (`toApiError is not defined`).
      "no-undef": "error",
      "react/jsx-no-undef": "error",
      // A warning until roadmap P4: the 21 hits are legacy pages that fetch in
      // `useEffect`, and P4 rewrites each of them on TanStack Query, which removes
      // the pattern. Turn this back into an error when the last one is converted.
      "react-hooks/set-state-in-effect": "warn",
      // `import/default` (a default import of a module with only named exports)
      // is on in mobile but not here: Next forces `esModuleInterop: true` in
      // tsconfig.json, and with it on eslint-plugin-import pretends every module
      // has a default export, so the rule would never fire. TypeScript catches
      // that mistake once a file moves to .ts.
    },
  },
]);

export default eslintConfig;
