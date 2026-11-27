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
- `dependency-cruiser` or `eslint-plugin-boundaries`. Each adds a dependency and its own config format for a handful of rules.
- A rule of our own, about 100 lines, with tests. This was chosen.

#### 0019.2 `The skill stands alone`

`packages/skill/*.mjs` imports node built-ins and its own files only. The skill runs from `~/.claude/skills/magpie` under whatever node the calling session has, with no `node_modules` it can count on (0012.3, 0018.3). Its tests are outside the zone, because they build stores with the engine's fixtures.

#### 0019.3 `The MCP server reads the corpus through the skill`

`packages/mcp/*.mjs` imports `packages/skill/corpus.mjs`, the MCP SDK, zod and node built-ins. It never imports the engine. The rules for hidden areas, removed posts and schema versions then stay in one query library (0018.3), and the web route hands the server its paths (0018.7).

#### 0019.4 `The engine depends on no other workspace`

`packages/engine/src` and `packages/engine/bin` import node built-ins, each other and the TypeSafe SDK. The engine is the bottom of the dependency order: the web app and the tests of the other workspaces import it, and it imports none of them. `bird` and Birdclaw are run as commands and are not imported.

Inside the engine, `bin` imports `src` and `src` never imports `bin`. `src` is the library. `bin` holds the entry points, which parse arguments, print and set exit codes (0011). The layer order holds this: `bin` is its last layer (0019.9).

#### 0019.5 `The web app loads workspace code through lib/engine.ts`

No file under `apps/web/src` imports a workspace package at runtime, except `src/lib/engine.ts`, which holds one `import()` loader per module. A type-only import is allowed anywhere, because it is erased before the build. A static import fails the Turbopack build, for the reason in `docs/solutions/build-errors/turbopack-static-import-of-engine-workspace-package.md`.

This zone replaces the `@typescript-eslint/no-restricted-imports` block that was in `apps/web/eslint.config.mjs`. That rule did not see `import()`, so a second loader file could have appeared without a warning.

#### 0019.6 `Web layers`

The web app has three layers, and imports go one way: `src/app` imports `src/components` and `src/lib`, `src/components` imports `src/lib`, and `src/lib` imports neither.

A component may import one file from `src/app`: `actions.ts`, the server actions it calls. A server action is a call across the network, so this import does not tie the component to a route.

`src/lib` also imports no React, UI SDK or icon package, except as a type. What is in `lib` is data and logic that plain node can run, which is how `bun run test` tests it. A hook, or anything that needs the DOM, belongs in `src/components`. On 2026-11-27 six pure modules moved from `components` to `lib` (`sync-panel.ts`, `sync-progress.ts`, `format.ts`, `home-debug-flags.ts`, `update-debug-flags.ts`, `dev-tools.ts`), and `magpie-events.ts`, a React hook, moved the other way. Before that, `lib` could not use the shared number and date formats, because they sat in `components`.

#### 0019.7 `Shipped code does not import tests`

No file under `apps/web/src`, `packages/engine/src`, `packages/engine/bin`, or at the top of `packages/skill` and `packages/mcp` imports from a `test` directory. Fixtures build scratch stores and stub outside systems. Code that ships must not depend on them.

#### 0019.9 `Engine layers`

The engine's modules have an order, and a module imports only from its own layer and the layers before it:

1. `util.ts`, `config.ts`, `terminal.ts`, `lock.ts`, `json-file.ts`, `secrets.ts`
2. `store/`, `secrets/`, `x/`
3. `links/`, `jev/`, `claude/`, `ingest.ts`
4. `evolve/`
5. `focus/`
6. `pipeline.ts`
7. `sync/`
8. `service/`
9. `setup/`
10. `release/`
11. `bin/`

The table calls this a stack. It differs from a zone in one way: a file under `packages/engine/src` or `packages/engine/bin` that is in no layer fails the lint. So a new module gets a place in the order when it is written, not when a cycle is found.

A type-only import may point either way. `claude/` and `evolve/` take the `FocusSetting` type from `focus/`, and a type import loads no code.

Before 2026-11-27 three imports pointed the wrong way, and each made a cycle between directories. `claude/answer-model.ts` and `focus/setting.ts` imported `sync/state.ts` to write a JSON file. That code is now `json-file.ts` (0003.31). `store/edits.ts` imported the undo code and `confidentPostIds` from `evolve/`. The undo entry points `listUndo` and `undoChange` now live with the undo code in `evolve/undo.ts`, and `confidentPostIds`, a query on the membership view, lives in `store/membership.ts`. No file-level cycle ever existed, so nothing failed at run time. The cost was that no directory could be read or changed without the ones above it.

### `packages/engine/tsconfig.json`, `apps/web/package.json`

#### 0019.10 `unused code fails the checks`

An unused import, variable or parameter is an error. In the engine, `noUnusedLocals` and `noUnusedParameters` are on in `tsconfig.json`, so `bun run typecheck` fails. In the web app, `eslint --max-warnings 0` makes the `no-unused-vars` warning of the Next.js config fail `bun run lint`.

Before 2026-11-27 both were warnings at most, and the root lint ran with `--quiet`, so nobody saw them. Code that is moved leaves imports behind, and a refactor is when that matters most. Three unused declarations were removed to turn the checks on.

A parameter that an interface requires but a function does not read starts with an underscore.

### `docs/check.mjs`

#### 0019.8 `the docs check`

`bun run lint:docs` reads the ADRs and the live docs: the READMEs, `CLAUDE.md`, `CONCEPTS.md`, the web app's `DESIGN.md`, and the files directly under `docs/` and `docs/architecture/`. It fails in three cases:

- A path in backticks that starts at the repo root does not exist. Names of generated build directories, such as `.next`, pass.
- An entry number is used twice, or an entry sits in a file with another ADR number.
- The index in `docs/adr/README.md` has no row for an ADR file.

Plans and solutions are records of their day, so the check does not read them.

The check exists because the docs had drifted. On 2026-11-27 two entries still described a test file that `f95ebc0` deleted. Five entries in ADR 0015 shared three numbers, because parallel sessions had each taken "the next number". The index also had an Entries column, kept by hand, that was wrong in 10 of 18 rows. That column is gone: the files already say how many entries they hold.
