# Entropy run: task pool

Each task names the disorder, the evidence and the plan. Two read-only audits on 2026-11-27 (one for the engine, one for the web app) and mechanical scans produced the list. Status is `done`, `queued`, `decision` (waits for the owner) or `discarded` (with the reason). The order inside each group is the order to do them in.

The owner ticks tasks and decisions in the ledger. `progress.md` gives the link and says how to read the ticks.

## Done

| Id | Task |
|---|---|
| import-boundaries | One table and one lint rule hold the import boundaries between workspaces and web layers |
| docs-check | A check fails on a stale path, a reused entry number or an unlisted ADR file |
| last-comment | The last code comment is ADR 0001.11 and the suppression list is gone |
| content-parity | A test binds the skill's copied search-text rules to the engine's |
| json-file | One module, `src/json-file.ts`, writes the engine's JSON state files. Settings no longer import the sync module |
| store-layer | The store imports nothing from `evolve/` |
| engine-layers | The lint holds an order of eleven layers in the engine, and a new module must take a place in it |
| lib-boundary | Six pure modules moved to `lib/`, the hook module to `components/`, and the lint keeps React out of `lib/` |
| web-types | The web app imports engine vocabulary as types and keys its stage tables by `StageName`. `AreaKind`, `TopicKind` and `RunStatus` stay in the web app: the engine has them only as SQL text |
| request-guard | The request guards and the record streams of the routes each have one module (`lib/request-guard.ts`, `lib/ndjson.ts`). This is the guard half of `ask-split` and part of `server-edge` and `ndjson-client` |
| corpus-screen-slice | The corpus screen's empty states are `components/corpus-empty.tsx`, the address is read through `queryValues`, and two duplicate types are gone |
| unused-code | Unused code fails typecheck in the engine and lint in the web app |
| engine-small-dupes | `errorText`, `isRecord`, the skipped-stage helper, the http-URL parser and the hooks question each have one home. `readHook` in `release/update.ts` is gone |
| injected-clock | Ingest and discovery take the run's clock |
| bin-imports | A test fails when a `bin` script takes a name that `src` does not export |
| needless-exports | 70 engine names that nothing else imports are no longer exported |
| review-fixes | The gaps that the reviews of rounds 1 to 8 found in the lint, the docs check and the parity test are closed. `confidentPostIds` has its own file (ADR 0019.11) |
| review-fixes-2 | The review of rounds 9 to 11 found that the export sweep had also deleted the engine package's `sync` and `categorize` scripts, which changed what `bun run sync` does inside `packages/engine`. Both are restored. The docs check also reads one-word headings and directory sections, the web stack no longer lets a type import point up, and the bin-imports test covers names taken from a sibling `bin` file |
| address-sync | `useAddressSync` writes the address and follows Back and Forward for the corpus screen. This is the URL half of `corpus-screen-hooks` |
| shared-bits | `sideFooterRow` is in `styles.ts`, `useCopied` is its own file, `pillControl` is deleted, and 14 web names lose a needless export |
| answer-reader | `readAnswerPosts` in `lib/answer.ts`, with tests, replaces the read loop inside the `/api/answer` route. This is the tested half of `server-edge` |
| app-fetch | `appFetch` sets the header the request guard needs, and `asRecord` replaces six inline object checks. These are parts of `ndjson-client` and `web-small-dupes` |
| env-one-reader | `bin/magpie.mjs` reads `MAGPIE_BUN` through `setting()`, and the lint fails on a direct read of a `MAGPIE_` variable outside `config.ts` (ADR 0019.12) |
| ask-session-hook | `useAskSession` holds the Ask, the Find and the answer that follows. The corpus screen is 652 lines. Checked against the base commit on a scratch install with stub Jev and Claude: the same screen states and the same prompts (ADR 0015.132) |
| corpus-screen-slices | The window listeners (`screen-listeners.ts`), the toast skin (`toasts.tsx`) and the heading text (`lib/list-heading.ts`) leave the corpus screen as the same text. It is 567 lines, from 925, and what it keeps is the composition of the page (ADR 0015.134) |
| node-range | `src/node-range.ts` is the one check of a Node version against a range. `bin/setup.mjs` and the service installer both import it (ADR 0010.21) |
| update-hooks | `gitHooksDir` in `release/update.ts` is the one lookup of the hooks directory. The checkout record of the hook runner and the build-behind test of the service status stay apart, for the reasons in ADR 0009.34 |
| bin-logic | `appUrl` and `webRunning` in `service/index.ts` replace three copies of the address and two of the test (ADR 0009.33). The three backend sentences and the two-line dependency wiring stay in `bin`: see Discarded |
| action-result-mapper | Every refused result of a server action is built by `refused`, and `invalidInput` is the one mapper of a bad input. No `prepare` step throws an input error with a field, so each result is the same object as before |
| action-form | `useActionForm` holds the submit state that seven forms repeated. Each form keeps its own words. Checked against the base commit on a scratch install: the setup gate, three settings sections and the Connect X dialog show the same text for a refusal, a bad field and a success (ADR 0015.133) |
| style-roles | `alertBody`, `inlineError` and `textLink` in `styles.ts` name three class strings that twelve sites repeated character for character (ADR 0016.22) |
| small-idioms | `prefersReducedMotion` replaces the same media query at six sites, and `savePreferenceCookie` holds the cookie rule that two writers repeated |
| rule-copies | Four rules that had a second copy: the text keys of an export record (`src/record-text.ts`), the formats of a cookie and an API key (`secrets/formats.ts`), and the result limit and clip length (`packages/skill/corpus.mjs`) each have one home. A test binds the two lists of tracking parameters. ADR 0019.13 lists each rule that still has a copy, with the test that binds it or the reason that none does |
| quoted-text-keys | The owner chose one list. `readPostContent` and the skill's search now read the same four keys as ingest and discovery (`packages/engine/src/record-text.ts`), and the parity test has a post for the key `tweet`. This changes what scoring, Ask, Answer, topic proposals and the MCP search see for a post whose quoted text is under `tweet`. No old post is scored again |
| env-file-name | `src/secrets.ts` is now `src/env-file.ts` with `parseEnvFile` and `readEnvFile`. It parses `secrets.env` and `settings.env` (ADR 0008.8) |

