import { add, atIn, clamp, dot, hex, len, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blink } from '../../../cast/craft/alive'
import { type Lump, type Sheet } from '../../../cast/craft/clay'
import { elbowOf, figure, show, type Figure, type Mien, type Skin } from '../../../cast/craft/figure'
import type { Leaf } from '../../../cast/craft/plant'
import { at } from '../../../cast/paint'
import { aimed, eyeOf, hinge, opens, spun, type Eye } from './eyes'

// Hens, and a cock. They are what is left of the dinosaurs, 6.7 metres high, and they know it. They look along +x, the origin is the ground between their feet. Every feather is one: with a shaft, at its own angle,
// over the next one; on the neck they are narrow, on the back broad, the wing is folded in three storeys. Hen and cock have the same bones and are made by the same hand (`bird`).

type Bone = 'body' | 'neck1' | 'neck2' | 'head' | 'jaw' | 'comb' | 'wattleR' | 'wattleL' | 'lidR' | 'lidL' | 'wingR' | 'wingL' | 'tail' | 'legR' | 'legL' | 'shankR' | 'shankL' | 'footR' | 'footL' | 'toesR' | 'toesL'
type Paint = 'main' | 'lace' | 'spot' | 'neck' | 'tail' | 'red' | 'beak' | 'leg' | 'iris' | 'rim'
type S = Skin<Bone, Paint>
type L = Lump<Bone>
const none: V3 = [0, 0, 0]
const smooth = (v: number): number => { const u = clamp(v); return u * u * (3 - 2 * u) }
const both = <T>(f: (k: 1 | -1) => T[]): T[] => [...f(1), ...f(-1)]

const BASE: V3 = [1.3, 4.2, 0], MID: V3 = [1.78, 4.9, 0], HEAD: V3 = [2.12, 5.62, 0], WING: V3 = [1.05, 4.05, 1.12], TAIL: V3 = [-1.85, 4.35, 0], HIP: V3 = [-0.1, 2.55, 0.62]
const REST: Record<Bone, V3> = {
  body: [0, 3.3, 0], neck1: BASE, neck2: MID, head: HEAD, jaw: [2.55, 5.62, 0], comb: [2.35, 6.12, 0], wattleR: [2.68, 5.42, 0.12], wattleL: [2.68, 5.42, -0.12], lidR: none, lidL: none, wingR: WING, wingL: [WING[0], WING[1], -WING[2]], tail: TAIL,
  legR: none, legL: none, shankR: none, shankL: none, footR: none, footL: none, toesR: none, toesL: none,
}
const EYE = (k: 1 | -1): Eye => ({ at: [2.42, 5.82, 0.29 * k], r: 0.185, out: [0.34, 0.04, k], corner: [1, 0.12, 0], high: 0.52, low: 0.5 })
REST.lidR = EYE(1).at
REST.lidL = EYE(-1).at
const UP: V3 = [0, 1, 0]

interface Kind {
  id: string
  cock: boolean
  paints: Record<Paint, number>
}

const trunk = (cock: boolean): L[] => [
  { at: [-0.2, 3.4, 0], r: [2, 1.36, 1.3], turn: [0, 0, 0.08] },
  // The breast goes before her.
  { at: [0.95, 3.3, 0], r: [1.2, cock ? 1.5 : 1.32, 1.12], soft: 0.5 },
  { at: [-1.35, 3.95, 0], r: [1.15, 0.86, 0.86], turn: [0, 0, -0.55], soft: 0.5 },
  { at: BASE, to: MID, r: 0.84, thin: 0.6, bone: 'neck1', soft: 0.55 },
  { at: MID, to: HEAD, r: 0.6, thin: 0.44, bone: 'neck2', soft: 0.3 },
  { at: [2.2, 5.74, 0], r: [0.46, 0.42, 0.37], bone: 'head', soft: 0.2 },
]
/** How they lie: down the neck, round the breast, and back to the tail. */
const lies = (p: V3): V3 => {
  const neck = smooth((p[1] - 3.9) / 0.7) * smooth((p[0] - 0.4) / 0.7), breast = smooth((p[0] - 0.3) / 1.1)
  return [-1 + 0.35 * neck, -0.12 - 1.5 * neck - 1.1 * breast * (1 - neck) - 0.12 * Math.abs(p[2]), 0]
}
/** What the wing covers has no feathers of its own. */
const under = (p: V3, n: V3): boolean => Math.abs(p[2]) > 1 && p[1] > 3.66 && p[1] < 4.05 && p[0] > -0.7 && p[0] < 0.45 && n[1] < 0.5
const isNeck = (p: V3): number => smooth((p[1] - 4.15) / 0.6) * smooth((p[0] - 0.7) / 0.5)

