import { flake, screw } from '../../things/wear'
import { along, box, dice, hex, tube, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gold, honey, ink, lathe, line, oak, puff, sides, white } from '../../../roll/props/kit'
import { STUFF } from '../../types'
import { at, flip, tinted } from './bake'
import { words } from './words'

// The wooden town of Trail West: a gate, two sheds with a porch between them, four fronts with nothing behind them. Each stands in
// the origin of its frame and faces +x, which is the street. The game sets down the same.

export const red = hex(0xb5432f), wheat = hex(0xf5c257), river = hex(0x1fb8c4), canvas = hex(0xfff1cd)
const raw = hex(0xc98a4b), dark = hex(0x4a2736), shutter = hex(0x2a8f95)
const WOOD = STUFF.wood

/** Its face, for whoever stands before it: x to the right, z towards him. */
export const faceOf = (f: Frame, o: V3): Frame => at(f, o, Math.PI / 2)
/** A beam from one point of the frame to another. */
const beam = (s: Sink, f: Frame, a: V3, b: V3, r: number, c: RGB): void => line(s, f, a, b, r, c, 4, WOOD)
const slab = (s: Sink, f: Frame, o: V3, r: V3, c: RGB, stuff: number = WOOD): void => box(s, at(f, o), r, c, stuff)

/** Boards one over the other from y0 to y1, z0 to z1, every other one a little darker, none quite straight. */
function boards(s: Sink, f: Frame, x: number, thick: number, y0: number, y1: number, z0: number, z1: number, c: RGB): void {
  const n = Math.max(1, Math.round((y1 - y0) / 0.86))
  const h = (y1 - y0) / n
  for (let i = 0; i < n; i++) {
    const front = x + (i % 2) * 0.03, y = y0 + (i + 0.5) * h
    const seed = i * 17 + Math.floor(f.o[0] * 13 + y0 * 3 + z0 * 4)
    const tint = tinted(c, [1, 0.93, 1.04, 0.96][i % 4]!)
    slab(s, f, [front, y, (z0 + z1) / 2], [thick / 2, h / 2 - 0.012, (z1 - z0) / 2], tint)
    for (const z of [z0 + 0.18, z1 - 0.18]) {
      const g = faceOf(f, [front + thick / 2 + 0.004, y, z])
      screw(s, g, 0, -h * 0.24, 0.042)
    }
    const z = z0 + 1.15 + (z1 - z0 - 1.45) * dice(seed)
    const g = faceOf(f, [front + thick / 2, y - h * 0.41, z])
    flake(s, g, 0.36 + dice(seed + 1) * 0.54, seed)
  }
}

/** A window with nothing but dark behind it, and half a curtain. */
function pane(s: Sink, f: Frame, y: number, z: number, w: number, h: number, trim: RGB, curtain: RGB): void {
  slab(s, f, [0.23, y, z], [0.03, h, w], dark, STUFF.window)
  slab(s, f, [0.27, y + h * 0.35, z - w * 0.5], [0.03, h * 0.65, w * 0.42], curtain, STUFF.cloth)
  for (const side of sides) slab(s, f, [0.27, y, z + side * w], [0.07, h + 0.12, 0.11], trim)
  for (const side of sides) slab(s, f, [0.28, y + side * h, z], [0.1, 0.11, w + 0.2], trim)
  slab(s, f, [0.28, y, z], [0.035, h, 0.04], trim)
}

/** The raw side: two uprights and two beams that hold it up. */
function props(s: Sink, f: Frame, high: number, wide: number): void {
  for (const side of sides) {
    const z = side * (wide - 1.1)
    slab(s, f, [-0.34, high * 0.46, z], [0.14, high * 0.46, 0.16], raw)
    beam(s, f, [-0.4, high * 0.8, z], [-4.4, -0.2, z], 0.17, raw)
    beam(s, f, [-0.4, high * 0.36, z], [-2.3, 1.5, z], 0.12, tinted(raw, 0.85))
    slab(s, f, [-4.4, 0.08, z], [0.45, 0.14, 0.4], oak)
  }
}
/** The walk before it, and a step down to the street. */
export const WALK = { out: 2.2, high: 0.3 }
function walk(s: Sink, f: Frame, wide: number): void {
  for (let i = 0; i < 7; i++)
    slab(s, f, [WALK.out / 2 + 0.2, WALK.high / 2 - 0.1 - (i % 2) * 0.012, -wide + (i + 0.5) * (wide * 2 / 7)], [WALK.out / 2, WALK.high / 2 + 0.1, wide / 7 - 0.02], tinted(honey, i % 3 ? 0.92 : 1))
}

// ---- the four fronts, 8 m wide

export const HIGH = { hotel: 10.6, bank: 9, undertaker: 9.8, saloon: 9.4 } as const
/** The open window of the HOTEL, in the middle: he stands in it when the front has come down round him. */
export const WINDOW = { low: 1.15, high: 5.35, wide: 1.6 } as const

