import { add, along, atIn, box, dice, hex, mix3, Sink, stamp, sub, tube, unit, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, gold, honey, ink, lathe, line, puff, sides } from '../../../roll/props/kit'
import { smalls } from '../../things/small'
import { STUFF, type Prop } from '../../types'
import { at, flip, tinted } from './bake'
import { cutout, type P2 } from '../plate/shape'
import { canvas, faceOf, red, wheat } from './town'
import { words } from './words'

// The four houses of the main street, which are fronts and nothing else: boards out of a fruit crate, painted once, nailed crooked. Each is
// a Prop with its foot in the origin, 8 m wide, and faces +x, which is the street. They swing (rise.ts), so whatever stays on the ground is
// not in here: the walk before them and the struts behind.

const raw = hex(0xc08a54), dark = hex(0x4a2736), shutter = hex(0x2a8f95), bare = hex(0xd9a873), rust = hex(0x8c5a44)
const PAINTED = STUFF.matt, WOOD = STUFF.wood
/** Somebody has a lamp on. */
const lamplit: RGB = [1.5, 0.92, 0.36]

/** Seven tenths of a thing's edges are worn round. */
const slab = (s: Sink, f: Frame, o: V3, r: V3, c: RGB, stuff: number = PAINTED, bevel = 0.045): void => block(s, at(f, o), r, c, bevel, stuff)
/** What is too thin for anybody to see its edges. */
const thin = (s: Sink, f: Frame, o: V3, r: V3, c: RGB, stuff: number = PAINTED): void => box(s, at(f, o), r, c, stuff)
const beam = (s: Sink, f: Frame, a: V3, b: V3, r: number, c: RGB): void => line(s, f, a, b, r, c, 5)
/** The head of a nail, on a face that looks along +x: five corners do. */
function nail(s: Sink, f: Frame, x: number, y: number, z: number): void {
  const P = (i: number): V3 => atIn(f, [x + 0.012, y + Math.sin(i * 1.2566) * 0.055, z + Math.cos(i * 1.2566) * 0.055])
  s.room(9)
  for (let i = 1; i < 4; i++) for (const p of [P(0), P(i), P(i + 1)]) s.corner(p[0], p[1], p[2], f.x[0], f.x[1], f.x[2], rust, STUFF.metal)
}
/** A flake where the paint is gone: what it was before. */
function flake(s: Sink, f: Frame, x: number, y: number, z: number, long: number, high: number, n: number): void {
  const ring: P2[] = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2, k = 0.55 + 0.45 * dice(n * 13 + i * 3)
    return [Math.cos(a) * long * k, Math.sin(a) * high * k]
  })
  const P = ([u, v]: P2): V3 => atIn(f, [x, y + v, z + u])
  for (let i = 1; i < 6; i++) {
    s.room(3)
    for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) { const [a, b, c] = P(p); s.corner(a, b, c, f.x[0], f.x[1], f.x[2], tinted(bare, 0.92 + dice(n) * 0.16), WOOD) }
  }
}

/**
 * Boards one over the other from y0 to y1 and z0 to z1. None is quite straight or quite as long as the next, two nails hold each end, the
 * lowest have the mud of the street on them, and here and there the paint has come off.
 */
