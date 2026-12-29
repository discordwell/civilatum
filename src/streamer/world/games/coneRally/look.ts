import { atIn, box, hex, mix3, mul, tube, turned, type Frame, type RGB, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, TAU } from '../../../roll/math'
import { duckHead } from '../../../roll/props/ramps'
import { cone } from '../../../roll/props/road'
import { at, block, face, gold, ink, lathe, line, metal, puff, red, tyreBlack, white } from '../../../roll/props/kit'
import { write } from '../../../roll/strokes'
import type { Who } from './ducks'

// The five as one sees them, and what each does with its things in the air. The frame is that of the car they are: x ahead, its
// foot on the road.

export interface Pose {
  /** Seconds, for whatever goes on by itself. */
  t: number
  /** Metres it has rolled, m/s, and its wheel: 1 to the right. */
  rolled: number
  v: number
  steer: number
  /** Where it looks: to its left, and up, in radians. */
  look: readonly [yaw: number, pitch: number]
  /** The wing that waves, 0 to 1. */
  wave: number
  /** The great jump: 0 on the road, then from 0 to 1 while it flies. */
  fly: number
  /** Just bumped: 1, and dies away. */
  hurt: number
  /** Cones in the trolley; how far the drawers are out to the left and to the right; how full the tub is, 1 to the brim. */
  cones: number
  drawers: readonly [number, number]
  full: number
  /** The cone on its head. */
  hat: number
}
export const calm: Pose = { t: 0, rolled: 0, v: 0, steer: 0, look: [0, 0], wave: 0, fly: 0, hurt: 0, cones: 0, drawers: [0, 0], full: 1, hat: 0 }

const yellow = hex(0xffcc19), enamel = hex(0xf6f4ee), water: RGB = hex(0x6fd2f2), foam = hex(0xffffff)
const leather = hex(0x9a4a2c), dark = hex(0x6d2f22), file = hex(0x8fa3a0), shade = hex(0x70857f), paper = hex(0xfffdf2), green = hex(0x17704a)
/** Up and down once over the flight. */
const hump = (u: number) => Math.sin(clamp(u) * Math.PI)

/** A rubber duck that sits. `wings` lift from 0 to 1. */
export function rubberDuck(s: Sink, f: Frame, p: Pose, wings: readonly [number, number] = [0, 0], size = 1, serious = 2) {
  const k = size
  const g: Frame = { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) }
  puff(s, at(g, [0, 0.5, 0]), [0.92, 0.56, 0.72], yellow, 12, 1)
  puff(s, at(g, [-0.72, 0.78, 0], 0, 0, -0.6), [0.42, 0.22, 0.34], yellow, 8, 1)
  for (const [i, side] of [-1, 1].entries()) {
    const up = wings[i], flap = up ? Math.sin(p.t * 17) * 0.22 * up : 0
    puff(s, at(g, [-0.06, 0.58 + up * 0.34, (0.62 + up * 0.34) * side], 0, -side * (up * 1.25 + flap), 0), [0.56, 0.12 + 0.12 * (1 - up), 0.24 + up * 0.36], gold, 8, 1)
  }
  const head = at(g, [0.36, 1.27, 0], p.look[0], 0, p.look[1])
  duckHead(s, head, serious)
  if (p.hat) cone(s, at(head, [-0.03, 0.34 - p.hat * 0.5, 0], 0.4, 0.05, 0.06), 1.05)
}

/** A wheel that rolls: its middle, how big, how wide. */
function wheel(s: Sink, f: Frame, r: number, wide: number, rolled: number, side: number, cap: RGB = white) {
  const g = at(f, [0, 0, 0], 0, 0, -rolled / r)
  lathe(s, at(g, [0, 0, 0], 0, (side * TAU) / 4), [[-wide, r * 0.92], [-wide * 0.5, r], [wide * 0.5, r], [wide, r * 0.9, cap], [wide * 1.05, r * 0.5, metal]], tyreBlack, 12)
  box(s, at(g, [0, 0, wide * 1.1 * side]), [r * 0.55, r * 0.12, 0.02], ink)
}