/** One long feather, from its root to its tip, bent by `sag` along `down`. */
const quill = (from: V3, to: V3, out: V3, wide: number, sag = 0, down: V3 = [0, -1, 0], leaf: readonly number[] = [0.5, 0.86, 1, 0.92, 0.42]): Leaf => ({
  path: (t) => add(add(from, sub(to, from), t), down, sag * Math.sin(t * Math.PI * 0.62)), out, wide, leaf, shaft: true, root: 0.62, round: 0.3,
})
const wing = (k: 1 | -1, cock: boolean): S[] => {
  const w = `wing${k > 0 ? 'R' : 'L'}` as Bone, z = (v: number): number => v * k, side = (y = 0): V3 => unit([-0.05, 0.25 + y, k])
  // Lowest and farthest back what flies: six that look out at the end, nine that make the lower edge; then two rows over their roots.
  const flight = Array.from({ length: 6 }, (_, i) => quill([-0.6 - i * 0.05, 3.42 + i * 0.03, z(1.2 - i * 0.02)], [-2.45 - i * 0.07, 3.55 + i * 0.085, z(0.72 - i * 0.03)], side(0.1), 0.17, -0.08))
  const arm = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return quill([0.62 - u * 0.95, 3.5 + u * 0.3, z(1.3 + 0.03 * Math.sin(i * 2.4) - 0.015 * i)], [-0.75 - u * 1.38, 3.02 + u * 0.82, z(1.24 - u * 0.36)], side(0.02 * i), 0.29, 0.1) })
  const rows = [0, 1].flatMap((r) => Array.from({ length: 8 }, (_, i) => { const u = i / 7; return quill([0.86 - u * 1.05, 3.72 + r * 0.24 + u * 0.13, z(1.33 + r * 0.02)], [0.02 - u * 1.25 + r * 0.16, 3.34 + r * 0.28 + u * 0.3, z(1.37 - u * 0.14 + r * 0.03)], side(0.1 + 0.05 * r), 0.24 - r * 0.02, 0.05) }))
  return [
    { stuff: 'feather', paint: ['main', 'lace', 'spot'], bone: w, worn: 0.16, leaves: flight },
    { stuff: 'feather', paint: ['main', 'lace', 'spot'], bone: w, worn: cock ? 0.1 : 0.2, leaves: arm },
    { stuff: 'feather', paint: ['main', 'lace', 'spot'], bone: w, worn: 0.22, leaves: rows },
    {
      stuff: 'feather', paint: ['main', 'lace', 'spot'], bone: w, worn: 0.2, soft: 0.25, cell: 0.9,
      // Both its ends lie in her plumage, or there is a hole beside each.
      lumps: [{ at: [0.42, 3.98, z(1.12)], r: [0.92, 0.46, 0.24], turn: [0.27 * k, 0.12 * k, -0.14] }, { at: [-0.55, 3.9, z(1.07)], r: [0.95, 0.4, 0.2], turn: [-0.26 * k, 0.1 * k, -0.08] }],
      grows: [{ every: 0.22, way: () => [-1, -0.22, 0], long: 0.46, wide: 0.155, lift: 0.17, curl: 0.12, wild: 0.4, shaft: true, root: 0.62, leaf: [0.6, 1, 0.92, 0.42], where: (p, n) => (n[2] * k > -0.1 ? 1 : 0) }],
    },
  ]
}