Seven ids of the first list were split. Six of them have no row of their own now. `engine-scripts` became the decisions `engine-package-scripts` and `build-markdown-root`. `server-edge` became `request-guard`, `answer-reader` and `action-result-mapper`. `ndjson-client` became `request-guard` and `app-fetch`, and its store factory is the discarded `runner-store`. `corpus-screen-hooks` became `address-sync`, `ask-session-hook` and `corpus-screen-slices`. `ask-split` gave its guards to `request-guard`, and the rest is discarded. `web-small-dupes` became `app-fetch`, `shared-bits` and `small-idioms`, and the rest is discarded. The seventh, `style-roles`, kept its row for the exact matches, and the near matches are the decision `style-near-matches`.

## Queued

No task is queued. Each task of the first list is done, is a decision for the owner, or is discarded with its reason.

## Decisions that wait for the owner

| Id | Question | Recommendation |
|---|---|---|
| ci-checks | No workflow runs lint, typecheck or tests on a pull request. The repo is public, so Actions minutes are free, and every package comes from the public registry. | Add a `checks` workflow on pull requests. |
| retire-undo | `listUndo`, `undoChange` and `unpin` have had no caller outside tests since `9f92da6` removed the What changed panel. Most of the 224 lines of `evolve/undo.ts` serve only them. ADR 0002.12 to 0002.14 and 0007.17 to 0007.23 still describe undo as live. | Either bring the panel back or delete the code and the entries. This is a product choice. |
| engine-package-scripts | `packages/engine/package.json` has `sync` and `categorize` scripts that no doc and no root script uses, and they skip the node chooser. Without them, `bun run sync` inside `packages/engine` falls through to `/bin/sync`. The run deleted them, a review caught the change, and they are back. | Either delete them and accept that change, or point them at `with-node.mjs`. |
| web-quoted-text | The web app shows a quoted post, and searches it, from the `text` key of the stored record. The engine and the skill now read four keys (`full_text`, `text`, `content`, `tweet`), in that order. The web's keyword search also leaves out link descriptions, which the skill and Jev read. | Say if the web card and the web search should read the same four keys and the descriptions. It changes what a card shows for a record that has `full_text` and `text`. |
| tracking-params | The engine and the web app each list the tracking parameters to strip from a link, and the lists differ by six names: `packages/engine/src/links/canonical.ts:10` has `gclsrc`, `dclid`, `msclkid`, `igshid`, `si` and `ref`, and `apps/web/src/lib/post-links.ts:66` does not. A resource shows the engine's address and a post card shows the web's. | The web app takes the engine's list, or an ADR entry says why there are two. A merge changes link targets on cards. |
| compiler-bail | The React Compiler gives up on the whole `CorpusScreen` component, at the base commit and at the tip. The cause is the default value of a parameter of `selectTopic`, which has an optional chain. No lint rule reports it. | Move the default into the body. The screen then renders less often, which is a change in how the app behaves, so it needs a look. |
| style-near-matches | Three "soft button" class strings differ by one or two utilities, and `color-mix()` tints with no token appear on 27 lines of the web app. The notice card is the same string in two files but for a margin, and a fifth inline error has a margin before the shared string. The strings that were the same character for character already have one name (ADR 0016.22). | Decide in a design pass which near matches are one role, then give each a name or a token. A merge changes pixels. |
| button-rule | 51 raw `<button>` elements and 13 UI SDK `Button`s, sometimes in one file. No rule says when each applies. | Write the rule in `AGENTS.md` first. Migrating changes default styles, so it needs a design pass. |
| magpie-dir-name | `MAGPIE_DIR` means the clone directory in `install.sh` and the data directory in the skill. | Renaming either breaks a documented variable. Leave both and document the two meanings, or rename the installer's. |
| build-markdown-root | `bun run build:markdown` hard-codes `../../data` in the engine's package script, so it ignores `MAGPIE_ROOT` and, in a linked worktree, builds from the worktree's own empty `data/` and not from the main checkout's. | Route it through `paths()`. This changes what the command does in those two cases, so it is a fix with a release, not a refactor. |
| dead-sync-status | `readSyncStatus` in `sync/run.ts` reads `data/sync-status.json` when `bun run categorize` runs. ADR 0003.56 says nothing writes that file since the nightly job was retired. The owner's install has no such file. On an install that still has one, the stale file decides what the run records about X. | Delete the reader, the `Paths.syncStatus` key, its test and ADR 0003.26 and 0003.27. An install with a leftover file would then behave differently, so the owner decides. |