/** Rings that lie flat round `f.y`, for tubs and shoes: [height, half its length, half its width, how far ahead, colour]. */
type Row = readonly [y: number, x: number, z: number, ahead?: number, c?: RGB]
const flat = (f: Frame, rows: readonly Row[]): Ring[] =>
  rows.map(([y, x, z, ahead = 0, c]) => ({ o: atIn(f, [ahead, y, 0]), x: f.x, z: f.z, rx: x, rz: z, c }))

function one(s: Sink, f: Frame, p: Pose) {
  for (const x of [0.86, -0.86]) for (const side of [-1, 1])
    wheel(s, at(f, [x, 0.33, side * 0.72], x > 0 ? -p.steer * 0.5 : 0), 0.33, 0.13, p.rolled, side, gold)
  block(s, at(f, [0, 0.5, 0]), [1.28, 0.2, 0.5], green, 0.14, 1)
  puff(s, at(f, [1.0, 0.5, 0]), [0.52, 0.22, 0.42], green, 10, 1)
  box(s, at(f, [0.35, 0.705, 0]), [0.9, 0.012, 0.09], gold)
  for (const side of [-1, 1]) {
    lathe(s, at(f, [0.1, 0.5, side * 0.51], 0, (side * TAU) / 4), [[0, 0.24], [0.02, 0.24]], white, 14)
    write(s, at(f, [0.1, 0.5, side * 0.535], side > 0 ? 0 : Math.PI), ['I'], 0.045, ink, 0.6)
    line(s, f, [-0.5, 0.44, side * 0.56], [-1.42, 0.4, side * 0.56], 0.06, metal)
  }
  // Far too big for it: he sits on it more than in it.
  const wave = p.fly ? hump(p.fly) : p.wave
  rubberDuck(s, at(f, [-0.28, 0.52, 0], 0, 0, 0.05 + wave * 0.08), { ...p, look: wave > 0.3 ? [p.look[0] + 1.1 * wave, 0.12] : p.look }, [wave, p.fly ? wave * 0.2 : 0], 1.02)
  box(s, at(f, [0.72, 0.86, 0], 0, 0, 0.5), [0.02, 0.17, 0.3], hex(0x9adcf0), 1)
}

