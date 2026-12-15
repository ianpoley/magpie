import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright-core");

const APP = process.env.APP_URL ?? "http://127.0.0.1:3140/";
const SITE = process.env.SITE_PREVIEW ?? "http://127.0.0.1:3200/";
const FIRST_RUN = process.env.FIRST_RUN_URL ?? "http://127.0.0.1:3141/";
const QUESTION = "How do I use scroll animation without annoying people?";
const WORDS = "make a page feel alive";
const assets = join(import.meta.dirname, "../src/assets");
const shots = mkdtempSync(join(tmpdir(), "magpie-shots-"));
const browser = await chromium.launch({ channel: "chrome" });

const webp = (from, to, width) => execFileSync("cwebp", ["-quiet", "-q", "82", ...(width ? ["-resize", String(width), "0"] : []), join(shots, from), "-o", join(assets, to)]);

const hideDistractions = (page) =>
  page.evaluate(() => {
    for (const sky of document.querySelectorAll(".flock-sky")) sky.style.visibility = "hidden";
    for (const element of document.querySelectorAll("p, div, button, li")) if (element.children.length < 3 && element.textContent.trim().startsWith("The keychain isn")) element.remove();
    for (const dot of document.querySelectorAll("[class*=bg-like]")) if (dot.getBoundingClientRect().width < 10 && dot.getBoundingClientRect().x < 440) dot.remove();
    document.activeElement?.blur();
  });

async function openApp(options, sidebar) {
  const context = await browser.newContext({ deviceScaleFactor: 2, ...options });
  if (sidebar) await context.addInitScript((width) => localStorage.setItem("magpie:sidebar-width", width), sidebar);
  const page = await context.newPage();
  return { page, home: () => page.goto(APP, { waitUntil: "networkidle" }).then(() => page.waitForTimeout(2500)) };
}

const snap = async (page, name, clip) => {
  await hideDistractions(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(shots, name), clip });
};

async function views(options, place) {
  const { page, home } = await openApp(options);
  await home();
  await snap(page, "view.png");
  place("posts");
  await page.getByText("Resources", { exact: true }).last().click();
  await page.waitForTimeout(1200);
  await snap(page, "view.png");
  place("resources");
  await home();
  await page.getByLabel("Search saved posts, or find a topic").fill(WORDS);
  await page.waitForTimeout(600);
  await page.keyboard.press("ControlOrMeta+Enter");
  await page.waitForTimeout(4000);
  await snap(page, "view.png");
  place("find");
}

async function cards() {
  const { page, home } = await openApp({ viewport: { width: 1400, height: 760 } }, "372");
  const clip = { x: 0, y: 0, width: 372, height: 760 };
  await home();
  await snap(page, "card.png", clip);
  webp("card.png", "filters-card.webp");
  await page.getByRole("button", { name: "Ask", exact: true }).first().click();
  await page.waitForTimeout(800);
  await page.getByPlaceholder("Type a question…").fill(QUESTION);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(5000);
  await snap(page, "card.png", clip);
  webp("card.png", "answer-card.webp");
}

async function setupScreen() {
  const page = await browser.newPage({ viewport: { width: 1180, height: 700 }, deviceScaleFactor: 2 });
  await page.goto(FIRST_RUN, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(shots, "setup.png") });
  webp("setup.png", "setup-screen.webp", 1600);
  await page.screenshot({ path: join(shots, "setup.png"), clip: { x: 570, y: 73, width: 470, height: 495 } });
  webp("setup.png", "setup-screen-phone.webp");
}

const SHARE_STYLE = `.bar-links, .poke, .command, .fine { display: none !important }
  .bar { top: 36px } .bar nav { background: none; box-shadow: none; color: var(--ink); padding-left: 0 }
  .brand { font-size: 2.1rem } .brand img { width: 62px }
  .hero { min-height: 630px; height: 630px; padding: 90px 40px 30px 64px; grid-template-columns: 1fr 1.25fr }
  h1 { font-size: 88px } .lede { font-size: 24px; margin: 24px 0 0; line-height: 1.4 } .hero-bird { margin-top: 0 }`;

async function shareImage() {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(SITE, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: SHARE_STYLE });
  await page.evaluate(() => {
    document.querySelector(".lede").textContent = "Your bookmarks and likes, sorted into topics and searchable. On your own machine.";
    dispatchEvent(new Event("resize"));
  });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: join(import.meta.dirname, "../public/og.png") });
}

await views({ viewport: { width: 1440, height: 900 } }, (name) => [960, 1440, 2400].forEach((width) => webp("view.png", `${name}-${width}.webp`, width)));
await views({ viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true }, (name) => webp("view.png", `${name}-phone.webp`));
await cards();
await setupScreen();
await shareImage();
await browser.close();