## Discarded

| Id | Why |
|---|---|
| ask-split, the rest | After the guards and the stream reader left, `lib/ask.ts` is the Ask protocol with both of its ends. They share the record type, so they stay in one module. |
| components-pure-halves | `post-layout.ts`, `sidebar-sections.ts` and `sidebar-width.ts` hold a preference's name, its parser and the code that writes it to the browser. The writer needs the DOM, so the module is interface code, and the server page may import it: the web layers allow routes to import components. Splitting each in two would trade one cohesive file for two. |
| engine-types-for-web | `AreaKind`, `TopicKind` and `RunStatus` have no type in the engine, only SQL text. The web snapshot reader is where store text becomes a type, so the types stay there (ADR 0013.59). |
| meta-upsert, default-model | The meta upsert is one line of SQL at two sites, one of them a prepared statement in a loop. The default model in `claude/cli.ts` and `claude/answer-model.ts` both read `CLAUDE` in `config.ts`, which is the one source. |
| bin-logic, the rest | The three sentences in `bin/magpie.mjs` that name the secret backend are three different sentences (one gives the path, one the reason, one both), so a shared label changes what the CLI prints. `bin/sync.mjs` and `bin/worker.mjs` each pass `x` and `secrets` to `runSync` in two lines, and they already share `categorizeDeps`: an entry point is the place that wires dependencies. |
| runner-store | Five modules hold a `Set` of listeners and a loop that calls them. That is all they share: the Ask and Answer runners hold a state object, the list's top store skips an equal value, the sidebar width writes a CSS variable, and the sidebar sections live in localStorage and also follow the `storage` event. A shared helper would save four lines a site and hide none of that. |
| web-small-dupes, the rest | The five clipboard writes each report in their own way (a toast and a flock event, a copied mark, a debug link). The four storage reads each have their own key and fallback. One "Mac check" tests the platform for a shortcut label, and the other reads the user agent for dev-tools text: they are two questions. |
| worker-alive-copies | The test for a live worker is in the engine (`packages/engine/src/service/index.ts`) and in `apps/web/src/lib/sync-state.ts`. The two differ only when the age of the heartbeat equals the limit to the millisecond. The web copy is in a pure module with unit tests, and one home would change that one millisecond. |
| delete-comment-skill | No comment is left for `/delete-comment` to move. The skill stays: it tells an agent what to do when the lint fails on a new comment. Nothing to decide. |
| child-process-runners | Five modules start a child process, each in its own way: the secret backends, the Claude CLI, Birdclaw, the service manager and the sync run. ADR 0008.11 and 0003.52 say why two of them are as they are, and the scan found no one signature that fits all five. |
| bin-checkjs | Type-checking `bin/*.mjs` raised 120 errors, and most need a JSDoc type, which the comment ban does not allow. The bin-imports test covers the failure that matters (ADR 0011.7). |
| paths-outside-config | `release/apply.ts` names the update record, its lock and its log outside `paths()`, and `service/index.ts` owns the logs directory and the port. Moving them into `paths()` would add keys to `config.ts` that modules loaded later then read. A web server that stays up across the pull holds the old `config.ts`, so the update notice would fail until the restart (ADR 0019.11). The gain is one fewer place that names three paths. |
| read-store-helper | Six sites open the store read-only, run and close. A helper is worth it only if one signature fits all six. It does not: `lib/sync-state.ts` is synchronous and takes `openStore` as an argument, the routes are asynchronous and catch differently, and the actions open read-write. |
| test-rule-audit | Every test file was scored with cccc against the code it runs. None tests code that scores 5 or less with no regular expression. |
| sidebar-two-stores | Closed sidebar sections live in localStorage and in a cookie. `DESIGN.md` records this as deliberate: the cookie lets the server render the first paint. |
| hidden-rule-view | "A topic is hidden when it or its area is hidden" is written in the membership view, in the web snapshot reader and in the skill. One SQL view could own it, but the schema baseline is frozen and the rule is one boolean. |
| schema-version-parity | The skill keeps its own copy of the schema version. Its tests build stores with the engine's real schema, so a version bump already fails them. |
