# Entropy run: progress

Started 2026-11-27 on branch `interesting-hill-b7fb473a`, from `main` at `e38abbf`.
Ledger for the owner: https://claude.ai/artifact/CZQYWs1zrxPqycdU92eShf (rows in its `items` collection, the owner's ticks in `picks`).

The goal is a codebase where each rule, definition and responsibility has one home, modules hide their complexity behind small interfaces, and a check holds every standard. No round changes what the app does.

## Rules of the run

- Commit prefixes are `refactor:`, `chore:`, `docs:` or `test:` only. `feat:` and `fix:` publish a release.
- Each commit passes `bun run lint`, `bun run typecheck` and `bun run test` by itself. A batch that touches `apps/web/src/lib/engine.ts`, engine module paths, `packages/mcp` or `packages/skill` also passes `bun run build`.
- This worktree shares the real store, config and keychain of the main checkout. Never run sync, categorize, setup, service or secrets commands here. Anything that writes uses a scratch `MAGPIE_ROOT`, `MAGPIE_CONFIG_DIR` and `MAGPIE_SECRET_BACKEND=file`. "Checked on a scratch install" below gives the whole recipe.
- Its git hooks directory is the main checkout's. Never install or remove the update hooks from here, and never press Update now or call `/api/update`: it pulls in this worktree whatever `MAGPIE_ROOT` says.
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

