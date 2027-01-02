import { add, clamp, unit, type V3 } from '../../../deadwatch/ending/mesh'
import type { Lump } from '../../cast/craft/clay'
import { figure, type Skin } from '../../cast/craft/figure'
import { skinOf } from './kit'

// The smallest ones, each larger than life so that he has a face: ladybird, bee, three butterflies, grasshopper, ant. Each looks along +x and stands on y 0. They come in tens, so they are drawn as herds (meadow.ts), and have a few
// bones each and a plain net for whoever is far away (`afar`).

type Wings = 'wingR' | 'wingL'
const legs = <B extends string, P extends string>(bone: B, paint: P, hips: readonly (readonly [x: number, z: number])[], y: number, out: number, r: number, reach: readonly number[] = [0.5, 0, -0.5]): Skin<B, P>[] =>
  hips.map(([x, z], i) => ({ stuff: 'chitin', paint, bone, pair: true, near: 1, worn: 0.5, line: { path: (t: number): V3 => { const u = clamp(t * 1.15), k = u * out; return [x + reach[i]! * k * 0.9, y * (1 - u) + 0.6 * y * Math.sin(u * 3.1), z + k * 0.86] }, r: (t: number) => r * (1 - 0.5 * t), steps: 7, sides: 5 } }) as Skin<B, P>)
const feelers = <B extends string, P extends string>(bone: B, paint: P, at: V3, way: V3, long: number, r: number, club = 1): Skin<B, P> => ({ stuff: 'chitin', paint, bone, pair: true, near: 1, worn: 0.4, line: { path: (t) => add(add(at, unit(way), long * t), [0, 1, 0], -0.22 * long * t * t), r: (t) => r * (1 - 0.35 * t) * (t > 0.78 ? club : 1), steps: 9, sides: 5 } })

// ---- the ladybird

