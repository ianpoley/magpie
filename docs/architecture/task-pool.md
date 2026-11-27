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

## Queued: engine

| Id | Disorder and evidence | Plan | Risk |
|---|---|---|---|
| json-file | Generic JSON-file IO lives in `sync/state.ts`, so `claude/answer-model.ts` and `focus/setting.ts` import the sync module. That makes the directory cycles claude → sync → pipeline → claude and focus → sync → pipeline → focus. `release/apply.ts` and `secrets/store.ts` each keep their own copy of the tmp-and-rename write. | One base module `src/json-file.ts`. Migrate all five users. The secrets file backend (mode 0600) and the Birdclaw export keep their own writers, for the reasons in ADR 0008.17 and 0003.47. | Low |
| store-layer | `store/edits.ts` imports `evolve/undo.ts` and `evolve/tombstones.ts`, so store → evolve → store. `confidentPostIds` is a plain query on the `topic_membership` view. `listUndo` and `undoChange` are thin wrappers over evolve's undo. | Move `confidentPostIds` to `store/membership.ts`. Move the two undo entry points to `evolve/undo.ts`. | Low |
| engine-layers | After the two tasks above the engine directories have an order, but nothing holds it. De-facto order: util, config, terminal, lock, json-file → secrets, store → x, links, jev, claude → evolve, focus, ingest → pipeline → sync → service, setup, release → bin. | Add zones to `eslint-rules/boundaries.mjs` and an entry to ADR 0019. | Low |
| engine-types-for-web | `AreaKind`, `TopicKind` and `RunStatus` exist only as SQL comments in `store/schema.ts`. The web app restates them and casts with `as` in `lib/read-snapshot.ts`, so drift is silent. | Export the three unions from the engine. See `web-types`. | Low |
| injected-clock | `pipeline.ts` passes `now` to its stages, but `ingest.ts:214` and `claude/discovery.ts:166` call `new Date()`. | Pass `now` through. | Low |
| engine-small-dupes | `errorText` written inline in `setup/walkthrough.ts:132` and `bin/after-pull.mjs:95`. `isRecord` again in `x/birdclaw.ts:63`. `skipped` in `sync/run.ts:63` and `pipeline.ts:128`. The http-URL parser in `links/canonical.ts:25` and `links/resolve.ts:139`. The meta upsert SQL in `store/edits.ts:220` and `ingest.ts:179`. The default model in `claude/cli.ts:121` and `claude/answer-model.ts:22`. `readHook` in `release/update.ts:71` and `setup/git-hooks.ts:19`. | One home for each. Compare behaviour before each merge: `key` in `claude/discovery.ts:22` and `evolve/tombstones.ts:4` differ in trimming, so they stay apart unless proved equal. | Low |
| env-file-name | `src/secrets.ts` is the parser for env-style files. It reads `secrets.env` and the user-edited `settings.env`, and it sits beside the `secrets/` directory. | Rename it `env-file.ts` and its exports to match. | Low |
| dead-sync-status | `readSyncStatus` in `sync/run.ts:211` reads `data/sync-status.json`. ADR 0003.56 says nothing writes that file any more. Only a test writes it. | Confirm that no install can still depend on a leftover file, then delete the reader, the `Paths.syncStatus` key, the test and ADR 0003.26 and 0003.27. | Low to medium |
| engine-scripts | `packages/engine/package.json` has `sync` and `categorize` scripts that nothing references and that skip the node chooser. Its `build:markdown` hard-codes `../../data` and bypasses `paths()`. The root repeats `with-node.mjs … magpie.mjs` seven times. | Delete the unreferenced scripts. Route `build:markdown` through `paths()` or delete it if the sync run already covers it. | Low |
| paths-outside-config | State paths are built outside `paths()`: `release/apply.ts:24` (`update.json`, `update.lock`, `update.log`), `store/db.ts:44` (backups), `service/index.ts:34` (logs). `bin/magpie.mjs:150` reads `MAGPIE_BUN` raw, and `service/index.ts:223` owns `webPort`. | Move each path into `paths()` where the root is the same. Leave a path that must follow the code root, and say so in ADR 0001. | Low to medium |
| node-range | The node-range check exists twice: `bin/setup.mjs:14` (lenient) and `service/index.ts:73` (strict). | One node-only module that both import. `setup.mjs` runs before node is chosen, so the module must stay plain JavaScript. | Medium |
| update-hooks | "Are the hooks installed", the hooks directory lookup, the checkout record and the build-behind test are each computed in two places across `release/update.ts`, `release/apply.ts`, `setup/git-hooks.ts`, `bin/magpie.mjs`, `bin/after-pull.mjs` and `service/index.ts`. ADR 0009.31 admits it. | `git-hooks.ts` exports the hooks questions. `apply.ts` exports `readCheckout`. | Medium |
| bin-logic | `bin/sync.mjs`, `bin/categorize.mjs` and `bin/worker.mjs` repeat the dependency wiring. `bin/magpie.mjs` holds the backend label text three times, the app URL, the health rule and an `endsWith('-web')` test. | `src` owns `runDeps`, `serviceHealth`, `appUrl` and the labels. `bin` only parses, prints and exits. | Medium: `test/service.test.ts` runs the CLI |
| needless-exports | 22 values and 54 types are exported but used only in their own file. `service/index.ts:19-21` re-exports five names that nobody imports. | Drop the `export` keyword. | Low |

## Queued: web app