Each round is reviewed by a fresh agent that is given the commits and the constraints, not the author's conclusion. A round counts as done after its review finds no blocker and the fixes for what it did find are committed. Twenty reviews covered the 37 rounds and the commits that fixed what the reviews found. None found a blocker, and each found something to fix or to state more exactly. The fixes for the eleventh review were read by the thirteenth. The fixes for the thirteenth and the later reviews are folded into the commits that they correct, and they have the checks but no further review. They are test lines that a reviewer wrote or asked for, each tried against changed code, one condition in the docs check that was tried on ten headings, and wording. The same holds for the docs commit that closes round 24, which changes only this file, the map, the task pool and two entries of ADR 0015.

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
| 17 | `useAskSession` holds the Ask, the Find and the answer that follows. The corpus screen is 652 lines. | The compiler; ADR 0015.132 | No blocker. Every state, the order of the calls in each handler and the effect match the old code. Fixed after review: ADR 0014.11 still named the corpus screen as the home of the Ask state. |
| 18 | `src/node-range.ts` is the one check of a Node version against a range. `bin/setup.mjs` and the service installer each had a copy. | A table test in `packages/engine/test/setup-preflight.test.ts`; the engine layer order; ADR 0010.21 | No blocker, and the review changed the result. The round first kept two checks, and gave as the reason that setup cannot import TypeScript. That was false: Bun runs setup. The two are now one module. Three changes to the old copies had passed the tests, so the test has those cases. A second review of the one module ran 329,412 pairs of version and readable range through old and new: no difference. It found that setup's old copy accepted more odd shapes of a range than the record said, and ADR 0010.21 now lists them. |
| 19 | `gitHooksDir`, `appUrl` and `webRunning` each have one home in the engine. `bin/magpie.mjs` loses its copies. | `packages/engine/test/bin-imports.test.ts`; ADR 0009.33 and 0009.34 | No blocker. No late-loaded module needs a new export. One difference is in ADR 0009.34: the lookup gives up after ten seconds, and the old copy had no limit. |
| 20 | One function builds every refused result of a server action. | The compiler | No blocker. Only two actions throw an input error with a field, and both use the other wrapper. Every refusal keeps the same keys in the same order. |
| 21 | `useActionForm` holds the submit state that seven forms repeated. | The compiler; ADR 0015.133 | No blocker. All seven sites match their old handlers. Fixed after review: the hook returned the value of the success callback. |
| 22 | `alertBody`, `inlineError` and `textLink` name three class strings that twelve sites repeated. | ADR 0016.22 | No blocker. Each constant is the old string, character for character, and Tailwind sees the same classes. |
| 23 | `prefersReducedMotion` and `savePreferenceCookie` hold two browser idioms. `src/secrets.ts` is now `src/env-file.ts`. | The engine layer order; ADR 0008.8 | No blocker. The reviewer held the old modules of the web server and the worker, swapped in the new files and imported all 53 modules: no failure. Fixed after review: ADR 0019.11 still named `secrets.ts`, and one decision had dropped out of the task pool. |
| 24 | The window listeners, the toast skin and the heading text leave the corpus screen as the same text. The screen is 567 lines. | The compiler; a zone keeps React out of `lib`; ADR 0015.134 | No blocker and nothing to fix in the code. Each moved block is the old text. Two wording points in the ADR are corrected. |
| 25 | Four rules that had a second copy have one home: the text keys of an export record, the cookie and key formats, and the result limit and clip length. A contract test bound the two lists of tracking parameters until round 27 made them one, and ADR 0019.13 lists each rule that still has a copy. | `apps/web/test/post-links.test.ts`; the engine layer order; ADR 0019.13 and 0008.22 | No blocker, and each moved value is the same: the lists, the two patterns with their flags, and the text that the MCP server shows. Fixed after review: the contract test read a list of names written in the test, so a new name in the web list passed. The web list is now exported and the test reads it. ADR 0019.13 now also names the one copy that no test binds. |
| 26 | The owner's choice: scoring with Jev and the skill's search read a quoted post's text from the same four keys as ingest and discovery. A behaviour change, so its commit is a fix. | The parity test, with a post for the key `tweet`; ADR 0019.13 | No blocker. The engine and the skill pick the same text on 14 trial records, and the parity test fails when either side drops `tweet` or changes the order. Fixed after review: the record now names every reader that the change reaches (a sync, Ask, Answer, topic proposals and the MCP search). |
| 27 | The owner's choice: one list of tracking parameters, in `packages/engine/src/links/tracking.ts`. A link on a post card loses the same parameters as a resource. A behaviour change, so its commit is a fix. | The compiler: `withoutTracking` takes the pattern as an argument; ADR 0019.13 | No blocker. The engine's own result is the same on 51 links. Fixed after review: the deleted contract test had held nine names that no test held any more, so one test now names each parameter that the pattern strips and five that it keeps. |
| 28 | The owner's choice: the React Compiler compiles the corpus screen. The default value of one parameter moved into the body. | The compiler run alone on the file; ADR 0015.135 | No blocker. Both forms give the same area for every argument. The compiler reported an error before and success after. The reviewer found nothing in the screen that was right only because it ran again on each render. |
| 29 | The owner's choice: the undo code that nothing has called since the What changed panel is deleted, with its tests, four error codes and ten ADR entries. The change log and its data stay. | Typecheck and the unused-code checks; ADR 0007.24 | No blocker and nothing to fix in the code. No live caller of a deleted name, no live assertion lost, and the SQL that writes the change log is the same. One note is added to ADR 0007.24: two maps now have the same values. |
| 30 | The owner's choice: `bun run categorize` no longer reads `data/sync-status.json`, which only the retired nightly job wrote. | The two tests of the fallback; ADR 0003.56 | No blocker. Fixed after review: the engine README still described the file. |
| 31 | The owner's choice: `bun run build:markdown` builds from `paths()` through the loop that the markdown stage uses, so it reads the data root that `MAGPIE_ROOT` names. | A CLI test in `packages/engine/test/sync-run.test.ts`; ADR 0003.58 | No blocker. Old and new scripts wrote the same files, apart from a build time stamp. |
| 32 | The owner's choice: the engine package's `sync` and `categorize` scripts run under the Node that `with-node.mjs` chooses. | ADR 0010.22 | No blocker. Arguments pass through. |
| 33 | The owner's choice: `docs/usage.md` says that `MAGPIE_DIR` means the clone folder for the installer and the data folder for the skill. | | No blocker. Fixed after review: the note now also names the MCP server and the store path. |
| 34 | The owner's choice: five tints that repeated with one value have a token each. | ADR 0016.23 | No blocker. Tailwind emits the same declaration for each token class as for the class it replaced. |
| 35 | The owner's choice: the web snapshot reads a quoted post from the engine's four keys, and the web search reads link descriptions. | Tests in `apps/web/test/snapshot.test.ts` and `apps/web/test/search.test.ts`; ADR 0013.25 and 0019.13 | No blocker. Fixed after review: a post matched only through a description showed nothing marked (round 37). |
| 36 | The owner's choice: every button in the web app is a UI SDK `Button`. | The rule in `apps/web/AGENTS.md`; ADR 0016.24 | No blocker. Every submit button keeps submitting, no other handler returns a Promise, and `disabled` is the native attribute. Fixed after review: on touch screens the dense buttons turn off the tap area that would overlap the next row, the model label can wrap, and the web lint now fails on a raw `<button>`. |
| 37 | A post that a search finds through a link description shows the words it matched. | A test in `apps/web/test/search.test.ts`; ADR 0013.60 | No blocker. Without a keyword every card, row and window is as before. Fixed after review: a query with one word in the title and one in the description marked nothing, so the choice is now per word, and the card trims a trailing link by the first page again. |

