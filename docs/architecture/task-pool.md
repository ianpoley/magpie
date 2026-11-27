# Entropy run: task pool

Each task names the disorder, the evidence and the plan. Two read-only audits on 2026-11-27 (one for the engine, one for the web app) and mechanical scans produced the list. Status is `done`, `queued`, `decision` (waits for the owner) or `discarded` (with the reason). The order inside each group is the order to do them in.

The owner ticks tasks and decisions in the ledger. `progress.md` gives the link and says how to read the ticks.

## Done

| Id | Task | Commit |
|---|---|---|
| import-boundaries | One table and one lint rule hold the import boundaries between workspaces and web layers | `936f1d6` |
| docs-check | A check fails on a stale path, a reused entry number or an unlisted ADR file | `7b01195` |
| last-comment | The last code comment is ADR 0001.11 and the suppression list is gone | `7750eb6` |
| content-parity | A test binds the skill's copied search-text rules to the engine's | `89d4fc0` |
| json-file | One module, `src/json-file.ts`, writes the engine's JSON state files. Settings no longer import the sync module | `5436fa0` |
| store-layer | The store imports nothing from `evolve/` | `fe94eed` |
| engine-layers | The lint holds an order of eleven layers in the engine, and a new module must take a place in it | `c346246` |
| lib-boundary | Six pure modules moved to `lib/`, the hook module to `components/`, and the lint keeps React out of `lib/` | `2c0d656` |
| web-types | The web app imports engine vocabulary as types and keys its stage tables by `StageName`. `AreaKind`, `TopicKind` and `RunStatus` stay in the web app: the engine has them only as SQL text | `f7a0729` |
| request-guard | The request guards and the record streams of the routes each have one module (`lib/request-guard.ts`, `lib/ndjson.ts`). This is the guard half of `ask-split` and part of `server-edge` and `ndjson-client` | `9e6b13e` |
| corpus-screen-slice | The corpus screen's empty states are `components/corpus-empty.tsx`, the address is read through `queryValues`, and two duplicate types are gone | `5bee224` |
| unused-code | Unused code fails typecheck in the engine and lint in the web app | `ffa7e53` |
| engine-small-dupes | `errorText`, `isRecord`, the skipped-stage helper, the http-URL parser and the hooks question each have one home. `readHook` in `release/update.ts` is gone | `c28bda7` |
| injected-clock | Ingest and discovery take the run's clock | `c28bda7` |
| bin-imports | A test fails when a `bin` script takes a name that `src` does not export | `6af1bc7` |
| needless-exports | 70 engine names that nothing else imports are no longer exported | `4a76966` |
| review-fixes | The gaps that the reviews of rounds 1 to 8 found in the lint, the docs check and the parity test are closed. `confidentPostIds` has its own file (ADR 0019.11) | `1e61609`, `03f43a9`, `e3524d3` |
| review-fixes-2 | The review of rounds 9 to 11 found that `4a76966` had deleted the engine package's `sync` and `categorize` scripts, which changed what `bun run sync` does inside `packages/engine`. Both are restored. The docs check also reads one-word headings and directory sections, the web stack no longer lets a type import point up, and the bin-imports test covers names taken from a sibling `bin` file | `1203a50` |
| address-sync | `useAddressSync` writes the address and follows Back and Forward for the corpus screen. This is the URL half of `corpus-screen-hooks` | `b73057a` |
| shared-bits | `sideFooterRow` is in `styles.ts`, `useCopied` is its own file, `pillControl` is deleted, and 14 web names lose a needless export | `be38399` |
| answer-reader | `readAnswerPosts` in `lib/answer.ts`, with tests, replaces the read loop inside the `/api/answer` route. This is the tested half of `server-edge` | `aad2f20` |
| app-fetch | `appFetch` sets the header the request guard needs, and `asRecord` replaces six inline object checks. These are parts of `ndjson-client` and `web-small-dupes` | `697383c` |
| env-one-reader | `bin/magpie.mjs` reads `MAGPIE_BUN` through `setting()`, and the lint fails on a direct read of a `MAGPIE_` variable outside `config.ts` (ADR 0019.12) | `ac2e160` |

