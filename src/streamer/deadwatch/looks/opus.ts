// Deadwatch as wet noir: a flooded depot at night, lit by a few sodium lamps and the moon through the holes in its
// wall. Every lamp's light is stopped by the walls, the tram and the crates (worked out once, by the shots' own rays),
// the floor is wet and mirrors the room, and the dead are shapes against the light with embers for eyes. Its HUD is the
// depot's departure board: amber figures on black flaps.
import { poseOf } from '../bodies'
import type { Ghoul } from '../bodies'
import { apart, healthShare, hudBoxes, hudUnit, toPicture } from '../hud'
import type { Box, Hud } from '../hud'
import type { Frame, MakeLook } from '../look'
import { DEPOT, LINTEL } from '../depot'
import { castRay } from '../map'
import type { Point3, Solid } from '../map'
import { Batch, Quads, multiply, perspective, program, viewOf } from './gl'
import type { Mat4, Program } from './gl'

type RGB = readonly [number, number, number]
const times3 = (v: Point3, k: number): Point3 => ({ x: v.x * k, y: v.y * k, z: v.z * k })
const P = (x: number, y: number, z: number): Point3 => ({ x, y, z })
const add = (a: Point3, b: Point3, k = 1): Point3 => P(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k)
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)

// What a surface is made of, told to the shader by number.
const M = { wall: 0, floor: 1, ceiling: 2, tram: 3, glass: 4, wood: 5, steel: 6, lamp: 7, sign: 8, night: 9, skin: 10, cloth: 11, gun: 12, ember: 13, glove: 14, hair: 16, brass: 17 }

// ---- The lights ----

interface Lamp {
  at: Point3
  rgb: RGB
  /** Metres it reaches. */
  reach: number
  /** A failing tube: how it stutters. */
  fails?: boolean
}
const SODIUM: RGB = [1, 0.55, 0.2]
const MOON: RGB = [0.36, 0.58, 0.95]
const LAMPS: readonly Lamp[] = [
  { at: P(4.2, 3.55, 3.6), rgb: SODIUM, reach: 11 },
  { at: P(9.6, 3.55, 11.3), rgb: SODIUM, reach: 11 },
  { at: P(16.8, 3.55, 4.2), rgb: [1, 0.62, 0.3], reach: 9, fails: true },
  { at: P(22.4, 3.55, 5.6), rgb: [0.62, 0.95, 0.72], reach: 10 },
  { at: P(23.2, 3.55, 11.6), rgb: SODIUM, reach: 9 },
  { at: P(6.4, 3.55, 16.6), rgb: [1, 0.16, 0.09], reach: 10 },
  { at: P(19.4, 3.55, 16.4), rgb: SODIUM, reach: 10 },
]
const { ceiling: CEILING, cols: COLS, rows: ROWS, openings: OPENINGS, solids: SOLIDS } = DEPOT
const SILL = OPENINGS[0]!.sill
/** The moon stands outside each hole, so its light lies on the floor in the hole's own shape. */
const MOONS: readonly Lamp[] = OPENINGS.map((o) => ({ at: P(o.x - 3.2 * o.dx, 3.1, o.z - 3.2 * o.dz), rgb: MOON, reach: 15 }))
const LIGHTS: readonly Lamp[] = [...LAMPS, ...MOONS]
const N = LIGHTS.length

/** Samples to a metre of the picture of where each light reaches. */
const FINE = 3
const BW = COLS * FINE
const BH = ROWS * FINE
const LAYERS = Math.ceil(N / 4)
let baked: Uint8Array | null = null

/**
 * Which lights reach each spot, at the floor and at chest height: four lights to a layer, the chest's layers after the
 * floor's.
 */
function bake(): Uint8Array {
  if (baked) return baked
  const out = new Uint8Array(BW * BH * 4 * LAYERS * 2)
  for (const [h, y] of [[0, 0.06], [1, 1.35]] as const)
    LIGHTS.forEach((l, i) => {
      const base = (h * LAYERS + (i >> 2)) * BW * BH * 4 + (i & 3)
      for (let r = 0; r < BH; r++)
        for (let c = 0; c < BW; c++) {
          const o = P((c + 0.5) / FINE, y, (r + 0.5) / FINE)
          const dx = l.at.x - o.x
          const dy = l.at.y - o.y
          const dz = l.at.z - o.z
          const len = Math.hypot(dx, dy, dz)
          if (len > l.reach) continue
          const hit = castRay(DEPOT, o, P(dx / len, dy / len, dz / len), len)
          if (hit === null || hit.t >= len - 1e-3) out[base + (r * BW + c) * 4] = 255
        }
    })
  baked = out
  return out
}

// ---- The place ----

const TRAM: RGB = [0.5, 0.075, 0.055]
const CREAM: RGB = [0.62, 0.52, 0.36]
const DARK: RGB = [0.05, 0.055, 0.06]
const IRON: RGB = [0.17, 0.18, 0.19]

/** A window, a door or a panel standing proud of one side of a box. */
function panel(q: Quads, side: 'n' | 's' | 'w' | 'e', at: number, u0: number, u1: number, y0: number, y1: number, tint: RGB, stuff: number, proud = 0.02): void {
  const z = side === 'n' ? at - proud : at + proud
  const x = side === 'w' ? at - proud : at + proud
  if (side === 'n' || side === 's') q.quad(P(u0, y0, z), P(u1, y0, z), P(u1, y1, z), P(u0, y1, z), P(0, 0, side === 'n' ? -1 : 1), tint, stuff)
  else q.quad(P(x, y0, u0), P(x, y0, u1), P(x, y1, u1), P(x, y1, u0), P(side === 'w' ? -1 : 1, 0, 0), tint, stuff)
}

function tram(q: Quads, b: Solid): void {
  const roof = b.y1 - 0.32
  q.box({ ...b, y0: 0.34, y1: 1.3 }, TRAM, M.tram)
  q.box({ ...b, y0: 1.3, y1: roof }, CREAM, M.tram)
  q.box({ x0: b.x0 + 0.12, x1: b.x1 - 0.12, y0: roof, y1: b.y1, z0: b.z0 + 0.25, z1: b.z1 - 0.25 }, [0.22, 0.24, 0.25], M.steel)
  q.box({ x0: b.x0 + 0.1, x1: b.x1 - 0.1, y0: 0, y1: 0.34, z0: b.z0 + 0.18, z1: b.z1 - 0.18 }, DARK, M.steel)
  for (const [side, at] of [['n', b.z0], ['s', b.z1]] as const) {
    const n = 7
    const w = (b.x1 - b.x0 - 0.5) / n
    for (let i = 0; i < n; i++) {
      const u = b.x0 + 0.25 + i * w
      if (i === 2 || i === 5) {
        panel(q, side, at, u + 0.1, u + w - 0.1, 0.4, 2.45, [0.12, 0.13, 0.14], M.steel, 0.012)
        panel(q, side, at, u + 0.18, u + w / 2 - 0.04, 0.75, 2.35, [0.03, 0.05, 0.06], M.glass, 0.02)
        panel(q, side, at, u + w / 2 + 0.04, u + w - 0.18, 0.75, 2.35, [0.03, 0.05, 0.06], M.glass, 0.02)
      } else panel(q, side, at, u + 0.09, u + w - 0.09, 1.42, 2.4, [0.03, 0.05, 0.06], M.glass)
    }
    panel(q, side, at, b.x0, b.x1, 1.2, 1.3, [0.75, 0.5, 0.12], M.tram, 0.015)
  }
  for (const [side, at] of [['w', b.x0], ['e', b.x1]] as const) {
    panel(q, side, at, b.z0 + 0.3, b.z1 - 0.3, 1.35, 2.35, [0.03, 0.05, 0.06], M.glass)
    for (const z of [b.z0 + 0.5, b.z1 - 0.5]) panel(q, side, at, z - 0.14, z + 0.14, 0.75, 1.03, [0.8, 0.75, 0.6], M.glass, 0.03)
  }
}

function crate(q: Quads, b: Solid): void {
  // One crate to a square metre, each its own brown, slats and corners standing proud.
  for (let x = b.x0; x < b.x1; x++)
    for (let z = b.z0; z < b.z1; z++) {
      const t = 0.75 + 0.5 * (((x * 7 + z * 13) % 5) / 5)
      const tint: RGB = [0.3 * t, 0.185 * t, 0.095 * t]
      const tall = b.y1 > 1.5 ? 2 : 1
      for (let k = 0; k < tall; k++) {
        const y0 = (b.y1 / tall) * k
        const y1 = (b.y1 / tall) * (k + 1)
        q.box({ x0: x + 0.03, x1: x + 0.97, y0, y1: y1 - 0.03, z0: z + 0.03, z1: z + 0.97 }, tint, M.wood)
        const rim: RGB = [tint[0] * 0.6, tint[1] * 0.6, tint[2] * 0.6]
        for (const y of [y0 + 0.02, y1 - 0.15]) q.box({ x0: x, x1: x + 1, y0: y, y1: y + 0.12, z0: z, z1: z + 1 }, rim, M.wood)
      }
    }
}

function lampBody(q: Quads, l: Lamp): void {
  const { x, z } = l.at
  q.box({ x0: x - 0.62, x1: x + 0.62, y0: 3.66, y1: 3.74, z0: z - 0.13, z1: z + 0.13 }, IRON, M.steel)
  for (const dx of [-0.45, 0.45]) q.box({ x0: x + dx - 0.01, x1: x + dx + 0.01, y0: 3.74, y1: CEILING, z0: z - 0.01, z1: z + 0.01 }, DARK, M.steel)
  q.box({ x0: x - 0.55, x1: x + 0.55, y0: 3.6, y1: 3.66, z0: z - 0.06, z1: z + 0.06 }, l.rgb, M.lamp + 0.01 * LAMPS.indexOf(l))
}