## Checked on a scratch install

Rounds 17 to 23 were checked against the base commit on a scratch install. No real post, cookie or key was written, and no Jev or Claude usage was spent. The first pass of this run stopped before these rounds, because it said that they needed the real install. That was wrong: `apps/web/test/fixtures/sync-env.ts` and `packages/engine/test/claude-cli.test.ts` already show how to stub every outside service.

The recipe, for the next agent:

1. Copy the store with `VACUUM INTO` from a read-only open of `state/corpus.sqlite`. Do not `cp` a database that has a write-ahead log.
2. Set `MAGPIE_ROOT`, `MAGPIE_STORE`, `MAGPIE_DATA_DIR` and `MAGPIE_CONFIG_DIR` to scratch paths, `MAGPIE_SECRET_BACKEND=file`, and `TYPESAFE_API_KEY` to the empty string.
3. Point `MAGPIE_BIRD_BIN` and `MAGPIE_BIRDCLAW_BIN` at the shell stub in `sync-env.ts`. It accepts a token that starts with `good`.
4. Point `TYPESAFE_BASE_URL` at a local server. It answers `GET /v1/models` and `POST /v1/systemone`. The request body is zstd-compressed JSON. Answer each question id with `{ noul: <0 to 1> }`, or `{ choice, probabilities }` for a choice. A number made from a hash of the id gives the same answer on every run.
5. Point `MAGPIE_CLAUDE_BIN` at a script that reads stdin and prints one `system` line and one `result` line with `structured_output`, as the stub in `claude-cli.test.ts` does. Build the output from the `--json-schema` argument.
6. Before the first click, print `paths()` and stop unless every path is under scratch.
7. Start `bun run dev -- -p <port>` with that environment, one server for the branch and one for a worktree of the base commit. The setup gate must show, and after Connect X the handle must be the stub's `@owner`.

What the two servers showed:

- `/api/ask` gave the same 16 records for 2,380 posts (the order of the score records differs from run to run, because requests run in parallel). `/api/answer` gave the same bytes and the same headers for four requests: an answer, a follow-up and two refusals. The Claude stub got the same prompts: the hashes match.
- Find, pin, ask, follow-up, new chat, Escape and Back gave the same seven screen states.
- The three steps of setup, three sections of the settings window and the Connect X dialog showed the same text. That holds for a refusal, a bad field and a success.
- `service status`, `doctor`, `help`, `sync --help` and four refused commands of `bin/magpie.mjs` printed the same text with the same exit code.
- Old and new range checks gave the same answer on 726 pairs of version and readable range.

## Seen in the browser

On 2026-11-27 the branch and the base commit `e38abbf` ran side by side as dev servers on the same real data, read-only. The empty state of a search with no match, the first-sync screen (through the debug flags) and a filtered list read from the address are the same on both. A repeated URL key takes the first value. A selection adds a history entry, typing replaces it, and Back and Forward restore both. Ten requests that the routes refuse return the same status, headers and body on both. Ask and Answer were not run in that pass. "Checked on a scratch install" above covers them.

One run of the whole test suite showed one failure that nine later runs did not repeat. A reviewer later saw it twice and named it: `a timed-out sync also stops the processes Birdclaw started` in `packages/engine/test/birdclaw.test.ts`. Its stub had 300 ms to write a pid file, which is too short when the suites run in parallel. The test now gives it one second. That makes the failure rarer and does not remove it: a reviewer ran the test 96 times in parallel and it still failed once. The fault was there before this run.

## Four decisions that the owner made at the end