/** Flat, and one can go through its window. `open`: how far its two shutters stand out. */
export function hotel(s: Sink, f: Frame = WORLD): void {
  const { low, high, wide } = WINDOW
  boards(s, f, 0, 0.4, 0, low, -4, 4, red)
  for (const side of sides) boards(s, side < 0 ? flip(f) : f, 0, 0.4, low, high, wide, 4, red)
  boards(s, f, 0, 0.4, high, 9.1, -4, 4, red)
  // Its hat: a white cornice in steps, and the name.
  slab(s, f, [0.12, 9.25, 0], [0.5, 0.18, 4.3], canvas)
  slab(s, f, [0.02, 9.8, 0], [0.24, 0.45, 2.9], red)
  slab(s, f, [0.1, 10.35, 0], [0.4, 0.16, 3.1], canvas)
  puff(s, at(f, [0.05, 10.68, 0]), [0.3, 0.34, 0.3], gold, 8, STUFF.metal)
  slab(s, f, [0.28, 7.55, 0], [0.1, 0.95, 3.5], canvas)
  slab(s, f, [0.3, 7.55, 0], [0.09, 0.82, 3.36], dark, WOOD)
  words(s, faceOf(f, [0.4, 7.55, 0]), 'HOTEL', { high: 1.25, colour: wheat, wide: 6.2 })
  // The window.
  for (const side of sides) {
    slab(s, f, [0.08, (low + high) / 2, side * (wide + 0.1)], [0.3, (high - low) / 2 + 0.2, 0.13], canvas)
    const leaf = at(side < 0 ? flip(f) : f, [0.26, (low + high) / 2, wide + 0.95], 0)
    const trim = faceOf(leaf, [0.095, 0, 0])
    for (const sign of sides) {
      screw(s, trim, sign * 0.61, 1.87, 0.049)
      screw(s, trim, -sign * 0.61, -1.86, 0.049)
    }
    for (const i of [1, 3, 6]) {
      flake(s, faceOf(leaf, [0.135, -1.84 + i * 0.57, 0.36]), 0.31 + 0.05 * i, i * 3)
    }
    slab(s, leaf, [0.03, 0, 0], [0.06, (high - low) / 2, 0.7], shutter)
    for (let i = 0; i < 7; i++) slab(s, leaf, [0.1, -1.7 + i * 0.57, 0], [0.03, 0.17, 0.54], tinted(shutter, 1.2))
  }
  for (const y of [low - 0.08, high + 0.08]) slab(s, f, [0.12, y, 0], [0.36, 0.13, wide + 0.34], canvas)
  for (const z of [-3.25, 3.25]) slab(s, f, [0.12, 4.6, z], [0.1, 4.5, 0.09], canvas)
  words(s, faceOf(f, [0.24, 0.55, 0]), 'rooms with view', { high: 0.42, colour: canvas, wide: 5 })
}

/** Where one rolls into the bank, and out again into 1985. */
export const DOOR = { wide: 1.65, high: 4.7 } as const
export function bank(s: Sink, f: Frame = WORLD): void {
  const stone = hex(0xbfe3e2), pale = hex(0xeefaf6)
  for (const side of sides) boards(s, side < 0 ? flip(f) : f, 0, 0.4, 0, DOOR.high, DOOR.wide, 4, stone)
  boards(s, f, 0, 0.4, DOOR.high, 7.1, -4, 4, stone)
  // Two columns a bank has to have, painted planks.
  for (const side of sides) for (const z of [2.25, 3.55]) {
    lathe(s, at(f, [0.36, 0, side * z]), [[0, 0.42], [0.28, 0.42], [0.3, 0.28], [5.5, 0.24], [5.55, 0.38], [5.8, 0.42]], pale, 8, WOOD)
  }
  slab(s, f, [0.3, 6, 0], [0.42, 0.16, 4.2], pale)
  slab(s, f, [0.3, 7.2, 0], [0.5, 0.16, 4.35], pale)
  // The gable, three steps instead of a slope.
  for (let i = 0; i < 3; i++) slab(s, f, [0.12, 7.6 + i * 0.52, 0], [0.3, 0.27, 3.6 - i * 1.1], i % 2 ? pale : stone)
  words(s, faceOf(f, [0.24, 6.62, 0]), 'BANK', { high: 0.72, colour: ink })
  slab(s, f, [0.36, DOOR.high + 0.62, 0], [0.12, 0.42, 1.5], ink, WOOD)
  words(s, faceOf(f, [0.5, DOOR.high + 0.62, 0]), 'DISK 1', { high: 0.5, colour: hex(0x9dffb0) })
  for (const side of sides) slab(s, f, [0.2, DOOR.high / 2, side * (DOOR.wide + 0.08)], [0.3, DOOR.high / 2, 0.12], ink, WOOD)
  slab(s, f, [0.2, DOOR.high, 0], [0.3, 0.12, DOOR.wide + 0.2], ink, WOOD)
  props(s, f, 8, 4)
}

