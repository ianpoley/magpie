import type { Picture } from "./sprite.ts";

export type Rect = { left: number; top: number; width: number; height: number };

export type Spot = { x: number; y: number; z: number; size: number; faceX: number; faceZ: number; perched: number; r: number; g: number; b: number; tint: number };

export type Formation = { anchor: () => Rect; place: (bird: number, seconds: number, rect: Rect, spot: Spot) => void; shake?: number };

export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function rgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

const TAU = Math.PI * 2;

const viewport = (): Rect => ({ left: 0, top: 0, width: innerWidth, height: innerHeight });

type Scatter = { angle: Float32Array; reach: Float32Array; lift: Float32Array; pace: Float32Array };

function scatter(count: number, seed: number): Scatter {
  const random = seeded(seed);
  const fill = (make: () => number) => Float32Array.from({ length: count }, make);
  return { angle: fill(() => random() * TAU), reach: fill(() => Math.sqrt(random())), lift: fill(() => random() * 2 - 1), pace: fill(() => 0.7 + random() * 0.6) };
}

const plain = (spot: Spot) => {
  spot.perched = 0;
  spot.tint = 0;
};

export function swarm(count: number, options: { seed: number; width: number; height: number; size: number; rise?: number }): Formation {
  const s = scatter(count, options.seed);
  return {
    anchor: viewport,
    place(bird, seconds, rect, spot) {
      const t = seconds * 0.16 + options.seed;
      const turn = t * 0.9 + Math.sin(t * 1.7) * 0.8;
      const a = s.angle[bird] + turn * s.pace[bird];
      const reach = s.reach[bird] * (0.78 + 0.22 * Math.sin(a * 3 - t * 5));
      const wide = Math.cos(a) * reach * rect.width * options.width;
      const tall = Math.sin(a) * reach * rect.height * options.height;
      const lean = Math.sin(t * 0.8) * 0.35;
      spot.x = rect.width * (0.5 + 0.12 * Math.sin(t * 1.1)) + wide * Math.cos(lean) - tall * Math.sin(lean);
      spot.y = rect.height * (0.5 + (options.rise ?? 0) + 0.07 * Math.sin(t * 1.6)) + wide * Math.sin(lean) * 0.5 + tall + Math.sin(wide * 0.008 + t * 4) * 26;
      spot.z = s.lift[bird] * 260 * (1 - reach * 0.4);
      spot.size = options.size * (0.8 + s.pace[bird] * 0.3);
      spot.faceX = 1;
      spot.faceZ = 0;
      plain(spot);
    },
  };
}

export function picture(count: number, anchor: () => Rect, art: Picture, options: { seed: number; perched: boolean; fit?: number }): Formation {
  const random = seeded(options.seed);
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const perCell = count / art.cells.length;
  const side = Math.ceil(Math.sqrt(perCell));
  const at = new Float32Array(count * 7);
  order.forEach((bird, slot) => {
    const cell = art.cells[Math.min(art.cells.length - 1, Math.floor(slot / perCell))];
    const within = Math.floor(slot % perCell);
    const row = Math.floor(within / side);
    at.set([cell.x + ((within % side) + (row % 2 ? 0.75 : 0.25)) / side, cell.y + (row + 0.5) / Math.ceil(perCell / side), random() - 0.5, ...rgb(cell.ink), random() * TAU], bird * 7);
  });
  return {
    anchor,
    place(bird, seconds, rect, spot) {
      const scale = Math.min(rect.width / art.width, rect.height / art.height) * (options.fit ?? 1);
      const k = bird * 7;
      const sway = Math.sin(seconds * 1.4 + at[k + 6]) * scale * 0.05;
      spot.x = rect.left + (rect.width - art.width * scale) / 2 + at[k] * scale;
      spot.y = rect.top + (rect.height - art.height * scale) / 2 + at[k + 1] * scale + sway;
      spot.z = at[k + 2] * scale * 1.6;
      spot.size = (scale / side) * 1.95;
      spot.faceX = 1;
      spot.faceZ = 0.55 + Math.sin(at[k + 6] * 5) * 0.3;
      spot.perched = options.perched ? 1 : 0;
      spot.r = at[k + 3];
      spot.g = at[k + 4];
      spot.b = at[k + 5];
      spot.tint = 0.88;
    },
  };
}

