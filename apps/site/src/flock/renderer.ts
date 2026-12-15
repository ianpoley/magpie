import type { Roster } from "./formations.ts";
import { birdMesh, FLOATS_PER_CORNER } from "./mesh.ts";
import { DRAW, PAINT, STEP, UNSEEN } from "./shaders.ts";

const FLOATS_PER_BIRD = 16;
const BYTES_PER_BIRD = FLOATS_PER_BIRD * 4;

type GL = WebGL2RenderingContext;

function compile(gl: GL, vertex: string, fragment: string, kept: string[] = []): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
  }
  if (kept.length) gl.transformFeedbackVaryings(program, kept, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.uniformBlockBinding(program, gl.getUniformBlockIndex(program, "Sky"), 0);
  return program;
}

function firstFlight(count: number): Float32Array<ArrayBuffer> {
  const birds = new Float32Array(count * FLOATS_PER_BIRD);
  for (let i = 0; i < count; i++) {
    const at = [innerWidth * (1.05 + Math.random() * 0.8), innerHeight * (Math.random() * 1.1 - 0.3)];
    birds.set([...at, 0, 8, 0, 0, 0, 1, -1, 0, 0, 0], i * FLOATS_PER_BIRD);
  }
  return birds;
}

function loadRoster(gl: GL, count: number, { data, rows }: Roster) {
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, count, rows, 0, gl.RGBA, gl.FLOAT, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
}

function birdAttributes(gl: GL, birds: WebGLBuffer, firstSlot: number, divisor: number) {
  gl.bindBuffer(gl.ARRAY_BUFFER, birds);
  for (let part = 0; part < 4; part++) {
    gl.enableVertexAttribArray(firstSlot + part);
    gl.vertexAttribPointer(firstSlot + part, 4, gl.FLOAT, false, BYTES_PER_BIRD, part * 16);
    gl.vertexAttribDivisor(firstSlot + part, divisor);
  }
}

export type Renderer = {
  resize: (width: number, height: number, ratio: number) => void;
  frame: (count: number) => void;
};

export function createRenderer(canvas: HTMLCanvasElement, count: number, birdCards: Roster, sky: Float32Array<ArrayBuffer>): Renderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  const step = gl && compile(gl, STEP, UNSEEN, ["outPlace", "outSpeed", "outFace", "outLook"]);
  const draw = gl && compile(gl, DRAW, PAINT);
  if (!gl || !step || !draw) return null;

  loadRoster(gl, count, birdCards);
  const mesh = birdMesh();
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);

  const start = firstFlight(count);
  const sides = [0, 1].map(() => {
    const birds = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, birds);
    gl.bufferData(gl.ARRAY_BUFFER, start, gl.DYNAMIC_COPY);
    const stepping = gl.createVertexArray();
    gl.bindVertexArray(stepping);
    birdAttributes(gl, birds, 0, 0);
    const drawing = gl.createVertexArray();
    gl.bindVertexArray(drawing);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    [[3, 0], [3, 12], [2, 24]].forEach(([size, offset], slot) => {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, FLOATS_PER_CORNER * 4, offset);
    });
    birdAttributes(gl, birds, 3, 1);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const landing = gl.createTransformFeedback();
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, landing);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, birds);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null);
    return { stepping, drawing, landing };
  });

  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, gl.createBuffer());
  gl.bufferData(gl.UNIFORM_BUFFER, sky.byteLength, gl.DYNAMIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const meshCorners = mesh.length / FLOATS_PER_CORNER;
  let now = 0;

  return {
    resize(width, height, ratio) {
      const wide = Math.round(width * ratio);
      const tall = Math.round(height * ratio);
      if (canvas.width === wide && canvas.height === tall) return;
      canvas.width = wide;
      canvas.height = tall;
      gl.viewport(0, 0, wide, tall);
    },
    frame(flying) {
      const before = sides[now];
      now = 1 - now;
      const after = sides[now];
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, sky);
      gl.useProgram(step);
      gl.bindVertexArray(before.stepping);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, after.landing);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, flying);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      gl.useProgram(draw);
      gl.bindVertexArray(after.drawing);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, meshCorners, flying);
    },
  };
}
