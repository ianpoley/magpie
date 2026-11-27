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

## Baseline (2026-11-27)

| Measure | Value |
|---|---|
| Tests | 584 pass |
| Typecheck, lint | pass |
| Architecture rules a check enforces | 2 (no comments; web runtime engine imports) |
| Tracked files | 314 |

## Rounds

| # | Commit | What changed | Guard |
|---|---|---|---|
| 1 | `936f1d6` | One table, `eslint-rules/boundaries.mjs`, holds every import boundary: the skill stands alone, MCP reads through the skill, the engine depends on no workspace, src never imports bin, the web app loads workspaces through `lib/engine.ts`, web layers go one way, shipped code imports no test. The web-only `no-restricted-imports` block is deleted. `lint:comments` is renamed `lint:repo`. | `magpie/import-boundaries` in `bun run lint:repo`; ADR 0019 |

## How to continue

1. Read `task-pool.md` and take the first queued task.
2. Read the ledger's `picks` collection with `ArtifactData` `list`. A ticked task goes first, and a ticked decision is approved.
3. Follow the loop: find the real callers, compare options, set the behavioural baseline, migrate every caller, delete what was replaced, get a review from a fresh agent, verify, add the guard, record it here and in the ledger.
