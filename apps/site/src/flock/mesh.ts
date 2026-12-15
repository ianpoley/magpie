type Point = [number, number, number];
type Box = { from: Point; to: Point; side?: number; ink: number };

const BOXES: Box[] = [
  { from: [-0.24, -0.1, -0.14], to: [0.2, 0.14, 0.14], ink: 0 },
  { from: [-0.14, -0.21, -0.12], to: [0.2, -0.06, 0.12], ink: 1 },
  { from: [0.12, 0.04, -0.12], to: [0.37, 0.3, 0.12], ink: 0 },
  { from: [0.37, 0.09, -0.04], to: [0.5, 0.17, 0.04], ink: 5 },
  { from: [-0.6, -0.03, -0.07], to: [-0.22, 0.06, 0.07], ink: 3 },
  { from: [-0.2, 0.06, 0.12], to: [0.14, 0.12, 0.38], side: 1, ink: 2 },
  { from: [-0.15, 0.06, 0.38], to: [0.1, 0.12, 0.64], side: 1, ink: 1 },
  { from: [-0.2, 0.06, -0.38], to: [0.14, 0.12, -0.12], side: -1, ink: 2 },
  { from: [-0.15, 0.06, -0.64], to: [0.1, 0.12, -0.38], side: -1, ink: 1 },
  { from: [0.0, -0.4, 0.04], to: [0.05, -0.14, 0.09], side: 2, ink: 5 },
  { from: [0.0, -0.4, -0.09], to: [0.05, -0.14, -0.04], side: 2, ink: 5 },
];

const FACES: { normal: Point; corners: Point[] }[] = [0, 1, 2].flatMap((axis) =>
  [0, 1].map((end) => {
    const normal: Point = [0, 0, 0];
    normal[axis] = end * 2 - 1;
    const [a, b] = [0, 1, 2].filter((other) => other !== axis);
    const corners = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].map(([m, n]) => {
      const corner: Point = [0, 0, 0];
      corner[axis] = end;
      corner[a] = m;
      corner[b] = n;
      return corner;
    });
    return { normal, corners };
  }),
);

export const FLOATS_PER_CORNER = 8;

export function birdMesh(): Float32Array<ArrayBuffer> {
  return new Float32Array(
    BOXES.flatMap(({ from, to, side = 0, ink }) =>
      FACES.flatMap(({ normal, corners }) => corners.flatMap((corner) => [...corner.map((end, axis) => (end ? to : from)[axis]), ...normal, side, ink])),
    ),
  );
}