function placeMesh(): { room: Quads; floor: Quads } {
  const q = new Quads()
  q.quad(P(0, CEILING, 0), P(COLS, CEILING, 0), P(COLS, CEILING, ROWS), P(0, CEILING, ROWS), P(0, -1, 0), [0.09, 0.1, 0.11], M.ceiling)
  // Beams across the hall, a pipe and a cable tray along it.
  for (let x = 2; x < COLS; x += 4) q.box({ x0: x - 0.09, x1: x + 0.09, y0: 3.78, y1: CEILING, z0: 0, z1: ROWS }, IRON, M.steel, '+y')
  for (const [z, r, tint] of [[1.5, 0.07, [0.28, 0.1, 0.06]], [12.4, 0.06, [0.2, 0.21, 0.2]], [18.2, 0.08, [0.24, 0.12, 0.07]]] as const)
    q.box({ x0: 1, x1: COLS - 1, y0: 3.55 - r, y1: 3.55 + r, z0: z - r, z1: z + r }, tint, M.steel)
  for (const b of SOLIDS) {
    if (b.kind === 'tram') tram(q, b)
    else if (b.kind === 'crate') crate(q, b)
    else if (b.kind === 'bench') {
      q.box({ ...b, y0: b.y1 - 0.09 }, [0.22, 0.13, 0.07], M.wood)
      q.box({ x0: b.x0 + 0.08, x1: b.x1 - 0.08, z0: b.z0 + 0.08, z1: b.z1 - 0.08, y0: 0, y1: b.y1 - 0.09 }, [0.1, 0.16, 0.15], M.steel)
      q.box({ x0: b.x0 + 0.3, x1: b.x0 + 0.7, z0: b.z0 + 0.4, z1: b.z0 + 0.62, y0: b.y1, y1: b.y1 + 0.16 }, [0.3, 0.06, 0.04], M.steel)
    } else if (b.kind === 'pillar') {
      q.box(b, [0.36, 0.35, 0.33], M.wall)
      q.box({ x0: b.x0 - 0.03, x1: b.x1 + 0.03, z0: b.z0 - 0.03, z1: b.z1 + 0.03, y0: 0.25, y1: 0.95 }, [0.5, 0.33, 0.05], M.sign + 0.1)
    } else q.box(b, b.kind === 'sill' ? [0.3, 0.28, 0.26] : [0.36, 0.36, 0.34], M.wall)
  }
  for (const o of OPENINGS) {
    // The night outside, and what is left of the frame: broken boards the dead have come through.
    const wide = 5
    const at = P(o.x - 3.6 * o.dx, 0, o.z - 3.6 * o.dz)
    const u = P(Math.abs(o.dz) * wide, 0, Math.abs(o.dx) * wide)
    q.quad(P(at.x - u.x, -1, at.z - u.z), P(at.x + u.x, -1, at.z + u.z), P(at.x + u.x, 6, at.z + u.z), P(at.x - u.x, 6, at.z - u.z), P(o.dx, 0, o.dz), [0.1, 0.17, 0.3], M.night)
    const f = 0.52
    for (const side of [-1, 1]) {
      const cx = o.x + o.dz * side * 0.47 + o.dx * f
      const cz = o.z + o.dx * side * 0.47 + o.dz * f
      q.box({ x0: cx - 0.05, x1: cx + 0.05, y0: SILL, y1: LINTEL, z0: cz - 0.05, z1: cz + 0.05 }, [0.24, 0.14, 0.08], M.wood)
      const b = 0.14 + 0.1 * ((o.id * 3 + side) % 3)
      q.box({ x0: cx - 0.04 - Math.abs(o.dz) * b, x1: cx + 0.04 + Math.abs(o.dz) * b, y0: 1.9 + 0.15 * side, y1: 2.05 + 0.15 * side, z0: cz - 0.04 - Math.abs(o.dx) * b, z1: cz + 0.04 + Math.abs(o.dx) * b }, [0.28, 0.17, 0.09], M.wood)
    }
  }
  for (const l of LAMPS) lampBody(q, l)
  const floor = new Quads()
  floor.quad(P(0, 0, 0), P(COLS, 0, 0), P(COLS, 0, ROWS), P(0, 0, ROWS), P(0, 1, 0), [0.2, 0.19, 0.18], M.floor)
  return { room: q, floor }
}

// ---- Round shapes for what moves ----

/** A shape turned on the y axis from a profile of [height, radius], smooth all round; it spans -0.5 to 0.5 each way. */
function lathe(profile: readonly (readonly [number, number])[], round = 10): Quads {
  const q = new Quads()
  const n = profile.length
  const norm = (i: number): [number, number] => {
    const a = profile[Math.max(0, i - 1)]!
    const b = profile[Math.min(n - 1, i + 1)]!
    const dy = b[0] - a[0]
    const dr = b[1] - a[1]
    const l = Math.hypot(dy, dr) || 1
    return [dy / l, -dr / l] // outward, and up
  }
  const vert = (i: number, k: number): void => {
    const a = (2 * Math.PI * k) / round
    const [y, r] = profile[i]!
    const [out, up] = norm(i)
    q.verts.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * out, up, Math.sin(a) * out, 1, 1, 1, 0)
  }
  for (let i = 0; i + 1 < n; i++)
    for (let k = 0; k < round; k++) {
      vert(i, k), vert(i + 1, k), vert(i + 1, k + 1)
      vert(i, k), vert(i + 1, k + 1), vert(i, k + 1)
    }
  return q
}
const BALL = (): Quads => lathe(Array.from({ length: 8 }, (_, i) => [-0.5 * Math.cos((Math.PI * i) / 7), 0.5 * Math.sin((Math.PI * i) / 7)] as const), 12)
/** A limb: thick at the top, thin at the bottom, round at both ends. */
const LIMB = (): Quads => lathe([[-0.5, 0], [-0.485, 0.2], [-0.43, 0.32], [-0.1, 0.38], [0.25, 0.48], [0.42, 0.44], [0.485, 0.26], [0.5, 0]], 9)
/** A box with its edges taken off, so every edge catches a light. */
function bevelled(c = 0.08): Quads {
  const q = new Quads()
  const h = 0.5
  const i = h - c
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const
  const at = (v: readonly number[]): Point3 => P(v[0]!, v[1]!, v[2]!)
  for (let a = 0; a < 3; a++) {
    const [u, v] = [axes[(a + 1) % 3]!, axes[(a + 2) % 3]!]
    const n = axes[a]!
    for (const s of [-1, 1]) {
      const p = (su: number, sv: number): Point3 => at(n.map((x, k) => x * s * h + u[k]! * su * i + v[k]! * sv * i))
      q.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), at(n.map((x) => x * s)), [1, 1, 1])
      // The edges between this face and the next axis' two.
      for (const t of [-1, 1]) {
        const e = (su: number, onFace: boolean): Point3 =>
          at(n.map((x, k) => x * s * (onFace ? h : i) + u[k]! * t * (onFace ? i : h) + v[k]! * su * i))
        const nn = at(n.map((x, k) => (x * s + u[k]! * t) * Math.SQRT1_2))
        q.quad(e(-1, true), e(1, true), e(1, false), e(-1, false), nn, [1, 1, 1])
      }
    }
  }
  return q
}
const QUAD = (): Quads => {
  const q = new Quads()
  q.quad(P(-0.5, -0.5, 0), P(0.5, -0.5, 0), P(0.5, 0.5, 0), P(-0.5, 0.5, 0), P(0, 0, 1), [1, 1, 1])
  return q
}

// ---- The shaders ----

const VERT = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec3 aTint; layout(location=3) in float aStuff;
layout(location=4) in mat4 aModel; layout(location=8) in vec4 aInst;
uniform mat4 uViewProj; uniform float uInstanced;
out vec3 vPos; out vec3 vNormal; out vec3 vTint; out vec3 vLocal; flat out float vStuff;
void main() {
  if (uInstanced > .5) {
    vec3 sq = vec3(dot(aModel[0].xyz, aModel[0].xyz), dot(aModel[1].xyz, aModel[1].xyz), dot(aModel[2].xyz, aModel[2].xyz));
    vPos = (aModel * vec4(aPos, 1.)).xyz;
    vNormal = mat3(aModel) * (aNormal / max(sq, vec3(1e-9)));
    vTint = aInst.rgb; vStuff = aInst.w; vLocal = aPos * sqrt(sq);
  } else { vPos = aPos; vNormal = aNormal; vTint = aTint; vStuff = aStuff; vLocal = aPos; }
#ifdef MIRROR
  gl_Position = uViewProj * vec4(vPos.x, -vPos.y, vPos.z, 1.);
#else
  gl_Position = uViewProj * vec4(vPos, 1.);
#endif
}`

/**
 * MIRROR is the room upside down, as the wet floor shows it. It has a program of its own because it alone discards: a
 * shader that may discard makes the graphics chip shade what lies hidden behind other things too.
 */
const MIRROR = '#define MIRROR\n'

const FRAG = `
precision highp sampler2DArray;
#define N ${N}
#define LAYERS ${LAYERS}
in vec3 vPos; in vec3 vNormal; in vec3 vTint; in vec3 vLocal; flat in float vStuff;
uniform vec3 uEye; uniform vec3 uLight[N]; uniform vec4 uGlow[N]; uniform sampler2DArray uReach;
uniform vec3 uFlashAt; uniform float uFlash; uniform float uDown; uniform float uTime; uniform vec2 uSize;
uniform vec4 uFeet[20];
out vec4 color;

float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.13 + 7.1) * .27 + noise(p * 4.41 + 3.7) * .15 + noise(p * 9.1) * .08; }
// The line between two tiles, dark in the joint, wider than a pixel at any distance.
float joint(vec2 uv, float w) { vec2 f = abs(fract(uv) - .5); vec2 e = fwidth(uv) * .8 + w; vec2 s = smoothstep(vec2(.5) - e, vec2(.5) - e * .25, f); return max(s.x, s.y); }

