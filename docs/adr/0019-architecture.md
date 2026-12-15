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

One file lists every import boundary in the repo, as zones and stacks. `eslint-rules/import-boundaries.mjs` applies it, and `bun run lint:repo` runs it from the root `eslint.config.mjs`, together with the comment ban.

The rule checks static imports, re-exports and `import()` calls that name their module in a string. It reads each import as a path from the repo root. It resolves a relative path from the file that imports it, and it maps `@/`, `@magpie/engine/`, `@magpie/mcp/` and `@magpie/skill/` to their directories. So one pattern matches a module however a file spells the import.

A zone names the files it governs. It then gives either the only modules those files may import (`allow`) or the modules they must not import (`deny`). A file can be in more than one zone, and each zone is checked. A stack is an ordered list of layers (0019.6, 0019.9). Test files are in no zone and no stack.

Some zones and one stack let a type import through. Only the declaration forms count: `import type { X } from` and `export type { X } from`. An inline specifier, `import { type X } from`, does not count, because node's type stripping keeps that import and loads the module.

To add a boundary, add a zone or a layer to that file and an entry to this record. The file is the only place that configures a boundary. The web app's own ESLint config carries none.

Three ways to do this were compared:

- ESLint's `no-restricted-imports`. It does not see `import()`, which is how `bin` loads `src` and how the web app loads the engine. It also cannot say "only these modules".
- `dependency-cruiser` or `eslint-plugin-boundaries`. Each adds a dependency and its own config format for a handful of rules.
- A rule of our own, about 110 lines, with tests. This was chosen.

#### 0019.2 `The skill stands alone`

Every file under `packages/skill`, except its tests, imports node built-ins and the skill's own files only. The skill runs from `~/.claude/skills/magpie` under whatever node the calling session has, with no `node_modules` it can count on (0012.3, 0018.3). Its tests are outside the zone, because they build stores with the engine's fixtures.

#### 0019.3 `The MCP server reads the corpus through the skill`

Every file under `packages/mcp`, except its tests, imports `packages/skill/corpus.mjs`, the MCP SDK, zod, node built-ins and the server's own files. It never imports the engine. The rules for hidden areas, removed posts and schema versions then stay in one query library (0018.3), and the web route hands the server its paths (0018.7).

#### 0019.4 `The engine depends on no other workspace`

Every file under `packages/engine`, except its tests, imports node built-ins, the engine's own files and the TypeSafe SDK. The engine is the bottom of the dependency order: the web app and the tests of the other workspaces import it, and it imports none of them. `bird` and Birdclaw are run as commands and are not imported.

Inside the engine, `bin` imports `src` and `src` never imports `bin`. `src` is the library. `bin` holds the entry points, which parse arguments, print and set exit codes (0011). The layer order holds this: `bin` is its last layer (0019.9).

#### 0019.5 `The web app loads workspace code through lib/engine.ts`

No file under `apps/web/src` imports a workspace package at runtime, except `src/lib/engine.ts`, which holds one `import()` loader per module. In that file a workspace package may appear only inside `import()`: a second zone fails a static import there. An `import type` is allowed anywhere, because it is erased before the build. A static import fails the Turbopack build, for the reason in `docs/solutions/build-errors/turbopack-static-import-of-engine-workspace-package.md`.

This zone replaces the `@typescript-eslint/no-restricted-imports` block that was in `apps/web/eslint.config.mjs`. That rule did not see `import()`, so a second loader file could have appeared without a warning.

#### 0019.6 `Web layers`

The web app is a stack of four layers, and a file imports from its own layer and the ones before it:

1. `src/lib`
2. `src/app/actions.ts`, the server actions
3. `src/components`
4. the rest of `src/app`, and `src/proxy.ts`

The server actions sit under the components because a component calls them. A server action is a call across the network, so this import does not tie the component to a route. A file in a new directory under `src` fails the lint until the directory has a layer.

