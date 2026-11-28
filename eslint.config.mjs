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
    files: ["packages/engine/src/**", "packages/engine/bin/**", "packages/mcp/**", "apps/web/src/**"],
    ignores: ["packages/engine/src/config.ts", "packages/mcp/test/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: [
            "MemberExpression[property.name=/^MAGPIE_/]",
            "MemberExpression[property.value=/^MAGPIE_/]",
            "ObjectPattern > Property[key.name=/^MAGPIE_/]",
            "ObjectPattern > Property[key.value=/^MAGPIE_/]",
            "MemberExpression[computed=true] > TemplateLiteral.property[quasis.0.value.raw=/^MAGPIE_/]",
            "MemberExpression[computed=true] > BinaryExpression.property[operator='+'] > :matches(Literal[value=/^MAGPIE_/], TemplateLiteral[quasis.0.value.raw=/^MAGPIE_/])",
            "MemberExpression[computed=true] > BinaryExpression.property BinaryExpression[operator='+'] > :matches(Literal[value=/^MAGPIE_/], TemplateLiteral[quasis.0.value.raw=/^MAGPIE_/])",
          ].join(", "),
          message: "No direct read of a MAGPIE_ variable here. The engine and the web app call setting() or paths() from packages/engine/src/config.ts, and the MCP server is handed its paths by the web route (ADR 0019.12).",
        },
      ],
    },
  },
]);