/** Five tips that lean back, rounded, each its own height. */
const comb = (cock: boolean): Sheet => {
  const h = cock ? 1.06 : 0.54, w = cock ? 0.86 : 0.6, high = [0.62, 0.86, 1, 0.93, 0.7], line: [number, number][] = [[w * 0.8, -0.16], [w * 1.02, -0.06], [w * 1, 0.1]]
  high.forEach((k, i) => {
    const a = w * (0.86 - 0.42 * i), up = h * k, back = -0.12 * w * (0.6 + 0.5 * i), wide = 0.13 * w
    line.push([a + 0.02, h * 0.34 + 0.1 * up], [a + wide * 0.62 + back * 0.7, up * 0.76], [a + wide * 0.35 + back, up * 0.95], [a + back, up], [a - wide * 0.45 + back, up * 0.92], [a - wide * 0.75 + back * 0.6, up * 0.66], [a - 0.21 * w, h * 0.33])
  })
  line.push([-w * 1.14, h * 0.26], [-w * 1.2, h * 0.1], [-w * 0.96, -0.08], [0, -0.2])
  return { at: [cock ? 2.26 : 2.38, cock ? 6.2 : 6.16, 0], out: [0, 0, 1], outline: line, thick: cock ? 0.14 : 0.1, bulge: 0.05 }
}
const head = (cock: boolean): S[] => [
  // Bare and red round her eye, thinning out into feathers.
  { stuff: 'flesh', paint: 'red', bone: 'head', cell: 0.4, soft: 0.12, worn: 0.12, band: () => 0.02, rough: (p) => 0.012 * Math.sin(p[0] * 31 + p[1] * 9) * Math.sin(p[1] * 37), lumps: both((k) => [{ at: [2.44, 5.8, 0.2 * k], r: [0.3, 0.27, 0.17] }, { at: [2.62, 5.62, 0.13 * k], r: [0.2, 0.2, 0.13] }, { at: [2.12, 5.56, 0.3 * k], r: [0.12, 0.16, 0.07] }]) },
  ...both((k) => eyeOf<Bone, Paint>(EYE(k), UP, { head: 'head', lid: k > 0 ? 'lidR' : 'lidL', iris: 'iris', white: 'iris', skin: 'red', edge: 'red', stuff: 'flesh', pupil: 0 })),
  {
    stuff: 'hoof', paint: ['beak', 'leg'], bone: 'head', cell: 0.36, soft: 0.1, worn: (p) => 0.5 - 1.4 * (p[0] - 2.7), up: [1, 0, 0],
    lumps: [{ at: [2.58, 5.78, 0], to: [2.98, 5.72, 0], r: 0.17, thin: 0.11 }, { at: [2.98, 5.71, 0], to: [3.2, 5.55, 0], r: 0.105, thin: 0.03, soft: 0.06 }, { at: [2.9, 5.52, 0], r: [0.5, 0.075, 0.3], turn: [0, 0, -0.1], cut: true, soft: 0.03 },
      ...both((k) => [{ at: [2.8, 5.83, 0.12 * k], r: [0.07, 0.03, 0.05], cut: true, soft: 0.02 } as L])],
  },
  { stuff: 'hoof', paint: ['beak', 'leg'], bone: 'jaw', cell: 0.36, soft: 0.06, worn: 0.3, up: [1, 0, 0], lumps: [{ at: [2.56, 5.58, 0], to: [3.02, 5.55, 0], r: 0.11, thin: 0.035 }] },
  { stuff: 'flesh', paint: 'red', bone: 'comb', worn: 0.2, band: () => 0.022, warp: (p) => [p[0], p[1], p[2] + (cock ? 0.03 : 0.16) * Math.max(0, p[1] - 6.2) * Math.sin(p[0] * 3.1 + 1) * 1.6], sheet: comb(cock) },
  { stuff: 'flesh', paint: 'red', bone: 'wattleR', pair: true, cell: 0.32, soft: 0.06, worn: 0.2, band: () => 0.022, lumps: [{ at: [2.67, 5.3 - (cock ? 0.16 : 0), 0.13], r: [0.16, cock ? 0.42 : 0.24, 0.055], turn: [0.2, 0.1, 0.12] }, { at: [2.63, 5.46, 0.11], r: [0.12, 0.12, 0.06] }] },
]

