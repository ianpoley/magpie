# Magpie's marketing site

One static page. It's plain HTML, CSS and TypeScript, bundled by Bun, with a small WebGL2 flock.

```bash
bun run site         # build and serve on http://127.0.0.1:3200 (PORT changes it; restart after an edit)
bun run site:build   # write apps/site/dist
```

## Deploy

`dist` is a folder of static files, so any static host works. Set `SITE_URL` when you build, for example `SITE_URL=https://magpie.example bun run site:build`. Without it, the page has no canonical link, share image or sitemap.

On Vercel, create a project with `apps/site` as its root directory. `vercel.json` has the rest, and the production domain is picked up on its own.

Use `chore:` or `docs:` for commits that change only the site. A `feat:` or `fix:` publishes a new version of the app.

## Layout

| Path | What it holds |
|---|---|
| `src/index.html` | The page and all its copy |
| `src/fragments.ts` | Parts made from the sample library at build time |
| `src/style.css` | Styles, the sky and the scroll timelines |
| `src/scenes.ts` | Which formation goes with which section, and the frame loop |
| `src/flock/` | The bird sprites, formations, physics and drawing |
| `src/main.ts`, `src/demo.ts` | Buttons, the gold bird and the search demo |
| `sample/` | The invented library, and a server that runs the real app on it |

## The idea

The page is one day. The sky runs from dawn to night and back as you scroll, in the app's own colours. A flock of 1,600 pixel magpies, one for each post in the sample library, acts out each section: it's a mess you have to search, then it sorts itself into topics, circles a search, roosts on the app, and spells `?`, `>_` and `127.0.0.1`.

To add a section with a formation, give it `data-scene`, `data-night` (1 on a dark sky) and an element with `data-stage` where the birds go. Then name the formation in `formations()` in `src/scenes.ts`. Put `data-shy` on its text.

## Retake the screenshots

Run `bun run build`, then `bun run --filter @magpie/site sample`. It starts the real app on http://127.0.0.1:3140 with the invented library, a stand-in for Jev and a stand-in for Claude. It never touches your own posts, keys or services, and costs nothing.

Save the captures in `src/assets` at twice the size they show at, as WebP. The file names say the view and the width.

## Fonts

Bricolage Grotesque and Hanken Grotesk, the same two as the app, under the SIL Open Font License.