function boards(s: Sink, f: Frame, y0: number, y1: number, z0: number, z1: number, c: RGB, seed: number, o: { x?: number; thick?: number; row?: number; plain?: boolean } = {}): void {
  const { x = 0, thick = 0.4, row = 0.84 } = o
  const n = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / n, wide = z1 - z0
  for (let i = 0; i < n; i++) {
    const k = seed * 17 + i, y = y0 + (i + 0.5) * h
    const [a, b] = [z0 - 0.07 * dice(k), z1 + 0.07 * dice(k + 0.5)]
    const out = x + (dice(k + 3) - 0.5) * 0.05, tone = [1, 0.9, 1.06, 0.95, 1.02][Math.floor(dice(k + 7) * 5)]! * (y < 1.6 ? 0.8 + y * 0.12 : 1)
    const g = at(f, [out, y, (a + b) / 2], 0, wide > 4 ? (dice(k + 11) - 0.5) * 0.012 : 0)
    block(s, g, [thick / 2, h / 2 - 0.014, (b - a) / 2], tinted(c, tone), 0.05, PAINTED)
    if (o.plain) continue
    const face = thick / 2
    for (const side of sides) for (const up of h > 0.6 ? [-0.24, 0.24] : [0]) nail(s, g, face, up * h, side * ((b - a) / 2 - 0.16))
    // A crack along the grain.
    if (wide > 2 && dice(k + 19) > 0.35) {
      const from = (dice(k + 21) - 0.5) * wide * 0.6, long = 0.5 + dice(k + 22) * 1.1
      const P = (u: number, v: number): V3 => atIn(g, [face + 0.006, (dice(k + 23) - 0.5) * h * 0.5 + v * 0.013, from + u * long])
      s.quad(P(-1, 0), P(0, -1), P(1, 0), P(0, 1), g.x, tinted(c, 0.5), PAINTED)
    }
    const flakes = wide > 2 ? Math.floor(dice(k + 31) * 2.6) : Number(dice(k + 31) > 0.7)
    for (let j = 0; j < flakes; j++) flake(s, g, face + 0.007, (dice(k + 41 + j) - 0.5) * h * 0.55, (dice(k + 51 + j * 3) - 0.5) * (wide - 0.8), 0.14 + dice(k + 61 + j) * 0.3, 0.06 + dice(k + 71 + j) * 0.12, k + j)
  }
}

/** The light of a room: a lamp hangs in it, and down in the corners it is dark. */
function lamp(s: Sink, f: Frame, y: number, z: number, w: number, h: number, x = 0.215): void {
  const [n, m] = [3, 4]
  const put = (i: number, j: number): void => {
    const [a, b] = [(i / n) * 2 - 1, (j / m) * 2 - 1], k = Math.max(0, 1 - Math.hypot(a - 0.2, (b - 0.45) * 1.1) * 0.62), p = atIn(f, [x, y + b * h, z + a * w])
    s.corner(p[0], p[1], p[2], f.x[0], f.x[1], f.x[2], [0.2 + lamplit[0] * k * k, 0.07 + lamplit[1] * k * k * 0.9, 0.05 + lamplit[2] * k * k * k], STUFF.glow)
  }
  s.room(n * m * 6)
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) put(i + a, j + b)
}
/** A window with a lamp behind it, half a curtain, and a sill. */
function pane(s: Sink, f: Frame, y: number, z: number, w: number, h: number, trim: RGB, curtain: RGB, n = 0): void {
  lamp(s, f, y, z, w, h)
  // The curtain hangs in folds.
  for (let i = 0; i < 5; i++) thin(s, f, [0.25 + (i % 2) * 0.03, y + h * 0.32, z - w + (i + 0.5) * w * 0.19], [0.03, h * 0.66, w * 0.11], tinted(curtain, i % 2 ? 0.85 : 1.05), STUFF.cloth)
  // Somebody stands behind it.
  if (n % 2) lathe(s, at(f, [0.23, y - h, z + w * 0.35], 0, 0, 0), [[0, 0.2], [0.62, 0.2], [0.75, 0.13], [0.86, 0.21], [1.08, 0.17], [1.14, 0.02]], dark, 7)
  for (const side of sides) slab(s, f, [0.28, y, z + side * w], [0.09, h + 0.14, 0.11], trim)
  slab(s, f, [0.3, y + h, z], [0.12, 0.12, w + 0.2], trim)
  slab(s, f, [0.36, y - h, z], [0.2, 0.09, w + 0.26], trim)
  thin(s, f, [0.27, y, z], [0.035, h, 0.04], trim)
  thin(s, f, [0.27, y - h * 0.1, z], [0.035, 0.035, w], trim)
}
/** Something out of things/small, set down on it. */
function thing(s: Sink, f: Frame, name: string): void {
  const one = new Sink()
  ;(smalls[name]!.far ?? smalls[name]!.draw)(one)
  stamp(s, one, f)
}
/** Two battens and two beams hold it together. */
function battens(s: Sink, f: Frame, high: number): void {
  for (const side of sides) slab(s, f, [-0.32, high * 0.46, side * 2.9], [0.12, high * 0.46, 0.2], raw)
  for (const y of [high * 0.16, high * 0.8]) slab(s, f, [-0.32, y, 0], [0.1, 0.18, 2.7], tinted(raw, 0.9))
}
/** What the crate it came out of says on its other side, for whoever looks behind it. It was set up the wrong way round. On its paper label: on the dark boards nobody could read it. `up`: so far above the
 * name the other line is, for a batten goes across. */
