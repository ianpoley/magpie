# ADR 0019: Module boundaries and the checks that hold them

- Status: accepted
- Date: 2026-11-27

## Context

Magpie has four workspaces: the engine, the skill, the MCP server and the web app. Each has rules about what it may import. Until this record the rules lived in prose (0012.3, 0018.3, the web README) and in one lint rule in the web app. Nothing checked the others, so a rule held only while every author remembered it.

This record names each boundary and the check that holds it. A boundary with no check is not listed here.

When the code changes, update or remove the entry here in the same commit.

## Decisions

### `eslint-rules/boundaries.mjs`

#### 0019.1 `zones`

One table lists every import boundary in the repo. `eslint-rules/import-boundaries.mjs` applies it, and `bun run lint:repo` runs it from the root `eslint.config.mjs`, together with the comment ban.

The rule checks static imports, re-exports and `import()` calls that name their module in a string. It reads each import as a path from the repo root. It resolves a relative path from the file that imports it, and it maps `@/`, `@magpie/engine/`, `@magpie/mcp/` and `@magpie/skill/` to their directories. So one pattern matches a module however a file spells the import.

A zone names the files it governs. It then gives either the only modules those files may import (`allow`) or the modules they must not import (`deny`). A file can be in more than one zone, and each zone is checked. Test files are in no zone.

To add a boundary, add a zone to the table and an entry to this record. The table is the only place that configures a boundary. The web app's own ESLint config carries none.

Three ways to do this were compared:

- ESLint's `no-restricted-imports`. It does not see `import()`, which is how `bin` loads `src` and how the web app loads the engine. It also cannot say "only these modules".
- `dependency-cruiser` or `eslint-plugin-boundaries`. Each adds a dependency and its own config format for eight rules.
- A rule of our own, about 70 lines, with tests. This was chosen.

#### 0019.2 `The skill stands alone`

`packages/skill/*.mjs` imports node built-ins and its own files only. The skill runs from `~/.claude/skills/magpie` under whatever node the calling session has, with no `node_modules` it can count on (0012.3, 0018.3). Its tests are outside the zone, because they build stores with the engine's fixtures.

#### 0019.3 `The MCP server reads the corpus through the skill`

`packages/mcp/*.mjs` imports `packages/skill/corpus.mjs`, the MCP SDK, zod and node built-ins. It never imports the engine. The rules for hidden areas, removed posts and schema versions then stay in one query library (0018.3), and the web route hands the server its paths (0018.7).

#### 0019.4 `The engine depends on no other workspace`

`packages/engine/src` and `packages/engine/bin` import node built-ins, each other and the TypeSafe SDK. The engine is the bottom of the dependency order: the web app and the tests of the other workspaces import it, and it imports none of them. `bird` and Birdclaw are run as commands and are not imported.

Inside the engine, `bin` imports `src` and `src` never imports `bin`. `src` is the library. `bin` holds the entry points, which parse arguments, print and set exit codes (0011).

#### 0019.5 `The web app loads workspace code through lib/engine.ts`

No file under `apps/web/src` imports a workspace package at runtime, except `src/lib/engine.ts`, which holds one `import()` loader per module. A type-only import is allowed anywhere, because it is erased before the build. A static import fails the Turbopack build, for the reason in `docs/solutions/build-errors/turbopack-static-import-of-engine-workspace-package.md`.

This zone replaces the `@typescript-eslint/no-restricted-imports` block that was in `apps/web/eslint.config.mjs`. That rule did not see `import()`, so a second loader file could have appeared without a warning.

#### 0019.6 `Web layers`

The web app has three layers, and imports go one way: `src/app` imports `src/components` and `src/lib`, `src/components` imports `src/lib`, and `src/lib` imports neither.

A component may import one file from `src/app`: `actions.ts`, the server actions it calls. A server action is a call across the network, so this import does not tie the component to a route.

#### 0019.7 `Shipped code does not import tests`

No file under `apps/web/src`, `packages/engine/src`, `packages/engine/bin`, or at the top of `packages/skill` and `packages/mcp` imports from a `test` directory. Fixtures build scratch stores and stub outside systems. Code that ships must not depend on them.

### `docs/check.mjs`

#### 0019.8 `the docs check`

`bun run lint:docs` reads the ADRs and the live docs: the READMEs, `CLAUDE.md`, `CONCEPTS.md`, the web app's `DESIGN.md`, and the files directly under `docs/` and `docs/architecture/`. It fails in three cases:

- A path in backticks that starts at the repo root does not exist. Names of generated build directories, such as `.next`, pass.
- An entry number is used twice, or an entry sits in a file with another ADR number.
- The index in `docs/adr/README.md` has no row for an ADR file.

Plans and solutions are records of their day, so the check does not read them.

The check exists because the docs had drifted. On 2026-11-27 two entries still described a test file that `f95ebc0` deleted. Five entries in ADR 0015 shared three numbers, because parallel sessions had each taken "the next number". The index also had an Entries column, kept by hand, that was wrong in 10 of 18 rows. That column is gone: the files already say how many entries they hold.