export function undertaker(s: Sink, f: Frame = WORLD): void {
  const wall = hex(0x7a5470), trim = hex(0xeadbe4)
  boards(s, f, 0, 0.4, 0, 7.6, -4, 4, wall)
  slab(s, f, [0.12, 7.75, 0], [0.5, 0.17, 4.3], trim)
  slab(s, f, [0, 8.4, 0], [0.22, 0.5, 2.4], wall)
  slab(s, f, [0.08, 9, 0], [0.36, 0.14, 2.65], trim)
  // A round window with an eye of light in it, and an urn on the top.
  lathe(s, at(f, [0.2, 8.4, 0], 0, 0, -Math.PI / 2), [[0, 0.42], [0.12, 0.42]], trim, 12, WOOD)
  lathe(s, at(f, [0.24, 8.4, 0], 0, 0, -Math.PI / 2), [[0, 0.3], [0.12, 0.3]], dark, 12, STUFF.window)
  lathe(s, at(f, [0, 9.1, 0]), [[0, 0.16], [0.18, 0.12], [0.42, 0.32], [0.62, 0.24], [0.72, 0.3], [0.78, 0.06]], trim, 8, STUFF.metal)
  slab(s, f, [0.27, 6.45, 0], [0.09, 0.62, 3.7], trim)
  words(s, faceOf(f, [0.38, 6.45, 0]), 'UNDERTAKER', { high: 0.85, colour: ink, wide: 7 })
  words(s, faceOf(f, [0.24, 5.3, 0]), 'closed. nobody died', { high: 0.46, colour: trim, wide: 6.6 })
  // The door is a lid, standing up, with six sides. A daisy lies before it.
  const lid = at(f, [0.24, 0.3, 0])
  const half: [number, number][] = [[0, 0.5], [2.9, 0.82], [3.9, 0.45]]
  for (let i = 0; i < 2; i++) {
    const [[a, p], [b, q]] = [half[i]!, half[i + 1]!]
    for (const [x, c, k] of [[0.02, trim, 1.18], [0.09, dark, 1]] as const) {
      const P = (y: number, z: number): V3 => {
        const g = at(lid, [x, y, z])
        return g.o
      }
      s.quad(P(a - 0.02, p * k), P(a - 0.02, -p * k), P(b + (k > 1 ? 0.1 : 0), -q * k), P(b + (k > 1 ? 0.1 : 0), q * k), lid.x, c, WOOD)
    }
  }
  puff(s, at(lid, [0.16, 1.7, -0.45]), [0.08, 0.1, 0.1], gold, 6, STUFF.metal)
  for (const z of [-2.6, 2.6]) pane(s, f, 3, z, 0.72, 1.15, trim, hex(0xb898b4))
  walk(s, f, 4)
  props(s, f, 7.6, 4)
}

export function saloon(s: Sink, f: Frame = WORLD): void {
  const wall = hex(0xd8ac64), trim = canvas
  boards(s, f, 0, 0.4, 0, 7.7, -4, 4, wall)
  // The top is one big round.
  const arch = (k: number): V3[] => Array.from({ length: 13 }, (_, i) => at(f, [0.05, 7.7 + Math.sin((i / 12) * Math.PI) * 1.7 * k, -Math.cos((i / 12) * Math.PI) * 3.9 * k]).o)
  const top = arch(1)
  for (let i = 0; i < 12; i++) for (const x of sides) {
    const o = at(f, [0.05 + x * 0.2, 7.7, 0]).o
    const P = (p: V3): V3 => at({ ...f, o: p }, [x * 0.2, 0, 0]).o
    s.quad(o, P(top[i]!), P(top[i + 1]!), o, x > 0 ? f.x : at(f, [0, 0, 0], Math.PI).x, i % 2 ? wall : tinted(wall, 0.95), WOOD)
  }
  tube(s, along(top, () => 0.2, f.x), { c: trim, segs: 6 })
  slab(s, f, [0.12, 7.7, 0], [0.34, 0.14, 4.1], trim)
  words(s, faceOf(f, [0.28, 8.42, 0]), 'SALOON', { high: 0.95, colour: red, wide: 5 })
  // A roof on four posts, striped.
  for (let i = 0; i < 8; i++) {
    const g = at(f, [1.25, 5.75, -3.5 + i], 0, 0, -0.32)
    slab(s, g, [0, 0, 0], [1.3, 0.07, 0.5], i % 2 ? trim : red, STUFF.cloth)
  }
  for (const z of [-3.8, -1.75, 1.75, 3.8]) {
    slab(s, f, [2.2, 2.75, z], [0.11, 2.7, 0.11], trim)
    beam(s, f, [2.2, 4.5, z], [2.2, 5.3, z + (z > 0 ? -0.6 : 0.6)], 0.07, trim)
  }
  // Two little doors that swing, over dark.
  slab(s, f, [0.22, 2.35, 0], [0.03, 2.05, 1.3], dark, WOOD)
  for (const side of sides) {
    slab(s, f, [0.3, 2.35, side * 1.4], [0.14, 2.1, 0.12], trim)
    const wing = at(side < 0 ? flip(f) : f, [0.34, 2.05, 1.26], -0.35)
    const panel = faceOf(wing, [0.055, 0, -0.6])
    screw(s, panel, -0.49, 0.72, 0.052)
    screw(s, panel, -0.49, -0.72, 0.052)
    flake(s, at(panel, [-0.31, -0.8, 0]), 0.66, 32)
    slab(s, wing, [0, 0, -0.6], [0.05, 0.85, 0.56], red)
    for (let i = 0; i < 4; i++) slab(s, wing, [0.06, -0.55 + i * 0.36, -0.6], [0.03, 0.1, 0.42], tinted(red, 1.25))
  }
  for (const z of [-2.75, 2.75]) pane(s, f, 2.6, z, 0.72, 1.05, trim, hex(0xf6d27c))
  walk(s, f, 4)
  props(s, f, 7.8, 4)
}