/** Leg by leg, each made at its own joint: the thigh hangs from the hip, the shank from the hock, the foot from the ankle. */
const THIGH = 1.28, SHANK = 1.62, SOLE = 0.2
const legs = (cock: boolean): S[] => [
  {
    stuff: 'feather', paint: ['main', 'lace', 'spot'], bone: 'legR', pair: true, table: 'leg', worn: 0.12, cell: 0.9, soft: 0.2, lumps: [{ at: [0, 0.1, 0], to: [0, -THIGH * 0.66, 0], r: 0.62, thin: 0.36 }, { at: [0, -THIGH * 0.66, 0], to: [0, -THIGH - 0.04, 0], r: 0.34, thin: 0.17 }],
    grows: [{ every: 0.21, way: () => [0, -1, 0], long: (p) => 0.36 + 0.12 * smooth(-p[1]), wide: 0.12, lift: 0.24, curl: 0.14, wild: 0.6, shaft: true, root: 0.66, leaf: [0.6, 1, 0.85, 0.3] }],
  },
  {
    stuff: 'hoof', paint: ['leg', 'beak'], bone: 'shankR', pair: true, table: 'shank', cell: 0.5, soft: 0.06, seam: () => 0.115, worn: 0, round: none, up: [0, -1, 0],
    lumps: [{ at: [0.02, 0.03, 0], r: [0.2, 0.2, 0.16] }, { at: [0, 0, 0], to: [0, -SHANK, 0], r: 0.135, thin: 0.125 }, { at: [0, -SHANK, 0], r: [0.17, 0.15, 0.17] }, ...(cock ? [{ at: [-0.08, -SHANK * 0.7, 0], to: [-0.46, -SHANK * 0.62, 0], r: 0.085, thin: 0.02 } as L] : [])],
  },
  ...[['footR', [[2.75, 0.62, 0.02]]], ['toesR', [[-0.42, 1.05, 0], [0.02, 1.25, 1], [0.5, 1, 2]]]].flatMap(([bone, toes]) => (toes as number[][]).flatMap(([a, long]): S[] => {
    const d: V3 = [Math.cos(a!), 0, Math.sin(a!)], p = (t: number, y: number): V3 => add(mul(d, long! * t), UP, y)
    return [
      { stuff: 'hoof', paint: ['leg', 'beak'], bone: bone as Bone, pair: true, table: 'foot', cell: 0.5, soft: 0.05, seam: () => 0.1, up: d, round: none, lumps: [{ at: p(0, 0), to: p(0.36, 0.02 - SOLE * 0.45), r: 0.13, thin: 0.105 }, { at: p(0.36, 0.02 - SOLE * 0.45), to: p(0.7, -SOLE * 0.42), r: 0.11, thin: 0.085 }, { at: p(0.7, -SOLE * 0.42), to: p(0.95, -SOLE * 0.5), r: 0.09, thin: 0.06 }] },
      { stuff: 'hoof', paint: ['beak', 'rim'], bone: bone as Bone, pair: true, table: 'foot', worn: 0.7, line: { path: (t) => p(0.93 + 0.27 * t, -SOLE * 0.45 + 0.09 * Math.sin(t * 2.6) - 0.09 * t), r: (t) => 0.06 * (1 - 0.9 * t), steps: 7, sides: 8 } },
    ]
  })),
]