function paw(s: Sink, f: Frame, side: number) {
  line(s, f, [0, 0.62, 0], [0.04, 0.16, 0], 0.13, gold, 7)
  puff(s, at(f, [0.1, 0.14, 0]), [0.3, 0.15, 0.22], gold, 8, 1)
  for (const z of [-0.12, 0, 0.12]) puff(s, at(f, [0.34, 0.1, z]), [0.1, 0.1, 0.07], gold, 6, 1)
  void side
}
function tub(s: Sink, f: Frame, p: Pose) {
  const up = hump(p.fly)
  // It gallops on its lion's feet.
  for (const [i, [x, z]] of [[1.25, -0.72], [1.25, 0.72], [-1.25, -0.72], [-1.25, 0.72]].entries()) {
    const a = p.rolled * 1.1 + [0, 0.5, 3.4, 3][i], go = clamp(Math.abs(p.v) / 6)
    const lift = up ? 0.15 : Math.max(0, Math.sin(a)) * 0.3 * go
    paw(s, at(f, [x + (up ? (i < 2 ? 0.7 : -0.7) * up : Math.cos(a) * 0.42 * go), lift, z], 0, 0, up ? (i < 2 ? 0.8 : -0.8) * up : Math.cos(a) * 0.4 * go), z)
  }
  // In the air the tub turns over a little by itself; water and duck have their own way.
  const g = at(f, [-0.35 * up, 0.25 - 0.75 * up, -0.35 * up], 0, -0.5 * up, 0.32 * up)
  tube(s, flat(g, [[0.36, 0.9, 0.4], [0.42, 1.45, 0.66], [0.72, 1.78, 0.88], [1.16, 1.95, 0.99], [1.4, 2.02, 1.02], [1.5, 2.13, 1.12], [1.58, 2.13, 1.12], [1.6, 2.0, 0.98], [1.42, 1.9, 0.92], [0.8, 1.55, 0.7, 0, hex(0xd8e0e4)], [0.6, 1.2, 0.5]]),
    { c: enamel, stuff: 1, segs: 22, square: 2.6 })
  for (const side of [-1, 1]) box(s, at(g, [0, 1.0, side * 0.985], 0, -side * 0.1), [0.62, 0.2, 0.02], hex(0x2f7fd0))
  // The taps, in front, like a mascot on a bonnet.
  line(s, g, [2.02, 1.5, 0], [2.02, 2.1, 0], 0.09, gold, 8)
  line(s, g, [2.02, 2.08, 0], [1.6, 2.02, 0], 0.09, gold, 8)
  for (const side of [-1, 1]) puff(s, at(g, [2.04, 1.78, side * 0.32], p.t * side), [0.16, 0.07, 0.16], side > 0 ? red : hex(0x2f7fd0), 8, 1)
  const deep = 1.06 + 0.42 * p.full
  const wobble = Math.sin(p.t * 7) * 0.05
  if (up > 0.02) {
    // One lump of bathwater, with him in it, taking his bath.
    const l = at(f, [0.2, 1.4 + 1.5 * up, 0.25 * up], 0, Math.sin(p.t * 5) * 0.08, wobble)
    const w = 1 + Math.sin(p.t * 13) * 0.05
    puff(s, l, [1.72 / w, 0.72 * w, 0.9], water, 18, 1)
    for (const [i, x] of [-1.3, -0.5, 0.5, 1.2].entries()) puff(s, at(l, [x, 0.52, 0.3 * (i % 2 ? 1 : -1)]), [0.3, 0.2, 0.26], foam, 8)
    for (const i of [0, 1, 2, 3]) puff(s, at(l, [Math.sin(i * 2.4) * 2.1, -0.3 + Math.sin(p.t * 6 + i) * 0.3, Math.cos(i * 2.4) * 1.1]), [0.13, 0.16, 0.13], water, 7, 1)
    bather(s, at(l, [-0.25, 0.1, 0]), p)
    return
  }
  tube(s, flat(at(g, [0, 0, 0], 0, wobble * 0.8 + p.steer * 0.1, 0), [[deep - 0.05, 1.86, 0.88], [deep, 1.84, 0.87]]), { c: water, stuff: 1, segs: 20, square: 2.6 })
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.4
    puff(s, at(g, [Math.cos(a) * 1.3, deep + 0.05, Math.sin(a) * 0.52]), [0.28 + 0.1 * (i % 3), 0.18 + 0.06 * (i % 2), 0.24], foam, 8)
  }
  bather(s, at(g, [-0.4, deep - 0.42, 0]), p)
}
function bather(s: Sink, f: Frame, p: Pose) {
  rubberDuck(s, f, p, [0, 0], 1)
  const head = at(f, [0.36, 1.27, 0], p.look[0], 0, p.look[1])
  // A shower cap.
  puff(s, at(head, [-0.08, 0.3, 0]), [0.6, 0.42, 0.6], hex(0xff8fa8), 12, 1)
  lathe(s, at(head, [-0.06, 0.2, 0], 0, 0, 0.12), [[0, 0.62], [0.1, 0.64], [0.12, 0.56]], white, 14)
  // The brush for his back goes round and round.
  const a = p.t * 6
  line(s, f, [-0.6 + Math.cos(a) * 0.12, 1.15 + Math.sin(a) * 0.12, 0.5], [-1.1 + Math.cos(a) * 0.12, 0.75 + Math.sin(a) * 0.12, -0.1], 0.05, hex(0xb8743a), 6)
}