const says = (id: string, y: number, text: string, under: string, up = 1.15): Prop => ({
  id: `back ${id}`, seen: 60, plain: 60,
  draw(s) {
    const g = at(WORLD, [-0.245, y, 0], -Math.PI / 2, 0, 0)
    box(s, at(g, [0, up / 2 - 0.08, -0.012]), [2.62, up / 2 + 0.62, 0.012], hex(0xf3e3c0), STUFF.paper)
    words(s, at(g, [0, 0, 0.012], 0, 0, Math.PI), text, { high: 1.1, colour: ink, wide: 4.7 })
    words(s, at(g, [0, up, 0.012], 0, 0, Math.PI), under, { high: 0.5, colour: ink, wide: 4.7 })
  },
})
export const BACKS: Partial<Record<string, Prop>> = {
  hotel: says('hotel', 6.3, 'PEACHES', 'THIS SIDE UP', 1.6), undertaker: says('undertaker', 3.85, 'PRUNES', 'KEEP DRY'), saloon: says('saloon', 3.85, 'ORANGES', 'FRAGILE'),
}

export const HIGH = { hotel: 10.6, bank: 9, undertaker: 9.8, saloon: 9.4 } as const
/** The open window of the HOTEL, in the middle: he stands in it when the front has come down round him. */
export const WINDOW = { low: 1.15, high: 5.35, wide: 1.6 } as const
/** Where one rolls into the bank, and out again into 1985. */
export const DOOR = { wide: 1.65, high: 4.7 } as const
export type House = keyof typeof HIGH

/** Flat, and one can go through its window. */
function hotel(s: Sink, f: Frame = WORLD): void {
  const { low, high, wide } = WINDOW
  boards(s, f, 0, low, -4, 4, red, 1)
  for (const side of sides) boards(s, side < 0 ? flip(f) : f, low, high, wide, 4, red, side + 4)
  boards(s, f, high, 9.1, -4, 4, red, 9)
  // Its hat: a white cornice in steps on little feet, and the name.
  slab(s, f, [0.14, 9.25, 0], [0.55, 0.18, 4.34], canvas)
  for (let i = 0; i < 9; i++) thin(s, f, [0.42, 8.98, -3.9 + i * 0.975], [0.16, 0.14, 0.13], tinted(canvas, 0.92))
  boards(s, f, 9.4, 10.2, -2.9, 2.9, red, 21)
  slab(s, f, [0.1, 10.35, 0], [0.42, 0.16, 3.1], canvas)
  lathe(s, at(f, [0.05, 10.5, 0]), [[0, 0.3], [0.1, 0.16], [0.2, 0.34], [0.42, 0.4], [0.62, 0.28], [0.76, 0.06]], gold, 14, STUFF.gloss)
  slab(s, f, [0.28, 7.55, 0], [0.1, 0.95, 3.5], canvas)
  slab(s, f, [0.34, 7.55, 0], [0.07, 0.8, 3.34], dark)
  words(s, faceOf(f, [0.43, 7.55, 0]), 'HOTEL', { high: 1.25, colour: wheat, wide: 6.2 })
  // The window.
  for (const side of sides) {
    slab(s, f, [0.08, (low + high) / 2, side * (wide + 0.1)], [0.32, (high - low) / 2 + 0.2, 0.14], canvas)
    // One of its shutters has lost a hinge.
    const leaf = at(side < 0 ? flip(f) : f, [0.28, (low + high) / 2 - (side < 0 ? 0.12 : 0), wide + 0.98], 0, side < 0 ? 0.05 : 0)
    slab(s, leaf, [0.03, 0, 0], [0.06, (high - low) / 2, 0.72], shutter)
    for (let i = 0; i < 8; i++) if (side > 0 || i !== 5) thin(s, at(leaf, [0.1, -1.78 + i * 0.5, 0], 0, 0, 0.35), [0, 0, 0], [0.02, 0.19, 0.54], tinted(shutter, 1.16 + (i % 2) * 0.1))
  }
  slab(s, f, [0.12, high + 0.08, 0], [0.38, 0.14, wide + 0.36], canvas)
  slab(s, f, [0.2, low - 0.06, 0], [0.48, 0.12, wide + 0.4], canvas)
  for (const z of [-3.25, 3.25]) slab(s, f, [0.12, 4.6, z], [0.12, 4.5, 0.1], canvas)
  thing(s, at(f, [0.42, low + 0.06, 1.25], 0.6), 'nut')
  puff(s, at(f, [0.42, low + 0.52, 1.25]), [0.2, 0.17, 0.2], hex(0x5aa552), 8, STUFF.leaves)
  words(s, faceOf(f, [0.235, 0.55, 0]), 'rooms with view', { high: 0.42, colour: canvas, wide: 5 })
  battens(s, f, 9)
}