const bird = ({ id, cock, paints }: Kind): Figure<Bone, Paint> => {
  const lumps = trunk(cock)
  return figure<Bone, Paint>({
    id, cell: 0.2, reach: 4.6, easy: 1.25, alp: true, deep: 1.7, bones: REST, paints,
    skins: [
      {
        stuff: 'feather', paint: ['main', 'lace', 'spot'], bone: 'body', soft: 0.4, lumps, worn: 0.18, cell: 1.2,
        grows: [
          { every: 0.24, way: lies, long: (p) => 0.6 + 0.16 * smooth(-p[0]) - 0.16 * smooth(p[0] - 0.3), wide: (p) => 0.2 - 0.045 * smooth(p[0] - 0.2), lift: 0.17, curl: 0.16, wild: 0.45, shaft: true, root: 0.62, leaf: [0.6, 1, 0.92, 0.42],
            where: (p, n) => (p[1] > 5.05 || p[1] < 2.1 || under(p, n) ? 0 : 1) },
        ],
      },
      {
        // The hackle, as narrow as blades of grass.
        stuff: 'feather', paint: ['neck', 'lace', 'spot'], bone: 'body', soft: 0.3, worn: cock ? 0.14 : 0.12, cell: 1, lumps: lumps.slice(3),
        grows: [
          { every: 0.165, way: lies, long: (p) => 0.26 + (cock ? 1 : 0.55) * smooth((5.6 - p[1]) / 1.1), wide: (p) => 0.075 + 0.06 * smooth((5.5 - p[1]) / 1), lift: 0.14, curl: 0.13, wild: 0.5, shaft: true, root: 0.68, leaf: [0.6, 1, 0.75, 0],
            where: (p) => (p[1] < 3.7 || (p[0] > 2.3 && p[1] > 5.35 && p[1] < 6.02) || p[0] > 2.62 ? 0 : 1) },
        ],
      },
      {
        // Below, and behind her legs: hardly feathers any more.
        stuff: 'down', paint: 'main', bone: 'body', soft: 0.35, cell: 1.2, lumps: [{ at: [-0.75, 2.75, 0], r: [1.25, 0.86, 1.02] }, { at: [-1.5, 3.2, 0], r: [0.7, 0.7, 0.72] }, { at: [0.2, 2.5, 0], r: [0.9, 0.5, 0.86] }],
        grows: [{ every: 0.21, way: (p) => [-0.7, -0.8, 0.4 * Math.sign(p[2])], long: 0.5, wide: 0.1, lift: 0.55, curl: 0.5, wild: 0.9, wave: 0.3, root: 0.7, where: (_, n) => (n[1] < 0.35 ? 1 : 0) }],
      },
      ...wing(1, cock), ...wing(-1, cock), ...tail(cock), ...head(cock), ...legs(cock),
    ],
  })
}
const tail = (cock: boolean): S[] => {
  if (!cock) return [
    // Two sides of a roof.
    { stuff: 'feather', paint: ['tail', 'lace', 'spot'], bone: 'tail', worn: 0.14, leaves: both((k) => Array.from({ length: 7 }, (_, i) => { const u = i / 6, a = 0.32 + u * 0.95; return quill([-1.75 + 0.05 * i, 4.0 + 0.1 * i, 0.3 * k * (1 - 0.75 * u)], [-1.75 - Math.cos(a) * (2.05 - 0.12 * i), 4.0 + Math.sin(a) * 2.05, 0.62 * k * (1 - 0.86 * u)], [-0.12, 0.35, k], 0.3, 0.1) })) },
    { stuff: 'feather', paint: ['main', 'lace', 'spot'], bone: 'tail', worn: 0.2, leaves: both((k) => Array.from({ length: 12 }, (_, i) => { const u = (i % 6) / 5, r = Math.floor(i / 6), a = 0.25 + u * 0.9; return quill([-1.3 - 0.1 * r, 4.05 + 0.13 * (i % 6), 0.46 * k * (1 - 0.6 * u)], [-1.35 - Math.cos(a) * (1.05 + 0.3 * r), 4.02 + Math.sin(a) * (1 + 0.3 * r), (0.56 - 0.03 * r) * k * (1 - 0.75 * u)], [-0.12, 0.4, k], 0.22, 0.04) })) },
  ]
  // Sickles: two long ones in the middle, and to both sides ever shorter ones.
  const sickle = (k: number, i: number): Leaf => { const long = 3.7 - 0.33 * i, open = 0.1 + 0.15 * i; return { path: (t) => { const a = 1.32 - 0.05 * i - t * (2.3 - 0.06 * i), r = long * 0.52; return [-1.7 - r * (Math.sin(1.32 - 0.05 * i) - Math.sin(a)) - long * 0.12 * t, 4.25 + r * (Math.cos(a) - Math.cos(1.32 - 0.05 * i)) * 1.25, k * (0.08 + open * Math.sin(t * 1.6))] }, out: [-0.1, 0.12, k], wide: 0.25 - 0.012 * i, leaf: [0.5, 0.72, 0.88, 0.97, 1, 1, 0.98, 0.93, 0.85, 0.74, 0.58, 0.36, 0], shaft: true, root: 0.7, round: 0.35 } }
  return [
    { stuff: 'feather', paint: ['tail', 'lace', 'spot'], bone: 'tail', worn: -1, leaves: both((k) => Array.from({ length: 8 }, (_, i) => sickle(k, i))) },
    { stuff: 'feather', paint: ['tail', 'lace', 'spot'], bone: 'tail', worn: -1, leaves: both((k) => Array.from({ length: 6 }, (_, i) => { const a = 0.45 + i * 0.16; return quill([-1.6, 4.05 + 0.08 * i, 0.26 * k], [-1.6 - Math.cos(a) * 2, 4.05 + Math.sin(a) * 2, 0.5 * k], [-0.1, 0.3, k], 0.28, 0.05) })) },
    // The saddle runs down over his flanks in gold.
    { stuff: 'feather', paint: ['neck', 'lace', 'spot'], bone: 'body', worn: 0.1, leaves: both((k) => Array.from({ length: 22 }, (_, i) => { const u = (i % 11) / 10, r = Math.floor(i / 11); return quill([-0.5 - u * 1.15, 4.55 - 0.1 * r + 0.1 * u, 0.42 * k + 0.16 * r * k], [-1.05 - u * 1.25 - 0.1 * Math.sin(i * 3), 3.35 + 0.25 * u + 0.1 * Math.sin(i * 5), (1.12 - 0.3 * u) * k], [-0.1, 0.5, k], 0.1, -0.16, [0, -1, 0], [0.6, 1, 0.9, 0.55, 0]) })) },
  ]
}
const RED = 0xb8281c, COMMON = { red: RED, leg: 0xd39a3a, iris: 0xe08a24, rim: 0x3a1712 } as const
export const HEN = bird({ id: 'hen', cock: false, paints: { ...COMMON, main: 0xdedcd8, lace: 0xcfcdca, spot: 0xe6e4e0, neck: 0xe2dfda, tail: 0xd8d6d2, beak: 0xdcc08a } })
export const COCK = bird({ id: 'cock', cock: true, paints: { ...COMMON, main: 0x7c3a20, lace: 0x4e2414, spot: 0x8c4526, neck: 0xcf8a34, tail: 0x0c1512, beak: 0xb98a4a, red: 0xc02418 } })

