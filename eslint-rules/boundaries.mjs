export const aliases = {
  "@/": "apps/web/src/",
  "@magpie/engine/": "packages/engine/",
  "@magpie/mcp/": "packages/mcp/",
  "@magpie/skill/": "packages/skill/",
};

export const zones = [
  {
    name: "The skill stands alone",
    files: ["^packages/skill/(?!test/)"],
    allow: ["^node:", "^packages/skill/(?!test/)"],
    message: "It runs under whatever node the calling session has, so it imports node built-ins and its own files only (ADR 0019.2).",
  },
  {
    name: "The MCP server reads the corpus through the skill",
    files: ["^packages/mcp/(?!test/)"],
    allow: ["^node:", "^packages/mcp/(?!test/)", "^packages/skill/corpus\\.mjs$", "^@modelcontextprotocol/server(/|$)", "^zod$"],
    message: "It imports the skill's query library, the MCP SDK, zod and node built-ins only (ADR 0019.3).",
  },
  {
    name: "The engine depends on no other workspace",
    files: ["^packages/engine/(?!test/)"],
    allow: ["^node:", "^packages/engine/(?!test/|node_modules/)", "^@typesafe-ai/sdk$"],
    message: "It imports node built-ins, its own files and the TypeSafe SDK only (ADR 0019.4).",
  },
  {
    name: "The web app loads workspace code through lib/engine.ts",
    files: ["^apps/web/src/"],
    except: ["^apps/web/src/lib/engine\\.ts$"],
    deny: ["^packages/", "^@magpie/"],
    allowTypeImports: true,
    message: "A static import of a workspace package breaks the Turbopack build. Add a loader to src/lib/engine.ts, or import the type only (ADR 0019.5).",
  },
  {
    name: "lib/engine.ts loads workspace code with import() only",
    files: ["^apps/web/src/lib/engine\\.ts$"],
    deny: ["^packages/", "^@magpie/"],
    allowTypeImports: true,
    allowDynamicImports: true,
    message: "A static import here is bundled and breaks the Turbopack build. Write a loader: () => import(...) (ADR 0019.5).",
  },
  {
    name: "Web lib holds no interface code",
    files: ["^apps/web/src/lib/"],
    deny: ["^react(-dom)?(/|$)", "^@ui-sdk/", "^lucide-react(/|$)", "^next/(link|navigation|image)(/|$)"],
    allowTypeImports: true,
    message: "lib is data and logic that plain node can run and test. A hook or a component belongs in src/components (ADR 0019.6).",
  },
  {
    name: "Shipped code does not import tests",
    files: ["^apps/web/src/", "^packages/(engine|skill|mcp)/(?!test/)"],
    deny: ["(^|/)test/"],
    message: "Test fixtures are for tests (ADR 0019.7).",
  },
];

export const stacks = [
  {
    name: "Web layers",
    within: ["^apps/web/src/"],
    order: [
      ["^apps/web/src/lib/"],
      ["^apps/web/src/app/actions(\\.ts)?$"],
      ["^apps/web/src/components/"],
      ["^apps/web/src/app/", "^apps/web/src/proxy(\\.ts)?$"],
    ],
    message: "lib, then the server actions, then components, then the routes. A file imports from its own layer and the layers before it (ADR 0019.6).",
  },
  {
    name: "Engine layers",
    within: ["^packages/engine/(src|bin)/"],
    allowTypeImports: true,
    order: [
      ["^packages/engine/src/(util|config|terminal|lock|json-file|env-file|node-range|record-text)\\.ts$"],
      ["^packages/engine/src/(store|secrets|x)/"],
      ["^packages/engine/src/(links|jev|claude)/", "^packages/engine/src/ingest\\.ts$"],
      ["^packages/engine/src/evolve/"],
      ["^packages/engine/src/focus/"],
      ["^packages/engine/src/pipeline\\.ts$"],
      ["^packages/engine/src/sync/"],
      ["^packages/engine/src/service/"],
      ["^packages/engine/src/setup/"],
      ["^packages/engine/src/release/"],
      ["^packages/engine/bin/"],
    ],
    message: "A module imports from its own layer and the layers before it. A type-only import may point either way (ADR 0019.9).",
  },
];
