export const MAGPIE = [
  ".................KKKK......",
  "................KKKKKK.....",
  "...............KKKEKKKK....",
  "...............KKKKKKKKKYY.",
  "..............KKKKKK...YHYY",
  "..............KKKKKK...YYYO",
  "..........KKKKKKKKK.....OO.",
  "........KKWWWWWKKKK........",
  ".......KKKKWWWWKKKKW.......",
  "......KBBBBBBKKKWWWW.......",
  ".....KBBBBBWWKWWWWWW.......",
  "....KGBBBBWWWKWWWWW........",
  "...KGGKBBBKKKKWWWW.........",
  "..KGGV....KK..K.K..........",
  ".KGGV.........K.K..........",
  "KGVV.........KK.KK.........",
  "VV.........................",
];

export const INKS: Record<string, string> = {
  K: "#1b2740",
  W: "#f4f1ea",
  B: "#2f7fc1",
  G: "#16958a",
  V: "#7a5bc4",
  E: "#ffffff",
  Y: "#f5bd3a",
  H: "#fff0b8",
  O: "#b97816",
};

const GLYPHS: Record<string, string[]> = {
  "0": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", ".#...", ".#..."],
  ".": [".", ".", ".", ".", ".", ".", "#"],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  ">": ["#....", ".#...", "..#..", "...#.", "..#..", ".#...", "#...."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
};

export type Cell = { x: number; y: number; ink: string };
export type Picture = { width: number; height: number; cells: Cell[] };

function pictureFrom(rows: string[], inkOf: (mark: string) => string): Picture {
  const cells = rows.flatMap((row, y) => [...row].flatMap((mark, x) => (mark === "." ? [] : [{ x, y, ink: inkOf(mark) }])));
  return { width: rows[0].length, height: rows.length, cells };
}

export const magpiePicture = (): Picture => pictureFrom(MAGPIE, (mark) => INKS[mark]);

export function wordPicture(word: string, ink: string): Picture {
  const rows = Array.from({ length: 7 }, (_, y) => [...word].map((letter) => GLYPHS[letter][y]).join("."));
  return pictureFrom(rows, () => ink);
}