/** What the three of them have on. */
export type Dress = 'white' | 'brown' | 'speckled'
const dressed = (d: Partial<Record<Paint, number>>): readonly (RGB | undefined)[] => HEN.colours.map((c) => (d[c] === undefined ? undefined : hex(d[c]!)))
const DRESS: Record<Dress, readonly (RGB | undefined)[] | undefined> = {
  white: undefined,
  brown: dressed({ main: 0x9c5526, lace: 0xc98a4c, spot: 0x9c5526, neck: 0x7d3d1a, tail: 0x5c2c16 }),
  speckled: dressed({ main: 0x5e2c18, lace: 0x1d1412, spot: 0xece5d8, neck: 0x4a2114, tail: 0x241815, leg: 0xc9b08a, beak: 0x8a6a48 }),
}

export interface HenPose {
  dress?: Dress
  /** Seconds, for whatever moves by itself; and which one she is. */
  now?: number; seed?: number
  /** How far her step has gone, 0 to 1 for both feet, and how long it is, in metres: of nothing, she stands. */
  step?: number; stride?: number
  /** How deep she sits, 0 to 1; how far she leans ahead, in radians. */
  crouch?: number; pitch?: number
  /** Where the middle of her head is, from the ground between her feet: before her, up, to her right. Left out: as always. */
  head?: V3
  /** Where it looks from there: to her left, up, and tilted to her right. */
  turn?: number; nod?: number; tilt?: number
  /** Her bill, how far it is open. */
  gape?: number
  /** Her wings, 0 folded to 1 held up; her tail up. */
  wings?: number; tail?: number
  /** One foot held up while she thinks: 1 the right, -1 the left; and how high. */
  thinks?: number
  shut?: number; wide?: number
}
/** Where her head is as she stands. */
export const HEAD_AT: V3 = HEAD
/** And the middle of her body. */
export const HIGH = REST.body[1]
/** Hen or cock. Returns the head as it is drawn. */
export function drawHen(s: Sink, f: Frame, p: HenPose, it: Figure<Bone, Paint> = HEN): Frame {
  const { now = 0, seed = 0, step = 0, stride = 0, crouch = 0, pitch = 0, turn = 0, nod = 0, tilt = 0, wings = 0, thinks = 0 } = p
  const size = len(f.x), beat = step * Math.PI * 4, busy = Math.min(1, stride / 2), breath = 0.02 * Math.sin(now * 2.4 + seed)
  // Her body goes up and down twice a step, and rolls over the foot she stands on.
  const body = at(f, [REST.body[0], REST.body[1] - crouch * 1.75 + 0.07 * busy * Math.cos(beat), 0], 0.05 * busy * Math.sin(beat / 2), 0.06 * busy * Math.sin(beat / 2), pitch)
  const b: Partial<Record<Bone, Frame>> = { body: { ...body, z: mul(body.z, 1 + breath), y: mul(body.y, 1 + breath * 0.6) } }
  const on = (n: Bone, yaw = 0, tip = 0, roll = 0): Frame => at(body, sub(REST[n], REST.body), yaw, tip, roll)
  // The head is where it is, and the neck goes to it.
  const local = (q: V3): V3 => { const d = sub(q, body.o); return [dot(d, body.x) / size ** 2, dot(d, body.y) / size ** 2, dot(d, body.z) / size ** 2] }
  const to = p.head ? local(atIn(f, p.head)) : sub(HEAD, REST.body), base = sub(BASE, REST.body), way = sub(to, base), far = len(way), most = len(sub(MID, BASE)) + len(sub(HEAD, MID))
  // Drawn in it bends forward, as an S does.
  const bent = Math.sqrt(Math.max(0, (most * 1.03) ** 2 - far * far)) * 0.36, side = unit([way[1], -way[0], 0.001]), mid = add(add(base, way, 0.5), side, bent)
  b.neck1 = aimed({ ...body, o: atIn(body, base) }, sub(MID, BASE), sub(mid, base), len(sub(mid, base)) / len(sub(MID, BASE)))
  b.neck2 = aimed({ ...body, o: atIn(body, mid) }, sub(HEAD, MID), sub(to, mid), len(sub(to, mid)) / len(sub(HEAD, MID)))
  const head = (b.head = at({ ...f, o: atIn(body, to) }, none, turn, tilt, nod)), of = (n: Bone, yaw = 0, tip = 0, roll = 0): Frame => at(head, sub(REST[n], HEAD), yaw, tip, roll)
  b.jaw = of('jaw', 0, 0, -0.55 * (p.gape ?? 0))
  const shakes = 0.09 * busy * Math.sin(beat) + 0.03 * Math.sin(now * 1.7 + seed)
  b.comb = of('comb', 0, shakes * 1.4, 0)
  b.wattleR = of('wattleR', 0, shakes * 2, 0.2 * busy * Math.cos(beat) - nod * 0.7)
  b.wattleL = of('wattleL', 0, shakes * 2, 0.2 * busy * Math.cos(beat) - nod * 0.7)
  const shut = Math.max(p.shut ?? 0, blink(now * 0.8, seed + 11))
  for (const k of [1, -1] as const) { const e = EYE(k); b[k > 0 ? 'lidR' : 'lidL'] = spun(of(k > 0 ? 'lidR' : 'lidL'), hinge(e), -opens(e, UP) * shut * 1.22) }
  for (const [n, k] of [['wingR', 1], ['wingL', -1]] as const) b[n] = on(n, k * wings * 0.3, -k * wings * 0.9, wings * 0.35)
  b.tail = on('tail', 0.05 * busy * Math.sin(beat / 2), 0, -(p.tail ?? 0) * 0.5 - 0.04 * busy * Math.sin(beat))
  for (const [e, k] of [['R', 1], ['L', -1]] as const) {
    // On the ground it stands still and she goes on over it; then it comes after, its toes together.
    const u = (((step + (k > 0 ? 0 : 0.5)) % 1) + 1) % 1, lifts = u > 0.6 ? (u - 0.6) / 0.4 : 0, held = thinks * k > 0 ? Math.abs(thinks) : 0
    const x = stride * (lifts ? -0.3 + 0.6 * smooth(lifts) : 0.3 - u), y = SOLE * 0.9 + (stride ? Math.sin(lifts * Math.PI) * (0.35 + 0.16 * stride) : 0) + held * 1.05
    const ankle = atIn(f, [0.08 + (stride ? x : 0) + held * 0.12, y, 0.55 * k]), hip = atIn(body, sub([HIP[0], HIP[1], HIP[2] * k], REST.body)), d = sub(ankle, hip), l = Math.min(len(d) / size, THIGH + SHANK - 0.02)
    // The hock bends backwards.
    const a = (THIGH * THIGH - SHANK * SHANK + l * l) / (2 * l), h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a)), back = sub(mul(f.x, -1), mul(unit(d), dot(mul(f.x, -1), unit(d)))), hock = elbowOf(add(hip, unit(d), a * size), add(hip, unit(d), a * size), back, h * size)
    const hang = (o: V3, end: V3): Frame => { const up = unit(sub(o, end)), x0 = add(f.x, up, -dot(f.x, up)), x1 = unit(len(x0) > 1e-3 ? x0 : f.y); return { o, x: mul(x1, size), y: mul(up, size), z: mul([x1[1] * up[2] - x1[2] * up[1], x1[2] * up[0] - x1[0] * up[2], x1[0] * up[1] - x1[1] * up[0]], size) } }
    b[`leg${e}`] = hang(hip, hock)
    b[`shank${e}`] = hang(hock, ankle)
    const curl = Math.max(Math.sin(lifts * Math.PI), held), foot = at({ ...f, o: ankle }, none, 0, 0, -0.75 * curl * (stride || held ? 1 : 0))
    b[`foot${e}`] = foot
    b[`toes${e}`] = at(foot, none, 0, 0, -0.55 * curl)
  }
  const mien: Mien = { shut, wide: p.wide ?? 0, gaze: [0, 0], seed, paints: it === HEN ? DRESS[p.dress ?? 'white'] : undefined }
  show(s, it, b, mien)
  return head
}