/** Seven of them: one across the seam, three on each side. Her armour opens along that seam. */
const SPOTS: readonly V3[] = [[0.34, 0.78, 0], [0.22, 0.6, 0.42], [-0.16, 0.76, 0.3], [-0.44, 0.42, 0.36]]
const DOME: readonly Lump[] = [{ at: [-0.08, 0.3, 0], r: [0.66, 0.6, 0.56] }], cut = (p: V3): number => 0.2 - p[1]
const caseR = (side: 1 | -1): Skin<'body' | 'head' | 'eyes' | 'caseR' | 'caseL' | Wings, 'red' | 'black' | 'white' | 'iris' | 'glass' | 'vein'> => ({
  stuff: 'chitin', paint: ['red', 'black'], bone: side > 0 ? 'caseR' : 'caseL', table: 'case', soft: 0.05, lumps: DOME as Lump<'caseR'>[], carve: (p) => Math.max(cut(p), -p[2] * side + 0.004, p[0] - 0.42),
  patch: (p) => Math.min(...SPOTS.map(([x, y, z]) => Math.hypot(p[0] - x, p[1] - y, Math.abs(p[2]) - z))) - 0.125 - 0.012 * Math.sin(p[0] * 19), seam: (p) => Math.abs(p[2]) - 0.012, worn: 0,
})
export const LADYBIRD = figure({
  id: 'alp.ladybird', cell: 0.05, folds: 0.4, easy: 0.3, reach: 1.1,
  bones: { body: [0, 0, 0], head: [0.42, 0.34, 0], eyes: [0.42, 0.34, 0], caseR: [0.4, 0.66, 0.05], caseL: [0.4, 0.66, -0.05], wingR: [0.3, 0.6, 0.1], wingL: [0.3, 0.6, -0.1] },
  paints: { red: 0xc22a17, black: 0x17120f, white: 0xf0e8d6, iris: 0x2a1a10, glass: 0xcdbf9e, vein: 0x5a4a34 },
  skins: [
    { stuff: 'chitin', paint: 'black', bone: 'body', worn: 0.5, soft: 0.1, lumps: [{ at: [-0.08, 0.26, 0], r: [0.6, 0.42, 0.5] }], carve: (p) => 0.12 - p[1] },
    caseR(1), caseR(-1),
    // The shield behind her head, with two white patches; and her face.
    { stuff: 'chitin', paint: ['black', 'white'], bone: 'head', worn: 0, soft: 0.06, patch: (p) => Math.hypot(p[0] - 0.5, (p[1] - 0.42) * 0.8, Math.abs(p[2]) - 0.35) - 0.13, lumps: [{ at: [0.42, 0.34, 0], r: [0.24, 0.3, 0.42] }] },
    { stuff: 'chitin', paint: 'black', bone: 'head', worn: 0.2, soft: 0.06, lumps: [{ at: [0.62, 0.33, 0], r: [0.2, 0.22, 0.27] }, { at: [0.76, 0.24, 0], r: [0.09, 0.09, 0.13] }] },
    { stuff: 'pearl', paint: ['black', 'iris'], bone: 'eyes', pair: true, table: 'eye', worn: -1, bead: { at: [0.72, 0.42, 0.165], r: [0.105, 0.115, 0.075], out: [0.72, 0.2, 0.66] } },
    feelers('head', 'black', [0.76, 0.42, 0.08], [0.8, 0.5, 0.5], 0.26, 0.018, 1.9),
    ...legs('body', 'black', [[0.3, 0.3], [0, 0.36], [-0.3, 0.3]], 0.2, 0.36, 0.036),
    { stuff: 'wing', paint: 'glass', bone: 'wingR', pair: true, aside: true, table: 'wing', worn: 0.62, seam: (p) => Math.min(Math.abs(p[2] - 0.3 - (0.3 - p[0]) * 0.2), Math.abs(p[2] - 0.62 - (0.3 - p[0]) * 0.34)), sheet: { at: [-0.12, 0.62, 0.62], out: [0, 1, 0], up: [0.2, 0, 1], outline: Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return [Math.cos(a) * 0.3 * (1 + 0.25 * Math.sin(a)), Math.sin(a) * 0.66] as const }), thick: 0.012 } },
  ],
  afar: [
    { stuff: 'chitin', paint: 'red', bone: 'body', lathe: { at: [-0.08, 0.16, 0], axis: [0, 1, 0], rows: [[0, 0.6], [0.3, 0.55], [0.62, 0.28], [0.74, 0.02]], sides: 9 } },
    { stuff: 'chitin', paint: 'black', bone: 'head', line: { path: (t) => [0.4 + 0.42 * t, 0.32, 0], r: (t) => 0.3 - 0.12 * t, steps: 2, sides: 6 } },
  ],
})

// ---- the bee

