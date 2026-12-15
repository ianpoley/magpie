export const FLOATS_PER_BIRD = 12;

const VERTEX = `#version 300 es
layout(location=0) in vec3 corner;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 part;
layout(location=3) in vec4 place;
layout(location=4) in vec4 aim;
layout(location=5) in vec4 tint;
uniform vec2 view;
uniform vec2 night;
out vec3 color;

const vec3 DAY[6] = vec3[6](vec3(.165,.22,.33), vec3(1.,.985,.96), vec3(.19,.5,.76), vec3(.09,.56,.53), vec3(.96,.7,.2), vec3(.165,.22,.33));
const vec3 DARK[6] = vec3[6](vec3(.58,.68,.82), vec3(1.,.97,.9), vec3(.45,.75,.98), vec3(.42,.85,.8), vec3(1.,.8,.35), vec3(.5,.6,.75));

vec3 turn(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }

void main() {
  vec3 p = corner;
  vec3 n = normal;
  float side = part.x;
  if (side != 0.) {
    float hinge = .12 * side;
    float angle = aim.w > 1.5 ? -1.35 * side : aim.w * .95 * side;
    if (aim.w > 1.5) p.z = hinge + (p.z - hinge) * .45;
    p.z -= hinge;
    p = turn(p, angle);
    p.z += hinge;
    n = turn(n, angle);
  }
  vec3 f = normalize(aim.xyz);
  vec3 r = normalize(cross(f, vec3(0., 1., .22)));
  vec3 u = cross(r, f);
  vec3 world = (f * p.x + u * p.y + r * p.z) * place.w;
  vec3 wn = f * n.x + u * n.y + r * n.z;
  float depth = 1. + place.z / 1100.;
  vec2 mid = view * .5;
  vec2 at = mid + (place.xy - mid) * depth + vec2(world.x, -world.y) * depth;
  gl_Position = vec4(at.x / view.x * 2. - 1., 1. - at.y / view.y * 2., -(place.z + world.z) / 1200., 1.);
  float dark = clamp(mix(night.x, night.y, at.y / view.y), 0., 1.);
  int ink = int(part.y);
  vec3 base = mix(DAY[ink], DARK[ink], dark);
  float lift = ink == 1 ? .12 : 0.;
  base = mix(base, tint.rgb + lift, tint.a);
  float sun = max(dot(wn, normalize(vec3(-.45, .75, .55))), 0.);
  vec3 warm = mix(vec3(1.06, .99, .9), vec3(.92, .97, 1.08), dark);
  color = base * (mix(vec3(.66, .7, .82), vec3(1.), sun) + .16 * sun) * warm;
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 color;
out vec4 pixel;
void main() { pixel = vec4(color, 1.); }`;

type Box = { from: [number, number, number]; to: [number, number, number]; side?: number; ink: number };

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
];

const FACES: { normal: [number, number, number]; corners: [number, number, number][] }[] = [0, 1, 2].flatMap((axis) =>
  [0, 1].map((end) => {
    const normal: [number, number, number] = [0, 0, 0];
    normal[axis] = end * 2 - 1;
    const [a, b] = [0, 1, 2].filter((other) => other !== axis);
    const corners = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].map(([m, n]) => {
      const corner: [number, number, number] = [0, 0, 0];
      corner[axis] = end;
      corner[a] = m;
      corner[b] = n;
      return corner;
    });
    return { normal, corners };
  }),
);

function birdMesh(): Float32Array<ArrayBuffer> {
  return new Float32Array(
    BOXES.flatMap(({ from, to, side = 0, ink }) =>
      FACES.flatMap(({ normal, corners }) => corners.flatMap((corner) => [...corner.map((end, axis) => (end ? to : from)[axis]), ...normal, side, ink])),
    ),
  );
}

function compile(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error(gl.getProgramInfoLog(program));
  return null;
}

export type Renderer = {
  resize: (width: number, height: number, ratio: number) => void;
  draw: (birds: Float32Array, count: number, night: [number, number]) => void;
};

export function createRenderer(canvas: HTMLCanvasElement, maxBirds: number): Renderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  const program = gl && compile(gl);
  if (!gl || !program) return null;

  const mesh = birdMesh();
  const stride = 8 * 4;
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  [[3, 0], [3, 12], [2, 24]].forEach(([size, offset], slot) => {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, offset);
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, maxBirds * FLOATS_PER_BIRD * 4, gl.DYNAMIC_DRAW);
  [0, 16, 32].forEach((offset, index) => {
    gl.enableVertexAttribArray(3 + index);
    gl.vertexAttribPointer(3 + index, 4, gl.FLOAT, false, FLOATS_PER_BIRD * 4, offset);
    gl.vertexAttribDivisor(3 + index, 1);
  });
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const viewAt = gl.getUniformLocation(program, "view");
  const nightAt = gl.getUniformLocation(program, "night");

  return {
    resize(width, height, ratio) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(viewAt, width, height);
    },
    draw(birds, count, night) {
      gl.uniform2f(nightAt, night[0], night[1]);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, birds, 0, count * FLOATS_PER_BIRD);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 8, count);
    },
  };
}
