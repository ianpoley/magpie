import { KIND, type Formation, type Rect, type Roster } from "./formations.ts";
import { createGold } from "./gold.ts";
import { createRenderer } from "./renderer.ts";
import { MAX_BURSTS, MAX_NESTS, MAX_WORDS } from "./shaders.ts";

export type Moment = { from: Formation; to: Formation; mix: number };
export type Burst = { x: number; y: number; force: number; reach: number };

const SLOTS = { view: 0, flight: 4, mood: 8, counts: 12, pointer: 16, gold: 20, from: 24, to: 36, bursts: 48 };
const WORDS = SLOTS.bursts + MAX_BURSTS * 4;
const NESTS = WORDS + MAX_WORDS * 4;
const INKS = NESTS + MAX_NESTS * 4;
const SKY_FLOATS = INKS + MAX_NESTS * 4;
const POINTER_FADE = 10;

export function createFlock(canvas: HTMLCanvasElement, count: number, birdCards: Roster) {
  const sky = new Float32Array(SKY_FLOATS);
  const renderer = createRenderer(canvas, count, birdCards, sky);
  if (!renderer) return null;
  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0 };
  const gold = createGold();
  let flying = count;
  let waiting = 0;
  let led: Formation | null = null;
  let ledTop = 0;

  function follow(formation: Formation, top: number, tall: number) {
    const moved = led === formation ? top - ledTop : 0;
    led = formation;
    ledTop = top;
    return Math.abs(moved) < tall * 1.5 ? moved : 0;
  }

  function seat(slot: number, { kind, shape, more }: Formation, rect: Rect) {
    sky[slot] = rect.left;
    sky[slot + 1] = rect.top;
    sky[slot + 2] = rect.width;
    sky[slot + 3] = rect.height;
    sky.set(shape, slot + 4);
    sky.set(more, slot + 8);
    sky[slot + 11] = kind;
  }

  return {
    pointer,
    resize(width: number, height: number, ratio: number) {
      sky[SLOTS.view] = width;
      sky[SLOTS.view + 1] = height;
      renderer.resize(width, height, ratio);
    },
    nest(index: number, x: number, y: number, radius: number, ink: [number, number, number]) {
      sky.set([x, y, radius], NESTS + index * 4);
      sky.set(ink, INKS + index * 4);
    },
    feel(topic: number, found: number, nightAbove: number, nightBelow: number) {
      sky[SLOTS.mood] = topic;
      sky[SLOTS.mood + 1] = found;
      sky[SLOTS.mood + 2] = nightAbove;
      sky[SLOTS.mood + 3] = nightBelow;
    },
    forgetWords: () => void (sky[SLOTS.counts] = 0),
    avoid(left: number, top: number, width: number, height: number) {
      const known = sky[SLOTS.counts];
      if (known >= MAX_WORDS) return;
      const slot = WORDS + known * 4;
      sky[slot] = left;
      sky[slot + 1] = top;
      sky[slot + 2] = left + width;
      sky[slot + 3] = top + height;
      sky[SLOTS.counts] = known + 1;
    },
    burst(burst: Burst) {
      const { x, y, force, reach } = burst;
      gold.shove(burst);
      if (waiting < MAX_BURSTS) sky.set([x, y, force, reach], SLOTS.bursts + waiting++ * 4);
    },
    goldAt: () => gold.seenAt(sky[SLOTS.view], sky[SLOTS.view + 1]),
    thin: () => void (flying = Math.max(500, Math.floor(flying * 0.7))),
    frame({ from, to, mix }: Moment, scroll: number, seconds: number, dt: number, still: boolean) {
      const fromRect = from.anchor(scroll);
      const toRect = from === to ? fromRect : to.anchor(scroll);
      seat(SLOTS.from, from, fromRect);
      seat(SLOTS.to, to, toRect);
      sky[SLOTS.view + 2] = seconds;
      sky[SLOTS.view + 3] = dt;
      sky[SLOTS.flight] = mix;
      sky[SLOTS.flight + 1] = follow(mix < 0.5 ? from : to, (mix < 0.5 ? fromRect : toRect).top, sky[SLOTS.view + 1]);
      sky[SLOTS.flight + 2] = still ? 1 : 0;
      sky[SLOTS.counts + 1] = waiting;
      sky[SLOTS.pointer] = pointer.x;
      sky[SLOTS.pointer + 1] = pointer.y;
      sky[SLOTS.pointer + 2] = pointer.vx;
      sky[SLOTS.pointer + 3] = pointer.vy;
      gold.fly(from === to && from.kind === KIND.hunt, sky[SLOTS.view], sky[SLOTS.view + 1], seconds, dt, pointer, still);
      sky[SLOTS.gold] = gold.bird.x;
      sky[SLOTS.gold + 1] = gold.bird.y;
      sky[SLOTS.gold + 2] = gold.bird.held;
      renderer.frame(flying);
      waiting = 0;
      const fade = Math.exp(-dt * POINTER_FADE);
      pointer.vx *= fade;
      pointer.vy *= fade;
    },
  };
}

export type Flock = NonNullable<ReturnType<typeof createFlock>>;
