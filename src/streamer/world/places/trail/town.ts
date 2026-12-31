import { box, hex, tube, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { honey, ink, lathe, line, oak, puff, sides, white } from '../../../roll/props/kit'
import { flake } from '../../things/wear'
import { STUFF } from '../../types'
import { at, tinted } from './bake'
import { words } from './words'

// The wooden town of Trail West: a gate, two sheds with a porch between them. Each stands in the origin of its frame and faces +x,
// which is the street. The game sets down the same. The four houses are in fronts.ts.

export const red = hex(0xb5432f), wheat = hex(0xf5c257), river = hex(0x1fb8c4), canvas = hex(0xfff1cd)
/** What a sign is painted on, a little paler than wheat (an art director's number, 2026-12-31). */
const signboard = hex(0xe8c48a)
const raw = hex(0xc98a4b)
const WOOD = STUFF.wood

/** Its face, for whoever stands before it: x to the right, z towards him. */
export const faceOf = (f: Frame, o: V3): Frame => at(f, o, Math.PI / 2)
/** A beam from one point of the frame to another. */
const beam = (s: Sink, f: Frame, a: V3, b: V3, r: number, c: RGB): void => line(s, f, a, b, r, c, 4, WOOD)
const slab = (s: Sink, f: Frame, o: V3, r: V3, c: RGB, stuff: number = WOOD): void => box(s, at(f, o), r, c, stuff)

// ---- the gate, the sheds, the porch

/** A trunk with its bark off and cracks along it, sharpened: where the axe has been, the wood is lighter. */
function log(s: Sink, f: Frame, high: number, foot: number, top: number, c: RGB, seed: number): void {
  const fresh = hex(0xf0c890), n = 11
  lathe(s, f, [[0, foot * 1.05, tinted(c, 0.72)], [0.9, foot, tinted(c, 0.9)], [2.2, foot * 0.97, c], [high * 0.62, (foot + top) / 2 + 0.02, c], [high, top, fresh], [high + 0.86, 0.05, fresh], [high + 0.9, 0.02]], c, n)
  for (let i = 0; i < 13; i++) {
    const a = seed * 1.7 + i * 2.4, y = high * (0.1 + ((i * 7 + seed * 3 + 20) % 11) * 0.075), long = 0.3 + ((i * 5 + 3) % 5) * 0.24
    const r = foot + (top - foot) * (y / high)
    box(s, at(at(f, [0, y, 0], a), [r * 0.965, 0, 0]), [0.012, long, 0.022], tinted(c, 0.55))
  }
}
/** FORT SUNDOWN. The fort is this gate. 10 m wide, 11 m high; one goes through it along x. `wings`: how many posts its wall has on the left and on the right. */
export function gate(s: Sink, f: Frame = WORLD, wings: readonly [number, number] = [4, 4]): void {
  for (const side of sides) {
    log(s, at(f, [0, -0.5, side * 5]), 10.4, 0.62, 0.5, raw, side)
    for (const y of [1.1, 5.2, 8.6]) lathe(s, at(f, [0, y, side * 5]), [[0, 0.62], [0.3, 0.61]], red, 8, STUFF.metal)
    // Shorter ones beside it, that is the wall. They stand aslant, and lead whoever comes along it through the gate.
    const n = wings[side < 0 ? 0 : 1]
    for (let i = 1; i <= n; i++) {
      const high = 5.6 - (3.4 * i) / n
      log(s, at(f, [i * 0.8, -0.5, side * (5 + i * 0.42)]), high, 0.5, 0.46, tinted(raw, 0.86 + ((i * 3) % 4) * 0.07), i * side)
    }
  }
  beam(s, f, [0, 9.2, -5.6], [0, 9.2, 5.6], 0.34, raw)
  slab(s, f, [0, 7.4, 0], [0.16, 1.15, 4.1], tinted(red, 0.66))
  for (const y of [6.2, 8.6]) slab(s, f, [0, y, 0], [0.22, 0.12, 4.25], canvas)
  for (const z of [-3.2, 3.2]) beam(s, f, [0, 9.2, z], [0, 8.6, z], 0.07, ink)
  for (const way of [f, at(f, [0, 0, 0], Math.PI)]) words(s, faceOf(way, [0.18, 7.4, 0]), 'FORT SUNDOWN', { high: 1.15, colour: canvas, wide: 7.7, lines: 1 })
  // The skull every such gate has is a pair of horns on a biscuit.
  for (const x of sides) {
    const g = at(f, [x * 0.36, 10, 0], x > 0 ? 0 : Math.PI)
    puff(s, g, [0.2, 0.42, 0.42], canvas, 8)
    for (const side of sides) {
      tube(s, [[0, 0.1, 0.3], [0, 0.18, 0.95], [0.05, 0.62, 1.35]].map(([a, b, c], i) => ({ o: at(g, [a!, b!, c! * side]).o, x: g.x, z: g.y, rx: 0.17 - i * 0.07, rz: 0.17 - i * 0.07 })), { c: white, segs: 5 })
      puff(s, at(g, [0.18, 0.06, side * 0.15]), [0.05, 0.1, 0.08], ink, 5)
    }
  }
}

export const SHED = { long: 4, wide: 3.5, high: 5.4, top: 8 } as const
/** One drives through it along x. Boards with gaps, a roof, and over both ends what one gets in it. */
export function shed(s: Sink, f: Frame = WORLD, name = 'HATS', c: RGB = red): void {
  const { long, wide, high, top } = SHED
  for (const side of sides) {
    for (let i = 0; i < 8; i++) slab(s, f, [-long + 0.5 + i, high / 2 - 0.1, side * (wide + 0.12)], [0.46, high / 2 + 0.1, 0.1], tinted(c, [1, 0.9, 1.06, 0.95][i % 4]!))
    slab(s, f, [0, high / 2 - 0.1, side * (wide + 0.12)], [long, high / 2 + 0.08, 0.03], tinted(c, 0.6))
    for (const x of [-long, 0, long]) slab(s, f, [x, high / 2, side * (wide + 0.12)], [0.2, high / 2 + 0.2, 0.2], canvas)
    // The roof, in five planks on each side.
    const [dy, dz] = [top - high, wide + 0.75]
    const a = Math.atan2(dy, dz)
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5
      slab(s, at(f, [0, top + 0.12 - dy * u, side * dz * u], 0, side * a), [0, i % 2 ? 0.05 : 0, 0], [long + 0.5, 0.08, Math.hypot(dy, dz) / 10 + 0.05], tinted(hex(0x8f5a3c), i % 2 ? 1 : 0.88))
    }
  }
  for (const x of sides) {
    const g = at(f, [x * long, 0, 0], x > 0 ? 0 : Math.PI)
    // The gable, and the board with its name.
    for (let i = 0; i < 4; i++) slab(s, g, [0, high + 0.3 + i * 0.6, 0], [0.09, 0.3, (wide + 0.1) * (1 - (i + 0.35) / 4.4)], tinted(c, i % 2 ? 0.92 : 1))
    slab(s, g, [0, high - 0.05, 0], [0.16, 0.16, wide + 0.3], canvas)
    slab(s, at(g, [0.24, high + 0.95, 0], 0, 0.03), [0, 0, 0], [0.07, 0.72, 2.35], signboard)
    words(s, at(faceOf(g, [0.33, high + 0.95, 0]), [0, 0, 0], 0, 0, -0.03), name, { high: 0.95, colour: ink, wide: 4.2 })
  }
}

