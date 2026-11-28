# Magpie architecture map

This is the map to read before you change the structure of the code. It says what each part owns, which way imports go, and where each piece of state lives. The decision records in `docs/adr/` give the reasons. `docs/architecture/progress.md` and `docs/architecture/task-pool.md` record the 2026-11-27 run that drew this map.

## The four workspaces

| Workspace | Owns | Runs as |
|---|---|---|
| `packages/engine` | Sync from X, the store, link resolution, scoring with Jev, the category list, secrets, services, setup, releases | TypeScript that node runs directly, from the CLI, the worker service and the web server |
| `packages/skill` | The read-only query library (`corpus.mjs`) and its command (`query.mjs`) | Plain `.mjs` under whatever node the calling agent has |
| `packages/mcp` | The MCP server: four read tools and the served skill | A route of the web app, `/mcp` |
| `apps/web` | The corpus screen, the server actions that edit the store, Ask, the sync and update panels | Next.js, on port 3000 in dev and 3030 as a service |

Imports go one way:

```
apps/web ──(runtime, only through src/lib/engine.ts)──▶ packages/engine
apps/web ──(runtime, only through src/lib/engine.ts)──▶ packages/mcp ──▶ packages/skill
tests of skill and mcp ──▶ packages/engine/test/fixtures
```

The engine imports no other workspace. The skill imports nothing but node built-ins. `eslint-rules/boundaries.mjs` holds these rules and `bun run lint:repo` checks them ([ADR 0019](../adr/0019-architecture.md)).

## Inside the engine

A module imports from its own layer and the layers before it. A new top-level file or directory under `packages/engine/src` fails the lint until it has a layer.

| Layer | Modules | What it is |
|---|---|---|
| 1 | `util.ts`, `config.ts`, `terminal.ts`, `lock.ts`, `json-file.ts`, `env-file.ts`, `node-range.ts`, `record-text.ts` | Paths, constants, the run lock, the JSON state-file reader and writer, the env-file parser, the Node range check, the text keys of an export record |
| 2 | `store/`, `secrets/`, `x/` | The SQLite store and the owner's edits to it, the secret store, the Birdclaw and bird adapter |
| 3 | `links/`, `jev/`, `claude/`, `ingest.ts` | Link resolution, scoring with Jev, the headless Claude CLI, ingest of the export |
| 4 | `evolve/` | Growing the category list: propose, apply |
| 5 | `focus/` | The category focus setting and the re-sort |
| 6 | `pipeline.ts` | The stages of one categorize run |
| 7 | `sync/` | One whole sync, the worker, the scheduler and their state files |
| 8 | `service/` | The background services |
| 9 | `setup/` | The setup walkthrough, the skill link, the git hooks |
| 10 | `release/` | Versions and updates |
| 11 | `bin/` | The entry points. They parse arguments, print and set exit codes |

## Inside the web app

```
src/app, src/proxy.ts   routes, the page, API routes, the host guard
   │
   ▼
src/components          React components, hooks and the client state of the screen
   │
   ▼
src/app/actions.ts      the server actions that components call
   │
   ▼
src/lib                 the snapshot reader, pure filter, search, format and answer logic, loaders for engine code
```

A file imports from its own layer and the ones below it. `src/lib` holds no React, UI SDK or icon import, so `node --test` can run it. A new directory under `src` fails the lint until it has a layer. The engine modules that the web app loads at run time are the loaders in `src/lib/engine.ts`, and no other file may add one. The page loads one snapshot of the store on the server, and every filter then runs in the browser over that snapshot.

## Where state lives