type BeeBone = 'body' | 'belly' | 'head' | Wings
const FUZZ: readonly Lump<BeeBone>[] = [{ at: [0.08, 0.46, 0], r: [0.27, 0.25, 0.25] }]
export const BEE = figure({
  id: 'alp.bee', cell: 0.036, folds: 0.28, easy: 0.3, // her fur is only in the finest net: she gets that one from four metres on
  reach: 0.95,
  bones: { body: [0.08, 0.46, 0], belly: [-0.16, 0.42, 0], head: [0.3, 0.42, 0], wingR: [0.1, 0.66, 0.1], wingL: [0.1, 0.66, -0.1] },
  paints: { gold: 0xd99f3c, brown: 0x46301c, tips: 0xf6d98c, black: 0x15100c, iris: 0x2c1a10, glass: 0xd8d0bc, load: 0xe8a81c, vein: 0x5d4a30 },
  skins: [
    { stuff: 'pelt', paint: ['gold', 'gold', 'tips'], bone: 'body', soft: 0.05, lumps: FUZZ, hair: { sheer: true, many: 1300, long: 0.12, wide: 0.021, stands: 0.62, wild: 0.5, way: () => [-1, 0.2, 0] } },
    // Rings, brown and gold, each a little hairy.
    { stuff: 'pelt', paint: ['gold', 'brown', 'tips'], bone: 'belly', soft: 0.05, patch: (p) => Math.sin((p[0] + 0.02) * 31) * 0.05 + 0.012 + (p[0] + 0.2) * 0.05, lumps: [{ at: [-0.36, 0.38, 0], r: [0.34, 0.22, 0.225], turn: [0, 0, 0.22] }], hair: { sheer: true, many: 700, long: 0.06, wide: 0.015, stands: 0.35, wild: 0.3, way: () => [-1, 0, 0] } },
    { stuff: 'pelt', paint: ['brown', 'brown', 'tips'], bone: 'head', soft: 0.05, lumps: [{ at: [0.38, 0.4, 0], r: [0.13, 0.17, 0.18] }], hair: { sheer: true, many: 170, long: 0.055, wide: 0.014, stands: 0.6, wild: 0.4, way: (p) => [-1, p[1] - 0.4, p[2]] } },
    { stuff: 'pearl', paint: ['brown', 'iris'], bone: 'head', pair: true, table: 'eye', worn: -1, bead: { at: [0.42, 0.44, 0.115], r: [0.075, 0.11, 0.065], out: [0.62, 0.12, 0.76] } },
    feelers('head', 'black', [0.49, 0.45, 0.04], [0.8, 0.55, 0.4], 0.22, 0.013),
    ...legs('body', 'black', [[0.2, 0.12], [0.06, 0.15], [-0.08, 0.13]], 0.26, 0.3, 0.026, [0.6, 0, -0.7]),
    // What she carries on her hind legs.
    { stuff: 'pelt', paint: 'load', bone: 'body', pair: true, near: 1, lumps: [{ at: [-0.18, 0.17, 0.27], r: [0.1, 0.085, 0.07] }], cell: 0.8, soft: 0.02, rough: (p) => 0.008 * Math.sin(p[0] * 60) * Math.sin(p[1] * 55) },
    ...([[-0.12, 0.42, 0.36, 0.15, 0.1], [-0.3, 0.32, 0.25, 0.12, -0.35]] as const).map(([x, z, long, wide, turn]): Skin<BeeBone, 'glass'> => ({ stuff: 'wing', paint: 'glass', bone: 'wingR', pair: true, aside: true, table: 'wing', worn: 0.72,
      seam: (p) => Math.min(Math.abs(p[2] - 0.2 + (p[0] - 0.1) * 0.5), Math.abs(p[0] + 0.1 + (p[2] - 0.3) * 0.7)), sheet: { at: [x, 0.665, z], out: [0, 1, 0], up: [turn, 0, 1], outline: Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return [Math.cos(a) * wide * (1 + 0.3 * Math.sin(a)), Math.sin(a) * long] as const }), thick: 0.008 } })),
  ],
  afar: [
    { stuff: 'pelt', paint: ['gold', 'brown'], bone: 'body', patch: (p) => Math.sin(p[0] * 24) * 0.05, line: { path: (t) => [0.48 - 1.1 * t, 0.42 - 0.06 * t, 0], r: (t) => 0.24 * Math.sqrt(Math.max(0.03, 1 - (2 * t - 1) ** 2)), steps: 6, sides: 6 } },
    { stuff: 'wing', paint: 'glass', bone: 'wingR', pair: true, line: { path: (t) => [0.02 - 0.2 * t, 0.66, 0.1 + 0.55 * t], r: 0.012, wide: () => 10, steps: 1, sides: 4 } },
  ],
})

// ---- three butterflies

