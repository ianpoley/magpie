import { TOPICS } from "../sample/library.ts";
import { createFlock, type Moment } from "./flock/flock.ts";
import { clusters, ledge, picture, rgb, ring, seeded, swarm, type Formation } from "./flock/formations.ts";
import { createRenderer } from "./flock/renderer.ts";
import { magpiePicture, wordPicture } from "./flock/sprite.ts";

export const BIRDS = 1600;
const GOLD_BIRD = 0;
const SLOW_FRAME_MS = 40;
const TAP_SLOP = 10;

export const mood = { topic: -1, found: 0, hunting: false, goldX: 0, goldY: 0 };

const AREA_INKS: Record<string, string> = { "Frontend & Design": "#c2542c", "Coding Agents": "#2d6fc0", "Data & Backend": "#127d73", Graphics: "#7a52c7", "Everything Else": "#c23a68" };

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;

function topicOfEachBird(): Uint8Array {
  const random = seeded(5);
  const total = TOPICS.reduce((sum, topic) => sum + topic.size, 0);
  return Uint8Array.from({ length: BIRDS }, () => {
    let left = random() * total;
    return Math.max(0, TOPICS.findIndex((topic) => (left -= topic.size) < 0));
  });
}

function hunt(): Formation {
  const crowd = swarm(BIRDS, { seed: 3, width: 0.6, height: 0.5, size: 15 });
  const gold = rgb("#f6b21b");
  return {
    ...crowd,
    place(bird, seconds, rect, spot) {
      crowd.place(bird, seconds, rect, spot);
      if (bird !== GOLD_BIRD) return;
      const t = seconds * 0.42;
      spot.x = rect.width * (0.5 + 0.35 * Math.sin(t * 1.3 + 1));
      spot.y = rect.height * (0.56 + 0.3 * Math.sin(t * 2.1));
      spot.z = 290;
      spot.size = 25;
      [spot.r, spot.g, spot.b] = gold;
      spot.tint = 0.95;
    },
  };
}

function formations(): Record<string, Formation> {
  const stage = (id: string) => find(`#${id} [data-stage]`);
  const over = (id: string) => () => stage(id).getBoundingClientRect();
  const largest = Math.max(...TOPICS.map((topic) => topic.size));
  const nests = [...document.querySelectorAll<HTMLElement>("[data-nest]")]
    .sort((a, b) => Number(a.dataset.nest) - Number(b.dataset.nest))
    .map((button) => ({ element: button.querySelector<HTMLElement>(".nest")!, share: Number(button.dataset.size) / largest, ink: rgb(AREA_INKS[TOPICS[Number(button.dataset.nest)].area]) }));
  return {
    perch: picture(BIRDS, over("top"), magpiePicture(), { seed: 1, perched: false }),
    lost: hunt(),
    topics: clusters(BIRDS, stage("topics"), nests, topicOfEachBird(), () => mood.topic),
    search: ring(BIRDS, stage("search"), () => mood.found),
    app: ledge(BIRDS, stage("app"), innerWidth < 640 ? 13 : 17),
    ask: picture(BIRDS, over("ask"), wordPicture("?", "#f5bd3a"), { seed: 4, perched: false }),
    agents: picture(BIRDS, over("agents"), wordPicture(">_", "#f5bd3a"), { seed: 6, perched: false }),
    local: picture(BIRDS, over("local"), wordPicture("127.0.0.1", "#fff0cf"), { seed: 8, perched: false }),
    dawn: swarm(BIRDS, { seed: 33, width: 0.5, height: 0.34, size: 14 }),
    calm: swarm(BIRDS, { seed: 60, width: 0.85, height: 0.1, size: 7, rise: -0.62 }),
    home: picture(BIRDS, over("install"), magpiePicture(), { seed: 9, perched: false }),
  };
}

type Scene = { formation: Formation; arrive: number; leave: number; top: number; night: number };

function survey(all: Record<string, Formation>): Scene[] {
  const tall = innerHeight;
  return [...document.querySelectorAll<HTMLElement>("[data-scene]")].map((element) => {
    const rect = element.getBoundingClientRect();
    const top = rect.top + scrollY;
    const stage = element.querySelector("[data-stage]")?.getBoundingClientRect();
    const pinned = element.classList.contains("tall") && rect.height > tall * 1.4;
    const stageTop = pinned || !stage ? top : stage.top + scrollY - tall * 0.75 + Math.min(stage.height, tall) * 0.4;
    const stageEnd = pinned || !stage ? top + rect.height - tall : stage.bottom + scrollY - tall * 0.35;
    return { formation: all[element.dataset.scene!], arrive: Math.max(0, stageTop), leave: Math.max(0, stageEnd), top, night: Number(element.dataset.night) };
  });
}