void main() {
  vec3 n = normalize(vNormal); vec3 V = uEye - vPos; float dist = length(V); V /= dist;
#ifdef MIRROR
  if (vPos.y < .01) discard;
  const bool fine = false;
#else
  const bool fine = true;
#endif
  float id = floor(vStuff + .001);
  bool still = id < 9.5;
  if (still && dot(n, V) < 0.) n = -n;
  vec3 base = vTint; float shine = 0., tight = 24., wet = 0.; vec3 self = vec3(0.);
  vec2 uv = abs(n.y) > .5 ? vPos.xz : abs(n.x) > .5 ? vPos.zy : vPos.xy;
  if (!fine && id != 7. && id != 9. && id != 13.) {
    // What the wet floor shows of a thing needs its colour and its light, and none of its grain.
    base = id == 0. && vPos.y < 1.42 ? vec3(.06, .14, .12) : vTint * .8;
  } else if (id == 0.) {
    // Glazed tiles to shoulder height, a dark band, then plaster with what the roof has let in.
    float up = vPos.y, wear = fbm(uv * 1.7);
    if (up < 1.42) {
      vec2 t = vec2(uv.x * 5. + .5 * mod(floor(up * 7.), 2.), up * 7.);
      base = mix(vec3(.055, .13, .115), vec3(.075, .17, .14), hash(floor(t)));
      base = mix(base, vec3(.13, .11, .085), smoothstep(.55, .75, wear));
      base *= 1. - .75 * joint(t, .02);
      shine = .5 * (1. - smoothstep(.5, .7, wear)); tight = 60.;
    } else {
      base = vTint * mix(.5, 1., wear);
      float drip = fbm(vec2(uv.x * 3.1, up * .32 + 4.));
      base = mix(base, vec3(.09, .075, .055), smoothstep(.5, .72, drip) * .85);
      base *= .9 + .2 * noise(uv * 23.);
    }
    base = mix(vec3(.03, .035, .035), base, smoothstep(.0, .05, abs(up - 1.44)));
    base *= mix(.35, 1., smoothstep(0., .5, up));
  } else if (id == 1.) {
    float puddle = smoothstep(.43, .6, fbm(vPos.xz * .42 + 3.3));
    float grit = fbm(vPos.xz * 6.);
    base = vTint * mix(.55, 1.05, grit) * mix(1., .55, joint(vPos.xz * .5, .008));
    // The rails the tram stands on, and the yellow line nobody minded.
    float rail = min(abs(vPos.z - 6.75), abs(vPos.z - 8.25));
    if (vPos.x < 19. && rail < .06) { base = vec3(.32, .33, .35); shine = 1.; tight = 90.; puddle = .35; }
    float line = max(step(abs(vPos.z - 5.35), .05), step(abs(vPos.z - 9.65), .05)) * step(vPos.x, 18.8);
    base = mix(base, vec3(.5, .34, .06), line * smoothstep(.35, .6, grit) * .8);
    base *= mix(1., .3, puddle); wet = mix(.18, 1., puddle); shine = max(shine, mix(.25, 1.3, puddle)); tight = mix(18., 140., puddle);
    for (int i = 0; i < 20; i++) { vec2 d = vPos.xz - uFeet[i].xy; base *= 1. - uFeet[i].w * exp(-dot(d, d) / uFeet[i].z); }
  } else if (id == 2.) { base *= mix(.5, 1.1, fbm(vPos.xz * 1.3)); }
  else if (id == 3.) {
    float rust = fbm(uv * vec2(2.3, 3.7) + 11.);
    base = mix(base, vec3(.13, .055, .025), smoothstep(.52, .68, rust));
    base *= .92 + .16 * noise(uv * vec2(3., 60.));
    base *= mix(.35, 1., smoothstep(.3, .75, vPos.y)); shine = .55 * (1. - smoothstep(.45, .6, rust)); tight = 46.;
  } else if (id == 4.) { shine = 1.6; tight = 120.; base *= .6 + .8 * smoothstep(.4, .7, fbm(uv * 2.6)); }
  else if (id == 5.) { base *= .72 + .5 * noise(uv * vec2(2.5, 34.)); }
  else if (id == 6.) { base *= .75 + .5 * fbm(uv * 5.); shine = .5; tight = 34.; }
  else if (id == 7.) { int k = int((vStuff - 7.) * 100. + .5); self = vTint * (uGlow[k].a * 5.); base = vec3(0.); }
  else if (id == 8.) { float s = step(.5, fract((uv.x + uv.y) * 2.2)); base = mix(vec3(.03), vTint, s) * (.5 + .7 * fbm(uv * 7.)); }
  else if (id == 9.) {
    // Mist over a yard: bright low down, bare poles against it.
    float side = abs(n.x) > .5 ? vPos.z : vPos.x;
    float m = fbm(vec2(side * .5 + uTime * .03, vPos.y * .8)); float glow = exp(-abs(vPos.y - 1.4) * .55);
    float pole = smoothstep(.09, .04, abs(fract(side * .37) - .5) - .04 * noise(vec2(vPos.y * 2., side)));
    self = mix(vec3(.10, .17, .30), vec3(.42, .60, .86), glow * (.35 + .9 * m)) * (1. - .72 * pole); base = vec3(0.);
  } else if (id == 10.) {
    float blot = fbm(vLocal.xy * 17. + vLocal.z * 11.);
    base = mix(base, base * vec3(.42, .36, .4), smoothstep(.42, .66, blot)); shine = .35; tight = 20.;
  } else if (id == 11.) {
    base *= .62 + .6 * noise(vLocal.xy * vec2(60., 24.)); base = mix(base, vec3(.045, .012, .012), smoothstep(.56, .66, fbm(vLocal.xy * 6. + vTint.xy * 40.)) * .8);
  } else if (id == 12.) { shine = 1.1; tight = 38.; base *= .86 + .28 * noise(vec2(vLocal.z * 300., vLocal.y * 30.)); }
  else if (id == 13.) { self = vTint; base = vec3(0.); }
  else if (id == 14.) { base *= .7 + .5 * noise(vLocal.xy * 190.); shine = .16; tight = 12.; }
  else if (id == 17.) { shine = 1.5; tight = 30.; }

  vec3 lit = base * vec3(.19, .235, .32) * (.75 + .25 * n.y);
  vec2 at = (vPos.xz + n.xz * .22) / vec2(${COLS}., ${ROWS}.);
  float high = smoothstep(.1, 1.1, vPos.y);
  for (int j = 0; j < LAYERS; j++) {
    vec4 reach = mix(texture(uReach, vec3(at, float(j))), texture(uReach, vec3(at, float(j + LAYERS))), high);
    for (int k = 0; k < 4; k++) {
      int i = j * 4 + k; if (i >= N) break;
      float seen = reach[k]; if (seen < .004) continue;
      vec3 L = uLight[i] - vPos; float d = length(L); L /= d;
      float fall = clamp(1. - d / uGlow[i].w, 0., 1.);
      bool moon = i >= ${LAMPS.length};
      float power = moon ? 2.6 * fall : 10. * fall / (1. + .3 * d * d);
      float facing = dot(n, L); float wrap = still ? max(facing, 0.) : max(facing * .75 + .25, 0.);
      vec3 c = uGlow[i].rgb * (power * seen);
      lit += base * c * wrap;
      if (shine > 0.) { vec3 H = normalize(L + V); lit += c * (shine * .55 * pow(max(dot(n, H), 0.), tight) * step(0., facing)); }
      // The dead catch the light behind them along their edges.
      if (!still && id < 11.5) lit += c * (.42 * pow(1. - max(dot(n, V), 0.), 2.5) * max(.45 - dot(V, L), 0.));
    }
  }
  if (uFlash > 0.) {
    vec3 L = uFlashAt - vPos; float d = length(L); L /= max(d, .001);
    lit += (base + shine * .06) * vec3(1., .74, .42) * (uFlash * 3.4 * max(dot(n, L), .06) / (1. + .22 * d * d));
  }
  lit += self;
  float fog = 1. - exp(-dist * .04);
  vec3 air = mix(vec3(.035, .055, .08), vec3(.06, .085, .12), clamp(vPos.y * .25, 0., 1.));
  if (id != 9.) lit = mix(lit, air, id == 13. || id == 7. ? fog * .5 : fog);
  // Graded for the night: shadows lean blue, lights keep their own colour.
  lit = lit / (lit + .55) * 1.4; lit = pow(max(lit, 0.), vec3(.76));
  float grey = dot(lit, vec3(.3, .55, .15)); lit = mix(lit, vec3(grey * .85, grey * .62, grey * .62), uDown * .85) * (1. - .35 * uDown);
  vec2 v = gl_FragCoord.xy / uSize - .5; lit *= 1. - (.55 + .7 * uDown) * smoothstep(.25, .75, dot(v, v) * 1.9);
  float edge = pow(1. - max(dot(n, V), 0.), 4.);
  color = vec4(lit, id == 1. ? wet * mix(.22, .9, edge) : 1.);
}`

/** What glows and what hangs in the air: soft-edged cards. The instance's w is how much it hides what is behind it. */
const AIR_VERT = `
layout(location=0) in vec3 aPos; layout(location=4) in mat4 aModel; layout(location=8) in vec4 aInst;
uniform mat4 uViewProj; out vec2 vUv; out vec4 vInst; out vec3 vPos;
void main() { vec4 p = aModel * vec4(aPos, 1.); vUv = aPos.xy * 2.; vInst = aInst; vPos = p.xyz; gl_Position = uViewProj * p; }`
const AIR_FRAG = `
in vec2 vUv; in vec4 vInst; in vec3 vPos; uniform int uKind; uniform vec3 uEye; uniform float uTime; out vec4 color;
void main() {
  float a;
  if (uKind == 0) { a = max(0., 1. - length(vUv)); a *= a; }
  else if (uKind == 1) { // under a lamp: narrow at the top, spreading and thinning
    float down = .5 - vUv.y * .5; float w = mix(.18, 1., down); a = pow(max(0., 1. - abs(vUv.x) / w), 1.6) * pow(1. - down, 1.5) * smoothstep(0., .04, down); }
  else { // the moon through a hole
    float along = .5 - vUv.y * .5; a = (1. - smoothstep(.45, 1., abs(vUv.x))) * pow(1. - along, 1.2) * smoothstep(0., .08, along);
    a *= .75 + .25 * sin(vPos.x * 3. + vPos.y * 5. + vPos.z * 4. + uTime * .35); }
  if (uKind > 0) a *= smoothstep(.4, 2.2, length(uEye - vPos));
  color = vec4(vInst.rgb * a, vInst.a * a);
}`

// ---- Effects ----

interface Mote {
  p: Point3
  v: Point3
  life: number
  max: number
  size: number
  grow: number
  rgb: RGB
  hides: number
  falls: number
}
interface Mark {
  p: Point3
  n: Point3
  size: number
  blood: boolean
}
const MOTES = 220
const MARKS = 70

export const makeOpus: MakeLook = ({ scene, hud }) => {
  const gl = scene.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
  const ctx = hud.getContext('2d')
  if (!gl || !ctx) return null
  const main = program(gl, VERT, FRAG)
  const mirror = program(gl, MIRROR + VERT, MIRROR + FRAG)
  const air = program(gl, AIR_VERT, AIR_FRAG)
  const { room, floor } = placeMesh()
  const roomMesh = room.mesh(gl)
  const floorMesh = floor.mesh(gl)
  const box = new Batch(gl, bevelled(), 900)
  const ball = new Batch(gl, BALL(), 700)
  const limb = new Batch(gl, LIMB(), 900)
  const soft = new Batch(gl, QUAD(), 400)
  const cone = new Batch(gl, QUAD(), 16)
  const shaft = new Batch(gl, QUAD(), 40)
  const reach = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, reach)
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, BW, BH, LAYERS * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, bake())
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v)

  const lightAt = new Float32Array(LIGHTS.flatMap((l) => [l.at.x, l.at.y, l.at.z]))
  const glow = new Float32Array(N * 4)
  const feet = new Float32Array(20 * 4)
  let motes: Mote[] = []
  let marks: Mark[] = []
  let tracers: { a: Point3; b: Point3; at: number }[] = []
  let swapAt = -9
  let shownGun = 'pistol'
  let lastNow = -1
  /** Loose dice for the effects: their own, so a held picture keeps still. */
  let roll = 1
  const rnd = (): number => (roll = (roll * 16807) % 2147483647) / 2147483647

  const puff = (p: Point3, n: number, make: () => Partial<Mote>): void => {
    for (let i = 0; i < n && motes.length < MOTES; i++) {
      const v = P(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
      motes.push({ p: { ...p }, v, life: 0.4, max: 0.4, size: 0.05, grow: 0, rgb: [1, 1, 1], hides: 0, falls: 0, ...make() })
    }
  }

  function hear(f: Frame): void {
    for (const e of f.events) {
      if (e.type === 'swap') swapAt = f.now
      if (e.type === 'shot')
        for (const h of e.hits) {
          tracers.push({ a: e.from, b: h.at, at: f.now })
          if (h.kind !== 'solid') continue
          marks.push({ p: add(h.at, h.normal, 0.012), n: h.normal, size: 0.09, blood: false })
          const out = h.normal
          puff(h.at, e.gun === 'pistol' ? 6 : 2, () => ({ v: P(out.x * 1.4 + (rnd() - 0.5) * 1.4, out.y * 1.4 + (rnd() - 0.3) * 1.4, out.z * 1.4 + (rnd() - 0.5) * 1.4), life: 0.5, max: 0.5, size: 0.07, grow: 0.5, rgb: [0.05, 0.048, 0.045], hides: 0.4 }))
          puff(h.at, 3, () => ({ v: P(out.x * 3 + (rnd() - 0.5) * 4, 1.5 + rnd() * 2, out.z * 3 + (rnd() - 0.5) * 4), life: 0.22, max: 0.22, size: 0.02, rgb: [3, 1.7, 0.6], falls: 9 }))
        }
      if (e.type === 'hit' || e.type === 'kill') {
        const head = e.type === 'kill' ? e.headshot : e.part === 'head'
        puff(e.at, head ? 16 : 9, () => ({ v: P((rnd() - 0.5) * 2.6, 0.3 + rnd() * 1.6, (rnd() - 0.5) * 2.6), life: 0.55, max: 0.55, size: 0.055 + 0.05 * rnd(), grow: 0.16, rgb: [0.1, 0.006, 0.006], hides: 0.85, falls: 5.5 }))
        marks.push({ p: P(e.at.x + (rnd() - 0.5) * 0.7, 0.012, e.at.z + (rnd() - 0.5) * 0.7), n: P(0, 1, 0), size: 0.35 + 0.5 * rnd(), blood: true })
      }
    }
    if (marks.length > MARKS) marks = marks.slice(-MARKS)
    tracers = tracers.filter((t) => f.now - t.at < 0.05)
    for (const m of motes) {
      m.life -= f.dt
      m.v.y -= m.falls * f.dt
      m.p = add(m.p, m.v, f.dt)
      m.size += m.grow * f.dt
      if (m.p.y < 0.02) Object.assign(m, { v: P(0, 0, 0), falls: 0 }), (m.p.y = 0.02)
    }
    motes = motes.filter((m) => m.life > 0)
  }

  // ---- The dead ----

  function ghoul(g: Ghoul, now: number, alpha: number): void {
    const p = poseOf(g, now, alpha)
    const size = p.headR / 0.135
    const f = P(Math.sin(p.yaw), 0, -Math.cos(p.yaw))
    const r = P(Math.cos(p.yaw), 0, Math.sin(p.yaw))
    const up = P((p.neck.x - p.hips.x) / (0.54 * size), (p.neck.y - p.hips.y) / (0.54 * size), (p.neck.z - p.hips.z) / (0.54 * size))
    // Forward of the body as it leans.
    const fw = P(r.y * up.z - r.z * up.y, r.z * up.x - r.x * up.z, r.x * up.y - r.y * up.x)
    const front = fw.x * f.x + fw.z * f.z > 0 || Math.abs(up.y) < 0.4 ? fw : P(-fw.x, -fw.y, -fw.z)
    const at = (o: Point3, side: number, high: number, fore: number): Point3 => add(add(add(o, r, side * size), up, high * size), front, fore * size)
    const pick = (k: number): number => (g.look * k) % 1
    const hit = 1 + 5 * Math.max(0, 1 - (now - g.hitAt) / 0.1)
    const c = (rgb: RGB, k = 1): RGB => [rgb[0] * k * hit, rgb[1] * k * hit, rgb[2] * k * hit]
    const brute = g.kind === 'brute'
    const runner = g.kind === 'runner'
    const SKINS: readonly RGB[] = [[0.29, 0.34, 0.24], [0.27, 0.3, 0.29], [0.33, 0.31, 0.22], [0.22, 0.31, 0.26]]
    const COATS: readonly RGB[] = [[0.1, 0.13, 0.17], [0.19, 0.13, 0.08], [0.32, 0.17, 0.05], [0.13, 0.15, 0.1], [0.18, 0.18, 0.18]]
    const skin = SKINS[Math.floor(pick(7) * SKINS.length)]!
    const coat: RGB = brute ? [0.09, 0.1, 0.14] : runner ? [0.26, 0.24, 0.21] : COATS[Math.floor(pick(13) * COATS.length)]!
    const trousers: RGB = [0.07 + 0.05 * pick(5), 0.075, 0.09]
    const broad = brute ? 1.28 : runner ? 0.84 : 0.95 + 0.16 * pick(3)
    const dead = g.diedAt !== null
    const stride = g.gait * (runner ? 3.4 : 4.4) + g.look * 6
    const step = dead || g.act === 'climb' ? 0 : Math.min(1, g.gait * 4) * (g.act === 'walk' ? 1 : 0.3)

    // Legs: the knee goes forward of the foot, and one is dragged.
    for (const side of [-1, 1]) {
      const swing = Math.sin(stride + (side > 0 ? 0 : Math.PI)) * step
      const lift = Math.max(0, Math.cos(stride + (side > 0 ? 0 : Math.PI))) * step * (side < 0 && !runner ? 0.05 : 0.13)
      const hip = at(p.hips, 0.1 * broad * side, 0, 0)
      const foot = dead
        ? add(add(p.feet, r, 0.17 * side * size), f, (0.1 + 0.62 * p.u) * size)
        : add(add(P(p.feet.x, p.feet.y + 0.07 * size + lift, p.feet.z), r, 0.12 * side * broad * size), f, (runner ? 0.42 : 0.26) * swing * size)
      if (dead) foot.y = 0.08
      const knee = add(P((hip.x + foot.x) / 2, (hip.y + foot.y) / 2 + 0.02, (hip.z + foot.z) / 2), f, (0.07 + 0.1 * Math.max(0, swing) + (dead ? 0.05 : 0)) * size)
      ball.limb(add(knee, P(0, -0.085, 0), size), add(knee, P(0, 0.085, 0), size), 0.15 * size, 0.16 * size, r, c(trousers, 0.95), M.cloth)
      limb.limb(knee, hip, 0.2 * size * broad, 0.21 * size * broad, r, c(trousers), M.cloth)
      limb.limb(P(foot.x, foot.y - 0.03 * size, foot.z), add(knee, P(0, 0.05, 0), size), 0.165 * size, 0.18 * size, r, c(trousers, 0.85), M.cloth)
      box.limb(add(foot, f, -0.07 * size), add(foot, f, 0.17 * size), 0.1 * size, 0.09 * size, P(0, 1, 0), c([0.035, 0.03, 0.028]), M.glove)
    }

    // The body: a ribcage over a caved belly, a coat hanging open and torn at the hem.
    const chest = at(p.hips, 0, 0.36, 0.01)
    limb.limb(at(p.hips, 0, -0.1, 0), at(p.hips, 0.02, 0.62, -0.01), 0.43 * broad * size, 0.29 * broad * size, r, c(coat), M.cloth)
    ball.push(P(r.x * 0.5 * broad * size, 0, r.z * 0.5 * broad * size), P(up.x * 0.24 * size, up.y * 0.24 * size, up.z * 0.24 * size), P(front.x * 0.27 * size, front.y * 0.27 * size, front.z * 0.27 * size), at(p.hips, 0, 0.5, -0.02), c(coat, 1.08), M.cloth)
    ball.push(times3(r, 0.38 * broad * size), P(up.x * 0.3 * size, up.y * 0.3 * size, up.z * 0.3 * size), times3(front, 0.27 * broad * size), at(p.hips, 0, 0.02, 0), c(trousers), M.cloth)
    // What was a shirt, open at the neck, and the edge of the coat either side of it.
    box.limb(at(chest, 0.01, -0.16, 0.115 * broad), at(chest, 0, 0.13, 0.125 * broad), 0.085 * size, 0.02 * size, r, c([0.13, 0.125, 0.11], 0.8), M.cloth)
    for (const side of [-1, 1]) box.limb(at(chest, 0.075 * side * broad, -0.3, 0.12 * broad), at(chest, 0.055 * side, 0.15, 0.13 * broad), 0.05 * size, 0.025 * size, r, c(coat, 0.62), M.cloth)
    for (let k = 0; k < 5; k++) {
      const a = -1.2 + k * 0.6 + 0.2 * pick(11 + k)
      const long = (brute ? 0.5 : 0.24) + 0.16 * pick(17 + k * 3)
      const top = at(p.hips, Math.sin(a) * 0.17 * broad, 0.04, -Math.cos(a) * 0.12)
      const sway = Math.sin(stride + k) * 0.04 * step
      const low = add(add(P(top.x, top.y - long * size, top.z), r, Math.sin(a) * 0.05 * size), f, (-Math.cos(a) * 0.05 + sway) * size)
      if (!dead) box.limb(low, top, 0.13 * size, 0.022, r, c(coat, 0.8), M.cloth)
    }

    // Arms: one reaches higher than the other, both when it swings.
    const blow = g.act === 'swing' ? p.u : 0
    for (const side of [-1, 1]) {
      const lazy = side * (g.look - 0.5) > 0
      const sh = at(p.hips, (brute ? 0.3 : 0.23) * broad * side, 0.5 + 0.035 * side * (g.look - 0.5) * 2, 0)
      const sway = 0.06 * Math.sin(stride + side)
      let fore = runner ? 0.2 + 0.3 * Math.sin(stride + (side > 0 ? 0 : Math.PI)) : lazy ? 0.16 : 0.4
      let high = runner ? -0.3 : lazy ? -0.5 : -0.2
      let out = 0.06
      if (g.act === 'swing') {
        const back = Math.min(1, blow / 0.6)
        const through = clamp01((blow - 0.6) / 0.4)
        fore = mix(0.1 + 0.12 * back, 0.62, through)
        high = mix(-0.2 + 0.5 * back, -0.12, through)
        out = mix(0.2, -0.05, through)
      } else if (g.act === 'climb') (fore = 0.48), (high = -0.15)
      else if (dead) (fore = -0.02), (high = 0.12 + 0.2 * side * g.look), (out = 0.3 + 0.12 * g.look)
      const hand = at(sh, out * side, high + sway * 0.4, fore)
      const elbow = at(add(sh, add(hand, sh, -1), 0.5), 0.05 * side, -0.07, -0.05)
      if (dead) hand.y = Math.max(0.07, hand.y), (elbow.y = Math.max(0.08, elbow.y))
      const thick = brute ? 1.35 : runner ? 0.8 : 1
      const bare = side > 0 && pick(9) < 0.5
      ball.push(times3(r, 0.17 * thick * size), P(0, 0.17 * thick * size, 0), times3(f, 0.17 * thick * size), sh, c(coat), M.cloth)
      ball.push(times3(r, 0.115 * thick * size), P(0, 0.115 * thick * size, 0), times3(f, 0.115 * thick * size), elbow, bare ? c(skin, 0.8) : c(coat, 0.95), bare ? M.skin : M.cloth)
      limb.limb(elbow, sh, 0.16 * thick * size, 0.165 * thick * size, r, c(coat), M.cloth)
      limb.limb(hand, elbow, 0.115 * thick * size, 0.115 * thick * size, r, bare ? c(skin, 0.8) : c(coat, 0.9), bare ? M.skin : M.cloth)
      const dir = add(hand, elbow, -1)
      const dl = Math.hypot(dir.x, dir.y, dir.z) || 1
      const d = P(dir.x / dl, dir.y / dl, dir.z / dl)
      ball.limb(hand, add(hand, d, 0.1 * size), 0.085 * thick * size, 0.05 * size, r, c(skin, 0.6), M.skin)
      for (const k of [-1, 0, 1]) {
        const a = add(add(hand, d, 0.08 * size), r, 0.026 * k * size)
        const b = add(add(add(a, d, 0.085 * size), r, 0.014 * k * size), up, -0.03 * size)
        limb.limb(b, a, 0.022 * size, 0.022 * size, r, c(skin, 0.45), M.skin)
      }
    }

    // The head hangs off to one side; the jaw does not shut.
    const tilt = (g.look - 0.5) * 0.5
    const hr = P(r.x * Math.cos(tilt), Math.sin(tilt), r.z * Math.cos(tilt))
    const hu = P(up.x - r.x * Math.sin(tilt), up.y, up.z - r.z * Math.sin(tilt))
    const R = p.headR
    const h = (side: number, high: number, fore: number): Point3 => add(add(add(p.head, hr, side * R), hu, high * R), front, fore * R)
    const lump = (o: Point3, x: number, y: number, z: number, rgb: RGB, stuff: number): void =>
      ball.push(P(hr.x * x * R, hr.y * x * R, hr.z * x * R), P(hu.x * y * R, hu.y * y * R, hu.z * y * R), P(front.x * z * R, front.y * z * R, front.z * z * R), o, rgb, stuff)
    limb.limb(at(p.neck, 0, -0.09, 0), h(0, -0.3, -0.2), 0.12 * size, 0.12 * size, r, c(skin, 0.7), M.skin)
    lump(h(0, 0.18, -0.06), 1.72, 1.6, 1.86, c(skin), M.skin)
    lump(h(0, -0.36, 0.28), 1.2, 1, 1.15, c(skin, 0.92), M.skin)
    const gape = 0.16 + 0.2 * pick(19) + (g.act === 'swing' ? 0.25 : 0)
    lump(h(0.1 * tilt, -0.72 - gape, 0.36), 0.98, 0.5, 1.02, c(skin, 0.75), M.skin)
    lump(h(0.12 * tilt, -0.56 - gape * 0.5, 0.62), 0.6, 0.24 + gape, 0.6, [0.012, 0.004, 0.004], M.hair)
    for (const k of [-1.5, -0.5, 0.5, 1.5]) box.push(times3(hr, 0.1 * R), times3(hu, 0.13 * R), times3(front, 0.06 * R), h(0.15 * k, -0.43 - 0.03 * Math.abs(k), 0.9 - 0.03 * k * k), c([0.3, 0.27, 0.19]), M.skin)
    lump(h(0, -0.13, 0.95), 0.2, 0.26, 0.14, [0.02, 0.012, 0.01], M.hair)
    lump(h(0, 0.16, 0.76), 1.34, 0.26, 0.42, c(skin, 0.7), M.skin)
    for (const side of [-1, 1]) {
      lump(h(0.37 * side, 0.02 - 0.03 * side * (g.look - 0.5), 0.8), 0.46, 0.34, 0.26, [0.01, 0.008, 0.01], M.hair)
      lump(h(0.52 * side, -0.33, 0.6), 0.36, 0.42, 0.3, c(skin, 0.42), M.skin)
      if (dead) continue
      const e = brute ? 1.35 : 1
      lump(h(0.35 * side, 0, 0.91), 0.12 * e, 0.1 * e, 0.09, brute ? [3.6, 0.5, 0.16] : [3.4, 1.35, 0.28], M.ember)
    }
    if (brute || pick(23) < 0.35) {
      // The depot's cap, or a conductor's.
      const cap: RGB = brute ? [0.05, 0.055, 0.08] : c(coat, 0.7)
      lump(h(0, 0.78, -0.05), 1.95, 0.75, 2.05, cap, M.cloth)
      box.limb(h(-0.6, 0.62, 0.95), h(0.6, 0.62, 0.95), 0.06 * R * 2, 0.75 * R, hu, [0.03, 0.03, 0.035], M.gun)
    } else if (pick(29) < 0.75) {
      lump(h(0.1, 0.5, -0.3), 1.72, 1.35, 1.6, [0.05 + 0.08 * pick(31), 0.045, 0.035], M.hair)
      for (const k of [-1, 1]) limb.limb(h(0.75 * k, -0.35, -0.2), h(0.6 * k, 0.6, -0.1), 0.05 * size, 0.09 * size, r, [0.05, 0.045, 0.035], M.hair)
    }
    if (brute && !dead) {
      const a = at(p.hips, 0.24, 0.12, -0.24)
      const b = at(p.hips, -0.3, 0.86, -0.24)
      box.limb(a, add(a, add(b, a, -1), 0.42), 0.07, 0.09, r, [0.2, 0.1, 0.045], M.wood)
      box.limb(add(a, add(b, a, -1), 0.4), b, 0.045, 0.06, r, [0.3, 0.32, 0.36], M.gun)
    }
  }

  /** The shotgun as it lies on the floor, turning in a light of its own. */
  function loot(p: { x: number; z: number }, now: number): void {
    const y = 0.42 + 0.05 * Math.sin(now * 2.4)
    const a = now * 1.1
    const d = P(Math.cos(a), 0, Math.sin(a))
    const o = P(p.x, y, p.z)
    const r = P(-d.z, 0, d.x)
    box.limb(add(o, d, -0.45), add(o, d, -0.12), 0.05, 0.1, r, [0.4, 0.2, 0.08], M.wood)
    box.limb(add(o, d, -0.14), add(o, d, 0.5), 0.05, 0.06, r, [0.4, 0.42, 0.46], M.gun)
    box.limb(add(o, d, 0.12), add(o, d, 0.32), 0.07, 0.08, r, [0.4, 0.2, 0.08], M.wood)
  }

  // ---- The gun in hand ----

  function held(f: Frame, basis: { r: Point3; u: Point3; f: Point3 }): Point3 {
    const pl = f.s.player
    if (shownGun !== pl.gun && f.now - swapAt > 0.12) shownGun = pl.gun
    const shotgun = shownGun === 'shotgun'
    const age = f.now - pl.firedAt
    const kick = age < 0 ? 0 : shotgun ? Math.exp(-age * 9) : Math.exp(-age * 17)
    const swap = Math.max(0, 1 - Math.abs(f.now - swapAt - 0.12) / 0.16)
    const reload = f.hud.gun.reload
    const dip = Math.max(swap, f.s.phase === 'down' ? 1.6 : 0, reload === null ? 0 : Math.sin(Math.PI * clamp01(reload)) ** 0.5 * 0.55)
    const speed = Math.min(1, Math.hypot(pl.vx, pl.vz) / 4)
    const bobX = Math.sin(pl.stride * 1.85) * 0.007 * speed
    const bobY = -Math.abs(Math.cos(pl.stride * 1.85)) * 0.008 * speed
    const breath = Math.sin(f.now * 1.7) * 0.0018
    // Held where the picture has room: well right of the middle, nearer it when the window is narrow.
    const half = Math.tan(GUN_FOV / 2) * (f.w / f.h) * 0.45
    const o = P(Math.min(0.165, half * 0.6) + bobX, -0.128 + bobY + breath - dip * 0.17 + kick * 0.012, -0.34 + kick * (shotgun ? 0.075 : 0.04))
    const pitch = kick * (shotgun ? 0.2 : 0.24) - dip * 0.5 + 0.035
    const yaw = Math.atan2(o.x, 5) + (reload === null ? 0 : 0.35 * dip)
    const bank = reload === null ? 0 : -0.5 * dip
    // The gun's own frame: x right, y up, z back toward the eye.
    const [cp, sp, cy, sy, cr, sr] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw), Math.cos(bank), Math.sin(bank)]
    const view = (x: number, y: number, z: number): Point3 => {
      const x1 = x * cr - y * sr
      const y1 = x * sr + y * cr
      const y2 = y1 * cp - z * sp
      const z2 = y1 * sp + z * cp
      return P(o.x + x1 * cy + z2 * sy, o.y + y2, o.z - x1 * sy + z2 * cy)
    }
    const world = (v: Point3): Point3 => add(add(add(P(f.eye.x, f.eye.y, f.eye.z), basis.r, v.x), basis.u, v.y), basis.f, -v.z)
    const g = (x: number, y: number, z: number): Point3 => world(view(x, y, z))
    const dir = (x: number, y: number, z: number): Point3 => add(g(x, y, z), g(0, 0, 0), -1)
    const block = (x: number, y: number, z: number, w: number, h: number, d: number, rgb: RGB, stuff: number): void =>
      box.push(dir(w, 0, 0), dir(0, h, 0), dir(0, 0, d), g(x, y, z), rgb, stuff)
    const tube = (a: Point3, b: Point3, w: number, rgb: RGB, stuff: number): void => limb.limb(a, b, w, w, dir(1, 0, 0), rgb, stuff)
    const STEEL: RGB = [0.035, 0.038, 0.045]
    const BRIGHT: RGB = [0.075, 0.082, 0.095]
    const GRIP: RGB = [0.05, 0.045, 0.042]
    const GLOVE: RGB = [0.13, 0.095, 0.06]
    const SLEEVE: RGB = [0.1, 0.12, 0.14]

    if (!shotgun) {
      const slide = age < 0.09 && age >= 0 ? 0.03 * (1 - age / 0.09) : f.hud.gun.ammo === 0 ? 0.026 : 0
      block(0, 0.012, -0.075 + slide, 0.026, 0.03, 0.18, BRIGHT, M.gun)
      block(0, 0.03, -0.075 + slide, 0.012, 0.006, 0.17, STEEL, M.gun)
      block(0, -0.01, -0.07, 0.023, 0.018, 0.165, STEEL, M.gun)
      for (let i = 0; i < 6; i++) block(0, 0.012, -0.01 + slide + i * 0.0065 - 0.012, 0.0275, 0.024, 0.0025, STEEL, M.gun)
      block(0.009, 0.037, 0.005 + slide, 0.005, 0.009, 0.007, STEEL, M.gun)
      block(-0.009, 0.037, 0.005 + slide, 0.005, 0.009, 0.007, STEEL, M.gun)
      block(0, 0.037, -0.158 + slide, 0.004, 0.009, 0.006, [1.4, 0.55, 0.1], M.ember)
      block(0, 0.012, -0.168, 0.014, 0.014, 0.01, [0.01, 0.01, 0.01], M.gun)
      box.limb(g(0, -0.105, 0.025), g(0, -0.01, -0.004), 0.027, 0.046, dir(1, 0, 0), GRIP, M.glove)
      block(0, -0.03, -0.048, 0.006, 0.004, 0.045, STEEL, M.gun)
      block(0, -0.022, -0.07, 0.006, 0.018, 0.004, STEEL, M.gun)
      // A right hand in a work glove, and the left under it.
      ball.push(dir(0.052, 0, 0), dir(0, 0.085, 0.02), dir(0, 0, 0.07), g(0.009, -0.052, 0.022), GLOVE, M.glove)
      for (let i = 0; i < 4; i++) tube(g(-0.018, -0.034 - i * 0.019, -0.012 + i * 0.004), g(0.022, -0.036 - i * 0.019, -0.014 + i * 0.004), 0.022, GLOVE, M.glove)
      tube(g(-0.016, -0.008, -0.045), g(-0.02, -0.02, 0.02), 0.021, GLOVE, M.glove)
      tube(g(0.075, -0.24, 0.2), g(0.012, -0.075, 0.045), 0.082, SLEEVE, M.cloth)
      block(0.02, -0.092, 0.062, 0.066, 0.03, 0.05, [0.06, 0.07, 0.085], M.cloth)
      ball.push(dir(0.05, 0, 0), dir(0, 0.06, 0.02), dir(0, 0, 0.062), g(-0.022, -0.078, 0.008), GLOVE, M.glove)
      tube(g(-0.13, -0.27, 0.12), g(-0.032, -0.095, 0.022), 0.074, SLEEVE, M.cloth)
    } else {
      const since = age - 0.25
      const pump = since > 0 && since < 0.36 ? Math.sin((Math.PI * since) / 0.36) * 0.075 : reload !== null && reload > 0.8 ? Math.sin(Math.PI * (reload - 0.8) * 5) * 0.075 : 0
      const wood: RGB = [0.24, 0.11, 0.045]
      block(0, 0, -0.03, 0.036, 0.05, 0.17, BRIGHT, M.gun)
      tube(g(0, 0.014, -0.52), g(0, 0.014, -0.1), 0.03, STEEL, M.gun)
      tube(g(0, -0.014, -0.46), g(0, -0.014, -0.1), 0.026, STEEL, M.gun)
      block(0, 0.033, -0.505, 0.005, 0.01, 0.006, [1.4, 0.55, 0.1], M.ember)
      block(0.02, 0.006, -0.035, 0.004, 0.02, 0.055, [0.04, 0.04, 0.045], M.gun)
      box.limb(g(0, -0.014, -0.35 + pump), g(0, -0.014, -0.2 + pump), 0.047, 0.047, dir(1, 0, 0), wood, M.wood)
      for (let i = 0; i < 5; i++) block(0, -0.014, -0.335 + i * 0.028 + pump, 0.05, 0.05, 0.006, [0.12, 0.05, 0.02], M.wood)
      box.limb(g(0, -0.075, 0.2), g(0, -0.008, 0.04), 0.036, 0.062, dir(1, 0, 0), wood, M.wood)
      for (let i = 0; i < 4; i++) block(0.024, 0.006 - 0.0, -0.075 + i * 0.022 + 0.012, 0.014, 0.036, 0.016, [0.42, 0.05, 0.035], M.cloth)
      ball.push(dir(0.058, 0, 0), dir(0, 0.07, 0.02), dir(0, 0, 0.075), g(0.006, -0.036, 0.075), GLOVE, M.glove)
      for (let i = 0; i < 3; i++) tube(g(-0.022, -0.034 - i * 0.017, 0.05 + i * 0.014), g(0.024, -0.03 - i * 0.017, 0.048 + i * 0.014), 0.022, GLOVE, M.glove)
      tube(g(0.08, -0.22, 0.26), g(0.014, -0.05, 0.1), 0.084, SLEEVE, M.cloth)
      ball.push(dir(0.066, 0, 0), dir(0, 0.045, 0), dir(0, 0, 0.09), g(-0.006, -0.043, -0.275 + pump), GLOVE, M.glove)
      for (let i = 0; i < 4; i++) tube(g(-0.03, -0.04, -0.31 + i * 0.023 + pump), g(-0.026, 0.002, -0.308 + i * 0.023 + pump), 0.021, GLOVE, M.glove)
      tube(g(-0.25, -0.3, -0.02), g(-0.03, -0.06, -0.25 + pump), 0.08, SLEEVE, M.cloth)
      block(-0.055, -0.082, -0.215 + pump, 0.07, 0.05, 0.05, [0.06, 0.07, 0.085], M.cloth)
    }
    return g(0, shotgun ? 0.014 : 0.012, shotgun ? -0.55 : -0.2)
  }
  const GUN_FOV = 0.92

  // ---- One frame ----

  const flat = (n: Point3): { u: Point3; v: Point3 } =>
    Math.abs(n.y) > 0.5 ? { u: P(1, 0, 0), v: P(0, 0, 1) } : Math.abs(n.x) > 0.5 ? { u: P(0, 0, 1), v: P(0, 1, 0) } : { u: P(1, 0, 0), v: P(0, 1, 0) }

  function drawAir(f: Frame, vp: Float32Array, right: Point3, upward: Point3): void {
    air.use()
    gl!.uniformMatrix4fv(air.at('uViewProj'), false, vp)
    gl!.uniform3f(air.at('uEye'), f.eye.x, f.eye.y, f.eye.z)
    gl!.uniform1f(air.at('uTime'), f.now)
    gl!.enable(gl!.BLEND)
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA)
    gl!.depthMask(false)
    soft.clear()
    for (const m of marks) {
      const { u, v } = flat(m.n)
      soft.push(times3(u, m.size), times3(v, m.size), m.n, m.p, m.blood ? [0.03, 0.002, 0.002] : [0.004, 0.004, 0.004], m.blood ? 1.25 : 1.6)
    }
    for (const l of f.s.loot) soft.push(times3(right, 1.3), P(0, 1.3, 0), P(0, 0, 1), P(l.x, 0.45, l.z), [0.5, 0.3, 0.06], 0)
    LAMPS.forEach((l, i) => soft.push(times3(right, 1.5), times3(upward, 0.8), P(0, 0, 1), P(l.at.x, 3.55, l.at.z), [l.rgb[0] * 0.3 * glow[i * 4 + 3]! / l.reach * 9, l.rgb[1] * 0.3 * glow[i * 4 + 3]! / l.reach * 9, l.rgb[2] * 0.3 * glow[i * 4 + 3]! / l.reach * 9], 0))
    for (const m of motes) {
      const k = m.life / m.max
      soft.push(times3(right, m.size * 2), times3(upward, m.size * 2), P(0, 0, 1), m.p, [m.rgb[0] * k, m.rgb[1] * k, m.rgb[2] * k], m.hides * k)
    }
    for (const t of tracers) {
      const k = 1 - (f.now - t.at) / 0.05
      const d = add(t.b, t.a, -1)
      const len = Math.hypot(d.x, d.y, d.z)
      if (len < 1.5) continue
      const a = add(t.a, d, 1.2 / len)
      a.y -= 0.06
      const across = P(d.y * upward.z - d.z * upward.y, d.z * upward.x - d.x * upward.z, d.x * upward.y - d.y * upward.x)
      const al = Math.hypot(across.x, across.y, across.z) || 1
      const y = add(t.b, a, -1)
      soft.push(times3(across, 0.02 / al), y, P(0, 0, 1), add(a, y, 0.5), [1.6 * k, 0.9 * k, 0.35 * k], 0)
    }
    gl!.uniform1i(air.at('uKind'), 0)
    soft.draw()
    cone.clear()
    LAMPS.forEach((l, i) => {
      const p = glow[i * 4 + 3]! * 0.085 * (9 / l.reach)
      cone.push(times3(right, 3.6), P(0, 3.55, 0), P(0, 0, 1), P(l.at.x, 1.8, l.at.z), [l.rgb[0] * p, l.rgb[1] * p, l.rgb[2] * p], 0)
    })
    gl!.uniform1i(air.at('uKind'), 1)
    cone.draw()
    gl!.uniform1i(air.at('uKind'), 2)
    shaft.draw()
  }

  // The moon's shafts never move: a few cards along each, laid once.
  for (const o of OPENINGS) {
    const top = P(o.x - 0.5 * o.dx, 1.75, o.z - 0.5 * o.dz)
    const end = P(o.x + 4.4 * o.dx, 0, o.z + 4.4 * o.dz)
    const y = add(top, end, -1)
    for (const k of [-1, 0, 1]) {
      const off = P(o.dz * k * 0.24, 0, o.dx * k * 0.24)
      const c = add(add(end, y, 0.5), off)
      shaft.push(P(0, 1.5, 0), y, P(1, 0, 0), c, [0.05, 0.085, 0.15], 0)
    }
    shaft.push(P(Math.abs(o.dz) * 1.0, 0, Math.abs(o.dx) * 1.0), y, P(0, 1, 0), add(end, y, 0.5), [0.045, 0.075, 0.13], 0)
  }

  return {
    draw(f) {
      if (gl.isContextLost()) return
      if (f.now < lastNow - 0.5) (motes = []), (marks = []), (tracers = []), (swapAt = -9)
      lastNow = f.now
      hear(f)
      const { s, eye, now } = f
      const down = s.phase === 'down' ? clamp01((now - s.phaseAt) / 0.5) : 0
      const cam = { ...eye, roll: eye.roll + 0.16 * down, y: eye.y - 0.55 * down }
      const f3 = P(Math.sin(eye.yaw) * Math.cos(eye.pitch), Math.sin(eye.pitch), -Math.cos(eye.yaw) * Math.cos(eye.pitch))
      const r3 = P(Math.cos(eye.yaw), 0, Math.sin(eye.yaw))
      const u3 = P(-Math.sin(eye.yaw) * Math.sin(eye.pitch), Math.cos(eye.pitch), Math.cos(eye.yaw) * Math.sin(eye.pitch))
      const view = viewOf(cam)
      const vp = multiply(perspective(eye.fovY, f.w / f.h, 0.05, 60), view)
      LIGHTS.forEach((l, i) => {
        const buzz = l.fails ? (Math.sin(now * 13) * Math.sin(now * 3.1) > -0.15 ? 1 : 0.12) * (0.9 + 0.1 * Math.sin(now * 47)) : 1
        const moon = i >= LAMPS.length
        glow.set([l.rgb[0] * buzz, l.rgb[1] * buzz, l.rgb[2] * buzz, moon ? l.reach : l.reach], i * 4)
      })
      feet.fill(0)
      let n = 0
      for (const g of [...s.ghouls, ...s.corpses]) {
        if (n >= 20) break
        const flatOut = g.diedAt === null ? 0 : clamp01((now - g.diedAt) / 0.7)
        feet.set([mix(g.px, g.x, f.alpha), mix(g.pz, g.z, f.alpha), 0.12 + 0.3 * flatOut, 0.85], n++ * 4)
      }
      const flash = Math.max(0, 1 - (now - s.player.firedAt) / 0.055)
      const lit = (prog: Program, viewProj: Mat4): void => {
        prog.use()
        gl.uniform1i(prog.at('uReach'), 0)
        gl.uniform3fv(prog.at('uLight'), lightAt)
        gl.uniform4fv(prog.at('uGlow'), glow)
        gl.uniform4fv(prog.at('uFeet'), feet)
        gl.uniform3f(prog.at('uEye'), cam.x, cam.y, cam.z)
        gl.uniform1f(prog.at('uDown'), down)
        gl.uniform1f(prog.at('uTime'), now)
        gl.uniform2f(prog.at('uSize'), scene.width, scene.height)
        gl.uniform1f(prog.at('uFlash'), flash)
        gl.uniform3f(prog.at('uFlashAt'), eye.x + f3.x * 0.7 + r3.x * 0.12, eye.y + f3.y * 0.7 - 0.05, eye.z + f3.z * 0.7 + r3.z * 0.12)
        gl.uniformMatrix4fv(prog.at('uViewProj'), false, viewProj)
      }
      const empty = (): void => {
        for (const b of [box, ball, limb]) b.clear()
      }

      gl.viewport(0, 0, scene.width, scene.height)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      gl.clearColor(0.02, 0.03, 0.05, 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, reach)

      // What covers most goes first, so what it hides is never shaded. The gun, in a sliver of the depth range of its
      // own, so no wall cuts it.
      gl.depthRange(0, 0.06)
      empty()
      const muzzle = held(f, { r: r3, u: u3, f: f3 })
      const gunVp = multiply(perspective(GUN_FOV, f.w / f.h, 0.02, 10), viewOf(eye))
      lit(main, gunVp)
      gl.uniform1f(main.at('uInstanced'), 1)
      for (const b of [box, ball, limb]) b.draw()

      gl.depthRange(0.06, 1)
      empty()
      for (const g of s.ghouls) ghoul(g, now, f.alpha)
      for (const g of s.corpses) ghoul(g, now, 1)
      for (const l of s.loot) loot(l, now)
      gl.uniformMatrix4fv(main.at('uViewProj'), false, vp)
      for (const b of [box, ball, limb]) b.draw()
      gl.uniform1f(main.at('uInstanced'), 0)
      roomMesh.draw()
      // The room upside down lies under the floor, so it lands only where the floor will show; then the wet floor over it.
      lit(mirror, vp)
      gl.uniform1f(mirror.at('uInstanced'), 0)
      roomMesh.draw()
      gl.uniform1f(mirror.at('uInstanced'), 1)
      for (const b of [box, ball, limb]) b.redraw()
      main.use()
      gl.uniform1f(main.at('uInstanced'), 0)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.SRC_ALPHA)
      floorMesh.draw()
      drawAir(f, vp, r3, u3)

      gl.depthRange(0, 0.06)
      if (flash > 0 || now - s.player.firedAt < 0.4) {
        air.use()
        gl.uniformMatrix4fv(air.at('uViewProj'), false, gunVp)
        gl.uniform1i(air.at('uKind'), 0)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.depthMask(false)
        soft.clear()
        const big = shownGun === 'shotgun' ? 0.13 : 0.085
        if (flash > 0) {
          const spin = s.totals.shots * 2.4
          const [c, k] = [Math.cos(spin), Math.sin(spin)]
          soft.push(times3(add(times3(r3, c), u3, k), big), times3(add(times3(u3, c), r3, -k), big * 0.42), f3, muzzle, [1.7 * flash, 1.1 * flash, 0.45 * flash], 0)
          soft.push(times3(add(times3(r3, c), u3, k), big * 0.42), times3(add(times3(u3, c), r3, -k), big), f3, muzzle, [1.7 * flash, 1.1 * flash, 0.45 * flash], 0)
        }
        const age = now - s.player.firedAt
        const smoke = clamp01(1 - age / 0.4) * 0.16
        const w = 0.06 + age * 0.3
        soft.push(times3(r3, w), times3(u3, w), f3, add(muzzle, u3, age * 0.12), [0.1 * smoke, 0.1 * smoke, 0.11 * smoke], smoke)
        soft.draw()
      }
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.depthRange(0, 1)
      drawHud(ctx, f)
    },
    dispose() {
      roomMesh.dispose()
      floorMesh.dispose()
      for (const b of [box, ball, limb, soft, cone, shaft]) b.dispose()
      gl.deleteTexture(reach)
      gl.deleteProgram(main.id)
      gl.deleteProgram(mirror.id)
      gl.deleteProgram(air.id)
    },
  }
}

// ---- The departure board ----

type Ctx = CanvasRenderingContext2D
const FONT = '"Archivo Variable", "Archivo", system-ui, sans-serif'
const AMBER = '#ffb347'
const PALE = '#f3ead9'
const DIM = '#a89a86'
const RED = '#ff4a32'

/** Sets the type: `wide` from 75 (condensed) to 125 (expanded). */
function type(ctx: Ctx, size: number, weight = 700, wide: 'condensed' | 'normal' | 'expanded' = 'normal'): void {
  ctx.font = `${weight} ${Math.max(10.5, size)}px ${FONT}`
  ctx.fontStretch = wide
}

/** Words with a dark edge, so they read on a lamp and on a shadow. */
function words(ctx: Ctx, text: string, x: number, y: number, colour: string, align: CanvasTextAlign = 'left'): void {
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(4,6,9,.78)'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = colour
  ctx.fillText(text, x, y)
}

/** A row of flaps, one letter each, split across the middle: how the depot showed its times. Returns its width. */
function flaps(ctx: Ctx, text: string, x: number, y: number, w: number, h: number, colour: string): number {
  const gap = Math.max(1, h * 0.06)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let at = x
  for (const ch of text) {
    ctx.fillStyle = '#0d0f12'
    ctx.beginPath()
    ctx.roundRect(at, y, w, h, h * 0.1)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.055)'
    ctx.fillRect(at, y, w, h / 2)
    // The split goes behind the figure: across it, a 6 read as an 8.
    ctx.fillStyle = '#000000'
    ctx.fillRect(at, y + h / 2 - 0.5, w, Math.max(1, h * 0.035))
    ctx.fillStyle = colour
    ctx.fillText(ch, at + w / 2, y + h * 0.54)
    at += w + gap
  }
  return at - x - gap
}

const meets = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
/** Where to centre something this big near (cx, y) so the facecam does not hide it. */
function clearOf(cover: Box | null, W: number, cx: number, y: number, w: number, h: number): number {
  if (!cover || !meets({ x: cx - w / 2, y, w, h }, cover)) return cx
  const left = cover.x - 8
  return left >= w ? Math.min(cx, left - w / 2) : Math.min(W - w / 2, Math.max(cx, cover.x + cover.w + 8 + w / 2))
}

function board(ctx: Ctx, box: Box, u: number): void {
  ctx.fillStyle = 'rgba(7,9,12,.66)'
  ctx.beginPath()
  ctx.roundRect(box.x, box.y, box.w, box.h, 5 * u)
  ctx.fill()
}

function drawHud(ctx: Ctx, f: Frame): void {
  const { w: W, h: H, hud } = f
  ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0)
  ctx.clearRect(0, 0, W, H)
  const u = hudUnit(W, H)
  const at = hudBoxes(W, H, hud.cover)
  const cx = W / 2
  const cy = H / 2
  if (hud.hurt) drawHurt(ctx, hud.hurt, W, H, u)

  // The round, the score, the kills.
  const b = at.round
  const pad = 9 * u
  board(ctx, { x: b.x + pad * 0.7, y: b.y + pad * 0.7, w: b.w - pad, h: b.h - pad }, u)
  type(ctx, 34 * u, 800, 'condensed')
  const rw = flaps(ctx, String(hud.round).padStart(2, '0'), b.x + pad * 1.5, b.y + pad * 1.5, 25 * u, 42 * u, AMBER)
  // Type stops shrinking at 10.5 px, so in the smallest window the words close up instead.
  const tight = u < 0.8
  type(ctx, 10.5 * u, 700, tight ? 'condensed' : 'expanded')
  words(ctx, 'ROUND', b.x + pad * 1.5, b.y + pad * 1.5 + 54 * u, DIM)
  const x = b.x + pad * 1.5 + rw + 11 * u
  type(ctx, 21 * u, 800)
  words(ctx, hud.score.toLocaleString('en-US'), x, b.y + pad * 1.5 + 11 * u, PALE)
  type(ctx, 12 * u, 600)
  words(ctx, `${hud.kills} ${hud.kills === 1 ? 'kill' : 'kills'}`, x, b.y + pad * 1.5 + 33 * u, DIM)
  if (hud.next === null) words(ctx, `${hud.left} left`, x, b.y + pad * 1.5 + 52 * u, AMBER)

  // Under them, small: the lives left in this round as lamps, and the matches won in a row.
  const ly = b.y + 95 * u
  for (let i = 0; i < hud.downs.of; i++) {
    ctx.fillStyle = i >= hud.downs.left ? 'rgba(255,255,255,.14)' : hud.downs.left === 1 ? RED : AMBER
    ctx.beginPath()
    ctx.arc(b.x + pad * 1.5 + (4 + i * 11) * u, ly, 3.4 * u, 0, 2 * Math.PI)
    ctx.fill()
  }
  type(ctx, 12 * u, 700)
  words(ctx, `Streak ${hud.streak}`, x, ly, hud.streak > 0 ? AMBER : DIM)

  // Health: a tube of light that empties.
  const hb = at.health
  const share = healthShare(hud)
  const low = share < 0.35
  board(ctx, { x: hb.x + pad * 0.7, y: hb.y + pad * 0.4, w: hb.w - pad, h: hb.h - pad }, u)
  type(ctx, 24 * u, 800, 'condensed')
  words(ctx, String(hud.hp), hb.x + pad * 1.5, hb.y + hb.h / 2, low ? RED : PALE)
  const bar = { x: hb.x + pad * 1.5 + 46 * u, y: hb.y + hb.h / 2 - 4 * u, w: hb.w - pad * 3 - 46 * u, h: 8 * u }
  ctx.fillStyle = 'rgba(255,255,255,.12)'
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h)
  ctx.fillStyle = low ? RED : AMBER
  ctx.fillRect(bar.x, bar.y, bar.w * share, bar.h)
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  ctx.fillRect(bar.x, bar.y, bar.w * share, Math.max(1, 2 * u))

  // The gun: rounds as flaps, spare shells beside them, a line that fills as it reloads.
  const g = at.gun
  board(ctx, { x: g.x + pad * 0.3, y: g.y + pad * 0.4, w: g.w - pad, h: g.h - pad }, u)
  const right = g.x + g.w - pad * 1.5
  type(ctx, 27 * u, 800, 'condensed')
  const n = String(hud.gun.ammo).padStart(2, '0')
  const flapW = 19 * u
  flaps(ctx, n, right - flapW * 2 - 2 * u - 34 * u, g.y + pad * 1.1, flapW, 32 * u, hud.gun.ammo <= Math.ceil(hud.gun.mag * 0.3) ? RED : AMBER)
  type(ctx, 13 * u, 700)
  words(ctx, `/ ${hud.gun.mag}`, right, g.y + pad * 1.1 + 22 * u, DIM, 'right')
  type(ctx, 11.5 * u, 700, tight ? 'condensed' : 'normal')
  words(ctx, hud.gun.name.toUpperCase(), g.x + pad * 1.2, g.y + pad * 1.1 + 9 * u, PALE)
  if (hud.gun.spare !== null) words(ctx, `+${hud.gun.spare} ${hud.gun.spare === 1 ? 'shell' : 'shells'}`, g.x + pad * 1.2, g.y + pad * 1.1 + 26 * u, DIM)
  const line = { x: g.x + pad * 1.2, y: g.y + g.h - pad * 1.55, w: g.w - pad * 2.7 }
  ctx.fillStyle = 'rgba(255,255,255,.14)'
  ctx.fillRect(line.x, line.y, line.w, 3 * u)
  ctx.fillStyle = hud.gun.reload === null ? DIM : PALE
  ctx.fillRect(line.x, line.y, line.w * (hud.gun.reload ?? hud.gun.ammo / hud.gun.mag), 3 * u)

  if (hud.down === null && !hud.ask) drawCrosshair(ctx, hud, cx, cy, u)
  const pops = hud.pops.flatMap((p) => {
    const q = toPicture(f.eye, P(p.at.x, p.at.y + 0.25 + p.age * 0.45, p.at.z), W, H)
    if (!q) return []
    const size = (p.big ? 15 : 13) * u
    type(ctx, size, 800)
    const w = ctx.measureText(p.text).width + 6 * u
    return [{ p, size, box: { x: q.x - w / 2, y: Math.min(q.y, cy - 26 * u) - size * 0.65, w, h: size * 1.3 } }]
  })
  apart(pops.map((q) => q.box)).forEach((b, i) => {
    const { p, size } = pops[i]!
    ctx.globalAlpha = clamp01((0.9 - p.age) * 3)
    type(ctx, size, 800)
    words(ctx, p.text, b.x + b.w / 2, b.y + b.h / 2, p.big ? AMBER : PALE, 'center')
    ctx.globalAlpha = 1
  })
  if (hud.banner) {
    const y = H * 0.21
    ctx.globalAlpha = clamp01((1.6 - hud.banner.age) * 3)
    const tone = hud.banner.tone === 'bad' ? RED : hud.banner.tone === 'good' ? AMBER : PALE
    type(ctx, 30 * u, 800, 'expanded')
    const w = ctx.measureText(hud.banner.text).width
    const bx = clearOf(hud.cover, W, cx, y - 20 * u, Math.max(w, 180 * u), 58 * u)
    words(ctx, hud.banner.text, bx, y, tone, 'center')
    type(ctx, 14 * u, 600)
    if (hud.banner.sub) words(ctx, hud.banner.sub, bx, y + 25 * u, PALE, 'center')
    ctx.globalAlpha = 1
  }
  if (hud.card) drawCard(ctx, hud, W, H, u)
  else if (hud.next !== null) {
    type(ctx, 17 * u, 800)
    words(ctx, hud.next, cx, cy + 58 * u, AMBER, 'center')
  }
  if (hud.down !== null) {
    type(ctx, 38 * u, 800, 'expanded')
    words(ctx, 'YOU ARE DOWN', cx, cy - 16 * u, RED, 'center')
    type(ctx, 17 * u, 600)
    words(ctx, `Up again in ${Math.ceil(hud.down)}`, cx, cy + 20 * u, PALE, 'center')
  }
  if (hud.ask) {
    type(ctx, 21 * u, 800)
    const w = ctx.measureText(hud.ask).width + 36 * u
    ctx.fillStyle = 'rgba(7,9,12,.82)'
    ctx.beginPath()
    ctx.roundRect(cx - w / 2, cy - 21 * u, w, 42 * u, 6 * u)
    ctx.fill()
    words(ctx, hud.ask, cx, cy, AMBER, 'center')
  }
  drawKeys(ctx, hud, H, u, at.health)
  if (hud.note) {
    type(ctx, 11 * u, 600)
    const from = at.health.x + at.health.w
    const room = at.gun.x - from
    const w = ctx.measureText(hud.note).width
    // Between the two bottom corners where they leave room, else just over them.
    words(ctx, hud.note, w < room - 12 ? from + room / 2 : cx, w < room - 12 ? H - 13 * u : at.gun.y - 9 * u, DIM, 'center')
  }
}

function drawCrosshair(ctx: Ctx, hud: Hud, cx: number, cy: number, u: number): void {
  const arms = (gap: number, len: number, wide: number, colour: string, turn: number): void => {
    for (const [w, c] of [[wide + 2, 'rgba(0,0,0,.6)'], [wide, colour]] as const) {
      ctx.strokeStyle = c
      ctx.lineWidth = w
      ctx.beginPath()
      for (let k = 0; k < 4; k++) {
        const a = turn + (k * Math.PI) / 2
        ctx.moveTo(cx + Math.cos(a) * gap, cy + Math.sin(a) * gap)
        ctx.lineTo(cx + Math.cos(a) * (gap + len), cy + Math.sin(a) * (gap + len))
      }
      ctx.stroke()
    }
  }
  ctx.lineCap = 'butt'
  arms(5, 7, 1.5, '#ffffff', 0)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(cx - 0.75, cy - 0.75, 1.5, 1.5)
  if (hud.mark) {
    // A body: a small white cross. A head: a bigger amber one. A kill: red, and it opens as it goes.
    const { kind, age } = hud.mark
    ctx.globalAlpha = clamp01((0.22 - age) * 9)
    if (kind === 'body') arms(7, 5, 2, '#ffffff', Math.PI / 4)
    else if (kind === 'head') arms(7, 9, 2.5, AMBER, Math.PI / 4)
    else arms(8 + age * 30, 11, 3.5, RED, Math.PI / 4)
    ctx.globalAlpha = 1
  }
  if (hud.behind !== null) {
    const a = hud.behind - Math.PI / 2
    const R = 46 * u
    ctx.save()
    ctx.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R)
    ctx.rotate(a)
    ctx.beginPath()
    ctx.moveTo(9 * u, 0)
    ctx.lineTo(-5 * u, -8 * u)
    ctx.lineTo(-1 * u, 0)
    ctx.lineTo(-5 * u, 8 * u)
    ctx.closePath()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(0,0,0,.7)'
    ctx.stroke()
    ctx.fillStyle = RED
    ctx.fill()
    ctx.restore()
  }
}

function drawHurt(ctx: Ctx, hurt: NonNullable<Hud['hurt']>, W: number, H: number, u: number): void {
  const k = clamp01(1 - hurt.age / 0.7)
  if (k <= 0) return
  const head = hurt.part === 'head'
  const a = hurt.from - Math.PI / 2
  const R = Math.hypot(W, H) / 2
  const [x, y] = [W / 2 + Math.cos(a) * R * 1.05, H / 2 + Math.sin(a) * R * 1.05]
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * (head ? 1.15 : 0.95))
  g.addColorStop(0, `rgba(190,14,6,${(head ? 0.62 : 0.46) * k})`)
  g.addColorStop(1, 'rgba(190,14,6,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = `rgba(255,74,50,${0.95 * k})`
  ctx.lineWidth = (head ? 6 : 4) * u
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(W / 2, H / 2, 62 * u, a - 0.38, a + 0.38)
  ctx.stroke()
}

function drawCard(ctx: Ctx, hud: Hud, W: number, H: number, u: number): void {
  const card = hud.card!
  const row = 21 * u
  const h = 46 * u + row * card.rows.length + (hud.next === null ? 0 : 26 * u)
  const w = 250 * u
  // Over the crosshair's place in a tall window, beside it in a low one.
  const tall = H / 2 - 30 * u >= h + 70 * u
  const x = tall ? clearOf(hud.cover, W, W / 2, H / 2 - 30 * u - h, w, h) - w / 2 : Math.max(8, W / 2 - 40 * u - w)
  const y = tall ? H / 2 - 30 * u - h : Math.max(96 * u, (H - h) / 2)
  board(ctx, { x, y, w, h }, u)
  type(ctx, 17 * u, 800, 'expanded')
  words(ctx, card.title, x + w / 2, y + 22 * u, AMBER, 'center')
  card.rows.forEach((r, i) => {
    const ry = y + 50 * u + i * row
    type(ctx, 13 * u, 600)
    words(ctx, r.label, x + 16 * u, ry, DIM)
    type(ctx, 14 * u, 800)
    words(ctx, r.value, x + w - 16 * u, ry, PALE, 'right')
  })
  if (hud.next === null) return
  type(ctx, 13 * u, 700)
  words(ctx, hud.next, x + w / 2, y + h - 15 * u, AMBER, 'center')
}

function drawKeys(ctx: Ctx, hud: Hud, H: number, u: number, over: Box): void {
  if (hud.keys.length === 0 || hud.down !== null) return
  const size = 20 * u
  let y = over.y - 14 * u
  for (const k of [...hud.keys].reverse()) {
    let x = over.x + 14 * u
    type(ctx, 11.5 * u, 800)
    for (const key of k.keys) {
      const w = Math.max(size, ctx.measureText(key).width + 11 * u)
      ctx.fillStyle = 'rgba(7,9,12,.85)'
      ctx.strokeStyle = AMBER
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.roundRect(x, y - size / 2, w, size, 4 * u)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = PALE
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(key, x + w / 2, y + 0.5)
      x += w + 4 * u
    }
    type(ctx, 13 * u, 700)
    words(ctx, k.words, x + 4 * u, y, PALE)
    y -= size + 6 * u
    if (y < H * 0.4) return
  }
}