type FlyBone = 'body' | 'foreR' | 'foreL' | 'hindR' | 'hindL'
type FlyPaint = 'wing' | 'edge' | 'mark' | 'body' | 'tips' | 'black' | 'iris'
/** The outline of a wing from its root round, z out and x ahead: some points, joined softly. */
const outline = (points: readonly (readonly [x: number, z: number])[], many = 30): readonly (readonly [number, number])[] => Array.from({ length: many }, (_, i) => {
  const u = (i / many) * points.length, k = Math.floor(u), f = u - k, at = (n: number) => points[(k + n + points.length) % points.length]!, [a, b, c, d] = [at(-1), at(0), at(1), at(2)]
  return [0, 1].map((j) => b[j]! + 0.5 * f * (c[j]! - a[j]! + f * (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]! + f * (3 * (b[j]! - c[j]!) + d[j]! - a[j]!)))) as unknown as readonly [number, number]
})
const FORE = [[0, 0], [0.2, 0.28], [0.52, 0.86], [0.44, 1.08], [0.16, 1.04], [-0.1, 0.78], [-0.16, 0.36]] as const, HIND = [[0, 0], [0.02, 0.4], [-0.1, 0.74], [-0.42, 0.84], [-0.74, 0.62], [-0.72, 0.28], [-0.36, 0.06]] as const
interface Kind { id: string; paints: Record<FlyPaint, number>; patch(x: number, z: number, hind: boolean, rim: number): number; band(x: number, z: number, hind: boolean, rim: number): number; size: number }
function butterfly({ id, paints, patch, band, size }: Kind) {
  // How far a point of a wing is from its rim, about.
  const rimOf = (points: readonly (readonly [number, number])[]) => (x: number, z: number): number => Math.min(...points.map(([a, b], i) => { const [c, d] = points[(i + 1) % points.length]!, l = Math.hypot(c - a, d - b) || 1e-6, t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / (l * l)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) }))
  const wing = (bone: 'foreR' | 'hindR', points: readonly (readonly [number, number])[]): Skin<FlyBone, FlyPaint> => {
    const line = outline(points), hind = bone === 'hindR', rim = rimOf(line)
    // One reads its colours at its corners, and a sheet has them only at its rim: so it is laid out as a net.
    return { stuff: 'wing', paint: ['wing', 'edge', 'mark'], bone, pair: true, aside: true, table: bone, soft: 0.004, cell: 0.62, worn: 0,
      lumps: [{ at: [hind ? -0.35 : 0.16, 0.5, hind ? 0.42 : 0.55], r: [0.75, 0.017, 0.75], box: 0.008 }], carve: (p) => (inside(line, p[0], p[2]) ? -1 : 1) * rim(p[0], p[2]),
      patch: (p) => patch(p[0], p[2], hind, rim(p[0], p[2])), band: (p) => band(p[0], p[2], hind, rim(p[0], p[2])),
      seam: (p) => { const a = Math.atan2(p[0], p[2] + 0.02), n = (hind ? 5.4 : 6.2) * a; return Math.abs(n - Math.round(n)) * Math.hypot(p[0], p[2]) * 0.16 } }
  }
  return figure({
    id, cell: 0.055, folds: 0.25, easy: 0.3, reach: 1.35 * size,
    bones: { body: [0, 0.5, 0], foreR: [0.06, 0.52, 0.03], foreL: [0.06, 0.52, -0.03], hindR: [-0.02, 0.51, 0.03], hindL: [-0.02, 0.51, -0.03] },
    paints,
    skins: [
      { stuff: 'pelt', paint: ['body', 'body', 'tips'], bone: 'body', soft: 0.05, cell: 0.6, lumps: [{ at: [0.06, 0.5, 0], r: [0.16, 0.085, 0.085] }, { at: [-0.1, 0.49, 0], to: [-0.56, 0.44, 0], r: 0.058, thin: 0.035 }, { at: [0.24, 0.51, 0], r: 0.072 }], hair: { sheer: true, many: 260, long: 0.07, wide: 0.013, stands: 0.5, wild: 0.4, way: () => [-1, 0, 0] } },
      { stuff: 'pearl', paint: ['body', 'iris'], bone: 'body', pair: true, table: 'eye', worn: -1, bead: { at: [0.275, 0.525, 0.052], r: [0.04, 0.045, 0.034], out: [0.5, 0.1, 0.8] } },
      feelers('body', 'black', [0.29, 0.56, 0.02], [0.8, 0.5, 0.42], 0.42, 0.009, 2.4),
      ...legs('body', 'black', [[0.12, 0.05], [0.02, 0.05]], 0.46, 0.2, 0.011, [0.6, -0.3]),
      wing('foreR', FORE), wing('hindR', HIND),
    ],
    afar: [
      { stuff: 'wing', paint: 'wing', bone: 'foreR', pair: true, line: { path: (t) => [0.02 + 0.3 * t, 0.52, 0.03 + 0.92 * t], r: 0.012, wide: () => 21, steps: 1, sides: 4 } },
      { stuff: 'wing', paint: 'wing', bone: 'hindR', pair: true, line: { path: (t) => [-0.1 - 0.36 * t, 0.51, 0.03 + 0.62 * t], r: 0.012, wide: () => 22, steps: 1, sides: 4 } },
      { stuff: 'pelt', paint: 'body', bone: 'body', line: { path: (t) => [0.3 - 0.86 * t, 0.5, 0], r: 0.06, steps: 1, sides: 4 } },
    ],
  })
}
function inside(line: readonly (readonly [number, number])[], x: number, z: number): boolean {
  let in_ = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [a, b] = line[i]!, [c, d] = line[j]!; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) in_ = !in_ }
  return in_
}
const dot = (x: number, z: number, a: number, b: number, r: number): number => Math.hypot(x - a, z - b) - r
/** The blue of a clear morning with a white hem; the tortoiseshell, with flags of black and cream, and dark where the hind wings begin; and the one of the high Alps, white as paper with red eyes. */
export const BUTTERFLIES = [
  butterfly({ id: 'alp.blue', size: 0.8, paints: { wing: 0x4f7fd0, edge: 0x23222c, mark: 0xf1efe6, body: 0x6f7d9c, tips: 0xc9d3e6, black: 0x17151a, iris: 0x17151a }, patch: (_x, _z, _h, rim) => rim - 0.07, band: (_x, _z, _h, rim) => rim - 0.026 }),
  butterfly({ id: 'alp.fox', size: 1, paints: { wing: 0xcf5f1c, edge: 0x241a16, mark: 0xeac67a, body: 0x5a3c26, tips: 0xb08a5a, black: 0x17120f, iris: 0x17120f },
    patch: (x, z, hind, rim) => Math.min(rim - 0.065 - 0.02 * Math.sin((x - z) * 24), hind ? Math.hypot(x, z) - 0.4 - 0.035 * Math.sin(Math.atan2(-x, z) * 9) : Math.min(dot(x, z, 0.26, 0.42, 0.075), dot(x, z, 0.4, 0.68, 0.07), dot(x, z, 0.12, 0.62, 0.05), dot(x, z, 0.06, 0.4, 0.06))),
    band: (x, z, hind) => (hind ? 1 : Math.min(dot(x, z, 0.33, 0.55, 0.045), dot(x, z, 0.45, 0.83, 0.05), dot(x, z, 0.02, 0.5, 0.04))) }),
  butterfly({ id: 'alp.apollo', size: 1.1, paints: { wing: 0xe9e6da, edge: 0x3a3836, mark: 0xc23a24, body: 0x5c564e, tips: 0xb7b0a2, black: 0x1b1917, iris: 0x1b1917 },
    patch: (x, z, hind, rim) => (hind ? Math.min(Math.abs(dot(x, z, -0.32, 0.52, 0.105)) - 0.022, Math.abs(dot(x, z, -0.52, 0.3, 0.085)) - 0.02) : Math.min(dot(x, z, 0.3, 0.44, 0.07), dot(x, z, 0.42, 0.72, 0.055), dot(x, z, 0.2, 0.7, 0.05), dot(x, z, -0.04, 0.62, 0.055), Math.abs(rim - 0.09) - 0.02)),
    band: (x, z, hind) => (hind ? Math.min(dot(x, z, -0.32, 0.52, 0.085), dot(x, z, -0.52, 0.3, 0.066)) : 1) }),
] as const