`src/lib` also imports no React, no UI SDK, no icon package and no Next.js link, navigation or image module, except as a type. What is in `lib` is data and logic that `node --test` can run, with a stub for the two Next.js server imports (0017.2). A hook, or anything that needs the DOM, belongs in `src/components`. The lint checks the imports. It does not see a use of `window` or `document`, so that part of the rule is held by review. On 2026-11-27 six pure modules moved from `components` to `lib` (`sync-panel.ts`, `sync-progress.ts`, `format.ts`, `home-debug-flags.ts`, `update-debug-flags.ts`, `dev-tools.ts`), and `magpie-events.ts`, a React hook, moved the other way. Before that, `lib` could not use the shared number and date formats, because they sat in `components`.

#### 0019.7 `Shipped code does not import tests`

No file under `apps/web/src`, and no file under `packages/engine`, `packages/skill` or `packages/mcp` outside their `test` directories, imports from a `test` directory. Fixtures build scratch stores and stub outside systems. Code that ships must not depend on them.

#### 0019.9 `Engine layers`

The engine's modules have an order, and a module imports only from its own layer and the layers before it:

1. `util.ts`, `config.ts`, `terminal.ts`, `lock.ts`, `json-file.ts`, `env-file.ts`, `node-range.ts`, `record-text.ts`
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

In this stack an `import type` may point either way. `claude/` and `evolve/` take the `FocusSetting` type from `focus/`, and that form loads no code (0019.1). The web stack has no such exception: `lib` must not know a component's types either.

Before 2026-11-27 imports in three files pointed the wrong way, and each file made a cycle between directories. `claude/answer-model.ts` and `focus/setting.ts` imported `sync/state.ts` to write a JSON file. That code is now `json-file.ts` (0003.31). `store/edits.ts` imported the undo code and `confidentPostIds` from `evolve/`. The undo entry points `listUndo` and `undoChange` moved to the undo code in `evolve/undo.ts`, which was deleted whole a day later (0007.24). `confidentPostIds`, a query on the membership view, lives in `store/confident-posts.ts` (0019.11 says why it has a file of its own). No file-level cycle ever existed, so nothing failed at run time. The cost was that no directory could be read or changed without the ones above it.

### `apps/web/src/lib/engine.ts`, `packages/engine/bin/run-cli.mjs`

#### 0019.11 `a pull reaches a running service before the restart`

The services run the code in the clone. `git pull` changes the files at once, and the services restart a minute or two later, when the update has been applied (0009.31). Until then a running process holds the modules it has already loaded and reads the new file for any module it loads for the first time. Two places load modules late: the loaders in `lib/engine.ts`, which the web server calls on first use, and the dependencies that `run-cli.mjs` builds for each run in the worker.

So a module that is loaded late must work with the previous version of every module that the process already holds. It must not need a new export from one, and it must not need a new field on something one exports. Otherwise the new copy of the late module asks the old copy of the other for a name it does not have, and the import or the call fails until the restart. The reverse holds too: a module behind a loader must keep every name that the previous build of the web app takes from it.

What a process holds:

- The web server holds, from its first page, everything behind the loaders that the page calls (`engineStore`, `engineConfig`, `engineFocus`, `engineSkillLink`, `engineSecrets`, `engineAnswerModel`, `engineSyncState`, `engineLock`): `config.ts`, `util.ts`, `json-file.ts`, `lock.ts`, `env-file.ts`, `store/db.ts`, `store/schema.ts`, `store/membership.ts`, `sync/state.ts`, `secrets/store.ts`, `secrets/formats.ts`, `secrets/backends.ts`, `focus/setting.ts`, `claude/answer-model.ts` and `setup/skill-link.ts`. The modules behind the other loaders come late: the edits, Jev, the questions, Birdclaw, the re-sort, the Claude CLI, the update and the MCP server.
- The worker holds almost the whole engine from its start. Only `jev/client.ts` and `links/http.ts` come late, with each run.

A review found one case in this run. `store/edits.ts`, which the web server loads on the first edit, took `confidentPostIds` from `store/membership.ts`, where the function had just been added. The function now has its own file, which no running process can hold. A reviewer then held the base version of each loader's modules, swapped in this branch and imported the rest: no import fails. No check in the repo enforces this rule yet, because it compares two versions of the code. A reviewer of a change to the engine must ask the question.

