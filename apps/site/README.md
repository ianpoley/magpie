# Magpie's marketing site

Two static pages: the home page and the setup guide at `/setup/`. They're plain HTML, CSS and TypeScript, bundled by Bun, with a small WebGL2 flock.

```bash
bun run site         # build and serve on http://127.0.0.1:3200 (PORT changes it; restart after an edit)
bun run site:build   # write apps/site/dist
```

## Deploy

The site is on GitHub Pages at https://ianpoley.github.io/magpie/. `.github/workflows/site.yml` builds and publishes it when a change to the site reaches `main`. To publish by hand, run the Site workflow from the Actions tab.

`SITE_URL` is the address the build is for, path included. The workflow gets it from the Pages settings, so a custom domain set there needs no code change. Without it, the build is for the root of a domain and has no canonical link, share image or sitemap. To see the site as it's published: `SITE_URL=https://ianpoley.github.io/magpie bun run site`, then open http://127.0.0.1:3200/magpie/.

Use `chore:` or `docs:` for commits that change only the site. A `feat:` or `fix:` publishes a new version of the app.

## Layout

| Path | What it holds |
|---|---|
| `src/index.html`, `src/setup.html` | The two pages and their copy |
| `src/header.html`, `src/footer.html` | Shared by both pages |
| `src/fragments.ts` | Parts made from the sample library at build time |
| `src/style.css` | Styles, the sky and the scroll timelines |
| `src/scenes.ts` | Which formation goes with which section, and the frame loop |
| `src/flock/` | The bird sprites and formations, and the shaders that fly and draw them |
| `src/layout.ts` | Where each section sits, measured once per layout instead of once per frame |
| `src/main.ts`, `src/demo.ts`, `src/setup.ts`, `src/copy.ts` | Buttons, the gold bird and the search demo |
| `sample/` | The invented library, and a server that runs the real app on it |

## The idea

The page is one day. The sky runs from dawn to night and back as you scroll, in the app's own colours. A flock of pixel magpies acts out each section: it's a mess you have to search, then it sorts itself into topics, circles a search, roosts on the app, and spells `?`, `>_` and `127.0.0.1`.

To add a section with a formation, give it `data-scene`, `data-night` (1 on a dark sky) and an element with `data-stage` where the birds go. Then name the formation in `formations()` in `src/scenes.ts`. Put `data-shy` on its text.

## Who it's for

Anyone with a pile of X bookmarks, not only developers. Keep the sample library mixed (dinners, trips, money, sleep, with some AI and design), because the topics, the search demo, the Claude examples and the screenshots all come from it. Don't put a post count in the copy: it reads like one person's library.

## The setup guide

`src/setup.html` is the short version of [packages/engine/SETUP.md](../../packages/engine/SETUP.md). When setup changes, change both. The agent prompt on that page is read from [docs/agents.md](../../docs/agents.md) at build time, and the build fails if it isn't there.

## Retake the screenshots

Run `bun run build`, then `bun run --filter @magpie/site sample`. It starts the real app on http://127.0.0.1:3140 with the invented library, a stand-in for Jev and a stand-in for Claude. It never touches your own posts, keys or services, and costs nothing.

The setup screen needs a second copy with nothing connected: `node sample/serve.ts 3141 --fresh`, from `apps/site`.

With both of those and `bun run site` running, `node sample/capture.mjs` (from `apps/site`) retakes every screenshot and the share image. It needs Chrome, `cwebp` and `playwright-core`, which is not a dependency of this repo. Install it in any other folder and point `PLAYWRIGHT` at its `index.mjs`.

## Fonts

Bricolage Grotesque and Hanken Grotesk, the same two as the app, under the SIL Open Font License. `public/fonts-license.txt` is the license, and it ships with the page.
