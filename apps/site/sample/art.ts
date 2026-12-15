import { AUTHORS } from "./library.ts";

const BIRD = [
  "........KKKK....",
  ".......KKEKKK...",
  ".......KKKKKKYY.",
  "......KKKKKK....",
  "...KKKWWWKKK....",
  "..KBBBBWWWKW....",
  ".KBBBBWWKWWW....",
  "KGBBBWWKWWWW....",
  "GGKKKKKKWWW.....",
  "G....KK.KK......",
];

const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${body}</svg>`;

export function avatar(key: string): string {
  const author = AUTHORS[key];
  const inks: Record<string, string> = { K: author.ink, W: "#fffdf8", B: author.ink, G: author.ink, E: "#fffdf8", Y: "#f2b632" };
  const cells = BIRD.flatMap((row, y) => [...row].flatMap((c, x) => (c === "." ? [] : `<rect x="${x + 2}" y="${y + 6}" width="1.02" height="1.02" fill="${inks[c]}" opacity="${c === "B" ? 0.72 : c === "G" ? 0.5 : 1}"/>`)));
  return svg(20, 20, `<rect width="20" height="20" fill="${author.sky}"/>${cells.join("")}`);
}

const PALETTES = [
  ["#1d2b4a", "#f6b58a", "#8fd3dd", "#fff4e6"],
  ["#43244f", "#f08fa0", "#ffd28a", "#fff4f0"],
  ["#0f3b44", "#79d2bd", "#f7d774", "#eefbf7"],
  ["#5b2a17", "#f29a5b", "#bfe3ee", "#fff5ea"],
];

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const PICTURES: Record<string, (c: string[]) => string> = {
  waves: ([, b, d, e]) => range(7).map((i) => `<path d="M0 ${26 + i * 11} C 25 ${6 + i * 14}, 60 ${50 + i * 7}, 100 ${20 + i * 12} V100 H0Z" fill="${[b, d, e][i % 3]}" opacity="${0.28 + i * 0.08}"/>`).join(""),
  bars: ([, b, d, e]) => range(8).map((i) => `<rect x="${10 + i * 10}" y="${78 - [14, 22, 30, 26, 44, 52, 40, 62][i]}" width="7" height="${[14, 22, 30, 26, 44, 52, 40, 62][i]}" rx="1.5" fill="${i === 7 ? b : i % 2 ? d : e}"/>`).join(""),
  code: ([, b, d, e]) => range(9).map((i) => `<rect x="${12 + [0, 6, 6, 12, 12, 6, 0, 0, 6][i]}" y="${14 + i * 8.5}" width="${[34, 46, 28, 40, 22, 12, 6, 38, 50][i]}" height="4" rx="2" fill="${[b, e, d, e, b, d, b, d, e][i]}" opacity=".9"/>`).join(""),
  type: ([, b, , e]) => `<text x="50" y="72" text-anchor="middle" font-family="Georgia,serif" font-size="66" fill="${e}">Ag</text><rect x="12" y="78" width="76" height="1" fill="${b}"/><rect x="12" y="40" width="76" height="1" fill="${b}"/>`,
  grid: ([, b, d, e]) => range(9).map((i) => `<rect x="${12 + (i % 3) * 27}" y="${12 + Math.floor(i / 3) * 27}" width="22" height="22" rx="4" fill="${[b, e, d, d, b, e, e, d, b][i]}" opacity="${1 - Math.floor(i / 3) * 0.28}"/>`).join(""),
  orbit: ([, b, d, e]) => range(90).map((i) => { const a = i * 2.4; const r = 4 + Math.sqrt(i) * 4.4; return `<rect x="${(50 + Math.cos(a) * r).toFixed(1)}" y="${(50 + Math.sin(a) * r * 0.72).toFixed(1)}" width="3.4" height="1.5" fill="${[e, b, d][i % 3]}"/>`; }).join(""),
  bowl: ([, b, d, e]) => `<circle cx="50" cy="52" r="34" fill="${e}"/><circle cx="50" cy="52" r="27" fill="${b}"/>${range(9).map((i) => `<path d="M${28 + i * 5} 38 q 8 14 0 28" stroke="${e}" stroke-width="2" fill="none"/>`).join("")}<circle cx="60" cy="44" r="5" fill="${d}"/>`,
  peaks: ([, b, d, e]) => `<circle cx="70" cy="28" r="11" fill="${b}"/><path d="M-5 88 L30 34 L58 78 L70 60 L105 100 H-5Z" fill="${d}"/><path d="M30 34 L41 51 L31 47 L21 52Z" fill="${e}"/><path d="M0 100 C 30 74, 66 92, 100 78 V100Z" fill="${e}" opacity=".55"/>`,
  loaf: ([, b, , e]) => `<path d="M14 72 C 6 34, 94 34, 86 72 Q 85 78 78 78 H22 Q 15 78 14 72Z" fill="${b}"/>${range(3).map((i) => `<path d="M${30 + i * 17} 46 q 9 8 5 20" stroke="${e}" stroke-width="4" stroke-linecap="round" fill="none"/>`).join("")}`,
  moon: ([, b, d, e]) => `<path d="M62 20 A 32 32 0 1 0 82 66 A 27 27 0 0 1 62 20Z" fill="${b}"/>${range(7).map((i) => `<rect x="${[14, 24, 78, 88, 70, 12, 84][i]}" y="${[22, 80, 30, 48, 14, 54, 82][i]}" width="3" height="3" fill="${i % 2 ? d : e}"/>`).join("")}`,
  bird: ([, b, d, e]) => BIRD.flatMap((row, y) => [...row].flatMap((c, x) => (c === "." ? [] : `<rect x="${12 + x * 5}" y="${26 + y * 5}" width="5.05" height="5.05" fill="${{ K: "#0d1526", W: e, B: d, G: d, E: e, Y: b }[c]}"/>`))).join(""),
};

export function picture(kind: string, n: number): string {
  const colors = PALETTES[n % PALETTES.length];
  return svg(100, 100, `<rect width="100" height="100" fill="${colors[0]}"/>${PICTURES[kind](colors)}`);
}