function bank(s: Sink, f: Frame = WORLD): void {
  const stone = hex(0x9fd0cd), pale = hex(0xf1efe0)
  for (const side of sides) boards(s, side < 0 ? flip(f) : f, 0, DOOR.high, DOOR.wide, 4, stone, side + 30)
  boards(s, f, DOOR.high, 7.1, -4, 4, stone, 40)
  // Four columns a bank has to have: rolls that something was wound on. One has a dent.
  for (const side of sides) for (const z of [2.25, 3.55]) {
    const g = at(f, [0.42, 0, side * z], z)
    lathe(s, g, [[0, 0.46], [0.24, 0.46], [0.3, 0.3], [5.45, 0.27], [5.5, 0.4], [5.8, 0.46]], pale, 11, STUFF.card, 'none')
    // Its seam goes round it.
    for (let i = 0; i < 4; i++) thin(s, at(g, [0, 1 + i * 1.25, 0], i * 0.4, 0, 0.4), [0.29, 0, 0], [0.012, 0.05, 0.2], tinted(pale, 0.7), STUFF.card)
  }
  slab(s, f, [0.34, 6, 0], [0.46, 0.17, 4.25], pale)
  slab(s, f, [0.34, 7.2, 0], [0.54, 0.17, 4.38], pale)
  // The gable, three steps instead of a slope, and in it all the money there is.
  for (let i = 0; i < 3; i++) slab(s, f, [0.12, 7.6 + i * 0.52, 0], [0.3, 0.255, 3.6 - i * 1.1], i % 2 ? pale : stone)
  lathe(s, at(f, [0.42, 8.1, 0], 0, 0, -Math.PI / 2), [[0, 0.62], [0.08, 0.66], [0.13, 0.6], [0.1, 0.5]], gold, 20, STUFF.gloss)
  words(s, faceOf(f, [0.57, 8.1, 0]), '5', { high: 0.72, colour: hex(0x9c6a12) })
  slab(s, f, [0.5, 6.6, 0], [0.12, 0.46, 2.1], pale)
  words(s, faceOf(f, [0.64, 6.6, 0]), 'BANK', { high: 0.7, colour: ink })
  slab(s, f, [0.4, DOOR.high + 0.62, 0], [0.12, 0.42, 1.5], ink)
  words(s, faceOf(f, [0.54, DOOR.high + 0.62, 0]), 'DISK 1', { high: 0.5, colour: hex(0x9dffb0) })
  for (const side of sides) slab(s, f, [0.2, DOOR.high / 2, side * (DOOR.wide + 0.08)], [0.32, DOOR.high / 2, 0.13], ink)
  slab(s, f, [0.2, DOOR.high, 0], [0.32, 0.13, DOOR.wide + 0.2], ink)
  for (const side of sides) slab(s, f, [-0.32, 3.9, side * 2.9], [0.12, 3.9, 0.2], raw, WOOD)
  slab(s, f, [-0.32, 6.2, 0], [0.1, 0.2, 2.7], raw, WOOD)
}

