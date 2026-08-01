import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      // The app-wide fetch-on-mount idiom used by `useEntityList` (and any similar hook)
      // synchronously sets loading/error state at the top of a data-fetching effect — the
      // documented, accepted pattern here (mirrors l-corner-manage's same override), not a bug
      // the React Compiler rule is meant to catch.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);

export default eslintConfig;