/** Where the storekeeper stands: 7.4 m along x, 2.6 m wide, his floor 0.7 m up. */
export const PORCH = { long: 3.7, wide: 1.3, high: 0.7 } as const
export function porch(s: Sink, f: Frame = WORLD): void {
  const { long, wide, high } = PORCH
  for (let i = 0; i < 9; i++) slab(s, f, [-long + (i + 0.5) * (long * 2 / 9), high / 2, 0], [long / 9 - 0.02, high / 2 + (i % 2) * 0.012, wide], tinted(honey, i % 2 ? 0.93 : 1))
  for (const x of sides) for (const side of sides) slab(s, f, [x * (long - 0.2), 2.4, side * (wide - 0.15)], [0.12, 2, 0.12], canvas)
  for (let i = 0; i < 6; i++) slab(s, f, [-long + 0.42 + i * 1.31, 4.45 + (i % 2) * 0.03, 0], [0.64, 0.09, wide + 0.35], i % 2 ? canvas : red, STUFF.cloth)
  for (const x of sides) {
    const g = at(f, [x * (long + 0.05), 0, 0], x > 0 ? 0 : Math.PI)
    // Above the two roofs, where everybody reads it.
    slab(s, g, [0, 6.5, 0], [0.08, 1, 1.8], signboard)
    for (const z of [-0.5, 0.5]) slab(s, g, [-0.12, 5.3, z], [0.06, 0.95, 0.08], raw)
    words(s, faceOf(g, [0.1, 6.5, 0]), 'EVERYTHING MUST GO WEST', { high: 0.5, colour: ink, wide: 3.3, lines: 3 })
  }
  // His counter, a till on it, and a bell.
  slab(s, f, [long - 1.1, high + 0.42, 0], [0.32, 0.42, 1.05], red)
  slab(s, f, [long - 1.1, high + 0.88, 0], [0.42, 0.05, 1.15], canvas)
  slab(s, f, [long - 1.12, high + 1.08, -0.55], [0.2, 0.16, 0.24], hex(0x7c93ab), STUFF.metal)
  const till = faceOf(f, [long - 0.91, high + 1.06, -0.55])
  for (let i = -2; i <= 2; i++)
    slab(s, till, [i * 0.075, 0.06, 0], [0.026, 0.028, 0.018], i === 2 ? red : canvas, STUFF.gloss)
  slab(s, till, [0, -0.04, 0], [0.18, 0.016, 0.014], ink, STUFF.metal)
  for (const z of [-0.58, 0.96]) flake(s, faceOf(f, [long - 0.68, high + 0.855, z]), 0.38, 2)
}

