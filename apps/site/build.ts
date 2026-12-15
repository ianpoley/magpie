import { mkdir, readdir, rm } from "node:fs/promises";
import { basename, extname, join } from "node:path";

import { avatar } from "./sample/art.ts";
import { AUTHORS } from "./sample/library.ts";
import { INKS, magpiePicture } from "./src/flock/sprite.ts";
import { FRAGMENTS } from "./src/fragments.ts";

const here = import.meta.dir;
const out = join(here, "dist");

const siteUrl = (process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")).replace(/\/$/, "");

function markSvg(): string {
  const { width, height, cells } = magpiePicture();
  const squares = cells.map(({ x, y, ink }) => `<path fill="${ink === INKS.K ? "#0d1526" : ink}" d="M${x} ${y}h1v1h-1z"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${squares}</svg>`;
}

async function assets(): Promise<Map<string, string>> {
  const files = new Map<string, Uint8Array | string>([["mark.svg", markSvg()]]);
  for (const key of Object.keys(AUTHORS)) files.set(`avatar-${key}.svg`, avatar(key));
  for (const name of await readdir(join(here, "src/assets"))) files.set(name, await Bun.file(join(here, "src/assets", name)).bytes());
  const urls = new Map<string, string>();
  for (const [name, body] of files) {
    const type = extname(name);
    const url = `/assets/${basename(name, type)}.${Bun.hash(body).toString(36).slice(0, 8)}${type}`;
    await Bun.write(join(out, url), body);
    urls.set(name, url);
  }
  return urls;
}

function head(): string {
  if (!siteUrl) return "";
  const facts = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Magpie",
    url: `${siteUrl}/`,
    description: "Archives your X bookmarks and likes on your own machine, sorts them into topics, and makes them searchable for you and your coding agents.",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "macOS, Linux",
    image: `${siteUrl}/og.png`,
    sameAs: "https://github.com/ianpoley/magpie",
  };
  return [
    `<link rel="canonical" href="${siteUrl}/" />`,
    `<meta property="og:url" content="${siteUrl}/" />`,
    `<meta property="og:image" content="${siteUrl}/og.png" />`,
    `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="A pixel-art magpie made of hundreds of small magpies, next to the words: Find that post you saved on X." />`,
    `<script type="application/ld+json">${JSON.stringify(facts)}</script>`,
  ].join("\n    ");
}

export async function build(): Promise<void> {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const urls = await assets();
  const linked = (text: string) =>
    text.replace(/asset:([\w.-]+)/g, (_, name: string) => {
      const url = urls.get(name);
      if (!url) throw new Error(`No asset is named ${name}`);
      return url;
    });

  const bundle = await Bun.build({ entrypoints: [join(here, "src/main.ts"), join(here, "src/style.css")], outdir: join(out, "assets"), minify: true, naming: "[name].[hash].[ext]", external: ["asset:*"] });
  if (!bundle.success) throw new AggregateError(bundle.logs, "The bundle failed");
  const script = bundle.outputs.find((file) => file.path.endsWith(".js"))!;
  const style = bundle.outputs.find((file) => file.path.endsWith(".css"))!;

  let html = await Bun.file(join(here, "src/index.html")).text();
  for (const [name, render] of Object.entries(FRAGMENTS)) html = html.replace(`<!--${name}-->`, () => render());
  html = html
    .replace("<!--site-head-->", head)
    .replace("<!--site-style-->", `<style>${await style.text()}</style>`)
    .replace("<!--site-script-->", `<script type="module" src="/assets/${basename(script.path)}"></script>`)
    .replace(/\n\s+/g, "\n");
  await Bun.write(join(out, "index.html"), linked(html));
  await rm(style.path);

  for (const name of await readdir(join(here, "public"))) await Bun.write(join(out, name), Bun.file(join(here, "public", name)));
  const sitemap = siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : "";
  await Bun.write(join(out, "robots.txt"), `User-agent: *\nAllow: /\n${sitemap}`);
  if (siteUrl) await Bun.write(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${siteUrl}/</loc></url></urlset>\n`);
  else console.warn("SITE_URL is not set, so this build has no canonical link, share image or sitemap.");
}

await build();

if (process.argv.includes("--serve")) {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: Number(process.env.PORT ?? 3200),
    async fetch(request) {
      const path = new URL(request.url).pathname;
      const file = Bun.file(join(out, path === "/" ? "index.html" : path));
      return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
    },
  });
  console.log(`Magpie site on ${server.url}`);
}
