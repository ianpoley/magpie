# Working on Magpie

[Back to the README](../README.md)

## Commands

Run these from the repo root. [docs/usage.md](usage.md#commands) lists the setup, service and sync commands.

```bash
bun run dev        # web app on http://127.0.0.1:3000
bun run build      # production build of the web app
bun run lint       # the web app's lint, then lint:repo (comments, import boundaries, MAGPIE_ reads) and lint:docs (ADR and doc paths)
bun run typecheck
bun run test       # node --test across engine, skill, mcp, web and the lint rules
bun run site       # marketing site on http://127.0.0.1:3200
bun run site:build # marketing site into apps/site/dist
```

The dev server uses port 3000 and the installed service uses 3030, so both can run at the same time. In a linked git worktree, the dev server shows your real corpus. Read [Things to know](usage.md#things-to-know) before you edit data there.

## Project layout

```
install.sh        # one-command installer: Bun, clone or update, then setup
apps/web/         # @magpie/web: the Next.js corpus screen
apps/site/        # @magpie/site: the marketing site, two static pages with no framework
packages/engine/  # @magpie/engine: sync, export, categorize, worker, service installer
packages/skill/   # the magpie Claude skill (symlinked into ~/.claude/skills)
docs/adr/         # decisions the code cannot state, one file per subsystem
docs/architecture/ # the map: workspaces, layers, where state lives, the checks
eslint-rules/     # the repo's own lint rules and the table of import boundaries
docs/plans/       # implementation plans
docs/solutions/   # solved problems and tooling decisions
data/             # generated: raw JSON + normalized JSONL   (gitignored)
markdown/         # generated: one .md per post              (gitignored)
state/            # corpus.sqlite: your edits live here      (gitignored, not regenerated)
logs/             # sync and service logs                    (gitignored)
```

## Commits and releases

Every push to `main` can publish a release, and the commit messages decide the version:

| Prefix | Release |
|---|---|
| `feat:` | minor (`v0.2.0` → `v0.3.0`) |
| `fix:`, `perf:` | patch (`v0.2.0` → `v0.2.1`) |
| `feat!:`, or a `BREAKING CHANGE:` footer | major from 1.0; minor below 1.0 |
| `docs:`, `refactor:`, `chore:`, `test:` | none |

A misspelled prefix such as `Feat:` or `feature:` makes no release. Merge PRs by rebasing, so each commit keeps its message. Users see the new version in the sidebar's update row. The decision is in [ADR 0009.26](adr/0009-engine-service.md).

## Read next

| Read | For |
|---|---|
| [CONCEPTS.md](../CONCEPTS.md) | Domain vocabulary: X session, secret backend, worker, run lock |
| [docs/architecture/README.md](architecture/README.md) | The architecture map: what each part owns, which way imports go, where state lives |
| [packages/engine/README.md](../packages/engine/README.md) | Sync pipeline, categorization stages, output formats |
| [packages/engine/SETUP.md](../packages/engine/SETUP.md) | Each setup step by hand, update and remove |
| [apps/web/README.md](../apps/web/README.md) | Everything on the screen, code layout, checks |
| [apps/web/AGENTS.md](../apps/web/AGENTS.md) and [DESIGN.md](../apps/web/DESIGN.md) | Framework, component and design-system rules |
| [apps/site/README.md](../apps/site/README.md) | The marketing site: scenes, sample library, screenshots, deploy |
| [CLAUDE.md](../CLAUDE.md) | Rules for tests, code comments and module boundaries |
