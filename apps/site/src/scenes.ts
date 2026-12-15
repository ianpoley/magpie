import { TOPICS } from "../sample/library.ts";
import { createFlock, type Flock, type Moment } from "./flock/flock.ts";
import { KIND, ledge, picture, rgb, roster, seeded, swarm, type Formation } from "./flock/formations.ts";
import { magpiePicture, wordPicture } from "./flock/sprite.ts";
import { anchorTo, place, topAt, type Placed } from "./layout.ts";

export const BIRDS = 1600;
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

const PICTURES = [
  { art: magpiePicture(), seed: 1 },
  { art: wordPicture("?", "#f5bd3a"), seed: 4 },
  { art: wordPicture(">_", "#f5bd3a"), seed: 6 },
  { art: wordPicture("127.0.0.1", "#fff0cf"), seed: 8 },
];

const stage = (id: string) => find(`#${id} [data-stage]`);

function tiltOf(section: Placed, tall: number): (scroll: number) => number {
  const enter = section.top - tall;
  const inside = Math.min(section.top, section.top + section.height - tall);
  const leave = Math.max(section.top, section.top + section.height - tall);
  const start = enter + (inside - enter) * 0.2;
  const end = inside + (leave - inside) * 0.25;
  return (scroll) => 1 - Math.min(1, Math.max(0, (scroll - start) / (end - start)));
}

function formations(size: { width: number; height: number }, tilts: boolean) {
  const stages = ["top", "topics", "search", "app", "ask", "agents", "local", "install"];
  const placed: Record<string, Placed> = {};
  let tilt = tiltOf(place(find("#app")), size.height);
  const at = (id: string) => anchorTo(() => placed[id]);
  const sky = { left: 0, top: 0, width: 0, height: 0 };
  const overhead = () => Object.assign(sky, size);
  const sill = at("app");
  const tiltedSill = (scroll: number) => {
    const rect = sill(scroll);
    const inset = rect.width * 0.05 * (tilts ? tilt(scroll) : 0);
    rect.left += inset;
    rect.width -= inset * 2;
    return rect;
  };
  const drawn = (id: string, index: number) => picture(at(id), PICTURES[index].art, index, BIRDS);
  const nowhere: [number, number, number] = [0, 0, 0];
  const all: Record<string, Formation> = {
    perch: drawn("top", 0),
    lost: { ...swarm(overhead, { seed: 3, width: 0.6, height: 0.5, size: 15 }), kind: KIND.hunt },
    topics: { kind: KIND.nests, anchor: at("topics"), shape: [0, 0, 0, 0], more: nowhere },
    search: { kind: KIND.ring, anchor: at("search"), shape: [0, 0, 0, 0], more: nowhere },
    app: ledge(tiltedSill, innerWidth < 640 ? 25 : 34),
    ask: drawn("ask", 1),
    agents: drawn("agents", 2),
    local: drawn("local", 3),
    dawn: swarm(overhead, { seed: 33, width: 0.5, height: 0.34, size: 14 }),
    calm: swarm(overhead, { seed: 60, width: 0.85, height: 0.1, size: 7, rise: -0.62 }),
    home: drawn("install", 0),
  };
  const measure = () => {
    for (const id of stages) placed[id] = place(stage(id));
    tilt = tiltOf(place(find("#app")), size.height);
  };
  measure();
  return { all, measure };
}

function settleNests(flock: Flock) {
  const origin = stage("topics").getBoundingClientRect();
  const largest = Math.max(...TOPICS.map((topic) => topic.size));
  for (const button of document.querySelectorAll<HTMLElement>("[data-nest]")) {
    const index = Number(button.dataset.nest);
    const rect = button.querySelector(".nest")!.getBoundingClientRect();
    const room = Math.min(rect.width, rect.height * 1.5) / 2;
    const radius = room * (0.42 + 0.58 * Math.sqrt(Number(button.dataset.size) / largest));
    flock.nest(index, rect.left - origin.left + rect.width / 2, rect.top - origin.top + rect.height / 2, radius, rgb(AREA_INKS[TOPICS[index].area]));
  }
}

type Scene = { formation: Formation; arrive: number; leave: number; top: number; night: number };

function survey(all: Record<string, Formation>): Scene[] {
  const tall = innerHeight;
  return [...document.querySelectorAll<HTMLElement>("[data-scene]")].map((element) => {
    const rect = element.getBoundingClientRect();
    const top = rect.top + scrollY;
    const stage = element.querySelector("[data-stage]")?.getBoundingClientRect();
    const pinned = element.classList.contains("tall") && rect.height > tall * 1.4;
    const formation = all[element.dataset.scene!];
    const stageTop = formation.kind === KIND.ledge ? stage!.top + scrollY - tall * 0.65 : pinned || !stage ? top : stage.top + scrollY - tall * 0.75 + Math.min(stage.height, tall) * 0.4;
    const stageEnd = pinned || !stage ? top + rect.height - tall : stage.bottom + scrollY - tall * 0.35;
    return { formation, arrive: Math.max(0, stageTop), leave: Math.max(0, stageEnd), top, night: Number(element.dataset.night) };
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
  const flock = createFlock(canvas, BIRDS, roster(BIRDS, topicOfEachBird(), PICTURES));
  if (!flock) {
    page.add("grounded");
    return null;
  }
  const calmer = matchMedia("(prefers-reduced-motion: reduce)");
  const size = { width: innerWidth, height: innerHeight };
  const { all, measure: measureStages } = formations(size, CSS.supports("animation-timeline: view()") && !calmer.matches);
  const gold = find("[data-gold]");
  const words = [...document.querySelectorAll<HTMLElement>("[data-shy]")];
  let ratio = Math.min(devicePixelRatio, innerWidth < 640 ? 2 : 1.75);
  let scenes: Scene[] = [];
  let placedWords: Placed[] = [];
  let turns: { top: number; bottom: number; to: number }[] = [];
  let before = 0;
  let clock = 0;
  let slow = 0;
  let running = 0;
  let grounded = false;

  const measure = () => {
    size.width = canvas.clientWidth;
    size.height = innerHeight;
    flock.resize(size.width, canvas.clientHeight, ratio);
    measureStages();
    settleNests(flock);
    placedWords = words.map(place);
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
    if (!mood.hunting || gold.hidden) return;
    const [x, y] = flock.goldAt();
    mood.goldX = x;
    mood.goldY = y;
    gold.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };

  const hushWords = (scroll: number) => {
    flock.forgetWords();
    placedWords.forEach((word, index) => {
      if (words[index].classList.contains("picked")) return;
      const top = topAt(word, scroll);
      if (word.height > 0 && top + word.height > -60 && top < size.height + 60) flock.avoid(word.left, top, word.width, word.height);
    });
  };

  function tick(now: number) {
    if (grounded) return;
    const elapsed = now - before;
    const dt = Math.min(0.033, Math.max(0, elapsed / 1000));
    const scroll = scrollY;
    before = now;
    clock += calmer.matches ? 0 : dt;
    const moment = momentAt(scenes, scroll);
    hushWords(scroll);
    flock!.feel(mood.topic, mood.found, nightAt(turns, scroll), nightAt(turns, scroll + size.height));
    flock!.frame(moment, scroll, clock + 20, dt, calmer.matches);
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
