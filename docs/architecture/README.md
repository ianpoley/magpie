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

## Inside the web app

```
src/app         routes, the page, server actions (actions.ts), API routes
   │
   ▼
src/components  React components and the client state of the screen
   │
   ▼
src/lib         the snapshot reader, pure filter, search and answer logic, loaders for engine code
```

`src/lib` imports neither of the other two. A component imports `src/app/actions.ts` and nothing else from `src/app`. The page loads one snapshot of the store on the server, and every filter then runs in the browser over that snapshot.

## Where state lives

| State | Home | Written by | Read by |
|---|---|---|---|
| Posts, links, resources, areas, topics, scores, overrides, runs, the change log | `state/corpus.sqlite` (`packages/engine/src/store/schema.ts`) | The sync pipeline and the web app's server actions, through `store/edits.ts` | The web snapshot reader, the skill, the MCP server |
| Membership of a post in a topic, hidden and unfiled posts | SQL views in `packages/engine/src/store/membership.ts` | Nobody: the views compute it from scores and overrides at read time | Every reader of the store |
| The X export | `data/*.json`, `data/*.normalized.jsonl`, `markdown/` | The sync run | The ingest stage, the skill's keyword search |
| The run lock, the sync request, scheduler and worker status | `state/run.lock`, `state/sync-request`, `state/scheduler.json`, `state/worker.json` | The worker, the CLI and the web app's Sync now | The worker and the web sync panel |
| Secrets (X session, Jev key) | The OS keychain, or `~/.config/magpie/secrets.env` as the file fallback (`packages/engine/src/secrets/`) | Connect X, `secrets set-jev`, setup | The sync run, the Jev client |
| Per-user settings | `~/.config/magpie/`: `settings.env`, `secret-backend.json`, `x-connection.json`, `category-focus.json`, `answer-model.json` | Setup and the web settings window | The engine modules that own each file |
| Every path above | `paths()` in `packages/engine/src/config.ts` | | Everything. No other module builds one of these paths ([ADR 0001.11](../adr/0001-engine-config.md)) |
| Tuning constants (bands, limits, timeouts) | The constant groups at the top of `packages/engine/src/config.ts` | | The engine and, through `lib/engine.ts`, the web app |
| The filter, the search and the open view | The page URL (`apps/web/src/lib/filter-url.ts`) | The corpus screen | The server page and the corpus screen |
| Cards or Rows | The `magpie-layout` cookie | The layout switch | The server page, for the first paint |

## The checks

`bun run lint`, `bun run typecheck`, `bun run test` and `bun run build` are the gates. `bun run lint` runs three things:

| Check | What it holds |
|---|---|
| The web app's ESLint config | Next.js and React rules |
| `bun run lint:repo` | No code comments ([`CLAUDE.md`](../../CLAUDE.md)), and the import boundaries in `eslint-rules/boundaries.mjs` |
| `bun run lint:docs` | ADR paths exist, entry numbers are unique, and the ADR index is complete (`docs/check.mjs`) |