// ---- the grasshopper, who is gone. Dull as a dry leaf, and what makes one know him is drawn on him: the saddle behind his head, the long wing cases that lie over his back like a roof, and the herringbone on his thighs. (Smooth and bright he had been a locust of rubber: an art director, 2027-01-02.)

type Hop = 'body' | 'head' | 'thighR' | 'thighL' | 'shinR' | 'shinL'
const LONG: readonly Lump<Hop>[] = [{ at: [0.22, 0.52, 0], r: [0.26, 0.2, 0.15] }, { at: [-0.1, 0.5, 0], to: [-0.95, 0.42, 0], r: 0.15, thin: 0.06 }], MUG: readonly Lump<Hop>[] = [{ at: [0.52, 0.52, 0], r: [0.17, 0.22, 0.145], bone: 'head', turn: [0, 0, 0.35] }, { at: [0.6, 0.38, 0], r: [0.08, 0.11, 0.09], bone: 'head' }]
const mug = skinOf(MUG, 0.08)
export const GRASSHOPPER = figure({
  id: 'alp.grasshopper', cell: 0.045, folds: 0.4, easy: 0.5, reach: 1.3,
  bones: { body: [0, 0, 0], head: [0.4, 0.5, 0], thighR: [0, 0, 0], thighL: [0, 0, 0], shinR: [0, 0, 0], shinL: [0, 0, 0] },
  paints: { green: 0x66883a, pale: 0xb4b577, brown: 0x6b5230, dark: 0x564020, vein: 0x4c3a22, black: 0x18140e, iris: 0x6a3a18 },
  skins: [
    { stuff: 'chitin', paint: ['green', 'pale', 'dark'], bone: 'body', worn: 1, soft: 0.05, lumps: LONG, patch: (p) => p[1] - 0.4 + 0.015 * Math.sin(p[0] * 44), band: (p) => Math.abs(p[1] - 0.5 + 0.05 * p[0]) - 0.03, seam: (p) => (p[0] > 0.02 ? 1 : ((((p[0] + 2) * 9) % 1) - 0.5) * 0.11) },
    { stuff: 'chitin', paint: ['green', 'pale', 'dark'], bone: 'head', worn: 1, soft: 0.08, lumps: MUG, patch: (p) => p[1] - 0.4, band: (p) => Math.max(Math.abs(p[1] - 0.52) - 0.022, p[0] - 0.52) },
    // The saddle: its hem stands off his sides, and a keel runs along it.
    { stuff: 'chitin', paint: ['green', 'pale', 'dark'], bone: 'body', worn: 1, soft: 0.03, lumps: [{ at: [0.2, 0.53, 0], r: [0.235, 0.215, 0.172] }, { at: [0.2, 0.72, 0], r: [0.22, 0.045, 0.03] }], carve: (p) => Math.max(0.4 - 0.5 * Math.abs(p[0] - 0.2) - p[1], p[0] - 0.4, 0.0 - p[0]), patch: (p) => 0.018 - Math.abs(Math.abs(p[2]) - 0.075 - 0.1 * Math.abs(p[0] - 0.2)), band: (p) => Math.abs(p[1] - 0.52) - 0.028, seam: (p) => Math.min(Math.abs(p[0] - 0.23), Math.abs(p[0] - 0.31)) },
    // His wing cases, longer than he is.
    { stuff: 'wing', paint: ['brown', 'green', 'vein'], bone: 'body', pair: true, table: 'case', worn: 0, soft: 0.02, lumps: [{ at: [0.08, 0.63, 0.085], to: [-1.12, 0.47, 0.05], r: 0.105, thin: 0.06 }], carve: (p) => 0.075 + 0.02 * p[0] - p[2] - 0.55 * Math.max(0, 0.66 + 0.13 * (p[0] - 0.08) - p[1]),
      patch: (p) => p[1] - 0.6 - 0.13 * p[0], band: (p) => Math.hypot((((p[0] + 2) * 5.5) % 1) - 0.5, (p[1] - 0.53 - 0.13 * p[0]) * 14) - 0.24, seam: (p) => { const v = (p[1] - 0.13 * p[0]) * 34; return Math.min(Math.abs(v - Math.round(v)) / 34, Math.abs((((p[0] + 2) * 15 + Math.floor(v) * 0.37) % 1) - 0.5) / 15) } },
    { stuff: 'dark', paint: 'black', bone: 'head', near: 1, line: { path: (t) => { const u = t * 2 - 1; return mug([1, 0.35 + 0.018 * u * u, u * 0.12], [-1, 0, -u * 0.1], 0.002) }, r: 0.007, steps: 10, sides: 5 } },
    { stuff: 'pearl', paint: ['green', 'iris'], bone: 'head', pair: true, table: 'eye', worn: 1, bead: { at: [0.55, 0.6, 0.115], r: [0.068, 0.095, 0.055], out: [0.45, 0.12, 0.85] } },
    feelers('head', 'brown', [0.62, 0.68, 0.04], [0.9, 0.5, 0.35], 0.85, 0.012),
    ...legs('body', 'green', [[0.34, 0.1], [0.12, 0.12]], 0.42, 0.34, 0.03, [0.6, -0.1]),
    { stuff: 'chitin', paint: ['green', 'pale', 'dark'], bone: 'thighR', pair: true, table: 'thigh', worn: 1, soft: 0.04, patch: (p) => 0.075 - 0.07 * p[0] - Math.abs(p[1]), band: (p) => 0.6 - p[0], seam: (p) => (p[0] > 0.56 ? 1 : Math.abs((((p[0] * 15 + Math.abs(p[1]) * 9) % 1) + 1) % 1 - 0.5) / 15), lumps: [{ at: [0.06, 0, 0], r: [0.17, 0.125, 0.07] }, { at: [0.1, 0, 0], to: [0.66, 0, 0], r: 0.088, thin: 0.034 }, { at: [0.7, 0, 0], r: [0.055, 0.05, 0.045] }] },
    { stuff: 'chitin', paint: 'brown', bone: 'shinR', pair: true, table: 'shin', worn: 1, line: { path: (t) => [0.76 * t, 0, 0], r: (t) => 0.03 - 0.012 * t, steps: 5, sides: 5 } },
  ],
})

