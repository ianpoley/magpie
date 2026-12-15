import { mkdir, readdir, rm } from "node:fs/promises";
import { basename, extname, join } from "node:path";

import { avatar } from "./sample/art.ts";
import { AUTHORS } from "./sample/library.ts";
import { INKS, magpiePicture } from "./src/flock/sprite.ts";
import { FRAGMENTS } from "./src/fragments.ts";

const here = import.meta.dir;
const out = join(here, "dist");

const siteUrl = (process.env.SITE_URL ?? "").replace(/\/$/, "");
const base = siteUrl ? new URL(siteUrl).pathname.replace(/\/$/, "") : "";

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

type Page = { source: string; script: string; path: string; facts: Record<string, unknown> };

const PAGES: Page[] = [
  {
    source: "index.html",
    script: "main",
    path: "/",
    facts: {
      "@type": "SoftwareApplication",
      name: "Magpie",
      description: "Keeps a copy of your X bookmarks and likes on your own computer, sorts them into topics, and helps you find them again.",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "macOS, Linux",
      license: "https://opensource.org/license/mit",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      sameAs: "https://github.com/ianpoley/magpie",
    },
  },
  { source: "setup.html", script: "setup", path: "/setup/", facts: { "@type": "TechArticle", headline: "Set up Magpie on macOS or Linux" } },
];

async function agentPrompt(): Promise<string> {
  const prompts = await Bun.file(join(here, "../../docs/agents.md")).text();
  const prompt = prompts.split("## Set up Magpie on this machine")[1]?.match(/```text\n([\s\S]*?)\n```/)?.[1];
  if (!prompt) throw new Error("docs/agents.md has no setup prompt for the setup page");
  return Bun.escapeHTML(prompt);
}

function head({ path, facts }: Page): string {
  if (!siteUrl) return "";
  const address = `${siteUrl}${path}`;
  const data = { "@context": "https://schema.org", ...facts, url: address, image: `${siteUrl}/og.png` };
  return [
    `<link rel="canonical" href="${address}" />`,
    `<meta property="og:url" content="${address}" />`,
    `<meta property="og:image" content="${siteUrl}/og.png" />`,
    `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="A pixel-art magpie made of hundreds of small magpies, next to the words: Find that post you saved on X." />`,
    `<script type="application/ld+json">${JSON.stringify(data)}</script>`,
  ].join("\n    ");
}

async function build(): Promise<void> {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const urls = await assets();
  const linked = (text: string) =>
    text.replace(/asset:([\w.-]+)/g, (_, name: string) => {
      const url = urls.get(name);
      if (!url) throw new Error(`No asset is named ${name}`);
      return `${base}${url}`;
    });

  const bundle = await Bun.build({ entrypoints: ["main.ts", "setup.ts", "style.css"].map((name) => join(here, "src", name)), outdir: join(out, "assets"), minify: true, naming: "[name].[hash].[ext]", external: ["asset:*"] });
  if (!bundle.success) throw new AggregateError(bundle.logs, "The bundle failed");
  const bundled = (name: string, type: string) => bundle.outputs.find((file) => basename(file.path).startsWith(`${name}.`) && file.path.endsWith(type))!;
  const style = bundled("style", ".css");
  const css = await style.text();
  const prompt = await agentPrompt();
  const parts: Record<string, string> = {
    header: await Bun.file(join(here, "src/header.html")).text(),
    footer: await Bun.file(join(here, "src/footer.html")).text(),
    ...Object.fromEntries(Object.entries(FRAGMENTS).map(([name, render]) => [name, render()])),
  };
  for (const page of PAGES) {
    let html = await Bun.file(join(here, "src", page.source)).text();
    for (const [name, part] of Object.entries(parts)) html = html.replace(`<!--${name}-->`, () => part);
    html = html
      .replace(/(href|src)="\//g, `$1="${base}/`)
      .replace("<!--site-head-->", () => head(page))
      .replace("<!--site-style-->", () => `<style>${css}</style>`)
      .replace("<!--site-script-->", `<script type="module" src="${base}/assets/${basename(bundled(page.script, ".js").path)}"></script>`)
      .replace(/\n\s+/g, "\n")
      .replace("<!--agent-prompt-->", () => prompt);
    const finished = linked(html);
    const astray = [...finished.matchAll(/(?:href|src|srcset)="(\/[^"]*)"/g)].find(([, path]) => !path.startsWith(`${base}/`));
    if (astray) throw new Error(`${page.source} links to ${astray[1]}, which is outside ${base}/`);
    await Bun.write(join(out, page.path, "index.html"), finished);
  }
  await rm(style.path);

  for (const name of await readdir(join(here, "public"))) await Bun.write(join(out, name), Bun.file(join(here, "public", name)));
  const sitemap = siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : "";
  await Bun.write(join(out, "robots.txt"), `User-agent: *\nAllow: /\n${sitemap}`);
  if (siteUrl) await Bun.write(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${PAGES.map(({ path }) => `<url><loc>${siteUrl}${path}</loc></url>`).join("")}</urlset>\n`);
  else console.warn("SITE_URL is not set, so this build has no canonical link, share image or sitemap.");
}

await build();

if (process.argv.includes("--serve")) {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: Number(process.env.PORT ?? 3200),
    async fetch(request) {
      const asked = new URL(request.url).pathname;
      if (!asked.startsWith(`${base}/`)) return Response.redirect(`${base}/`);
      const path = asked.slice(base.length);
      const file = Bun.file(join(out, path.endsWith("/") ? `${path}index.html` : path));
      return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
    },
  });
  console.log(`Magpie site on ${new URL(`${base}/`, server.url)}`);
}