function shoe(s: Sink, f: Frame, p: Pose) {
  const up = hump(p.fly)
  // The sole hangs by the toe and claps like a wing.
  const clap = p.fly ? 0.55 + 0.5 * Math.sin(p.t * 21) : Math.max(0, Math.sin(p.t * 5.2)) * 0.12 * clamp(Math.abs(p.v) / 8)
  const toe = at(f, [2.0, 0.42, 0], 0, 0, clap * 0.62)
  tube(s, flat(at(toe, [-2.0, -0.16, 0]), [[-0.14, 2.05, 0.76], [-0.1, 2.16, 0.86], [0.1, 2.18, 0.88], [0.14, 2.1, 0.82]]), { c: hex(0xf3e3c0), segs: 20, square: 2.8 })
  box(s, at(toe, [-3.7, -0.4, 0]), [0.42, 0.16, 0.7], dark)
  for (const x of [1.35, -1.35]) for (const side of [-1, 1]) if (!p.fly) wheel(s, at(f, [x, 0.17, side * 0.52]), 0.19, 0.12, p.rolled, side, red)
  const g = at(f, [0, 0.12 * up, 0], 0, 0, 0.06 * up)
  // Low over the toes, high at the heel.
  tube(s, flat(g, [[0.4, 2.1, 0.8], [0.62, 2.1, 0.85], [0.95, 1.92, 0.82, -0.14], [1.2, 1.5, 0.76, -0.52], [1.45, 1.12, 0.68, -0.86], [1.75, 0.98, 0.62, -0.98], [2.0, 1.0, 0.66, -1.0], [2.04, 0.92, 0.58, -1.0, dark], [1.3, 0.8, 0.5, -0.95]]),
    { c: leather, stuff: 1, segs: 22, square: 2.3 })
  puff(s, at(g, [1.42, 0.66, 0]), [0.8, 0.42, 0.78], hex(0xb35c36), 14, 1)
  // Tongue and laces.
  const tongue = at(g, [0.36, 1.36, 0], 0, 0, -0.62 - 0.2 * up)
  block(s, tongue, [0.62, 0.05, 0.36], hex(0xc87248), 0.04)
  for (let i = 0; i < 4; i++) box(s, at(g, [0.92 - i * 0.28, 1.06 + i * 0.17, 0], (i % 2 ? 1 : -1) * 0.22, 0, -0.55), [0.05, 0.05, 0.62], white)
  for (const side of [-1, 1]) {
    const swing = Math.sin(p.t * 8 + side) * 0.25 * clamp(p.v / 8) + up * 0.6
    const knot = at(g, [0.06, 1.66, 0.1 * side], side * 0.5, side * (0.5 + swing), 0)
    lathe(s, at(knot, [0, 0, 0.32 * side], 0, 0, TAU / 4), [[-0.03, 0.26], [0.03, 0.26], [0.03, 0.18], [-0.03, 0.18]], white, 10, 0, 'loop')
    line(s, knot, [0, 0, 0], [-0.5, -0.2 + up * 0.6, 0.5 * side], 0.035, white, 5)
  }
  rubberDuck(s, at(g, [-1.02, 1.42 + 0.35 * up, 0], 0, 0, 0.1 * up), p, [up * 0.6, up * 0.6], 0.88)
}

