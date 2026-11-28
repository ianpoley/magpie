# Entropy run: progress

Started 2026-11-27 on branch `interesting-hill-b7fb473a`, from `main` at `e38abbf`.
Ledger for the owner: https://claude.ai/artifact/CZQYWs1zrxPqycdU92eShf (rows in its `items` collection, the owner's ticks in `picks`).

The goal is a codebase where each rule, definition and responsibility has one home, modules hide their complexity behind small interfaces, and a check holds every standard. No round changes what the app does.

## Rules of the run

- Commit prefixes are `refactor:`, `chore:`, `docs:` or `test:` only. `feat:` and `fix:` publish a release.
- Each commit passes `bun run lint`, `bun run typecheck` and `bun run test` by itself. A batch that touches `apps/web/src/lib/engine.ts`, engine module paths, `packages/mcp` or `packages/skill` also passes `bun run build`.
- This worktree shares the real store, config and keychain of the main checkout. Never run sync, categorize, setup, service or secrets commands here. Anything that writes uses a scratch `MAGPIE_ROOT`, `MAGPIE_CONFIG_DIR` and `MAGPIE_SECRET_BACKEND=file`.
- Frozen contracts: the SQL in `BASELINE` and `MEMBERSHIP_VIEWS`, env var names, CLI exit codes (ADR 0011), config and state file names and shapes, MCP tool names and result shapes, and the skill's golden output.
- An ADR entry changes in the same commit as its code. After a move or rename, search `docs/`, the READMEs, `DESIGN.md` and `.claude/skills` for the old path.
- A product decision, a large architecture change or a breaking migration goes to the ledger as a decision. The run does not make it.
- A module that a running service loads late must not need a new export from a module the service already holds (ADR 0019.11). Put the new export in a new file.
- Every time in the ledger comes from `date -u`, and every count from a command.

## Baseline (2026-11-27)

| Measure | Value |
|---|---|
| Tests | 584 pass |
| Typecheck, lint | pass |
| Architecture rules a check enforces | 2 (no comments; web runtime engine imports) |
| Tracked files | 314 |

## Rounds

Each round is reviewed by a fresh agent that is given the commits and the constraints, not the author's conclusion. A round counts as done after its review finds no blocker and the fixes for what it did find are committed. Seven reviews covered the sixteen rounds and the commits that fixed what the reviews found. None found a blocker, and each found something to fix. The last one read the final fix commits, and its two findings are fixed in the commit after it, which has the checks but no review of its own.

The rounds are not named by commit hash, because a rebase merge gives each commit a new one. `git log --grep` on a round's words finds its commits.

