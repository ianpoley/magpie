import tsParser from "@typescript-eslint/parser";
import { defineConfig, globalIgnores } from "eslint/config";

import { aliases, stacks, zones } from "./eslint-rules/boundaries.mjs";
import importBoundaries from "./eslint-rules/import-boundaries.mjs";
import noComments from "./eslint-rules/no-comments.mjs";

export default defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/.next-a/**",
    "**/.next-b/**",
    "**/out/**",
    "**/build/**",
    "**/dist/**",
    "**/next-env.d.ts",
    ".claude/**",
    "data/**",
    "markdown/**",
    "state/**",
    "logs/**",
  ]),
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
  },
  {
    files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "off", reportUnusedInlineConfigs: "off" },
    plugins: { magpie: { rules: { "no-comments": noComments, "import-boundaries": importBoundaries } } },
    rules: {
      "magpie/no-comments": "error",
      "magpie/import-boundaries": ["error", { aliases, stacks, zones }],
    },
  },
  {
    files: ["packages/engine/src/**", "packages/engine/bin/**", "packages/mcp/*.mjs", "apps/web/src/**"],
    ignores: ["packages/engine/src/config.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name=/^MAGPIE_/], MemberExpression[property.value=/^MAGPIE_/]",
          message: "Read a MAGPIE_ variable through setting() in packages/engine/src/config.ts, so each one has one reader (ADR 0019.12).",
        },
      ],
    },
  },
]);