/** The shapes one bumps into: of a shed its two sides and its roof. */
export function shedSolid(s: Sink, f: Frame): void {
  const { long, wide, high, top } = SHED
  for (const side of sides) {
    slab(s, f, [0, high / 2, side * (wide + 0.12)], [long + 0.1, high / 2, 0.14], white)
    const a = Math.atan2(top - high, wide + 0.75)
    slab(s, at(f, [0, (top + high) / 2 + 0.12, side * (wide + 0.75) / 2], 0, side * a), [0, 0, 0], [long + 0.5, 0.08, Math.hypot(top - high, wide + 0.75) / 2], white)
  }
}
export function porchSolid(s: Sink, f: Frame): void {
  const { long, wide, high } = PORCH
  slab(s, f, [0, high / 2, 0], [long, high / 2, wide], white)
  slab(s, f, [long - 1.1, high + 0.45, 0], [0.42, 0.45, 1.15], white)
  for (const x of sides) for (const side of sides) slab(s, f, [x * (long - 0.2), 2.4, side * (wide - 0.15)], [0.14, 2, 0.14], white)
  slab(s, f, [0, 4.45, 0], [long + 0.2, 0.1, wide + 0.35], white)
}
export function gateSolid(s: Sink, f: Frame, wings: readonly [number, number] = [4, 4]): void {
  for (const side of sides) {
    slab(s, f, [0, 5, side * 5], [0.5, 5.5, 0.5], white)
const n = wings[side < 0 ? 0 : 1]
    slab(s, at(f, [n * 0.4 + 0.4, 0, side * (5.2 + n * 0.21)], side * -0.484), [0, 2, 0], [n * 0.45, 2.2, 0.42], white)
  }
}