| Id | Disorder and evidence | Plan | Risk |
|---|---|---|---|
| web-types | `lib/types.ts` restates engine vocabulary: `PlayableMedia`, the first 14 members of `ActionErrorCode` (`EditErrorCode`), `FocusMode`, `FocusState`, `ResortArea`, `ResortChoice`, `ResortPreview`, `SkillLink`, the secret backend names, the answer model state and `Band`. `RunStage.stage` and `outcome` are `string` though the engine has `StageName` and `StageOutcome`. Three files hold stage-name maps with no link to the engine's list. | Type-only imports and derivations. Key the stage maps as `Record<StageName, …>`. | Low: types only |
| lib-boundary | The unwritten rule is that `lib/` holds code with no React and no DOM. Six pure modules sit in `components/` (`sync-panel.ts`, `sync-progress.ts`, `format.ts`, `home-debug-flags.ts`, `update-debug-flags.ts`, `dev-tools.ts`), and `lib/magpie-events.ts` is a React hook. `lib/month-runs.ts` builds its own formatters because it cannot import `components/format.ts`. Server files import non-UI code from `components/`. | Move the seven files. Add a zone: `lib/` imports no React, UI SDK or icon package. Update the ADR headings and the add-debug-flag skill. | Low: no UI change |
| ask-split | `lib/ask.ts` is five modules: the request guards (also used by `proxy.ts` and three routes that are not Ask), the server SQL, the Jev batching, the ranking and the client runner. | Split into the request guard, the server side and the client side. | Low |
| server-edge | The routes and actions repeat their edges: `refuse` twice, the same 403 three times, the guard and body parse twice, the NDJSON headers twice, and "open the store, run, close" at six sites. `answer/route.ts` keeps its SQL inline while Ask delegates to `lib/ask.ts`. | `withReadStore`, `refuse` and `ndjsonResponse` helpers, and one result mapper in `actions.ts`. | Medium: the Ask and Answer routes have no test |
| ndjson-client | The NDJSON reader and the runner store exist in both `lib/ask.ts` and `lib/answer.ts`. Five client fetches set `Content-Type: application/json` by hand to pass the guard. | `readNdjson`, one store factory, one `appFetch`. | Low |
| corpus-screen-slice | `corpus-screen.tsx` is 925 lines and is in 62 of 310 commits. 148 lines are empty states that use no screen state, and seven helpers are pure. | Move the empty states to their own file and the pure helpers to `lib/`. | Low |
| shared-bits | Feature components export shared pieces: `KEPT` (connect-x-dialog), `SIDE_FOOTER_ROW` (sync-status), `useCopied` (update-notice), `SEARCH_INPUT_ID` (page-header). `View` repeats `LinkedView`, and `PullOutcome` exists twice. | Neutral modules for the shared pieces. Delete the duplicate types. | Low |
| web-small-dupes | The object guard is written 10 times in 7 files. Clipboard writes 5 times. Storage try/catch in 4 files. The cookie writer twice. `pillControl` in `styles.ts` is unused, and 14 exports are used only in their own file. | One helper each. Delete the dead export. | Low |
| corpus-screen-hooks | The screen holds the URL sync, the Ask session, card focus and post actions inline: 13 state hooks and 45 props into `PageHeader`. | `useLinkedFilter` and `useAskSession`. | Medium: needs a browser check of Back, Forward and the answer deck |
| action-form | Four forms repeat one state machine, and three files map failures to text. | `useActionForm` beside `runAction`. | Medium: visible copy, needs a browser check |
| style-roles | Dialog body text is the same class string in 5 places, inline error text in 5, the notice card in 2. `color-mix()` tints with no token appear on 27 lines. | Role constants in `styles.ts` for exact matches. Tokens for the repeated tints. | Exact matches are safe. Near matches need a browser check |

## Decisions that wait for the owner

| Id | Question | Recommendation |
|---|---|---|
| ci-checks | No workflow runs lint, typecheck or tests on a pull request. The repo is public, so Actions minutes are free, and every package comes from the public registry. | Add a `checks` workflow on pull requests. |
| retire-undo | `listUndo`, `undoChange` and `unpin` have had no caller outside tests since `9f92da6` removed the What changed panel. About 250 lines in `evolve/undo.ts` serve only them. ADR 0002.12 to 0002.14 and 0007.17 to 0007.23 still describe undo as live. | Either bring the panel back or delete the code and the entries. This is a product choice. |
| quoted-text-keys | `claude/discovery.ts:24` reads a quoted post's text from the keys `full_text`, `text`, `content` and `tweet`. `jev/questions.ts:53` and the skill read the first three. So discovery can see quoted text that scoring and search do not. | Pick one list. Either choice changes what Claude or Jev is shown, so it is a behaviour change. |
| button-rule | 51 raw `<button>` elements and 13 UI SDK `Button`s, sometimes in one file. No rule says when each applies. | Write the rule in `AGENTS.md` first. Migrating changes default styles, so it needs a design pass. |
| magpie-dir-name | `MAGPIE_DIR` means the clone directory in `install.sh` and the data directory in the skill. | Renaming either breaks a documented variable. Leave both and document the two meanings, or rename the installer's. |
| delete-comment-skill | No comment is left for `/delete-comment` to move. It still helps when the lint fails on a new comment. | Keep it. |

## Discarded

| Id | Why |
|---|---|
| test-rule-audit | Every test file was scored with cccc against the code it runs. None tests code that scores 5 or less with no regular expression. |
| sidebar-two-stores | Closed sidebar sections live in localStorage and in a cookie. `DESIGN.md` records this as deliberate: the cookie lets the server render the first paint. |
| hidden-rule-view | "A topic is hidden when it or its area is hidden" is written in the membership view, in the web snapshot reader and in the skill. One SQL view could own it, but the schema baseline is frozen and the rule is one boolean. |
| schema-version-parity | The skill keeps its own copy of the schema version. Its tests build stores with the engine's real schema, so a version bump already fails them. |
