import type { Rect } from "./flock/formations.ts";

type Pin = { top: number; travel: number };
export type Placed = { left: number; top: number; width: number; height: number; pin: Pin | null };

export function place(element: Element): Placed {
  const rect = element.getBoundingClientRect();
  const pinned = element.closest(".pin");
  if (!pinned || getComputedStyle(pinned).position !== "sticky") return { left: rect.left, top: rect.top + scrollY, width: rect.width, height: rect.height, pin: null };
  const frame = pinned.getBoundingClientRect();
  const run = pinned.parentElement!.getBoundingClientRect();
  return { left: rect.left, top: rect.top - frame.top, width: rect.width, height: rect.height, pin: { top: run.top + scrollY, travel: run.height - frame.height } };
}

export function topAt({ top, pin }: Placed, scroll: number): number {
  if (!pin) return top - scroll;
  return top + pin.top + Math.min(pin.travel, Math.max(0, scroll - pin.top)) - scroll;
}

export function anchorTo(placed: () => Placed): (scroll: number) => Rect {
  const rect = { left: 0, top: 0, width: 0, height: 0 };
  return (scroll) => {
    const at = placed();
    rect.left = at.left;
    rect.top = topAt(at, scroll);
    rect.width = at.width;
    rect.height = at.height;
    return rect;
  };
}
