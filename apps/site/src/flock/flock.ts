import type { Formation, Rect, Spot } from "./formations.ts";
import { seeded } from "./formations.ts";
import { FLOATS_PER_BIRD, type Renderer } from "./renderer.ts";

const STIFF = 34;
const DAMP = 8.6;
const POINTER_REACH = 92;
const BURST_SECONDS = 0.5;

export type Moment = { from: Formation; to: Formation; mix: number };
export type Burst = { x: number; y: number; force: number; reach: number };

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const blank = (): Spot => ({ x: 0, y: 0, z: 0, size: 10, faceX: 1, faceZ: 0, perched: 0, r: 0, g: 0, b: 0, tint: 0 });

export function createFlock(count: number, renderer: Renderer) {
  const random = seeded(99);
  const place = new Float32Array(count * 3);
  const speed = new Float32Array(count * 3);
  const face = new Float32Array(count * 3);
  const look = new Float32Array(count * 5);
  const nature = Float32Array.from({ length: count * 3 }, () => random());
  const data = new Float32Array(count * FLOATS_PER_BIRD);
  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0 };
  let bursts: Burst[] = [];
  let shy: Rect[] = [];
  let flying = count;
  let lastTop: { formation: Formation; top: number } | null = null;

  for (let i = 0; i < count; i++) {
    place.set([innerWidth * (1.05 + nature[i * 3] * 0.8), innerHeight * (nature[i * 3 + 1] * 1.1 - 0.3), 0], i * 3);
    face.set([-1, 0, 0], i * 3);
    look[i * 5] = 8;
  }

  const a = blank();
  const b = blank();

  function follow(formation: Formation, rect: Rect) {
    const moved = lastTop?.formation === formation ? rect.top - lastTop.top : 0;
    lastTop = { formation, top: rect.top };
    return Math.abs(moved) < innerHeight * 1.5 ? moved : 0;
  }

  function push(i: number, dt: number) {
    const x = place[i * 3];
    const y = place[i * 3 + 1];
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const near = dx * dx + dy * dy;
    if (near < POINTER_REACH * POINTER_REACH) {
      const distance = Math.sqrt(near) + 0.01;
      const force = (1 - distance / POINTER_REACH) * 5200 * dt;
      speed[i * 3] += (dx / distance) * force + pointer.vx * 0.05;
      speed[i * 3 + 1] += (dy / distance) * force + pointer.vy * 0.05;
      speed[i * 3 + 2] += (nature[i * 3] - 0.5) * force;
    }
    for (const burst of bursts) {
      const bx = x - burst.x;
      const by = y - burst.y;
      const distance = Math.hypot(bx, by) + 1;
      if (distance > burst.reach) continue;
      const force = (1 - distance / burst.reach) * burst.force * (0.5 + nature[i * 3 + 1]);
      speed[i * 3] += (bx / distance) * force;
      speed[i * 3 + 1] += (by / distance) * force - force * 0.25;
      speed[i * 3 + 2] += (nature[i * 3 + 2] - 0.5) * force * 2;
    }
  }

  const goal = { x: 0, y: 0 };

  function aroundWords(x: number, y: number, rank: number) {
    goal.x = x;
    goal.y = y;
    for (const rect of shy) {
      const right = rect.left + rect.width;
      const bottom = rect.top + rect.height;
      if (goal.x < rect.left || goal.x > right || goal.y < rect.top || goal.y > bottom) continue;
      const sides = [goal.x - rect.left, right - goal.x, goal.y - rect.top, bottom - goal.y];
      const nearest = sides.indexOf(Math.min(...sides));
      const beyond = 6 + rank * 54;
      if (nearest === 0) goal.x = rect.left - beyond;
      else if (nearest === 1) goal.x = right + beyond;
      else if (nearest === 2) goal.y = rect.top - beyond;
      else goal.y = bottom + beyond;
    }
  }

  function seenBesideWords(x: number, y: number, z: number): number {
    const depth = 1 + z / 1100;
    const sx = innerWidth / 2 + (x - innerWidth / 2) * depth;
    const sy = innerHeight / 2 + (y - innerHeight / 2) * depth;
    let seen = 1;
    for (const rect of shy) {
      const inside = Math.min(sx - rect.left, rect.left + rect.width - sx, sy - rect.top, rect.top + rect.height - sy);
      seen = Math.min(seen, clamp(1 - (inside + 14) / 22));
    }
    return seen;
  }

  function step({ from, to, mix }: Moment, seconds: number, dt: number, still: boolean) {
    const fromRect = from.anchor();
    const toRect = from === to ? fromRect : to.anchor();
    const carried = follow(mix < 0.5 ? from : to, mix < 0.5 ? fromRect : toRect);
    for (let i = 0; i < flying; i++) {
      const k = i * 3;
      const delay = nature[k] * 0.45;
      const go = from === to ? 0 : ease(clamp((mix * 1.45 - delay) / 1));
      if (go < 1) from.place(i, seconds, fromRect, a);
      if (go > 0) to.place(i, seconds, toRect, b);
      const near = go < 0.5 ? a : b;
      const loose = Math.sin(go * Math.PI);
      const stray = nature[k + 1] * Math.PI * 2;
      const tx = (go < 1 ? a.x * (1 - go) : 0) + (go > 0 ? b.x * go : 0) + Math.cos(stray) * loose * innerWidth * 0.13;
      const ty = (go < 1 ? a.y * (1 - go) : 0) + (go > 0 ? b.y * go : 0) + Math.sin(stray) * loose * innerHeight * 0.16;
      const tz = (go < 1 ? a.z * (1 - go) : 0) + (go > 0 ? b.z * go : 0) + (nature[k + 2] - 0.5) * loose * 420;
      aroundWords(tx, ty, nature[k + 2]);
      if (still) {
        place.set([goal.x, goal.y, tz], k);
        speed.fill(0, k, k + 3);
      } else {
        place[k + 1] += carried;
        push(i, dt);
        const stiff = STIFF * (0.6 + nature[k + 1] * 0.9);
        const damp = Math.exp(-DAMP * (0.75 + nature[k + 2] * 0.5) * dt);
        speed[k] = (speed[k] + (goal.x - place[k]) * stiff * dt) * damp;
        speed[k + 1] = (speed[k + 1] + (goal.y - place[k + 1]) * stiff * dt) * damp;
        speed[k + 2] = (speed[k + 2] + (tz - place[k + 2]) * stiff * dt) * damp;
        place[k] += speed[k] * dt;
        place[k + 1] += speed[k + 1] * dt;
        place[k + 2] += speed[k + 2] * dt;
      }
      paint(i, near, seconds, still ? 1 : Math.min(1, dt * 9));
    }
  }

  function paint(i: number, spot: Spot, seconds: number, blend: number) {
    const k = i * 3;
    const c = i * 5;
    const pace = Math.hypot(speed[k], speed[k + 1]);
    const aloft = clamp((pace - 26) / 60);
    const fx = spot.faceX * (1 - aloft) + (speed[k] / (pace + 1)) * aloft;
    const fy = (-speed[k + 1] / (pace + 1)) * aloft * 0.8;
    const fz = spot.faceZ * (1 - aloft) + 0.2 * aloft;
    face[k] += (fx - face[k]) * blend;
    face[k + 1] += (fy - face[k + 1]) * blend;
    face[k + 2] += (fz - face[k + 2]) * blend;
    const wanted = [spot.size, spot.tint ? spot.r : look[c + 1], spot.tint ? spot.g : look[c + 2], spot.tint ? spot.b : look[c + 3], spot.tint];
    for (let j = 0; j < 5; j++) look[c + j] += (wanted[j] - look[c + j]) * (blend === 1 ? 1 : blend * 0.6);
    const folded = spot.perched > 0 && aloft < 0.15;
    const beat = Math.sin(seconds * (6 + nature[k] * 5) + aloft * 2 + nature[k + 1] * 40);
    const d = i * FLOATS_PER_BIRD;
    data[d] = place[k];
    data[d + 1] = place[k + 1];
    data[d + 2] = place[k + 2];
    data[d + 3] = look[c] * seenBesideWords(place[k], place[k + 1], place[k + 2]);
    data[d + 4] = face[k] || 0.01;
    data[d + 5] = face[k + 1];
    data[d + 6] = face[k + 2];
    data[d + 7] = folded ? 2 : beat;
    data[d + 8] = look[c + 1];
    data[d + 9] = look[c + 2];
    data[d + 10] = look[c + 3];
    data[d + 11] = look[c + 4];
  }

  return {
    pointer,
    where: (bird: number): [number, number] => {
      const depth = 1 + place[bird * 3 + 2] / 1100;
      return [innerWidth / 2 + (place[bird * 3] - innerWidth / 2) * depth, innerHeight / 2 + (place[bird * 3 + 1] - innerHeight / 2) * depth];
    },
    burst: (burst: Burst) => void bursts.push(burst),
    avoid: (rects: Rect[]) => void (shy = rects),
    thin: () => void (flying = Math.max(500, Math.floor(flying * 0.7))),
    frame(moment: Moment, seconds: number, dt: number, night: [number, number], still: boolean) {
      step(moment, seconds, dt, still);
      bursts = [];
      pointer.vx *= Math.exp(-dt / BURST_SECONDS / 0.2);
      pointer.vy *= Math.exp(-dt / BURST_SECONDS / 0.2);
      renderer.draw(data, flying, night);
    },
  };
}

export type Flock = ReturnType<typeof createFlock>;
