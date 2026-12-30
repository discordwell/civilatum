import { clamp, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { at } from '../paint'

// A traffic cone, one of thousands: orange rubber out of a mould, on a heavy black foot, scuffed all round where cars have been, and soft at its top. Somebody has given it a face:
// two halves of a table tennis ball, and a marker for the rest. It stands on y = 0 and looks along +x.

const none: V3 = [0, 0, 0], BEND: V3 = [0, 0.5, 0], EYE: V3 = [0.185, 0.958, 0.2], OUT = 0.36
/** How wide it is at that height. */
const wide = (y: number): number => 0.44 - 0.28 * (y - 0.2)
/** A square with round corners, as large as that. */
const slab = (r: number, corner: number): readonly (readonly [number, number])[] => [0, 1, 2, 3].flatMap((q) => [0.14, 0.86].map((i) => {
  const a = (q + i) * Math.PI * 0.5, k = r - corner
  return [(q === 0 || q === 3 ? k : -k) + corner * Math.cos(a), (q < 2 ? k : -k) + corner * Math.sin(a)] as const
}))
/** Its two lumps melt into a pear: this makes a cone of it again, with straight sides. */
const straight = ([x, y, z]: V3): V3 => { const r = Math.hypot(x, z) || 1, k = 1 + clamp((1.35 - y) / 0.05) * (wide(y) / r - 1); return r < wide(y) * 0.6 ? [x, y, z] : [x * k, y, z * k] }
type Bone = 'foot' | 'top' | 'eyeR' | 'eyeL'
type Part = Skin<Bone, 'orange' | 'white' | 'black'>
const shell: Part = {
  stuff: 'rubber', paint: ['orange', 'white'], bone: 'foot', soft: 0.3, warp: straight, seam: (p) => p[2],
  // Two bands of white, glued on.
  patch: (p) => Math.min(Math.abs(p[1] - 0.655) - 0.105, Math.abs(p[1] - 1.055) - 0.085),
  worn: (p) => { const a = Math.atan2(p[2], p[0]); return 0.7 * clamp((p[1] - 1.31) / 0.05) - 0.85 * clamp(1.25 - Math.abs(p[1] - 0.34 - 0.07 * Math.sin(a * 2)) / 0.2) * clamp(0.75 + 0.6 * Math.sin(a * 3 + 0.6)) * clamp(1.15 - 1.05 * Math.cos(a)) - 0.35 * clamp(1 - Math.abs(p[1] - 0.9) / 0.3) * clamp(Math.sin(a * 2 - 1)) },
  lumps: [
    { at: [0, 0.14, 0], to: [0, 0.52, 0], r: wide(0.14), thin: wide(0.52) }, { at: [0, 0.52, 0], to: [0, 1.33, 0], r: wide(0.52), thin: wide(1.33), bone: 'top' },
    { at: [0, -0.36, 0], r: [1, 0.5, 1], box: 0.01, cut: true, soft: 0.02 }, { at: [0, 1.88, 0], r: [1, 0.5, 1], box: 0.01, cut: true, soft: 0.04 },
  ],
}
/** What both of them stand on, and the hole at the top. */
const rest: readonly Part[] = [
  // One looks into it from above.
  { stuff: 'dark', paint: 'black', bone: 'top', near: 1, lathe: { at: [0, 1.381, 0], axis: [0, 1, 0], rows: [[0, 0.066], [0.002, 0.001]], sides: 16 } },
  { stuff: 'rubber', paint: 'orange', bone: 'foot', near: 1, worn: (p) => 0.4 * clamp((Math.max(Math.abs(p[0]), Math.abs(p[2])) - 0.43) / 0.05) - 0.5 * clamp(Math.sin(p[0] * 5 + p[2] * 3)), sheet: { at: [0, 0.175, 0], out: [0, 1, 0], up: [1, 0, 0], outline: slab(0.485, 0.07), thick: 0.085 } },
  { stuff: 'rubber', paint: 'black', bone: 'foot', worn: (p) => 0.34 * clamp((Math.max(Math.abs(p[0]), Math.abs(p[2])) - 0.46) / 0.05), sheet: { at: [0, 0.075, 0], out: [0, 1, 0], up: [1, 0, 0], outline: slab(0.535, 0.075), thick: 0.15 } },
]
const paints = { orange: 0xff5a17, white: 0xfff1dc, black: 0x2c2838 }, bones = { foot: none, top: BEND, eyeR: [0, 0, 0.5], eyeL: [0, 0, -0.5] } as const
const plan = { cell: 0.085, reach: 1.45, bones, paints }
export const CONE = figure<Bone, keyof typeof paints>({
  ...plan, id: 'cone', face: { at: none, out: 0, size: 0.2, tall: 0.2, dots: true, real: true, mouth: { at: [wide(0.655), 0.655, 0], wide: 0.145 } },
  skins: [shell, ...rest, ...[1, -1].map((k): Part => ({ stuff: 'eye', paint: 'white', bone: k > 0 ? 'eyeR' : 'eyeL', table: 'eye', bead: { at: [0, 0, 0.5 * k], r: [0.205, 0.222, 0.19], out: [1, 0, 0] } }))],
})
/** From band to band, each turned by itself: where a cone lies about as a thing its colours would run into each other from corner to corner. */
const band = (from: number, to: number, paint: 'orange' | 'white', end: readonly (readonly [number, number])[] = []): Part => ({
  stuff: 'rubber', paint, bone: 'foot', seam: (p) => p[2], worn: (p) => -0.8 * clamp(1.2 - Math.abs(p[1] - 0.36) / 0.2) * clamp(0.75 + 0.6 * Math.sin(Math.atan2(p[2], p[0]) * 3 + 0.6)), lathe: { at: none, axis: [0, 1, 0], rows: [[from, wide(from)], [(from + to) / 2, wide((from + to) / 2)], [to, wide(to)], ...end], sides: 28 },
})
/** One nobody has drawn on. */
export const BLANK = figure<Bone, keyof typeof paints>({ ...plan, id: 'blank', skins: [band(0.17, 0.55, 'orange'), band(0.55, 0.76, 'white'), band(0.76, 0.97, 'orange'), band(0.97, 1.14, 'white'), band(1.14, 1.35, 'orange', [[1.375, 0.108], [1.381, 0.092], [1.381, 0.06]]), ...rest] })

export interface Coned {
  /** How far it is bent over, in radians: to where it looks, and to its right. */
  bend?: readonly [ahead: number, right: number]
  /** Its eyes roll: in turns, one this way round and one that way. */
  roll?: number
  /** One of them has slipped, in metres. */
  loose?: number
  mien?: Mien
}
/** Returns its top, as it is bent: upright in it, its middle where the bend is. */
export function coned(s: Sink, foot: Frame, { bend: [ahead, right] = [0, 0], roll = 0, loose = 0, mien = {} }: Coned = {}): Frame {
  const top = at(foot, BEND, 0, right, -ahead)
  const eye = (k: number): Frame => at(top, [EYE[0], EYE[1] - BEND[1] + k * loose, EYE[2] * k], -k * OUT, roll * k * Math.PI * 2)
  show(s, CONE, { foot, top, eyeR: eye(1), eyeL: eye(-1) }, { smile: 0.7, ...mien })
  return top
}
export const blank = (s: Sink, foot: Frame): void => show(s, BLANK, { foot, top: at(foot, BEND) })