### `packages/engine/tsconfig.json`, `apps/web/package.json`

#### 0019.10 `unused code fails the checks`

An unused import, variable or parameter is an error. In the engine, `noUnusedLocals` and `noUnusedParameters` are on in `tsconfig.json`, so `bun run typecheck` fails. In the web app, `eslint --max-warnings 0` makes the `no-unused-vars` warning of the Next.js config fail `bun run lint`.

Before 2026-11-27 both were warnings at most, and the root lint ran with `--quiet`, so nobody saw them. Code that is moved leaves imports behind, and a refactor is when that matters most. Three unused declarations were removed to turn the checks on.

A parameter that an interface requires but a function does not read starts with an underscore.

### `eslint.config.mjs`

#### 0019.12 `MAGPIE_ variables have one reader`

`setting()` in `packages/engine/src/config.ts` is the one function that turns a short name into a `MAGPIE_` variable and reads it. Most variables are read there, through `paths()`, `xTools()` and `secretSettings()`. Two are read by a call to `setting()` elsewhere: the port in `packages/engine/src/service/index.ts` and the bun path in `packages/engine/bin/magpie.mjs`.

The lint fails on a direct read in the engine, the MCP server and the web app outside `config.ts`: `process.env.MAGPIE_…`, `env.MAGPIE_…`, `env["MAGPIE_…"]`, a destructuring of such a name, and a name built with a template or with `+`, however many parts the `+` joins. The rule is a tripwire for an honest slip, not a wall: it does not see a key held in a variable, a cast, a conditional or `.concat()`. It does not stop a new call to `setting()`, so the list in ADR 0001.11 covers the path variables only.

Two files are outside the rule, each for a reason. `packages/skill/corpus.mjs` reads `MAGPIE_STORE` and `MAGPIE_DIR` itself, because the skill imports nothing from the engine (0019.2). `apps/web/next.config.ts` reads `MAGPIE_NEXT_DIST` itself, because Next.js loads that file before any engine code. The MCP server reads none: the web route hands it its paths (0018.7).

Until 2026-11-27 `bin/magpie.mjs` read `MAGPIE_BUN` from `process.env`. It now calls `setting()`.

### `docs/check.mjs`

#### 0019.8 `the docs check`

`bun run lint:docs` reads the ADRs and the live docs: the READMEs, `CLAUDE.md`, `CONCEPTS.md`, the web app's `DESIGN.md`, and the files directly under `docs/` and `docs/architecture/`. It fails in three cases:

- A path in backticks that starts at the repo root does not exist. Names of generated build directories, such as `.next`, pass.
- An entry number is used twice, or an entry sits in a file with another ADR number.
- The index in `docs/adr/README.md` has no row for an ADR file.

Plans and solutions are records of their day, so the check does not read them.

It also fails in four more cases, added after a review of the first version:

- A doc cites an entry number, such as 0019.8, that no ADR holds.
- Two ADR files have the same number.
- An entry's heading starts with a code name, and no file named in the heading of its section contains that name. The entry then describes code that moved or is gone.
- An entry's heading starts with a dotted or called name, such as `Type.member` or `fn().x`, and no one file of its section contains every part of it. Words may follow the name. A name that ends like a file name, such as `Node.js` or `types.ts`, is not read as a dotted name.

The skills (`.claude/skills`, `packages/skill`, `packages/mcp/skills`) are read too.

The check exists because the docs had drifted. On 2026-11-27 two entries still described a test file that `f95ebc0` deleted. Eight entries in ADR 0015 shared three numbers, because parallel sessions had each taken "the next number", and five of them were renumbered. The name check then found eleven more entries: eight sat under a file that no longer held their code and were moved, two named code that had been renamed, and one described code that was deleted and was removed. A reviewer found one more entry for a deleted test, which was removed too. A second review made the name check also read a heading that is one word of any case and a section that names a directory, which found three more entries to move. The index also had an Entries column, kept by hand, that was wrong in 10 of 18 rows. That column is gone: the files already say how many entries they hold.