## Queued: not done in this run

Each task says why the run stopped short of it. None is unsafe to do later.

| Id | Disorder and evidence | Plan | Why it waits |
|---|---|---|---|
| node-range | The node-range check exists twice: `bin/setup.mjs:14` (lenient) and `service/index.ts:73` (strict). | One node-only module that both import. `setup.mjs` runs before node is chosen, so the module must stay plain JavaScript. | It can only be proved by running setup, which this worktree must not do on the real install. |
| update-hooks | The hooks directory lookup, the checkout record and the build-behind test are each computed in two places across `release/update.ts`, `release/apply.ts`, `bin/magpie.mjs`, `bin/after-pull.mjs` and `service/index.ts`. ADR 0009.31 admits it. | `apply.ts` exports `readCheckout`, and `git-hooks.ts` owns the hooks directory. | The code runs during a real update. It needs a scratch clone with services to verify. |
| bin-logic | `bin/sync.mjs`, `bin/categorize.mjs` and `bin/worker.mjs` repeat the dependency wiring. `bin/magpie.mjs` holds the backend label text three times, the app URL, the health rule and an `endsWith('-web')` test. | `src` owns `runDeps`, `serviceHealth`, `appUrl` and the labels. `bin` only parses, prints and exits. | `test/service.test.ts` covers part of it. The rest is CLI output on a real install. |
| engine-package-scripts | `packages/engine/package.json` has `sync` and `categorize` scripts that no doc or root script uses and that skip the node chooser. | Delete them, or point them at `with-node.mjs`. | Deleting them changes what `bun run sync` does inside `packages/engine`: bun then falls through to `/bin/sync`. The run deleted them, a review caught it, and they are back. It is the owner's call. |
| env-file-name | `src/secrets.ts` is the parser for env-style files. It reads `secrets.env` and the user-edited `settings.env`, and it sits beside the `secrets/` directory. | Rename it `env-file.ts`. | A rename only. Low value next to the churn. |
| ask-session-hook | The corpus screen still holds the Ask session inline: the two runners, the deck, the cited posts and `endAsk`. | `useAskSession`. | An Ask spends Jev and Claude usage, so the change cannot be exercised here. |
| action-result-mapper | In `app/actions.ts`, `InvalidInput` is mapped to a result twice, once with the field and once without. `withStore` builds results by hand though `refused()` exists. | One mapper. | The two mappers differ, and making them one changes a result that a form reads. It needs a decision on which is right. |
| action-form | Four forms repeat one state machine, and three files map failures to text. | `useActionForm` beside `runAction`. | Visible copy changes. It needs a design pass. |
| style-roles | Dialog body text is the same class string in 5 places, inline error text in 5, the notice card in 2. Three "soft button" strings are near matches. `color-mix()` tints with no token appear on 27 lines. | Role constants in `styles.ts` for exact matches. Tokens for the repeated tints. | Near matches change pixels. It needs a design pass. |
| runner-store | `createAskRunner` and `createChatRunner` each build the same listener-set store, as do `list-scroll.ts`, `sidebar-resizer.tsx` and `sidebar-section.tsx`. | One `createStore` helper. | Low value: each copy is eight lines. |
| web-small-dupes, the rest | Clipboard writes at 5 sites, storage try/catch in 4 files, the cookie writer twice, the reduced-motion query 6 times, the Mac check twice. | One helper each. | Low value. Each site handles failure in its own way. |

## Decisions that wait for the owner

