import type { Burst } from "./flock.ts";

const STIFF = 34;
const DAMP = 8.6;
const REACH = 92;
const DEPTH = 1 + 290 / 1100;

type Pointer = { x: number; y: number; vx: number; vy: number };

export function createGold() {
  const bird = { x: 0, y: 0, vx: 0, vy: 0, held: 0 };

  function shove(awayFrom: { x: number; y: number }, reach: number, force: number) {
    const dx = bird.x - awayFrom.x;
    const dy = bird.y - awayFrom.y;
    const far = Math.hypot(dx, dy) + 1;
    if (far > reach) return;
    bird.vx += (dx / far) * (1 - far / reach) * force;
    bird.vy += (dy / far) * (1 - far / reach) * force;
  }

  return {
    bird,
    shove: ({ x, y, force, reach }: Burst) => shove({ x, y }, reach, force),
    fly(hunting: boolean, width: number, height: number, seconds: number, dt: number, pointer: Pointer, still: boolean) {
      if (!hunting) {
        bird.held = 0;
        return;
      }
      const t = seconds * 0.42;
      const x = width * (0.5 + 0.35 * Math.sin(t * 1.3 + 1));
      const y = height * (0.56 + 0.3 * Math.sin(t * 2.1));
      if (bird.held === 0 || still) Object.assign(bird, { x, y, vx: 0, vy: 0 });
      bird.held = still ? 1 : Math.min(1, bird.held + dt * 2);
      shove(pointer, REACH, 5200 * dt);
      const damp = Math.exp(-DAMP * dt);
      bird.vx = (bird.vx + (x - bird.x) * STIFF * dt) * damp;
      bird.vy = (bird.vy + (y - bird.y) * STIFF * dt) * damp;
      bird.x += bird.vx * dt;
      bird.y += bird.vy * dt;
    },
    seenAt: (width: number, height: number): [number, number] => [width / 2 + (bird.x - width / 2) * DEPTH, height / 2 + (bird.y - height / 2) * DEPTH],
  };
}
