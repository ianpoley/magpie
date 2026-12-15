import { KIND } from "./formations.ts";
import { DAMP, EYE, GOLD_DEPTH, POINTER_PUSH, POINTER_REACH, STIFF } from "./physics.ts";

const float = (value: number) => (Number.isInteger(value) ? `${value}.` : String(value));

export const MAX_BURSTS = 4;
export const MAX_WORDS = 12;
export const MAX_NESTS = 16;

const SKY = `
layout(std140) uniform Sky {
  vec4 view;
  vec4 flight;
  vec4 mood;
  vec4 counts;
  vec4 pointer;
  vec4 gold;
  vec4 from[3];
  vec4 to[3];
  vec4 bursts[${MAX_BURSTS}];
  vec4 words[${MAX_WORDS}];
  vec4 nests[${MAX_NESTS}];
  vec4 inks[${MAX_NESTS}];
};`;

export const STEP = `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location=0) in vec4 inPlace;
layout(location=1) in vec4 inSpeed;
layout(location=2) in vec4 inFace;
layout(location=3) in vec4 inLook;
uniform sampler2D roster;
out vec4 outPlace;
out vec4 outSpeed;
out vec4 outFace;
out vec4 outLook;
${SKY}

const float TAU = 6.2831853;
const vec3 GOLD = vec3(.957, .69, .12);

struct Spot { vec3 at; float size; vec3 face; float seated; vec4 tint; };

vec4 card(int row) { return texelFetch(roster, ivec2(gl_VertexID, row), 0); }

Spot swarm(vec4 nature, vec4 rect, vec4 shape, float rise) {
  float t = view.z * .16 + shape.x;
  float a = nature.x + (t * .9 + sin(t * 1.7) * .8) * nature.w;
  float reach = nature.y * (.78 + .22 * sin(a * 3. - t * 5.));
  vec2 out2 = vec2(cos(a), sin(a)) * reach * rect.zw * shape.yz;
  float lean = sin(t * .8) * .35;
  vec2 at = rect.zw * vec2(.5 + .12 * sin(t * 1.1), .5 + rise + .07 * sin(t * 1.6));
  at += vec2(out2.x * cos(lean) - out2.y * sin(lean), out2.x * sin(lean) * .5 + out2.y + sin(out2.x * .008 + t * 4.) * 26.);
  return Spot(vec3(at, nature.z * 260. * (1. - reach * .4)), shape.w * (.8 + nature.w * .3), vec3(1., 0., 0.), 0., vec4(0.));
}

Spot hunt(vec4 nature, vec4 rect, vec4 shape, float rise) {
  if (gl_VertexID > 0) return swarm(nature, rect, shape, rise);
  return Spot(vec3(gold.xy, ${float(GOLD_DEPTH)}), 25., vec3(1., 0., 0.), 0., vec4(GOLD, .95));
}

Spot picture(vec4 rect, vec4 shape) {
  int row = int(shape.w);
  vec4 cell = card(row);
  float scale = min(rect.z / shape.x, rect.w / shape.y);
  vec2 at = rect.xy + (rect.zw - shape.xy * scale) * .5 + cell.xy * scale;
  at.y += sin(view.z * 1.4 + cell.w) * scale * .05;
  return Spot(vec3(at, cell.z * scale * 1.6), scale / shape.z * 1.95, vec3(1., 0., .55 + sin(cell.w * 5.) * .3), 0., vec4(card(row + 1).rgb, .88));
}

Spot nested(vec4 nature, vec4 rect) {
  int mine = int(card(1).w);
  vec3 nest = nests[mine].xyz;
  float excited = int(mood.x) == mine ? 1. : 0.;
  float a = nature.x + view.z * (.22 + excited * .9) * nature.w;
  float reach = nature.y * nest.z * (1. + excited * .14);
  vec2 at = rect.xy + nest.xy + vec2(cos(a), sin(a) * .54) * reach;
  at.y += sin(view.z * 1.3 + float(mine)) * 2.;
  return Spot(vec3(at, sin(a) * reach * .3), clamp(nest.z * .17, 9., 15.), vec3(-sin(a), 0., cos(a)), 0., excited > 0. ? vec4(GOLD, .9) : vec4(inks[mine].rgb, .62));
}

Spot ring(vec4 nature, vec4 rect) {
  float a = nature.x + view.z * .34 * nature.w;
  float beyond = 34. + nature.y * nature.y * min(190., view.x * .16);
  vec2 dir = vec2(cos(a), sin(a));
  float square = pow(pow(abs(dir.x), 5.) + pow(abs(dir.y), 5.), -.2);
  vec2 at = rect.xy + rect.zw * .5 + dir * square * (rect.zw * .5 + beyond * vec2(1., .8));
  at.y += sin(a * 6. + view.z) * 7.;
  return Spot(vec3(at, nature.z * 130.), 12.5, vec3(-dir.y, 0., dir.x * .4), 0., vec4(GOLD, float(gl_VertexID) < mood.y ? .9 : 0.));
}

Spot ledge(vec4 nature, vec4 rect, vec4 shape, vec4 more) {
  float gap = more.y;
  float seats = floor(rect.z / gap) - 1.;
  float seat = float(gl_VertexID);
  if (seat >= seats) {
    Spot rest = swarm(nature, vec4(0., 0., view.xy), shape, more.x);
    rest.at.z -= 200.;
    return rest;
  }
  float size = gap * (.68 + nature.w * .1);
  float hop = (1. - flight.z) * max(0., sin(view.z * 2.2 * nature.w + nature.x * 9.) - .97) * 160.;
  vec2 at = rect.xy + vec2((rect.z - (seats - 1.) * gap) * .5 + (seat + nature.z * .1) * gap, -size * .4 - hop);
  return Spot(vec3(at, 0.), size, vec3(nature.z > 0. ? 1. : -1., .3, .42), hop > .5 ? .5 : 1., vec4(0.));
}

Spot spotIn(vec4 set[3], vec4 nature) {
  int kind = int(set[2].w);
  if (kind == ${KIND.picture}) return picture(set[0], set[1]);
  if (kind == ${KIND.nests}) return nested(nature, set[0]);
  if (kind == ${KIND.ring}) return ring(nature, set[0]);
  if (kind == ${KIND.ledge}) return ledge(nature, set[0], set[1], set[2]);
  if (kind == ${KIND.hunt}) return hunt(nature, set[0], set[1], set[2].x);
  return swarm(nature, set[0], set[1], set[2].x);
}

vec2 aroundWords(vec2 at, float rank) {
  float beyond = 12. + rank * .2 * min(view.x, view.y);
  for (int i = 0; i < int(counts.x); i++) {
    vec4 word = words[i];
    vec4 gap = vec4(at - word.xy, word.zw - at);
    float least = min(min(gap.x, gap.z), min(gap.y, gap.w));
    if (least < 0.) continue;
    if (least == gap.x) at.x = word.x - beyond;
    else if (least == gap.z) at.x = word.z + beyond;
    else if (least == gap.y) at.y = word.y - beyond;
    else at.y = word.w + beyond;
  }
  return at;
}

float seenBesideWords(vec3 at) {
  vec2 mid = view.xy * .5;
  vec2 on = mid + (at.xy - mid) * (1. + at.z / ${float(EYE)});
  float seen = 1.;
  for (int i = 0; i < int(counts.x); i++) {
    vec2 inside = min(on - words[i].xy, words[i].zw - on);
    seen = min(seen, 1. - smoothstep(-16., 0., min(inside.x, inside.y)));
  }
  return seen;
}

vec3 shoved(vec3 at, vec3 rank, float dt) {
  vec3 shove = vec3(0.);
  vec2 off = at.xy - pointer.xy;
  float near = length(off) + .01;
  if (near < ${float(POINTER_REACH)}) {
    float force = (1. - near / ${float(POINTER_REACH)}) * ${float(POINTER_PUSH)} * dt;
    shove += vec3(off / near * force + pointer.zw * .05, (rank.x - .5) * force);
  }
  for (int i = 0; i < int(counts.y); i++) {
    vec4 burst = bursts[i];
    vec2 away = at.xy - burst.xy;
    float far = length(away) + 1.;
    if (far > burst.w) continue;
    float force = (1. - far / burst.w) * burst.z * (.5 + rank.y);
    shove += vec3(away / far * force - vec2(0., force * .25), (rank.z - .5) * force * 2.);
  }
  return shove;
}

void main() {
  vec4 nature = card(0);
  vec3 rank = card(1).xyz;
  float dt = view.w;
  bool still = flight.z > .5;
  float go = flight.x <= 0. ? 0. : smoothstep(0., 1., flight.x * 1.45 - rank.x * .45);
  Spot spot;
  if (go < .5) spot = spotIn(from, nature);
  else spot = spotIn(to, nature);
  vec3 goal = spot.at;
  if (go > 0. && go < 1.) {
    Spot other;
    if (go < .5) other = spotIn(to, nature);
    else other = spotIn(from, nature);
    goal = mix(spot.at, other.at, go < .5 ? go : 1. - go);
    float loose = sin(go * 3.14159);
    float stray = rank.y * TAU;
    goal += loose * vec3(cos(stray) * view.x * .13, sin(stray) * view.y * .16, (rank.z - .5) * 420.);
    spot.seated = min(spot.seated, .5);
  }
  if (spot.seated == 0.) goal.xy = aroundWords(goal.xy, rank.z);

  vec3 place = inPlace.xyz;
  vec3 speed = inSpeed.xyz;
  if (still) {
    place = goal;
    speed = vec3(0.);
  } else {
    place.y += flight.y;
    speed += shoved(place, rank, dt);
    speed = (speed + (goal - place) * ${float(STIFF)} * (.6 + rank.y * .9) * dt) * exp(-${float(DAMP)} * (.75 + rank.z * .5) * dt);
    place += speed * dt;
  }
  if (gl_VertexID == 0 && gold.z > 0.) {
    place = mix(place, vec3(gold.xy, ${float(GOLD_DEPTH)}), gold.z);
    speed *= 1. - gold.z;
  }

  float blend = still ? 1. : min(1., dt * 9.);
  float pace = length(speed.xy);
  float aloft = clamp((pace - 26.) / 60., 0., 1.);
  vec3 heading = vec3(speed.x, -speed.y * .8, 0.) / (pace + 1.) + vec3(0., 0., .2);
  vec3 face = mix(inFace.xyz, mix(spot.face, heading, aloft), blend);
  if (abs(face.x) < .01) face.x = .01;
  float slow = still ? 1. : blend * .6;
  vec4 look = vec4(mix(inLook.rgb, spot.tint.a > 0. ? spot.tint.rgb : inLook.rgb, slow), mix(inLook.a, spot.tint.a, slow));
  bool settled = spot.seated > 0. && distance(place.xy, goal.xy) < spot.size * 1.5;
  float beat = sin(view.z * (6. + rank.x * 5.) + aloft * 2. + rank.y * 40.);

  outPlace = vec4(place, mix(inPlace.w, spot.size, slow));
  outSpeed = vec4(speed, settled ? 1. : seenBesideWords(place));
  outFace = vec4(face, spot.seated == 1. && settled && aloft < .15 ? 2. : beat);
  outLook = look;
}`;