const wire = hex(0xb9c6d6), wireDark = hex(0x8798ad)
function trolley(s: Sink, f: Frame, p: Pose) {
  const up = hump(p.fly)
  for (const [i, x] of [1.05, -0.95].entries()) for (const side of [-1, 1]) {
    // The front left one has a mind of its own.
    const mad = i === 0 && side < 0 ? Math.sin(p.t * 31) * 0.7 * clamp(p.v / 5) + p.t * 0 : 0
    const c = at(f, [x, 0, side * 0.62], mad)
    wheel(s, at(c, [-0.08, 0.18, 0]), 0.18, 0.06, p.rolled, side, red)
    line(s, c, [0, 0.3, 0], [0, 0.52, 0], 0.05, metal, 5)
  }
  for (const side of [-1, 1]) {
    line(s, f, [1.1, 0.5, side * 0.62], [-1.0, 0.5, side * 0.68], 0.05, metal, 6)
    line(s, f, [-1.0, 0.5, side * 0.68], [-1.32, 2.0, side * 0.78], 0.05, metal, 6)
  }
  line(s, f, [-1.34, 2.02, -0.86], [-1.34, 2.02, 0.86], 0.085, red, 8)
  // The basket: wires both ways, wider at the top.
  const y0 = 0.86, y1 = 1.92
  const p4 = (x: number, y: number, z: number): V3 => {
    const u = (y - y0) / (y1 - y0)
    return [x * (1.12 + 0.24 * u) - 0.02 * u, y, z * (0.56 + 0.2 * u)]
  }
  const w = (a: V3, b: V3, thick = 0.022, c = wire) => line(s, f, a, b, thick, c, 4)
  for (const y of [y0, y0 + 0.36, y0 + 0.72, y1]) {
    const thick = y === y1 ? 0.05 : 0.022
    for (const z of [-1, 1]) w(p4(-1, y, z), p4(1, y, z), thick)
    for (const x of [-1, 1]) w(p4(x, y, -1), p4(x, y, 1), thick)
  }
  for (let i = 0; i <= 8; i++) for (const z of [-1, 1]) w(p4(-1 + i / 4, y0, z), p4(-1 + i / 4, y1, z))
  for (let i = 1; i < 5; i++) for (const x of [-1, 1]) w(p4(x, y0, -1 + i * 0.4), p4(x, y1, -1 + i * 0.4))
  for (let i = 0; i <= 5; i++) w(p4(-1, y0, -1 + i * 0.4), p4(1, y0, -1 + i * 0.4), 0.022, wireDark)
  for (let i = 0; i < p.cones; i++) {
    // Stuck into each other and hanging over the edge; in the jump they all rise out of it and float along.
    const a = i * 2.4, r = 0.42
    const rest: V3 = [0.62 - (i % 3) * 0.42, 1.0 + Math.floor(i / 3) * 0.42, i % 2 ? 0.3 : -0.3]
    const out: V3 = [Math.cos(a) * 1.6 * r + rest[0] - 0.4 * up, rest[1] + (1.1 + 0.55 * (i % 4)) * up, Math.sin(a) * 1.9 * r * up + rest[2]]
    cone(s, at(f, [rest[0] + (out[0] - rest[0]) * up, out[1], out[2]], a, (0.4 + (i % 3) * 0.5) * up * Math.sin(p.t * 3 + i) + (i % 2 ? 0.3 : -0.3), 0.7 * up * Math.cos(p.t * 2.4 + i)), 0.72)
  }
  rubberDuck(s, at(f, [-0.78, 1.32 + 0.3 * up, 0]), p, [up * 0.8, up * 0.8], 0.9)
}