function undertaker(s: Sink, f: Frame = WORLD): void {
  const wall = hex(0x7a5470), trim = hex(0xeadbe4)
  boards(s, f, 0, 7.6, -4, 4, wall, 50)
  slab(s, f, [0.14, 7.75, 0], [0.52, 0.18, 4.34], trim)
  boards(s, f, 7.93, 8.9, -2.4, 2.4, wall, 61)
  slab(s, f, [0.08, 9, 0], [0.38, 0.14, 2.65], trim)
  // A round window with a lamp in it, and an urn on the top.
  lathe(s, at(f, [0.2, 8.42, 0], 0, 0, -Math.PI / 2), [[0, 0.44], [0.1, 0.44], [0.12, 0.32]], trim, 18)
  lathe(s, at(f, [0.24, 8.42, 0], 0, 0, -Math.PI / 2), [[0, 0.31], [0.02, 0.31]], lamplit, 14, STUFF.glow)
  lathe(s, at(f, [0, 9.1, 0]), [[0, 0.18], [0.18, 0.12], [0.34, 0.3], [0.48, 0.36], [0.62, 0.24], [0.72, 0.32], [0.78, 0.28], [0.86, 0.06]], trim, 14)
  slab(s, f, [0.27, 6.45, 0], [0.09, 0.62, 3.7], trim)
  words(s, faceOf(f, [0.38, 6.45, 0]), 'UNDERTAKER', { high: 0.85, colour: ink, wide: 7 })
  words(s, faceOf(f, [0.24, 5.3, 0]), 'closed. nobody died', { high: 0.46, colour: trim, wide: 6.6 })
  // The door is a lid, standing up, with six sides.
  const half: P2[] = [[-0.5, 0], [0.5, 0], [0.84, 2.9], [0.45, 3.95], [-0.45, 3.95], [-0.84, 2.9]]
  cutout(s, at(f, [0.24, 0.3, 0]), half.map(([a, b]): P2 => [a * 1.2, b * 1.02 - 0.03]), { thick: 0.16, front: trim, edge: trim, bevel: 0.04 })
  cutout(s, at(f, [0.34, 0.36, 0]), half, { thick: 0.12, front: dark, edge: dark, bevel: 0.05 })
  lathe(s, at(f, [0.42, 2.1, -0.5], 0, 0, -Math.PI / 2), [[0, 0.05], [0.1, 0.05], [0.12, 0.12], [0.2, 0.12], [0.24, 0.04]], gold, 20, STUFF.gloss)
  // A wreath that somebody has brought too early.
  wreath(s, at(f, [0.46, 3.05, 0]))
  for (const z of [-2.6, 2.6]) pane(s, f, 3, z, 0.72, 1.15, trim, hex(0xb898b4), z > 0 ? 1 : 0)
  battens(s, f, 7)
}

/** Laurel, tied round a hoop, with three paper roses; it hangs in the middle of its frame and looks along x. */
function wreath(s: Sink, f: Frame): void {
  const R = 0.37, n = 30, p = (a: number, r: number, out: number): V3 => atIn(f, [out, Math.sin(a) * r, -Math.cos(a) * r])
  tube(s, along(Array.from({ length: 15 }, (_, i) => p((i / 14) * 6.2832, R, 0)), () => 0.05, f.x), { c: hex(0x4b3a26), segs: 5 })
  for (let i = 0; i < n; i++) {
    // All of them go round the same way, one a little inwards, one outwards, one over the other.
    const a = (i / n) * 6.2832, side = [-0.5, 0.45, 0.02][i % 3]!, long = 0.27 + 0.07 * dice(i), lift = 0.05 + 0.035 * (i % 3), c = i % 3 === 2 ? hex(0x6aa653) : dice(i * 3) < 0.5 ? hex(0x4d8a4a) : hex(0x3c7746)
    const q = (u: number, w: number, out: number): V3 => p(a + (u * long * Math.cos(side)) / R + (w * Math.sin(side)) / R, R + u * long * Math.sin(side) - w * Math.cos(side), out)
    // Pointed at both ends, bent along its middle and hollow to both sides, and none of that has an edge.
    const at_ = (j: number, k: number): readonly [V3, V3] => {
      const u = j / 7, broad = 0.07 * Math.sin(Math.PI * u ** 0.8) * k, bow = Math.sin(Math.PI * u), o = q(u, broad, lift - 0.03 + 0.05 * u + bow * (k ? 0.022 : 0.045))
      const across = sub(q(u, 0.1, 0), q(u, 0, 0)), on = sub(q(u + 0.1, 0, 0), q(u - 0.1, 0, 0))
      return [o, unit(add(add(f.x, across, k * 5.5), on, (u - 0.45) * 6))]
    }
    for (const k of [1, -1]) for (let j = 0; j < 7; j++) {
      const [e, g, h, l] = [at_(j, 0), at_(j + 1, 0), at_(j + 1, k), at_(j, k)], dim = (v: number): RGB => tinted(c, (k > 0 ? 1.08 : 0.9) * (0.82 + 0.3 * (v / 7)))
      s.room(6)
      for (const [[v, n], row] of [[e, j], [g, j + 1], [h, j + 1], [e, j], [h, j + 1], [l, j]] as const) s.corner(v[0], v[1], v[2], n[0], n[1], n[2], dim(row), 0)
    }
  }
  // A rose: five petals that lean on a round heart.
  for (const a of [0.7, 2.6, 4.9]) {
    const o = p(a, R, 0.1)
    for (let k = 0; k < 5; k++) { const b = k * 1.2566 + a; puff(s, at({ ...f, o }, [0, Math.sin(b) * 0.055, Math.cos(b) * 0.055], 0, -b), [0.028, 0.044, 0.06], hex(k % 2 ? 0xfff1d0 : 0xf6dfb8), 14) }
    puff(s, at({ ...f, o }, [0.03, 0, 0]), [0.036, 0.042, 0.042], hex(0xffe0ac), 14)
  }
}