| State | Home | Written by | Read by |
|---|---|---|---|
| Posts, links, resources, areas, topics, scores, overrides, runs, the change log | `state/corpus.sqlite` (`packages/engine/src/store/schema.ts`) | The sync pipeline, and the web app's server actions through `packages/engine/src/store/edits.ts` | The web snapshot reader, the skill, the MCP server |
| Membership of a post in a topic, hidden and unfiled posts | SQL views in `packages/engine/src/store/membership.ts` | Nobody: the views compute it from scores and overrides at read time | Every reader of the store |
| The X export | `data/*.json`, `data/*.normalized.jsonl`, `markdown/` | The sync run | The ingest stage, the skill's keyword search |
| The run lock, the sync request, scheduler and worker status | `state/run.lock`, `state/sync-request`, `state/scheduler.json`, `state/worker.json` | The worker, the CLI and the web app's Sync now | The worker and the web sync panel |
| Secrets (X session, Jev key) | The OS keychain, or `~/.config/magpie/secrets.env` as the file fallback (`packages/engine/src/secrets/`) | Connect X, `secrets set-jev`, setup | The sync run, the Jev client |
| Per-user settings | `~/.config/magpie/`: `settings.env`, `secret-backend.json`, `x-connection.json`, `category-focus.json`, `answer-model.json` | Setup and the web settings window | The engine modules that own each file |
| The update record and its lock | `state/update.json`, `state/update.lock`, `logs/update.log` (`packages/engine/src/release/apply.ts`) | The after-pull runner | The web update notice |
| The setup lock | `state/setup.lock` (`packages/engine/bin/setup.mjs`) | Setup, for as long as it runs | A second setup, which waits |
| Copies of the store from before a schema change | `state/backups/` (`packages/engine/src/store/db.ts`) | The store, before it migrates | The owner, to go back |
| The live web build and the commit it was built from | `apps/web/.next-active`, and `magpie-commit` inside the build directory (`packages/engine/src/service/web-build.ts`) | The service installer | `apps/web/next.config.ts`, the service status and the update check |
| The paths above | `paths()` in `packages/engine/src/config.ts` ([ADR 0001.11](../adr/0001-engine-config.md)), except the update files, which `release/apply.ts` names | | Everything |
| Tuning constants (bands, limits, timeouts) | The constant groups at the top of `packages/engine/src/config.ts`. A few timeouts with one user sit beside it: in `packages/engine/src/lock.ts`, `packages/engine/src/jev/client.ts`, `packages/engine/src/x/birdclaw.ts` and `apps/web/src/app/actions.ts` | | The engine and, through `lib/engine.ts`, the web app |
| The filter, the search and the open view | The page URL (`apps/web/src/lib/filter-url.ts`) | The corpus screen | The server page and the corpus screen |
| Cards or Rows | The `magpie-layout` cookie (`apps/web/src/components/post-layout.ts`) | The layout switch | The server page, for the first paint |
| Closed sidebar sections | localStorage `magpie:sidebar-closed:<id>`, copied to the `magpie-sidebar-closed` cookie so the server can render the first paint (`apps/web/src/components/sidebar-section.tsx`, `apps/web/src/components/sidebar-sections.ts`) | The section headings | The sidebar and the server page |
| Sidebar width | localStorage `magpie:sidebar-width` (`apps/web/src/components/sidebar-width.ts`) | The resizer | The resizer and a script in the page head |
| The dismissed update | localStorage `magpie:update-dismissed` (`apps/web/src/components/update-notice.tsx`) | The update notice | The update notice |
| The list position to restore | sessionStorage `magpie-list-top` (`apps/web/src/components/post-list.tsx`) | The post list | The post list |
| An Ask and its answer | `useAskSession` in `apps/web/src/components/use-ask-session.ts`. It holds the two runners, `createAskRunner` in `apps/web/src/lib/ask.ts` and `createChatRunner` in `apps/web/src/lib/answer.ts`, the deck's front card and the cited post | The hook's commands, called by the corpus screen | The page header, the list and the answer card |
| Reactions of the flock and the mark | The `magpie` DOM event (`apps/web/src/components/magpie-events.ts`) | The corpus screen, and `useAskSession` when an Ask or a Find starts | The flock and the logo |
| A request to show one post in the list | The `magpie-reveal-post` DOM event (`apps/web/src/components/post-card.tsx`) | The post window | The post list |

## The checks

`bun run lint`, `bun run typecheck`, `bun run test` and `bun run build` are the gates. `.github/workflows/checks.yml` runs the first three on every pull request ([ADR 0019.14](../adr/0019-architecture.md)). `bun run lint` runs the first three rows:

| Check | What it holds |
|---|---|
| The web app's ESLint config | Next.js and React rules |
| `bun run lint:repo` | No code comments ([`CLAUDE.md`](../../CLAUDE.md)), the import boundaries and layer orders in `eslint-rules/boundaries.mjs`, and no direct read of a `MAGPIE_` variable outside `packages/engine/src/config.ts` |
| `bun run lint:docs` | Paths named in the docs exist, ADR entry numbers are unique and every cited one exists, each entry's code name is in its file, and the ADR index is complete (`docs/check.mjs`) |
| `bun run typecheck` | Types, unused code in the engine, and the engine names that the web app imports as types |
| `bun run test` | Behaviour, plus three contract tests: the lint rule's own tests, the parity of the skill's search text with the engine's, and the names that `bin` takes from `src` |