When only decisions were left, the run asked the owner four of them, and the owner answered on 2026-11-28. Rounds 26 to 29 carry out the answers. Two change what the app does, and their commits are fixes that publish a patch release.

- Scoring and the skill's search read all four text keys. In the owner's store on that day, each of the 499 quoted posts has its text under `text`, so no score changes there.
- One list of tracking parameters. In the owner's store, 3 of 3,365 resolved links carry a parameter that a post card now loses (`si` twice, `ref` once).
- The React Compiler compiles the corpus screen. On a scratch install, the branch and the base commit gave the same twelve screen states for a topic chip, a keyword, the media filter, a collection, Back, find, pin, an Ask with its answer and a click on a category during the Ask. The shortcuts and the remove toast with Undo also work on the compiled screen.
- The undo code is deleted.

## Seven more decisions that the owner made at the end

The run then asked the owner the remaining decisions, and the owner answered on 2026-11-28. Rounds 30 to 36 carry out the answers, and round 37 fixes what a review of round 35 found. Rounds 30, 31, 35 and 37 change what the app does, and their commits are fixes.

- The button move was checked against the commit before it on a scratch install. A script read the computed style of every visible button on 14 screens and dialogs, about 1,100 buttons. Three UI SDK defaults showed (the weight of the edit-topics rows, the width of Restore, a white surface under the primary gradient) and are fixed. After the fixes every button had the same position, size, content box, colours, border, radius, shadow, outline and font. The comparison did not cover hover, focus, pressed or disabled states. A reviewer read those from the classes: every `Button` sets its own background, focus ring, radius, colour and disabled look. The web app's lint now fails on a raw `<button>`.

## The last scan

When no task was left in the pool, a fresh agent scanned the engine, the web app and the code between them. It had the lists of what was done, what waits for the owner and what was discarded. It found no change of high value, and no refactor of medium value that keeps behaviour the same. Its verdict: this kind of work has reached diminishing returns.

It found three things of medium value. Two are decisions and are in the task pool (`tracking-params`, and two more readers for `quoted-text-keys`). The third was four state files that the map did not list, and the map has them now. It also named three slices of the corpus screen, which became round 24, and four copies of low value. Round 25 gave two of those one home, and the other two are in the Discarded list with the reason for each.

## A decision made during the run

The owner ticked `ci-checks` in the ledger at 00:50 UTC on 2026-11-28. `.github/workflows/checks.yml` is the result (ADR 0019.14). It is the last commit of the branch and it stands alone: to undo it, drop that commit. A reviewer read it and found no blocker: it has read access only, takes no secret, and the lockfile and the three scripts work from a clean checkout. The owner then chose to push the branch and open a draft pull request, so that it runs once.

## State at the end of the run

The branch sits on `main` at `e38abbf`. No commit is pushed and there is no pull request. `bun run lint`, `bun run typecheck`, `bun run test` (592 tests, after the undo tests went with the undo code) and `bun run build` pass at the tip.

No task is queued, and no decision waits for the owner. Each decision of the run is answered and carried out, or recorded as kept.

Two things were not checked, and cannot be from a worktree:

- **A real install of the services.** The service labels are the same for every clone, so an install from here replaces the owner's running services. The status command, run with a scratch environment, still listed the owner's real `magpie-web` service.
- **A real pull that applies an update.** The git hooks directory of this worktree is the main checkout's, and `/api/update` pulls in the code root whatever `MAGPIE_ROOT` says.

The tests cover both paths with stubs (`packages/engine/test/service.test.ts`, `packages/engine/test/apply-update.test.ts`).

The real install was not written during the run. The files in `~/.config/magpie` and the git hooks have their old dates. The store changed once, at 00:30 UTC on 2026-11-28, and `state/worker.json` says that this was the installed worker's own scheduled sync.

## How to continue

1. Read the ledger's `picks` collection with `ArtifactData` `list`. A ticked decision is approved: do it, and say in the commit that the tick was the go-ahead.
2. Read the Decisions table in `task-pool.md`. Nothing is queued, so new work starts from a decision or from a new scan.
3. Follow the loop: find the real callers, compare options, set the behavioural baseline, migrate every caller, delete what was replaced, get a review from a fresh agent, verify, add the guard, record it here and in the ledger.
4. To check a change in the browser or through Ask, use the recipe in "Checked on a scratch install".