### `packages/engine/src/record-text.ts`

#### 0019.13 `RECORD_TEXT_KEYS`

One rule that two workspaces need does not always have one implementation. The skill must stand alone (0019.2), and a pure web module loads no engine code (0019.5). Where a rule has a second copy, a test binds the copies, and this entry lists them. The copies that no test binds are listed last, with the reason.

- **The keys that hold the text of a record of the export.** `RECORD_TEXT_KEYS` here is the one list in the engine. Ingest, category discovery and `readPostContent` read the same four keys. `readPostContent` gives a post's text to scoring in a sync, to Ask, to Answer and to topic proposals. Until 2026-11-28 it read three keys and left out `tweet`, as did the skill's search, which the MCP server also uses. The owner then chose one list. The change adds no step that scores an old post again. The skill has its own copy of the four, and `packages/skill/test/content-parity.test.mjs` binds it to scoring (ADR 0012.11). The web app's snapshot reader takes the same list through the `engineRecordText` loader, so a post card and the web search read the same text as Jev. Until 2026-11-28 the web app read only `text`, and the owner chose one rule.
- **The text of a link that a keyword search reads.** The skill and the web app read every resolved link of a post: its description, and its title unless the title is only the host. The skill does so in `sharedText` in `packages/skill/corpus.mjs`. The web app does so in `apps/web/src/lib/read-snapshot.ts`, which puts the result in `linkText` on the post, apart from the linked pages that a card shows. `apps/web/test/search-parity.test.ts` binds the two, on the same posts that bind the skill to scoring. Until 2026-12-14 the web app searched only the pages that a card can show, so it missed the description of a link with no title and of a second link with the same title, and it found a title that was only the host.
- **The tracking parameters to strip from a link.** `TRACKING_PARAM` in `packages/engine/src/links/tracking.ts` is the one list. The engine strips them for a resource. The web app's snapshot loader takes the same pattern through the `engineTracking` loader and hands it to `withoutTracking` in `apps/web/src/lib/post-links.ts`, which stays pure. Until 2026-11-28 the web app had a shorter list of its own, and the owner then chose one list. A link that now loses a parameter is also written again by the URL parser, so a space in its query shows as `+`. A test in `apps/web/test/post-links.test.ts` names each parameter that the pattern strips.
- **The formats of a cookie and of an API key.** These had a copy in the web app. They now have one home, `packages/engine/src/secrets/formats.ts` (ADR 0008.22).
- **The default number of results and the length at which post text is cut.** `DEFAULT_LIMIT` and `CLIP_AT` in `packages/skill/corpus.mjs` are the one source for the skill's command and for the MCP server, which each had the two numbers.
- **Not bound by a test: the test for a live worker.** The engine says that a worker is alive when the age of its heartbeat is at most the limit (`packages/engine/src/service/index.ts`). The web app says so when the age is under the limit (`apps/web/src/lib/sync-state.ts`). The two differ at one exact millisecond. The web copy is in a pure module with unit tests of its own. One home means a choice of one of the two operators, which changes that one millisecond.

### `.github/workflows/checks.yml`

#### 0019.14 The checks run on every pull request

A workflow runs `bun run lint`, `bun run typecheck`, `bun run test` and `bun run build` on each pull request. Before it, each rule in this record held only when someone ran the checks by hand. The owner approved it in the ledger of the 2026-11-27 run.

It runs on macOS, because the tests only ever ran there. Some tests stub a shell tool, and the service code has a launchd half and a systemd half. It reads the Node version from `.node-version` and the Bun version from `packageManager` in `package.json`, so neither is written twice. It has read access only, takes no secret and does not keep the checkout's token, so a pull request from a fork is safe to run. It stops after 20 minutes.

The build is there for the rule that the web app loads engine code only at run time (0019.5): a static import that the lint misses breaks the bundle, and no other check sees it. Until 2026-12-14 the workflow left the build out, because it takes about a minute. The workflow does not change how a pull request merges: no branch rule requires the check.