function saloon(s: Sink, f: Frame = WORLD): void {
  const wall = hex(0xe39a38), trim = canvas
  boards(s, f, 0, 7.7, -4, 4, wall, 70)
  // The top is one big round.
  const arc = (k: number, n = 18): P2[] => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI) * 3.92 * k, Math.sin((i / n) * Math.PI) * 1.75 * k])
  cutout(s, at(f, [0, 7.7, 0]), arc(1), { thick: 0.36, front: wall, back: raw, edge: raw, bevel: 0.05 })
  tube(s, along(arc(1).map(([a, b]) => atIn(f, [0.06, 7.7 + b, -a])), () => 0.21, f.x), { c: trim, segs: 6 })
  slab(s, f, [0.14, 7.7, 0], [0.36, 0.15, 4.14], trim)
  words(s, faceOf(f, [0.24, 8.45, 0]), 'SALOON', { high: 1, colour: hex(0x5a1d22), wide: 5.2 })
  // Bulbs round the name, as in a big town. Two are out.
  for (let i = 1; i < 14; i++) { const [a, b] = arc(0.86, 14)[i]!; puff(s, at(f, [0.24, 7.7 + b, -a]), [0.09, 0.09, 0.09], i === 4 || i === 11 ? hex(0x8a7a6a) : [2.1, 1.5, 0.75], 5, i === 4 || i === 11 ? STUFF.gloss : STUFF.glow) }
  // A striped roof of cloth on four posts. It hangs through between them, and its edge is cut in rounds.
  const n = 8, wide = 8.2 / n
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? trim : red, z0 = -4.1 + i * wide
    const P = (u: number, k: number): V3 => atIn(f, [0.2 + 2.35 * k, 6.1 - 0.75 * k - Math.sin(k * Math.PI) * 0.2 - Math.abs(Math.sin(((z0 + u * wide) / 2.05) * Math.PI)) * 0.13 * k, z0 + u * wide])
    for (let j = 0; j < 4; j++) for (const side of [1, -1]) {
      const [a, b] = [j / 4, (j + 1) / 4], up: V3 = [f.x[0] * 0.3 + f.y[0], f.x[1] * 0.3 + f.y[1], f.x[2] * 0.3 + f.y[2]]
      s.quad(P(0, a), P(0, b), P(1, b), P(1, a), [up[0] * side * 0.95, up[1] * side * 0.95, up[2] * side * 0.95], tinted(c, side > 0 ? 1 : 0.8), STUFF.cloth)
    }
    const edge: P2[] = [[-wide / 2, 0.02], ...Array.from({ length: 7 }, (_, k): P2 => [-Math.cos((k / 6) * Math.PI) * wide * 0.5, -0.2 - Math.sin((k / 6) * Math.PI) * 0.3]), [wide / 2, 0.02]]
    const g = P(0.5, 1)
    cutout(s, { ...f, o: g }, edge, { thick: 0.03, front: c, edge: c, stuff: STUFF.cloth })
  }
  for (const z of [-3.8, -1.75, 1.75, 3.8]) {
    lathe(s, at(f, [2.35, 0, z]), [[0, 0.19], [0.3, 0.19], [0.36, 0.12], [2, 0.15], [2.1, 0.1], [5.15, 0.1], [5.25, 0.16], [5.36, 0.16]], trim, 7, 0, 'none')
    beam(s, f, [2.35, 4.6, z], [2.35, 5.25, z + (z > 0 ? -0.55 : 0.55)], 0.06, trim)
  }
  // Two little doors that swing, over the light of the room.
  lamp(s, f, 2.35, 0, 1.3, 2.05)
  // Somebody at the bar, and a bottle.
  lathe(s, at(f, [0.23, 0.35, 0.45]), [[0, 0.24], [0.9, 0.24], [1.08, 0.15], [1.22, 0.25], [1.5, 0.21], [1.56, 0.4], [1.6, 0.2], [1.85, 0.16]], dark, 9)
  for (const side of sides) {
    slab(s, f, [0.3, 2.35, side * 1.4], [0.16, 2.1, 0.13], trim)
    const wing = at(side < 0 ? flip(f) : f, [0.36, 2.05, 1.26], 0.35)
    slab(s, wing, [0, 0, -0.6], [0.05, 0.85, 0.56], red)
    for (let i = 0; i < 4; i++) thin(s, at(wing, [0.06, -0.55 + i * 0.36, -0.6], 0, 0, 0.4), [0, 0, 0], [0.02, 0.13, 0.42], tinted(red, 1.25))
  }
  for (const z of [-2.75, 2.75]) pane(s, f, 2.6, z, 0.72, 1.05, trim, hex(0xd65a5a), z > 0 ? 1 : 0)
  battens(s, f, 7)
}

