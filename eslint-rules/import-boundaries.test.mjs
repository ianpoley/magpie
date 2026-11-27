import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import tsParser from "@typescript-eslint/parser";
import { Linter } from "eslint";

import { aliases, zones } from "./boundaries.mjs";
import importBoundaries from "./import-boundaries.mjs";

const cwd = process.cwd();
const linter = new Linter({ configType: "flat", cwd });
const config = [
  {
    files: ["**/*.{ts,tsx,mjs}"],
    languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { magpie: { rules: { "import-boundaries": importBoundaries } } },
    rules: { "magpie/import-boundaries": ["error", { aliases, zones }] },
  },
];

const broken = (file, code) =>
  linter
    .verify(code, config, join(cwd, file))
    .filter((message) => message.ruleId === "magpie/import-boundaries")
    .map((message) => message.message.split(":")[0]);

test("the skill imports node built-ins and its own files only", () => {
  assert.deepEqual(broken("packages/skill/corpus.mjs", 'import { join } from "node:path";\nimport { fold } from "./query.mjs";'), []);
  assert.deepEqual(broken("packages/skill/query.mjs", 'import * as z from "zod";'), ["The skill stands alone"]);
  assert.deepEqual(broken("packages/skill/corpus.mjs", 'const config = await import("../engine/src/config.ts");'), ["The skill stands alone"]);
});

test("the MCP server imports the skill's query library, never the engine", () => {
  assert.deepEqual(broken("packages/mcp/server.mjs", 'import { openStore } from "@magpie/skill/corpus.mjs";\nimport * as z from "zod";\nimport { McpServer } from "@modelcontextprotocol/server";'), []);
  assert.deepEqual(broken("packages/mcp/server.mjs", 'import { paths } from "@magpie/engine/src/config.ts";'), ["The MCP server reads the corpus through the skill"]);
});

test("the engine imports no other workspace, and src never imports bin", () => {
  assert.deepEqual(broken("packages/engine/src/jev/client.ts", 'import { TypeSafeClient } from "@typesafe-ai/sdk";\nimport { paths } from "../config.ts";'), []);
  assert.deepEqual(broken("packages/engine/src/store/db.ts", 'import { openStore } from "@magpie/skill/corpus.mjs";'), ["The engine depends on no other workspace"]);
  assert.deepEqual(broken("packages/engine/bin/sync.mjs", 'const web = await import("../../../apps/web/src/lib/ask.ts");'), ["The engine depends on no other workspace"]);
  assert.deepEqual(broken("packages/engine/src/sync/run.ts", 'import { runWithLock } from "../../bin/run-cli.mjs";'), ["Engine src is the library and bin is the entry points"]);
});

test("the web app loads workspace code at runtime through lib/engine.ts alone", () => {
  const runtime = 'import { openStore } from "@magpie/engine/src/store/db.ts";';
  assert.deepEqual(broken("apps/web/src/lib/snapshot.ts", runtime), ["The web app loads workspace code through lib/engine.ts"]);
  assert.deepEqual(broken("apps/web/src/app/mcp/route.ts", 'const mcp = await import("@magpie/mcp/server.mjs");'), ["The web app loads workspace code through lib/engine.ts"]);
  assert.deepEqual(broken("apps/web/src/lib/engine.ts", 'export const engineStore = () => import("@magpie/engine/src/store/db.ts");'), []);
  assert.deepEqual(broken("apps/web/src/lib/types.ts", 'import type { StageReason } from "@magpie/engine/src/pipeline.ts";\nimport { type ResourceKind } from "@magpie/engine/src/links/canonical.ts";'), []);
  assert.deepEqual(broken("apps/web/src/lib/types.ts", 'import { type ResourceKind, resourceKinds } from "@magpie/engine/src/links/canonical.ts";'), ["The web app loads workspace code through lib/engine.ts"]);
});

test("web lib imports no component or route, and a component imports only the actions from the app", () => {
  assert.deepEqual(broken("apps/web/src/lib/filter.ts", 'import { formatCount } from "@/components/format";'), ["Web lib does not depend on the interface"]);
  assert.deepEqual(broken("apps/web/src/lib/filter.ts", 'import { formatCount } from "../components/format.ts";'), ["Web lib does not depend on the interface"]);
  assert.deepEqual(broken("apps/web/src/lib/filter.ts", 'import { matches } from "./search.ts";'), []);
  assert.deepEqual(broken("apps/web/src/components/sidebar.tsx", 'import { hideTopic } from "@/app/actions";\nimport { filterPosts } from "@/lib/filter";'), []);
  assert.deepEqual(broken("apps/web/src/components/sidebar.tsx", 'import Page from "@/app/page";'), ["Components reach the app only through its server actions"]);
});

test("shipped code imports no test file, and tests are free to", () => {
  assert.deepEqual(broken("apps/web/src/lib/ask.ts", 'import { seedPost } from "../../test/fixtures/corpus.ts";'), ["Shipped code does not import tests"]);
  assert.deepEqual(broken("packages/mcp/test/server.test.mjs", 'import { seedPost } from "../../engine/test/fixtures/corpus.ts";'), []);
});