function cabinet(s: Sink, f: Frame, p: Pose) {
  const up = hump(p.fly), all = p.fly ? Math.min(1, up * 1.6) : 0
  for (const x of [0.78, -0.78]) for (const side of [-1, 1]) {
    const c = at(f, [x, 0, side * 0.62], p.fly ? p.t * 5 : -p.steer * 0.6)
    wheel(s, at(c, [-0.06, 0.17, 0]), 0.17, 0.08, p.rolled, side, metal)
    line(s, c, [0, 0.24, 0], [0, 0.36, 0], 0.07, metal, 5)
  }
  const g = at(f, [0, 0.34, 0])
  // Two drawers to each side, one over the other in turn.
  block(s, at(g, [0, 0.04, 0]), [1.1, 0.05, 0.9], shade, 0.02)
  block(s, at(g, [0, 2.12, 0]), [1.12, 0.06, 0.92], file, 0.03, 1)
  for (const x of [-1.05, 1.05]) block(s, at(g, [x, 1.08, 0]), [0.05, 1.02, 0.88], file, 0.03, 1)
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1, open = Math.max(p.drawers[side < 0 ? 0 : 1], all * (0.75 + 0.25 * ((i * 7) % 3) / 2))
    const y = 0.34 + i * 0.5
    box(s, at(g, [0, y, -side * 0.86]), [1.0, 0.235, 0.02], file, 1)
    const d = at(g, [0, y, side * (0.9 + open * 1.4)])
    block(s, d, [0.99, 0.235, 0.035], hex(0xa9bbb6), 0.02, 1)
    box(s, at(d, [0, 0.03, side * 0.06]), [0.2, 0.03, 0.03], ink)
    box(s, at(d, [0, 0.14, side * 0.04]), [0.22, 0.045, 0.01], paper)
    if (open > 0.03) {
      const long = 0.72 * Math.min(1, open * 1.4 + 0.1)
      box(s, at(d, [0, -0.2, -side * long]), [0.94, 0.02, long], shade)
      for (const x of [-0.94, 0.94]) box(s, at(d, [x, -0.04, -side * long]), [0.02, 0.17, long], shade)
      for (let k = 0; k < 6; k++) box(s, at(d, [0, 0.06 + 0.05 * (k % 3), -side * (0.12 + k * 0.2) * long * 1.4], 0, 0.06 * (k % 3)), [0.82, 0.2, 0.012], [paper, wheatPaper, paper][k % 3])
    }
  }
  if (p.fly) for (let i = 0; i < 11; i++) {
    // The files trail behind.
    const u = clamp(p.fly * 1.5 - i * 0.05), a = i * 1.9
    if (u <= 0) continue
    const q = at(g, [-1.2 - u * (2 + (i % 4) * 1.5), 1.4 + Math.sin(a + p.t * 4) * 0.8 + u * 0.9, Math.cos(a) * 1.3], a + p.t * 3, p.t * 5 + a, p.t * 4 - a)
    box(s, q, [0.3, 0.008, 0.21], i % 3 ? paper : wheatPaper)
  }
  // Upright, with a tie, and a rubber stamp.
  const seat = at(g, [-0.1, 2.16, 0])
  rubberDuck(s, seat, p, [0, up * 0.4], 0.94)
  const chest = at(seat, [0.82, 0.66, 0], 0, 0, 0.42)
  face(s, atIn(chest, [0.02, 0.1, -0.09]), atIn(chest, [0.02, 0.1, 0.09]), atIn(chest, [0.1, -0.42, 0.13]), atIn(chest, [0.1, -0.42, -0.13]), red)
  box(s, at(chest, [0.03, 0.12, 0]), [0.03, 0.06, 0.08], red)
}
const wheatPaper = hex(0xffe3a3)

const DRAW: Record<Who, (s: Sink, f: Frame, p: Pose) => void> = { one, tub, shoe, trolley, cabinet }
export function drawDuck(s: Sink, who: Who, f: Frame, p: Pose) {
  const h = p.hurt
  const g = h > 0.01 ? { ...f, y: mul(f.y, 1 - 0.12 * h * Math.cos(p.t * 40)), z: mul(f.z, 1 + 0.08 * h * Math.cos(p.t * 40)) } : f
  DRAW[who](s, g, p)
}

/** Everything written into the sink since corner `from` is made longer, lower or narrower round a frame. */
export function squeeze(s: Sink, from: number, f: Frame, [kx, ky, kz]: V3) {
  const d = s.data
  for (let i = from; i < s.n; i += 10) {
    const x = d[i] - f.o[0], y = d[i + 1] - f.o[1], z = d[i + 2] - f.o[2]
    const u = (x * f.x[0] + y * f.x[1] + z * f.x[2]) * (kx - 1), v = (x * f.y[0] + y * f.y[1] + z * f.y[2]) * (ky - 1), w = (x * f.z[0] + y * f.z[1] + z * f.z[2]) * (kz - 1)
    for (let k = 0; k < 3; k++) d[i + k] += f.x[k] * u + f.y[k] * v + f.z[k] * w
  }
}
export { mix3, turned }