| Id | Question | Recommendation |
|---|---|---|
| ci-checks | No workflow runs lint, typecheck or tests on a pull request. The repo is public, so Actions minutes are free, and every package comes from the public registry. | Add a `checks` workflow on pull requests. |
| retire-undo | `listUndo`, `undoChange` and `unpin` have had no caller outside tests since `9f92da6` removed the What changed panel. Most of the 224 lines of `evolve/undo.ts` serve only them. ADR 0002.12 to 0002.14 and 0007.17 to 0007.23 still describe undo as live. | Either bring the panel back or delete the code and the entries. This is a product choice. |
| quoted-text-keys | `claude/discovery.ts:24` reads a quoted post's text from the keys `full_text`, `text`, `content` and `tweet`. `jev/questions.ts:53` and the skill read the first three. So discovery can see quoted text that scoring and search do not. | Pick one list. Either choice changes what Claude or Jev is shown, so it is a behaviour change. |
| button-rule | 51 raw `<button>` elements and 13 UI SDK `Button`s, sometimes in one file. No rule says when each applies. | Write the rule in `AGENTS.md` first. Migrating changes default styles, so it needs a design pass. |
| magpie-dir-name | `MAGPIE_DIR` means the clone directory in `install.sh` and the data directory in the skill. | Renaming either breaks a documented variable. Leave both and document the two meanings, or rename the installer's. |
| build-markdown-root | `bun run build:markdown` hard-codes `../../data` in the engine's package script, so it ignores `MAGPIE_ROOT` and, in a linked worktree, builds from the worktree's own empty `data/` and not from the main checkout's. | Route it through `paths()`. This changes what the command does in those two cases, so it is a fix with a release, not a refactor. |
| dead-sync-status | `readSyncStatus` in `sync/run.ts` reads `data/sync-status.json` when `bun run categorize` runs. ADR 0003.56 says nothing writes that file since the nightly job was retired. The owner's install has no such file. On an install that still has one, the stale file decides what the run records about X. | Delete the reader, the `Paths.syncStatus` key, its test and ADR 0003.26 and 0003.27. An install with a leftover file would then behave differently, so the owner decides. |
| delete-comment-skill | No comment is left for `/delete-comment` to move. It still helps when the lint fails on a new comment. | Keep it. |

## Discarded

| Id | Why |
|---|---|
| ask-split, the rest | After the guards and the stream reader left, `lib/ask.ts` is the Ask protocol with both of its ends. They share the record type, so they stay in one module. |
| components-pure-halves | `post-layout.ts`, `sidebar-sections.ts` and `sidebar-width.ts` hold a preference's name, its parser and the code that writes it to the browser. The writer needs the DOM, so the module is interface code, and the server page may import it: the web layers allow routes to import components. Splitting each in two would trade one cohesive file for two. |
| engine-types-for-web | `AreaKind`, `TopicKind` and `RunStatus` have no type in the engine, only SQL text. The web snapshot reader is where store text becomes a type, so the types stay there (ADR 0013.59). |
| meta-upsert, default-model | The meta upsert is one line of SQL at two sites, one of them a prepared statement in a loop. The default model in `claude/cli.ts` and `claude/answer-model.ts` both read `CLAUDE` in `config.ts`, which is the one source. |
| bin-checkjs | Type-checking `bin/*.mjs` raised 120 errors, and most need a JSDoc type, which the comment ban does not allow. The bin-imports test covers the failure that matters (ADR 0011.7). |
| paths-outside-config | `release/apply.ts` names the update record, its lock and its log outside `paths()`, and `service/index.ts` owns the logs directory and the port. Moving them into `paths()` would add keys to `config.ts` that modules loaded later then read. A web server that stays up across the pull holds the old `config.ts`, so the update notice would fail until the restart (ADR 0019.11). The gain is one fewer place that names three paths. |
| read-store-helper | Six sites open the store read-only, run and close. A helper is worth it only if one signature fits all six. It does not: `lib/sync-state.ts` is synchronous and takes `openStore` as an argument, the routes are asynchronous and catch differently, and the actions open read-write. |
| test-rule-audit | Every test file was scored with cccc against the code it runs. None tests code that scores 5 or less with no regular expression. |
| sidebar-two-stores | Closed sidebar sections live in localStorage and in a cookie. `DESIGN.md` records this as deliberate: the cookie lets the server render the first paint. |
| hidden-rule-view | "A topic is hidden when it or its area is hidden" is written in the membership view, in the web snapshot reader and in the skill. One SQL view could own it, but the schema baseline is frozen and the rule is one boolean. |
| schema-version-parity | The skill keeps its own copy of the schema version. Its tests build stores with the engine's real schema, so a version bump already fails them. |
