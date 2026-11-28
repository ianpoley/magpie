# ADR 0010: Setup

- Status: accepted
- Date: 2026-11-21

## Context

Magpie keeps no comments in its code. The decisions below used to be comments next to the code they explain. Each one records something the code cannot say by itself: why it was done this way, a rule from an outside system, or an invariant that must hold. Each entry names the file and the symbol it applies to, and links to where the comment last appeared, at commit `7ec16b3`.

When the code changes, update or remove the entry here in the same commit.

## Decisions

### `packages/engine/bin/setup.mjs`

#### 0010.1 `setup.mjs (module)`

The first command after cloning. Bun runs this file, because Bun is the one tool a fresh machine is sure to have and a fresh clone has no node_modules yet. It installs the dependencies, finds a Node in the supported range (nvm and other version managers often put an older one first on PATH), then runs the setup walkthrough under that Node, so the services record it.

No dependencies: it has to run before `bun install`. Bun reads the TypeScript that it imports from `src`, and each of those modules imports nothing from `node_modules`.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/bin/setup.mjs#L5-L11)

#### 0010.21 `inRange`

One module, `packages/engine/src/node-range.ts`, checks a Node version against the `engines.node` range. Setup uses it to choose a Node, and the service installer uses it to refuse one. Before, each had its own copy, and the two read a range in different ways.

Bun runs this file, and Bun reads TypeScript, so the import at the top is safe before a Node is chosen. `node-range.ts` imports nothing, so it is also safe before `bun install`.

For a range that the check cannot read, such as `^26`, the installer stops with an error. Setup catches that one error and says that no version is in range, as its own copy did for `^26`. The old copy in setup was looser than the installer's. It gave an answer for many shapes that the installer refused: an empty range, a `v` before the number, a fourth part, a number such as `1e1`, and text after the part that decides, as in `>=25.x`. Setup now treats each of these as unreadable. The range comes from `package.json` in this repo, and it has none of these shapes.

### `packages/engine/package.json`

#### 0010.22 `categorize` and `sync` scripts of the engine package

`bun run sync` and `bun run categorize` typed inside `packages/engine` run the same entry points as the root scripts, under the Node that `with-node.mjs` chooses. The scripts stay because without them Bun falls through to a program of the same name on `PATH`, and `/bin/sync` is one. Until 2026-11-28 they ran `node` from `PATH`, which nvm and other version managers often set to an old Node. The owner chose the Node chooser.

### `packages/engine/src/service/index.ts`

#### 0010.10 `SetupCheck`

`fail` stops an install; `warn` is a supported but degraded setup.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/src/service/index.ts#L105)

#### 0010.11 `setupChecks`

Checks what magpie needs: a Node in the declared range, the pinned Birdclaw and bird, the Claude CLI (optional) and a usable OS secret store. The secret store is tried under a throwaway keychain service, so no magpie secret is touched and no backend is recorded. A wrong Node stops the checks there.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/src/service/index.ts#L114-L120)

### `packages/engine/src/setup/walkthrough.ts`

#### 0010.12 `WalkthroughDeps/walkthrough`

`bun run setup`: checks the machine, then takes each first-run step that is not done yet. At a terminal it asks before each one; with `yes` it takes the steps that hold no secret and replace nothing; with neither it only reports. A run on a machine that is already set up asks nothing.

Everything it touches comes in through `deps`, so tests drive it with fakes.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/src/setup/walkthrough.ts#L3-L10)

#### 0010.13 `WalkthroughDeps.secret`

Read with echo off; '' means skip.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/src/setup/walkthrough.ts#L18)

#### 0010.14 `SkillState`

`none`: no ~/.claude, so no Claude Code to give the skill to.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/src/setup/walkthrough.ts#L51)

#### 0010.15 `walkthrough`

A worktree borrows the main checkout's data and services; it only reports.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/packages/engine/src/setup/walkthrough.ts#L81)

### `packages/engine/src/setup/skill-link.ts`, added later

#### 0010.17 `skill-link`

The Claude skill link check moved out of `bin/magpie.mjs` into the engine, so the web Settings page reads the same `SkillState` the CLI does. The CLI imports it from here.

#### 0010.18 `focus step`

The web setup has a third step: show everything (the default) or only show my focus, with a free-text focus box. Only the web setup asks. The CLI walkthrough does not, because X is connected only in the web app. Discovery and evolve wait until a choice is recorded, and saving the choice requests a sync so the first discovery runs right away. Tagging still runs meanwhile.

#### 0010.19 Setup lock

`setup.mjs` takes `state/setup.lock` before anything else, including `bun install`, and waits up to 20 minutes when another setup holds it. An update started by the git hooks (0009.31) and a `bun run setup` typed right after `git pull` then run one after the other. The second one finds the build current and does not rebuild. `setup.mjs` imports `config.ts` and `lock.ts` for this. Both use only `node:` modules, so it still runs before `node_modules` exists.

### `packages/engine/src/setup/git-hooks.ts`

#### 0010.20 Updates after git pull

Once the services run, setup offers to write the update hooks. `--yes` writes them, because they replace nothing. A hook that Magpie wrote, marked by `MAGPIE_UPDATE_HOOK=1`, is rewritten without asking whenever its Bun or script path has changed. A hook someone else wrote is never touched. Setup lists the line to add to it instead. The hooks go where `git rev-parse --git-path hooks` points, so `core.hooksPath` is honored. They hold absolute paths, so a hook is written per machine and never committed. Each hook exits 0 when its Bun or script is missing: on an old branch without `after-pull.mjs`, a pull still works. `service uninstall` removes the hooks Magpie wrote, so a later pull doesn't try to update services that are gone.