export const DRAW = `#version 300 es
precision highp float;
layout(location=0) in vec3 corner;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 part;
layout(location=3) in vec4 place;
layout(location=4) in vec4 speed;
layout(location=5) in vec4 aim;
layout(location=6) in vec4 tint;
out vec4 color;
${SKY}

const vec3 DAY[6] = vec3[6](vec3(.165,.22,.33), vec3(1.,.985,.96), vec3(.19,.5,.76), vec3(.09,.56,.53), vec3(.96,.7,.2), vec3(.165,.22,.33));
const vec3 DARK[6] = vec3[6](vec3(.58,.68,.82), vec3(1.,.97,.9), vec3(.45,.75,.98), vec3(.42,.85,.8), vec3(1.,.8,.35), vec3(.5,.6,.75));
const float LEG = 2.;

vec3 turn(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }

void main() {
  float seen = speed.w;
  bool folded = aim.w > 1.5;
  if (seen < .02 || (part.x == LEG && !folded)) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  vec3 p = corner;
  vec3 n = normal;
  float side = part.x;
  if (abs(side) == 1.) {
    float hinge = .12 * side;
    float angle = folded ? 1.45 * side : aim.w * .95 * side;
    p.z -= hinge;
    if (folded) p *= vec3(1.25, 1., .42);
    p = turn(p, angle);
    p.z += hinge;
    if (folded) p += vec3(-.06, .04, .035 * side);
    n = turn(n, angle);
  }
  vec3 f = normalize(aim.xyz);
  vec3 r = normalize(cross(f, vec3(0., 1., .22)));
  vec3 u = cross(r, f);
  vec3 world = side == LEG ? f * p.x + r * p.z + vec3(0., p.y, 0.) : f * p.x + u * p.y + r * p.z;
  world *= place.w * mix(.8, 1., seen);
  vec3 wn = f * n.x + u * n.y + r * n.z;
  float depth = 1. + place.z / ${float(EYE)};
  vec2 mid = view.xy * .5;
  vec2 at = mid + (place.xy - mid) * depth + vec2(world.x, -world.y) * depth;
  gl_Position = vec4(at.x / view.x * 2. - 1., 1. - at.y / view.y * 2., -(place.z + world.z) / 1200., 1.);
  float dark = clamp(mix(mood.z, mood.w, at.y / view.y), 0., 1.);
  int ink = int(part.y);
  vec3 base = mix(DAY[ink], DARK[ink], dark);
  base = mix(base, tint.rgb + (ink == 1 ? .12 : 0.), tint.a);
  float sun = max(dot(wn, normalize(vec3(-.45, .75, .55))), 0.);
  vec3 warm = mix(vec3(1.06, .99, .9), vec3(.92, .97, 1.08), dark);
  color = vec4(base * (mix(vec3(.66, .7, .82), vec3(1.), sun) + .16 * sun) * warm, 1.) * seen;
}`;

export const PAINT = `#version 300 es
precision mediump float;
in vec4 color;
out vec4 pixel;
void main() { pixel = color; }`;

export const UNSEEN = `#version 300 es
precision mediump float;
void main() {}`;