// ---- the ant

export const ANT = figure({
  id: 'alp.ant', cell: 0.03, folds: 0.2, easy: 0.35, reach: 0.62,
  bones: { body: [0, 0.2, 0], legsR: [0, 0.2, 0], legsL: [0, 0.2, 0] },
  paints: { brown: 0x4a2314, black: 0x1a100c, iris: 0x120c0a },
  skins: [
    { stuff: 'chitin', paint: ['brown', 'black'], bone: 'body', worn: 0.15, soft: 0.022, patch: (p) => p[0] + 0.13, lumps: [{ at: [-0.27, 0.23, 0], r: [0.17, 0.125, 0.12] }, { at: [-0.1, 0.19, 0], r: [0.045, 0.06, 0.035] }, { at: [0.03, 0.2, 0], r: [0.11, 0.065, 0.06] }, { at: [0.22, 0.24, 0], r: [0.105, 0.09, 0.1] }] },
    { stuff: 'pearl', paint: ['black', 'iris'], bone: 'body', pair: true, table: 'eye', worn: -1, bead: { at: [0.26, 0.275, 0.07], r: [0.032, 0.036, 0.022], out: [0.7, 0.2, 0.7] } },
    feelers('body', 'black', [0.3, 0.28, 0.03], [0.7, 0.75, 0.5], 0.22, 0.01, 1.5),
    { stuff: 'chitin', paint: 'black', bone: 'body', pair: true, near: 1, line: { path: (t) => [0.3 + 0.09 * t, 0.2, 0.045 - 0.04 * t * t], r: (t) => 0.017 * (1 - 0.6 * t), steps: 5, sides: 5 } },
    ...([1, -1] as const).flatMap((k) => ([[0.08, 0.7], [0.02, 0.05], [-0.04, -0.75]] as const).map(([x, a]): Skin<'body' | 'legsR' | 'legsL', 'black'> => ({ stuff: 'chitin', paint: 'black', bone: k > 0 ? 'legsR' : 'legsL', worn: 0.4, line: { path: (t) => [x + Math.sin(a) * 0.3 * t, 0.2 + 0.3 * t - 0.5 * t * t, k * (0.04 + Math.cos(a) * 0.3 * t)], r: (t) => 0.014 * (1 - 0.5 * t), steps: 6, sides: 4 } }))),
  ],
  afar: [
    { stuff: 'chitin', paint: 'brown', bone: 'body', line: { path: (t) => [0.32 - 0.76 * t, 0.22, 0], r: (t) => 0.05 + 0.06 * Math.abs(Math.cos(t * 5)), steps: 6, sides: 5 } },
  ],
})