| # | What changed | Guard | Review |
|---|---|---|---|
| 1 | One file, `eslint-rules/boundaries.mjs`, holds every import boundary. The web-only `no-restricted-imports` block is deleted. `lint:comments` is renamed `lint:repo`. | `magpie/import-boundaries`; ADR 0019 | No blocker. Fixed after review: a static import inside `lib/engine.ts` was not flagged; a bare `@magpie/*` import passed; files in sub-directories of the skill and the MCP server were in no zone. |
| 2 | `bun run lint:docs` fails on a stale path, a reused entry number or an unlisted ADR file. Five duplicate entry numbers renumbered, two stale entries removed. | `docs/check.mjs`; ADR 0019.8 | No blocker. Fixed after review: the check now also fails on a cited entry that does not exist and on an entry whose code name is not in its file. That found eleven more drifted entries, and later versions of the check found three more. |
| 3 | The last code comment is ADR 0001.11. `eslint-suppressions.json` is deleted. | `magpie/no-comments` with no exception | No blocker. Wording fixed. |
| 4 | A parity test binds the skill's copy of the search-text rules to the engine's. | `packages/skill/test/content-parity.test.mjs` | No blocker. Fixed after review: four one-sided changes passed the test, so four seeds were added and the two deliberate differences are stated in ADR 0012.11. |
| 5 | `src/json-file.ts` is the one writer of the engine's JSON state files. | The engine layer order | No blocker. A side-by-side run of old and new code on 18 inputs found the same results apart from indentation and the draft file name. |
| 6 | The store imports nothing from `evolve/`. The engine has an order of eleven layers, and a new module must take a place in it. | The stacks part of `magpie/import-boundaries`; ADR 0019.9 | No blocker. Fixed after review: `import { type X }` still loads the module under node, so only `import type` is exempt. |
| 7 | Six pure modules moved from `components/` to `lib/`, the one hook module the other way. | A zone keeps React, the UI SDK and icons out of `lib/` | No blocker. Fixed after review: the add-debug-flag skill still told the reader to create flag sets beside the component. |
| 8 | The web app imports engine names as types. Stage tables are keyed by `StageName`. | `bun run typecheck`; ADR 0013.59 | No blocker. Every replaced type was shown to be identical to the old one. ADR wording fixed. |
| 9 | `lib/request-guard.ts` and `lib/ndjson.ts` hold the request guards and the record streams that five routes had copied. | The compiler; ADR 0014.21 | No blocker. The reviewer compared the new stream reader with both old ones on 195 cases and the address reader on 20,019 URLs: no difference. |
| 10 | The corpus screen's empty states are their own file (925 to 747 lines). Unused code fails typecheck in the engine and lint in the web app. | `noUnusedLocals`, `--max-warnings 0`; ADR 0019.10 | No blocker. The moved code is the same text. An empty ADR heading was removed. |
| 11 | Six engine helpers written twice have one home. Ingest and discovery use the run's clock. 70 needless exports dropped. A test checks every name that `bin` takes from `src`. | `packages/engine/test/bin-imports.test.ts`; ADR 0011.7 | No blocker, one fault fixed: the export sweep also deleted the engine package's `sync` and `categorize` scripts, which changed what `bun run sync` does inside `packages/engine`. Both are restored. The bin-imports test now also covers a sibling `bin` file. |
| 12 | `useAddressSync` writes the address and follows Back and Forward. The corpus screen is 725 lines. | The compiler; ADR 0015.16 | No blocker. The hook's effects, their order and the callback match the old code line for line. |
| 13 | A shared style and a shared hook leave the feature components that held them. 14 web names lose a needless export. | Unused-code lint | No blocker. The moved style and hook are the same text, and none of the 14 names had a user. |
| 14 | `readAnswerPosts` moves from the `/api/answer` route into `lib/answer.ts`. | Two tests on a scratch store; ADR 0014.22 | No blocker. The reader is the old loop. Three changes to it passed the tests, so the test now lands on the budget exactly, tells stop from skip and seeds two links. |
| 15 | `appFetch` and `asRecord` replace eleven inline copies. | The compiler; ADR 0014.21 | No blocker. All five fetches send the same request, and `asRecord` gives the same result at all six sites. |
| 16 | `MAGPIE_` variables are read only through `setting()` in `config.ts`. | `no-restricted-syntax` in `bun run lint:repo`; ADR 0019.12 | No blocker. The lint missed a destructured read and a name built with a template or `+`. It now catches them, and ADR 0019.12 says what the rule does not stop. |

## Seen in the browser

On 2026-11-27 the branch and the base commit `e38abbf` ran side by side as dev servers on the same real data, read-only. The empty state of a search with no match, the first-sync screen (through the debug flags) and a filtered list read from the address are the same on both. A repeated URL key takes the first value. A selection adds a history entry, typing replaces it, and Back and Forward restore both. Ten requests that the routes refuse return the same status, headers and body on both. Ask and Answer were not run to the end, because each run spends Jev and Claude usage.

One run of the whole test suite showed one failure that nine later runs did not repeat. A reviewer later saw it twice and named it: `a timed-out sync also stops the processes Birdclaw started` in `packages/engine/test/birdclaw.test.ts`. Its stub had 300 ms to write a pid file, which is too short when the suites run in parallel. The test now gives it one second. That makes the failure rarer and does not remove it: a reviewer ran the test 96 times in parallel and it still failed once. The fault was there before this run.

## State at the end of the run

The branch sits on `main` at `e38abbf`. No commit is pushed and there is no pull request. `bun run lint`, `bun run typecheck`, `bun run test` (598 tests) and `bun run build` pass at the tip. The run stopped because each task that is left needs a real install to verify, spends Jev or Claude usage, or changes what the owner sees. `task-pool.md` gives the reason for each, and the eight decisions that wait for the owner.

## How to continue

1. Read `task-pool.md` and take the first queued task.
2. Read the ledger's `picks` collection with `ArtifactData` `list`. A ticked task goes first, and a ticked decision is approved.
3. Follow the loop: find the real callers, compare options, set the behavioural baseline, migrate every caller, delete what was replaced, get a review from a fresh agent, verify, add the guard, record it here and in the ledger.