/** From far away: its colour, its shape, its name's board. */
const plain = (high: number, wall: RGB, trim: RGB, top: number, sign: RGB, y: number) => (s: Sink): void => {
  block(s, at(WORLD, [0, high * 0.41, 0]), [0.2, high * 0.41, 4], wall)
  block(s, at(WORLD, [0.1, high * 0.82, 0]), [0.45, 0.17, 4.3], trim)
  block(s, at(WORLD, [0, high * 0.9, 0]), [0.2, high * 0.08, top], wall)
  block(s, at(WORLD, [0.05, high * 0.98, 0]), [0.36, 0.14, top + 0.2], trim)
  block(s, at(WORLD, [0.28, y, 0]), [0.08, 0.7, 3.4], sign)
}
const DRAWS: Readonly<Record<House, readonly [draw: (s: Sink) => void, far: (s: Sink) => void]>> = {
  hotel: [(s) => hotel(s), plain(HIGH.hotel, red, canvas, 2.9, dark, 7.55)],
  bank: [(s) => bank(s), plain(HIGH.bank, hex(0x9fd0cd), hex(0xf1efe0), 2, ink, 5.3)],
  undertaker: [(s) => undertaker(s), plain(HIGH.undertaker, hex(0x7a5470), hex(0xeadbe4), 2.4, hex(0xeadbe4), 6.45)],
  saloon: [(s) => saloon(s), plain(HIGH.saloon, hex(0xe39a38), canvas, 3, hex(0xe39a38), 8)],
}
export const HOUSES = Object.fromEntries(Object.entries(DRAWS).map(([id, [draw, far]]) => [id, { id: `front ${id}`, floor: 'wood', draw, far, plain: 62, seen: 520 } satisfies Prop])) as unknown as Readonly<Record<House, Prop>>

/** The walk before a house, and a step down to the street: it lies there whether the house stands or not. */
export const WALK = { out: 2.6, high: 0.3 } as const
export function walk(s: Sink, f: Frame, wide = 4, seed = 1): void {
  const n = 12
  for (let i = 0; i < n; i++) {
    const k = seed * 9 + i, long = WALK.out / 2 + (dice(k) - 0.5) * 0.12
    const g = at(f, [WALK.out / 2 + 0.2 + (dice(k + 2) - 0.5) * 0.06, WALK.high / 2 - 0.1 - dice(k + 3) * 0.02, -wide + (i + 0.5) * (wide * 2 / n)], (dice(k + 4) - 0.5) * 0.015)
    block(s, g, [long, WALK.high / 2 + 0.1, wide / n - 0.018], tinted(mix3(honey, bare, 0.45), 0.84 + dice(k + 5) * 0.26), 0.05, PAINTED)
  }
}
/** A strut, one metre long along +x from its hinge. It is stretched to its length. */
export const STRUT: Prop = { id: 'front strut', draw: (s) => block(s, at(WORLD, [0.5, 0, 0]), [0.5, 0.15, 0.15], raw, 0.02, WOOD), seen: 300 }