// ---- the gate, the sheds, the porch

/** FORT SUNDOWN. The fort is this gate. 10 m wide, 11 m high; one goes through it along x. `wings`: how many posts its wall has on the left and on the right. */
export function gate(s: Sink, f: Frame = WORLD, wings: readonly [number, number] = [4, 4]): void {
  for (const side of sides) {
    lathe(s, at(f, [0, -0.5, side * 5]), [[0, 0.62], [10.4, 0.5], [11.3, 0.04]], raw, 8, WOOD)
    for (const y of [1.1, 5.2, 8.6]) lathe(s, at(f, [0, y, side * 5]), [[0, 0.62], [0.3, 0.61]], red, 8, STUFF.metal)
    // Shorter ones beside it, that is the wall. They stand aslant, and lead whoever comes along it through the gate.
    const n = wings[side < 0 ? 0 : 1]
    for (let i = 1; i <= n; i++) {
      const high = 5.6 - (3.4 * i) / n
      lathe(s, at(f, [i * 0.8, -0.5, side * (5 + i * 0.42)]), [[0, 0.5], [high, 0.46], [high + 0.9, 0.03]], tinted(raw, 0.9 + (i % 2) * 0.1), 7, WOOD)
    }
  }
  beam(s, f, [0, 9.2, -5.6], [0, 9.2, 5.6], 0.34, raw)
  slab(s, f, [0, 7.4, 0], [0.16, 1.15, 4.1], red)
  for (const y of [6.2, 8.6]) slab(s, f, [0, y, 0], [0.22, 0.12, 4.25], canvas)
  for (const z of [-3.2, 3.2]) beam(s, f, [0, 9.2, z], [0, 8.6, z], 0.07, ink)
  for (const way of [f, at(f, [0, 0, 0], Math.PI)]) words(s, faceOf(way, [0.18, 7.4, 0]), 'FORT SUNDOWN', { high: 1.15, colour: wheat, wide: 7.7, lines: 1 })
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
    slab(s, at(g, [0.24, high + 0.95, 0], 0, 0.03), [0, 0, 0], [0.07, 0.72, 2.35], wheat)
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
    slab(s, g, [0, 6.95, 0], [0.08, 1, 1.8], wheat)
    for (const z of [-0.5, 0.5]) slab(s, g, [-0.12, 5.4, z], [0.06, 1.1, 0.08], raw)
    words(s, faceOf(g, [0.1, 6.95, 0]), 'EVERYTHING MUST GO WEST', { high: 0.5, colour: ink, wide: 3.3, lines: 3 })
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

/** The shapes one bumps into: of a front the wall, of a shed its two sides and its roof. */
export function wallSolid(s: Sink, f: Frame, high: number): void { slab(s, f, [0, high / 2, 0], [0.3, high / 2, 4], white) }
export function walkSolid(s: Sink, f: Frame): void { slab(s, f, [WALK.out / 2 + 0.2, 0, 0], [WALK.out / 2, WALK.high, 4], white) }
export function bankSolid(s: Sink, f: Frame): void {
  for (const side of sides) slab(s, f, [0.05, 4, side * (DOOR.wide + 4) / 2], [0.4, 4, (4 - DOOR.wide) / 2], white)
  slab(s, f, [0, DOOR.high + 1.5, 0], [0.3, 1.5, 4], white)
}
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