function momentAt(scenes: Scene[], at: number): Moment {
  const next = scenes.findIndex((scene) => scene.arrive > at);
  const last = scenes[scenes.length - 1].formation;
  if (next === 0) return { from: scenes[0].formation, to: scenes[0].formation, mix: 0 };
  if (next < 0) return { from: last, to: last, mix: 0 };
  const from = scenes[next - 1];
  const to = scenes[next];
  const start = Math.min(from.leave, to.arrive - innerHeight * 0.35);
  const mix = Math.min(1, Math.max(0, (at - start) / (to.arrive - start)));
  return mix === 0 ? { from: from.formation, to: from.formation, mix: 0 } : { from: from.formation, to: to.formation, mix };
}

function nightAt(turns: { top: number; bottom: number; to: number }[], y: number): number {
  let night = 0;
  for (const turn of turns) {
    const through = Math.min(1, Math.max(0, (y - turn.top) / (turn.bottom - turn.top)));
    night += (turn.to - night) * through;
  }
  return night;
}

export function launch() {
  const canvas = document.querySelector<HTMLCanvasElement>("#sky")!;
  const page = document.documentElement.classList;
  const renderer = createRenderer(canvas, BIRDS);
  if (!renderer) {
    page.add("grounded");
    return null;
  }
  const flock = createFlock(BIRDS, renderer);
  const all = formations();
  const calmer = matchMedia("(prefers-reduced-motion: reduce)");
  const gold = find("[data-gold]");
  const words = [...document.querySelectorAll<HTMLElement>("[data-shy]")];
  let ratio = Math.min(devicePixelRatio, innerWidth < 640 ? 2 : 1.75);
  let scenes: Scene[] = [];
  let turns: { top: number; bottom: number; to: number }[] = [];
  let before = 0;
  let clock = 0;
  let slow = 0;
  let running = 0;
  let grounded = false;

  const measure = () => {
    renderer.resize(canvas.clientWidth, canvas.clientHeight, ratio);
    scenes = survey(all);
    turns = [...document.querySelectorAll<HTMLElement>(".turn")].map((element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top + scrollY, bottom: rect.bottom + scrollY, to: element.classList.contains("to-dusk") ? 1 : 0 };
    });
    if (calmer.matches) requestAnimationFrame(tick);
  };

  const lighten = (elapsed: number) => {
    slow = elapsed > SLOW_FRAME_MS && elapsed < 200 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 40) return;
    slow = 0;
    if (ratio > 1) {
      ratio = Math.max(1, ratio * 0.75);
      measure();
    } else flock.thin();
  };

  const trackGold = (moment: Moment) => {
    mood.hunting = moment.from === all.lost && moment.to === all.lost;
    if (!mood.hunting) return;
    const [x, y] = flock.where(GOLD_BIRD);
    mood.goldX = x;
    mood.goldY = y;
    gold.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };

  function tick(now: number) {
    if (grounded) return;
    const elapsed = now - before;
    const dt = Math.min(0.033, elapsed / 1000);
    before = now;
    clock += calmer.matches ? 0 : dt;
    const moment = momentAt(scenes, scrollY);
    flock.avoid(words.map((element) => element.getBoundingClientRect()).filter((rect) => rect.bottom > -60 && rect.top < innerHeight + 60 && rect.height > 0));
    flock.frame(moment, clock + 20, dt, [nightAt(turns, scrollY), nightAt(turns, scrollY + innerHeight)], calmer.matches);
    trackGold(moment);
    lighten(elapsed);
    if (!calmer.matches && !document.hidden) running = requestAnimationFrame(tick);
  }

  const wake = () => {
    cancelAnimationFrame(running);
    before = performance.now();
    running = requestAnimationFrame(tick);
  };

  measure();
  new ResizeObserver(measure).observe(document.body);
  addEventListener("resize", measure, { passive: true });
  document.addEventListener("visibilitychange", wake);
  calmer.addEventListener("change", wake);
  addEventListener("scroll", () => calmer.matches && wake(), { passive: true });

  addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    flock.pointer.vx = event.clientX - flock.pointer.x;
    flock.pointer.vy = event.clientY - flock.pointer.y;
    if (Math.abs(flock.pointer.vx) > 400) flock.pointer.vx = flock.pointer.vy = 0;
    flock.pointer.x = event.clientX;
    flock.pointer.y = event.clientY;
  }, { passive: true });
  document.addEventListener("pointerleave", () => (flock.pointer.x = -9999));

  let pressed = { x: 0, y: 0 };
  addEventListener("pointerdown", (event) => (pressed = { x: event.clientX, y: event.clientY }), { passive: true });
  addEventListener("pointerup", (event) => {
    if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > TAP_SLOP) return;
    flock.burst({ x: event.clientX, y: event.clientY, force: 1500, reach: 320 });
  }, { passive: true });

  canvas.addEventListener("webglcontextlost", () => {
    grounded = true;
    page.replace("flying", "grounded");
    gold.hidden = true;
  });

  page.add("flying");
  wake();
  return flock;
}
