# ADR 0011: Command-line entry points

- Status: accepted
- Date: 2026-11-21

## Context

Magpie keeps no comments in its code. The decisions below used to be comments next to the code they explain. Each one records something the code cannot say by itself: why it was done this way, a rule from an outside system, or an invariant that must hold. Each entry names the file and the symbol it applies to, and links to where the comment last appeared, at commit `7ec16b3`.

When the code changes, update or remove the entry here in the same commit.

## Decisions

### `packages/engine/bin/categorize.mjs`

#### 0011.1 `categorize.mjs exit codes`

Exits 0 when the run reached its end, even if a stage failed or warned (the summary and the run row say which). Exits 1 when another run holds the lock or the run could not start, and 2 for a bad argument.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/bin/categorize.mjs#L9-L11)

### `packages/engine/bin/magpie.mjs`

#### 0011.2 `magpie.mjs exit codes`

Exits 0 on success, 1 when the command failed and 2 for a bad argument.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/bin/magpie.mjs#L5)

#### 0011.3 `service import guard`

A Node too old to run TypeScript would fail with a loader error; name the range instead.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/bin/magpie.mjs#L26)

### `packages/engine/bin/run-cli.mjs`

#### 0011.4 `categorizeDeps (lazy jev client)`

Built on first use: a missing API key then fails the tagging stage, not the whole run. The pending client is shared, so concurrent first asks read the secret store once. A failed read is not kept. The worker lives for days, so it calls `categorizeDeps` again for every run: a key added or replaced later, with secrets:set-jev or from the web app, is picked up by the next run without a restart.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/bin/run-cli.mjs#L48-L51)

### `packages/engine/bin/sync.mjs`

#### 0011.5 `sync.mjs exit codes`

Exits 0 when the run reached its end, even if a stage failed (the summary and the run row say which). Exits 1 when a run is already in progress, the run could not start, or it was stopped by SIGINT, SIGTERM or SIGHUP, and 2 for a bad argument. On one of those signals it does what the worker does on shutdown (0003.4): it kills any bird or Birdclaw process the run started and releases the run lock, so Ctrl-C leaves no tool running and the worker cannot start a second sync beside one.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/bin/sync.mjs#L5-L7)

### `packages/engine/test/bin-imports.test.ts`

#### 0011.7 `bin takes names from src with no type check`

The entry points in `bin` are plain `.mjs` files that load `src` with `await import()`. TypeScript does not check them, so a name that `src` renames or stops exporting fails only when the command runs. The test reads every `bin` file, finds each name it takes from a `src` module with `await import()`, and fails when the module does not export it. It does the same for a name that one `bin` file takes from another, with `import` or with `await import()`, by reading the other file's `export` lines, because importing a `bin` file would run it.

Type-checking `bin` with `checkJs` was tried on 2026-11-27. It raised 120 errors, and most need a JSDoc type to fix, which the comment ban does not allow. Renaming the entry points to `.ts` would break installed services and git hooks, which hold the `.mjs` paths.

### `packages/engine/src/terminal.ts`

#### 0011.6 `terminal output style`

Every command a person runs at a terminal (install.sh, setup, service, secrets, sync, categorize and the skill installer) uses one look: a dim rail (`┌ │ └`), a cyan `◇` per step and `◆` per question, and a green `✓`, yellow `▲` or red `✗` per result. `terminalUi` builds it and `install.sh` and `packages/skill/install.sh` repeat it in bash, since they run before Node is chosen.

Colour is decided per stream: `out` for stdout and `err` for stderr. A stream gets colour when it is a TTY and `TERM` is not `dumb`, or when `FORCE_COLOR` is set to anything but `0`. `NO_COLOR` always wins. So the after-pull log, the worker log, CI and anything piped get plain text with no escape codes.

Output is static lines only. A spinner or cursor move would corrupt those same log files. The `[sync]`, `[categorize]`, `[service]` and `[update]` prefixes stay for the same reason: they say which command wrote a line in a shared log.

Long-running children (bun install in setup, next build in service install) run with their output captured, and print it only when they fail.

`bunfig.toml` sets `[run] silent = true`, so `bun run <script>` does not echo the expanded script before its output.