export type Nest = { element: HTMLElement; share: number; ink: [number, number, number] };

export function clusters(count: number, stage: HTMLElement, nests: Nest[], nestOf: Uint8Array, lit: () => number): Formation {
  const s = scatter(count, 7);
  const gold = rgb("#f2a91c");
  let spots: { x: number; y: number; radius: number }[] = [];
  const measure = () => {
    const origin = stage.getBoundingClientRect();
    spots = nests.map(({ element, share }) => {
      const rect = element.getBoundingClientRect();
      const room = Math.min(rect.width, rect.height * 1.5) / 2;
      return { x: rect.left - origin.left + rect.width / 2, y: rect.top - origin.top + rect.height / 2, radius: room * (0.42 + 0.58 * Math.sqrt(share)) };
    });
  };
  measure();
  new ResizeObserver(measure).observe(stage);
  return {
    anchor: () => stage.getBoundingClientRect(),
    place(bird, seconds, rect, spot) {
      const nest = nestOf[bird];
      const { x, y, radius } = spots[nest];
      const picked = lit();
      const excited = picked === nest ? 1 : 0;
      const a = s.angle[bird] + seconds * (0.22 + excited * 0.9) * s.pace[bird];
      const reach = s.reach[bird] * radius * (1 + excited * 0.14);
      spot.x = rect.left + x + Math.cos(a) * reach;
      spot.y = rect.top + y + Math.sin(a) * reach * 0.54 + Math.sin(seconds * 1.3 + nest) * 2;
      spot.z = Math.sin(a) * reach * 0.3;
      spot.size = Math.max(9, Math.min(15, radius * 0.17));
      spot.faceX = -Math.sin(a);
      spot.faceZ = Math.cos(a);
      spot.perched = 0;
      [spot.r, spot.g, spot.b] = excited ? gold : nests[nest].ink;
      spot.tint = excited ? 0.9 : 0.62;
    },
  };
}

export function ring(count: number, panel: HTMLElement, found: () => number): Formation {
  const s = scatter(count, 23);
  const gold = rgb("#f0ab22");
  return {
    anchor: () => panel.getBoundingClientRect(),
    place(bird, seconds, rect, spot) {
      const a = s.angle[bird] + seconds * 0.34 * s.pace[bird];
      const out = 34 + s.reach[bird] * s.reach[bird] * Math.min(190, innerWidth * 0.16);
      const half = { x: rect.width / 2 + out, y: rect.height / 2 + out * 0.8 };
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const square = 1 / Math.pow(Math.pow(Math.abs(cos), 5) + Math.pow(Math.abs(sin), 5), 0.2);
      spot.x = rect.left + rect.width / 2 + cos * square * half.x;
      spot.y = rect.top + rect.height / 2 + sin * square * half.y + Math.sin(a * 6 + seconds) * 7;
      spot.z = s.lift[bird] * 130;
      spot.size = 12.5;
      spot.faceX = -sin;
      spot.faceZ = cos * 0.4;
      spot.perched = 0;
      [spot.r, spot.g, spot.b] = gold;
      spot.tint = bird < found() ? 0.9 : 0;
    },
  };
}

export function ledge(count: number, sill: HTMLElement, gap: number): Formation {
  const rest = swarm(count, { seed: 41, width: 0.62, height: 0.3, size: 12, rise: -0.1 });
  const s = scatter(count, 12);
  return {
    anchor: () => sill.getBoundingClientRect(),
    place(bird, seconds, rect, spot) {
      const seats = Math.floor(rect.width / gap) - 2;
      if (bird >= seats) {
        rest.place(bird, seconds, viewport(), spot);
        spot.z -= 200;
        return;
      }
      const hop = Math.max(0, Math.sin(seconds * 2.2 * s.pace[bird] + s.angle[bird] * 9) - 0.96) * 130;
      spot.x = rect.left + gap * 1.5 + bird * gap + s.lift[bird] * gap * 0.3;
      spot.y = rect.top - gap * 0.2 - hop;
      spot.z = 40;
      spot.size = gap * 1.35;
      spot.faceX = s.lift[bird] > 0 ? 1 : -1;
      spot.faceZ = 0.5;
      spot.perched = hop > 0.5 ? 0 : 1;
      spot.tint = 0;
    },
  };
}
