export const aliases = {
  "@/": "apps/web/src/",
  "@magpie/engine/": "packages/engine/",
  "@magpie/mcp/": "packages/mcp/",
  "@magpie/skill/": "packages/skill/",
};

export const zones = [
  {
    name: "The skill stands alone",
    files: ["^packages/skill/[^/]+\\.mjs$"],
    allow: ["^node:", "^packages/skill/[^/]+\\.mjs$"],
    message: "It runs under whatever node the calling session has, so it imports node built-ins and its own files only (ADR 0019.2).",
  },
  {
    name: "The MCP server reads the corpus through the skill",
    files: ["^packages/mcp/[^/]+\\.mjs$"],
    allow: ["^node:", "^packages/mcp/[^/]+\\.mjs$", "^packages/skill/corpus\\.mjs$", "^@modelcontextprotocol/server(/|$)", "^zod$"],
    message: "It imports the skill's query library, the MCP SDK, zod and node built-ins only (ADR 0019.3).",
  },
  {
    name: "The engine depends on no other workspace",
    files: ["^packages/engine/(src|bin)/"],
    allow: ["^node:", "^packages/engine/(src|bin)/", "^@typesafe-ai/sdk$"],
    message: "It imports node built-ins, its own src and bin, and the TypeSafe SDK only (ADR 0019.4).",
  },
  {
    name: "The web app loads workspace code through lib/engine.ts",
    files: ["^apps/web/src/"],
    except: ["^apps/web/src/lib/engine\\.ts$"],
    deny: ["^packages/"],
    allowTypeImports: true,
    message: "A static import of a workspace package breaks the Turbopack build. Add a loader to src/lib/engine.ts, or import the type only (ADR 0019.5).",
  },
  {
    name: "Web lib does not depend on the interface",
    files: ["^apps/web/src/lib/"],
    deny: ["^apps/web/src/(components|app)/"],
    message: "lib holds data and logic that components and routes build on. Move the code down into lib, or the import up (ADR 0019.6).",
  },
  {
    name: "Web lib holds no interface code",
    files: ["^apps/web/src/lib/"],
    deny: ["^react(-dom)?(/|$)", "^@ui-sdk/", "^lucide-react$"],
    allowTypeImports: true,
    message: "lib is data and logic that plain node can run and test. A hook or a component belongs in src/components (ADR 0019.6).",
  },
  {
    name: "Components reach the app only through its server actions",
    files: ["^apps/web/src/components/"],
    deny: ["^apps/web/src/app/(?!actions(\\.ts)?$)"],
    message: "A component imports from src/app/actions.ts and nothing else under src/app (ADR 0019.6).",
  },
  {
    name: "Shipped code does not import tests",
    files: ["^apps/web/src/", "^packages/engine/(src|bin)/", "^packages/(skill|mcp)/[^/]+$"],
    deny: ["(^|/)test/"],
    message: "Test fixtures are for tests (ADR 0019.7).",
  },
];

export const stacks = [
  {
    name: "Engine layers",
    within: ["^packages/engine/(src|bin)/"],
    order: [
      ["^packages/engine/src/(util|config|terminal|lock|json-file|secrets)\\.ts$"],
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
