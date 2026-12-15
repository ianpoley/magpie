import type { Picture } from "./sprite.ts";

export type Rect = { left: number; top: number; width: number; height: number };

export const KIND = { swarm: 0, picture: 1, nests: 2, ring: 3, ledge: 4, hunt: 5 } as const;

export type Formation = { kind: number; anchor: (scroll: number) => Rect; shape: [number, number, number, number]; more: [number, number, number] };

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

export type Roster = { data: Float32Array; rows: number };

export function roster(count: number, nestOf: Uint8Array, pictures: { art: Picture; seed: number }[]): Roster {
  const rows = 2 + pictures.length * 2;
  const data = new Float32Array(count * rows * 4);
  const random = seeded(99);
  for (let bird = 0; bird < count; bird++) {
    data.set([random() * TAU, Math.sqrt(random()), random() * 2 - 1, 0.7 + random() * 0.6], bird * 4);
    data.set([random(), random(), random(), nestOf[bird]], (count + bird) * 4);
  }
  pictures.forEach(({ art, seed }, index) => fillPicture(data, count, (2 + index * 2) * count, art, seed));
  return { data, rows };
}

export const perSide = (count: number, art: Picture) => Math.ceil(Math.sqrt(count / art.cells.length));

function fillPicture(data: Float32Array, count: number, start: number, art: Picture, seed: number) {
  const random = seeded(seed);
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const perCell = count / art.cells.length;
  const side = perSide(count, art);
  order.forEach((bird, slot) => {
    const cell = art.cells[Math.min(art.cells.length - 1, Math.floor(slot / perCell))];
    const within = Math.floor(slot % perCell);
    const row = Math.floor(within / side);
    const x = cell.x + ((within % side) + (row % 2 ? 0.75 : 0.25)) / side;
    const y = cell.y + (row + 0.5) / Math.ceil(perCell / side);
    data.set([x, y, random() - 0.5, random() * TAU], (start + bird) * 4);
    data.set(rgb(cell.ink), (start + count + bird) * 4);
  });
}

export function swarm(anchor: () => Rect, options: { seed: number; width: number; height: number; size: number; rise?: number }): Formation {
  return { kind: KIND.swarm, anchor, shape: [options.seed, options.width, options.height, options.size], more: [options.rise ?? 0, 0, 0] };
}

export function picture(anchor: Formation["anchor"], art: Picture, index: number, count: number): Formation {
  return { kind: KIND.picture, anchor, shape: [art.width, art.height, perSide(count, art), 2 + index * 2], more: [0, 0, 0] };
}

export function ledge(anchor: Formation["anchor"], gap: number): Formation {
  return { kind: KIND.ledge, anchor, shape: [41, 0.62, 0.3, 12], more: [-0.1, gap, 0] };
}
