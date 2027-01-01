import { add, atIn, clamp, cross, dirIn, dot, mix3, mul, sub, turned, unit, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blink } from '../../../cast/craft/alive'
import { Shape, through, type Lump } from '../../../cast/craft/clay'
import { figure, show, type Mien, type Skin } from '../../../cast/craft/figure'
import type { Planted } from '../../../cast/craft/plant'
import { at, sized } from '../../../cast/paint'
import { hull } from './hull'
import { eyeOf, hinge, opens, spun, type Eye } from './eyes'

// Greg. The same as on the island (cast/figures/ox.ts): red-brown, a white blaze, a brass ring, a tuft between his horns, his eyes half shut. There he is a toy, here he is an ox. He lies in the grass with his
// legs under him, his head up, and looks along +x: 34 metres of him, 19 high at his withers, and the origin is the ground under his middle. His tail lies behind him on a bank (greg.bed), and there one gets up.

type Bone = 'body' | 'belly' | 'neck1' | 'neck2' | 'head' | 'jaw' | 'ring' | 'earR' | 'earL' | 'lidR' | 'lidL' | 'flankR' | 'flankL' | 'back' | 'tail1' | 'tail2' | 'tail3' | 'tail4' | 'tail5'
type Paint = 'hide' | 'dark' | 'blaze' | 'cream' | 'nose' | 'horn' | 'tip' | 'brass' | 'leather' | 'iris'
type S = Skin<Bone, Paint>
type L = Lump<Bone>

/** His head as it was made: from the poll along the forehead to the nose (a), out of the forehead (b), to his right (c). */
const POLL: V3 = [14.6, 20.9, 0], NOD = -0.6, HEAD = turned(POLL, 0, 0, NOD)
const H = (a: number, b: number, c: number): V3 => atIn(HEAD, [a, b, c])
const inHead = (p: V3): V3 => { const d = sub(p, POLL); return [dot(d, HEAD.x), dot(d, HEAD.y), dot(d, HEAD.z)] }
const both = (f: (k: 1 | -1) => L[]): L[] => [...f(1), ...f(-1)]
const smooth = (v: number): number => { const u = clamp(v); return u * u * (3 - 2 * u) }

const REST: Record<Bone, V3> = {
  body: [0, 0, 0], belly: [-2, 8, 0], neck1: [7.4, 14.6, 0], neck2: [10.9, 17.2, 0], head: H(0.2, -1.6, 0), jaw: H(2.2, -2.6, 0), ring: H(8.75, -1.95, 0), earR: H(1.15, -1.25, 1.9), earL: H(1.15, -1.25, -1.9),
  lidR: H(3.5, -1.3, 1.62), lidL: H(3.5, -1.3, -1.62), flankR: [-3.5, 11, 6.2], flankL: [-3.5, 11, -6.2], back: [-1, 17, 0],
  tail1: [-13.4, 15.2, 0], tail2: [-17.4, 13.5, 0.2], tail3: [-21.6, 12.1, 0.7], tail4: [-26, 10.2, 1.3], tail5: [-30, 8.6, 1.1],
}

const trunk: L[] = [
  { at: [-2.6, 8.7, 0], r: [11.4, 8.3, 6.5], bone: 'belly' },
  { at: [5, 9.3, 0], r: [6.6, 9, 5.5] },
  // Ribs hold the barrel wide, and below them the belly spreads on the ground.
  { at: [-1.4, 5.4, 0.8], r: [8.6, 5.3, 7.5], bone: 'belly', soft: 2.4 },
  { at: [4.6, 15.4, 0], r: [4.6, 3.5, 2.1], soft: 2.2 },
  // His spine, a rope under a cloth, from the withers to the tail.
  { at: [-12.4, 15.2, 0], to: [2.5, 17.35, 0], r: 1.05, thin: 0.95, soft: 1.5, bone: 'back' },
  { at: [-10.2, 11.2, 0], r: [4.9, 5.7, 5.2], soft: 1.8 },
  { at: [-11.6, 13, 0], r: [3.2, 2.6, 3.1], soft: 1.8 },
  ...both((k) => [
    // Shoulder blades, hips, the bones one sits on.
    { at: [6.7, 10.4, 4 * k], r: [2.7, 5.6, 2], turn: [0, 0, 0.3], soft: 1.5 },
    { at: [-8, 14.9, 4 * k], r: [1.9, 1.2, 1.3], turn: [0, 0.35 * k, -0.2], soft: 2.2 },
    { at: [-13.6, 12.2, 2.1 * k], r: [1.5, 1.5, 1.2], soft: 1.4 },
    // Before the hip it is hollow.
    { at: [-4.9, 15.4, 6.3 * k], r: [2.4, 2.1, 1.5], cut: true, soft: 2.2 },
    // The thigh, and the knee that comes forward to the belly.
    { at: [-8.6, 6.4, 5.7 * k], r: [5.8, 5.9, 2.9], turn: [0.1 * k, 0, 0.35], soft: 1.3 },
    { at: [-4, 5.4, 7.5 * k], r: [2.3, 2.6, 1.7], soft: 1.4 },
    { at: [-3.5, 11, 6.1 * k], r: [2.2, 2.2, 0.7], bone: k > 0 ? 'flankR' : 'flankL', soft: 1.6 },
  ]),
  // Brisket and dewlap: a curtain that hangs from his throat to between his knees.
  { at: [9.4, 5.2, 0], r: [3.3, 4.4, 2.9], soft: 1.8 },
  { at: [8, 13.4, 0], r: [4.4, 4.3, 3.1], turn: [0, 0, 0.45], soft: 2.4 },
  { at: [10.6, 16, 0], r: [3.9, 3.4, 2.35], turn: [0, 0, 0.6], bone: 'neck1', soft: 2 },
  { at: [12.8, 18.1, 0], r: [3, 2.75, 1.95], turn: [0, 0, 0.65], bone: 'neck2', soft: 1.8 },
  { at: [14.2, 19.5, 0], r: [1.9, 2, 1.7], bone: 'head', soft: 1.4 },
  { at: [12.2, 8, 0], r: [1.8, 4.2, 0.95], turn: [0, 0, -0.32], soft: 1.3 },
  { at: [14, 11.9, 0], r: [1.7, 3.1, 0.85], turn: [0, 0, -0.3], bone: 'neck1', soft: 1.2 },
  { at: [15, 14.4, 0], r: [1.3, 2, 0.85], turn: [0, 0, -0.05], bone: 'neck2', soft: 1.1 },
]
/** Metres to him, wherever one needs to lie on his skin. */
const body = new Shape(trunk, 1.6, () => 0)
/** From a point inside him, that way out to his skin. */
function outTo(o: V3, way: V3, least = 0): V3 {
  let t = least
  for (let i = 0; i < 40; i++) { const d = body.at(...add(o, way, t)); if (d > -0.01) break; t += Math.max(0.05, -d * 0.6) }
  return add(o, way, t)
}

/** How his coat lies: from the withers back and down, down the legs, and up the neck to the head. */
const backwards = (p: V3): V3 => {
  const down = smooth(Math.abs(p[2]) / 7), haunch = smooth((-5 - p[0]) / 4) * smooth((13 - p[1]) / 5)
  return [-1 + 0.7 * haunch, -0.12 - 0.75 * down - 0.7 * haunch, 0.12 * Math.sign(p[2])]
}
const unseen = (p: V3, out: V3): boolean => p[1] < 0.15 || (out[1] < -0.55 && p[1] < 4)
/** Two layers: a dense one that lies flat, and here and there a longer tuft that does not. */
const pelt: Planted[] = [
  { every: 0.56, way: backwards, long: (p) => 1.1 + 0.6 * smooth((p[0] - 6) / 4) + 0.3 * smooth((5 - p[1]) / 4), wide: 0.17, lift: 0.16, curl: 0.26, round: 0.4, root: 0.92, leaf: [0.8, 1, 0], near: 1, where: (p, n) => (unseen(p, n) ? 0 : 1) },
  { every: 1.3, way: backwards, long: (p) => 1.4 + 0.9 * smooth((p[0] - 7) / 4), wide: 0.15, lift: 0.36, curl: 0.6, round: 0.7, root: 0.85, wild: 0.9, near: 2, where: (p, n) => (unseen(p, n) ? 0 : 0.7) },
]
const ribs = (p: V3): number => {
  const on = smooth((3.5 - Math.abs(p[0])) / 3) * smooth((14.5 - p[1]) / 3) * smooth((p[1] - 7) / 3)
  return -0.13 * on * Math.sin(p[0] * 2.5 - p[1] * 0.35) + 0.1 * Math.sin(p[0] * 0.9 + p[1] * 0.7) * Math.sin(p[1] * 0.8 - p[2] * 0.6)
    // The curtain hangs in folds.
    + 0.13 * smooth((p[0] - 10.5) / 2) * smooth((17 - p[1]) / 3) * Math.sin(p[1] * 2.1 + p[0] * 0.8)
}

// ---- legs

const claw = (o: V3, yaw: number, k: number, size = 1): L[] => [-1, 1].map((c) => {
  const f = turned(o, yaw), p = add(add(o, f.z, c * 0.52 * size), f.x, 0.55 * size)
  return { at: [p[0], p[1], p[2]], r: [1.2 * size, 0.72 * size, 0.5 * size], turn: [yaw + 0.09 * c, 0, -0.16], soft: 0.03 } as L
}).concat({ at: [o[0], -0.62, o[2]], r: [6, 0.68, 6], box: 0.05, cut: true, soft: 0.06 } as L).map((l, i) => (i < 2 ? l : { ...l, turn: [k * 0] as const }))
/** One leg as it lies: a chain of what is thick here and thin there. */
const chain = (points: readonly (readonly [p: V3, r: number])[]): L[] => points.slice(1).map(([p, r], i) => ({ at: points[i]![0], to: p, r: points[i]![1], thin: r, soft: 0.5 }))
const LEGS = {
  // His right hind leg comes out from under the belly, hock behind, hoof in front.
  hindR: [[[-4.2, 5, 7.6], 1.9], [[-10.6, 2.7, 9.3], 1.15], [[-9.7, 1.55, 9.9], 1], [[-4.6, 1.1, 10.7], 0.68], [[-3.4, 1.15, 10.9], 0.88]],
  hindL: [[[-4.2, 5, -7.6], 1.9], [[-10.4, 2.5, -8.8], 1.1], [[-9.6, 1.4, -9], 0.95], [[-5.6, 0.9, -8.4], 0.68], [[-4.5, 0.95, -8.2], 0.85]],
  // The right one is folded, the knee looks ahead; the left one he has put out.
  foreR: [[[5.6, 5.4, 4.6], 1.9], [[12, 2.5, 4.5], 1.05], [[12.6, 1.5, 4.3], 1.02], [[7.6, 0.95, 3.6], 0.66], [[6.4, 0.9, 3.4], 0.82]],
  foreL: [[[5.6, 5.2, -4.6], 1.9], [[11.8, 3, -5], 1.12], [[12.9, 2.6, -5], 1.08], [[17.2, 1.15, -4.7], 0.68], [[18.3, 1.2, -4.6], 0.88]],
} as const satisfies Record<string, readonly (readonly [V3, number])[]>
const downwards = (points: readonly (readonly [V3, number])[]) => (p: V3): V3 => {
  let best = Infinity, w: V3 = [0, -1, 0]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]![0], ab = sub(points[i]![0], a), t = clamp(dot(sub(p, a), ab) / dot(ab, ab)), d = Math.hypot(...sub(p, add(a, ab, t)))
    if (d < best) [best, w] = [d, ab]
  }
  return w
}
const leg = (points: readonly (readonly [V3, number])[], yaw: number): S[] => [
  {
    stuff: 'hide', paint: ['hide', 'cream'], bone: 'body', cell: 0.6, soft: 0.5, lumps: chain(points), patch: (p) => Math.hypot(...sub(p, points[4]![0])) - 1.5,
    grows: [{ every: 0.5, way: downwards(points), long: 0.8, wide: 0.14, lift: 0.16, curl: 0.24, root: 0.9, leaf: [0.8, 1, 0], near: 1, where: (p, n) => (unseen(p, n) || body.at(...p) < -0.2 ? 0 : 1) },
      // Over the hoof it is longer.
      { every: 0.34, way: downwards(points), long: 0.85, wide: 0.13, lift: 0.35, curl: 0.5, near: 1, where: (p, n) => (unseen(p, n) ? 0 : clamp(1.6 - Math.hypot(...sub(p, points[4]![0])))) }],
  },
  { stuff: 'hoof', paint: ['tip', 'horn'], bone: 'body', cell: 0.32, soft: 0.03, up: [Math.cos(yaw), 0.2, -Math.sin(yaw)], worn: (p) => 0.55 * clamp((p[1] - 0.9) / 0.6), lumps: claw(add(points[4]![0], [Math.cos(yaw) * 0.75, -0.35, -Math.sin(yaw) * 0.75]), yaw, 1) },
]

// ---- the head

const lie = (roll = 0, yaw = 0, pitch = 0) => [yaw, pitch, NOD + roll] as const
const EYE = { r: 0.76, a: 3.5, b: -1.3, c: 1.6 }
const skull: L[] = [
  { at: H(1.8, -1.7, 0), r: [2.6, 1.95, 2.05], turn: lie() },
  { at: H(0.1, -0.9, 0), r: [1.1, 1.15, 1.55], turn: lie() },
  { at: H(3.4, -1.55, 0), to: H(7.4, -1.75, 0), r: 1.5, thin: 1.15, soft: 0.9 },
  { at: H(3.6, -0.75, 0), r: [2.2, 0.7, 1.2], turn: lie(-0.05), soft: 0.8 },
  { at: H(7.5, -1.8, 0), r: [1.15, 1.1, 1.55], turn: lie(), soft: 0.8 },
  ...both((k) => [
    { at: H(3.1, -0.62, 1.5 * k), r: [1.15, 0.6, 0.72], turn: lie(0.05), soft: 0.6 },
    { at: H(3.2, -3.1, 1.05 * k), r: [2.1, 1.75, 0.95], turn: lie(0.12), soft: 0.8, bone: 'jaw' as const },
    { at: H(5.4, -2.1, 1.0 * k), r: [1.7, 0.7, 0.6], turn: lie(-0.06, -0.08 * k), soft: 0.7 },
    { at: H(EYE.a, EYE.b, 2.35 * k), r: [0.85, 0.72, 0.75], turn: lie(), cut: true, soft: 0.35 },
  ]),
  { at: H(3.4, -4, 0), to: H(7.3, -3.35, 0), r: 0.95, thin: 0.75, soft: 0.8, bone: 'jaw' },
  { at: H(7.6, -3.02, 0), r: [1, 0.62, 1.22], turn: lie(0.05), soft: 0.3, bone: 'jaw' },
]
/** Out of the whorl between his eyes: up to the poll, to the sides, and down to the nose. */
const faceway = (p: V3): V3 => {
  const [a, b, c] = inHead(p), up = a - 2.7
  return dirIn(HEAD, [up + 0.6 * Math.sign(up) + 0.01, -0.25 * Math.abs(c) + 0.1 * b, c * 1.1 + 0.05 * Math.sign(c)])
}
const blaze = (p: V3): number => {
  const [a, b, c] = inHead(p), wide = 0.55 + 0.62 * smooth((3.4 - a) / 2.2) - 0.5 * smooth((1.3 - a) / 1.4) + 0.95 * smooth((a - 6.2) / 1.4)
  return Math.abs(c) - wide - 0.1 * Math.sin(a * 2.7 + c) + 0.9 * Math.max(0, -b - 2.2) * smooth((7.4 + 0.45 * Math.sin(b * 4.1 + c * 1.7) + 0.2 * Math.sin(b * 11 - c * 5) - a) / 2.2)
}
const horn = through([[0.75, -0.75, 1.1], [0.35, -0.35, 2.6], [0.25, 0.15, 4.1], [0.75, 1.2, 5.5], [1.75, 2.75, 6.1], [2.7, 4.4, 5.9]])
const hairAt = (p: V3): number => { const [a, , c] = inHead(p), e = Math.hypot(a - EYE.a, (Math.abs(c) - EYE.c) * 0.3); return e < 1 ? 0.7 : 1 }

/** His eyes lie at the sides of his head and look ahead a little; he is half asleep. */
const eyeAt = (k: 1 | -1): Eye => ({ at: H(EYE.a, EYE.b, EYE.c * k), r: EYE.r, out: dirIn(HEAD, [0.42, 0.2, k]), corner: dirIn(HEAD, [1, 0.42, 0]), high: 0.26, low: 0.44 })
const eye = (k: 1 | -1): S[] => eyeOf<Bone, Paint>(eyeAt(k), HEAD.y, { head: 'head', lid: k > 0 ? 'lidR' : 'lidL', iris: 'iris', white: 'tip', skin: 'hide', edge: 'dark', stuff: 'hide', pupil: 1, lashes: 0.95, hair: { way: faceway, long: 0.3, wide: 0.07, many: 46 } })

const ear = (k: 1 | -1): S => ({
  stuff: 'hide', paint: ['hide', 'dark'], bone: k > 0 ? 'earR' : 'earL', cell: 0.4, soft: 0.3, patch: (p) => { const [a, , c] = inHead(p); return Math.abs(c) > 2.5 && a > 1.32 ? -1 : 1 },
  lumps: [
    { at: H(1.15, -1.3, 1.9 * k), to: H(1.1, -1.4, 2.8 * k), r: 0.6, thin: 0.75 }, { at: H(1, -1.55, 3.9 * k), r: [0.5, 1.02, 1.7], turn: lie(0, 0, 0.12 * k) },
    { at: H(1.55, -1.5, 3.85 * k), r: [0.55, 0.74, 1.42], turn: lie(0, 0, 0.12 * k), cut: true, soft: 0.25 },
  ],
  grows: [
    { every: 0.36, way: () => dirIn(HEAD, [0, -0.25, k]), long: 0.8, wide: 0.12, lift: 0.22, curl: 0.25, root: 0.9, leaf: [0.8, 1, 0], near: 1 },
    { every: 0.2, way: (p) => dirIn(HEAD, [0.8, inHead(p)[1] > -1.5 ? -0.5 : 0.5, 0.8 * k]), long: 1.05, wide: 0.04, lift: 0.5, curl: 0.7, wave: 0.3, root: 1, near: 1, where: (p) => { const [a, , c] = inHead(p); return a > 1.25 && Math.abs(c) > 2.5 && Math.abs(c) < 4.9 ? 0.9 : 0 } },
  ],
})

const face: S[] = [
  {
    stuff: 'hide', paint: ['hide', 'blaze'], bone: 'head', cell: 0.42, soft: 0.6, lumps: skull, patch: blaze,
    // The line of his mouth.
    rough: (p) => { const [a, b] = inHead(p); return 0.09 * clamp((a - 4.7) / 0.8) * Math.exp(-(((b + 2.66 - 0.05 * (a - 6)) / 0.07) ** 2)) },
    grows: [
      { every: 0.36, way: faceway, long: (p) => 0.5 * hairAt(p) + 0.35 * smooth((1.6 - inHead(p)[0]) / 1.5) + 0.3 * smooth((-3 - inHead(p)[1]) / 1), wide: 0.1, lift: 0.14, curl: 0.2, round: 0.4, root: 0.92, leaf: [0.8, 1, 0], near: 1, where: (p) => (Math.hypot(...sub(p, H(EYE.a, EYE.b, EYE.c * Math.sign(p[2])))) < EYE.r * 1.25 || inHead(p)[0] > 8.5 ? 0 : 1) },
    ],
  },
  // What hangs into his face.
  {
    stuff: 'coat', paint: ['dark', 'hide'], bone: 'head', cell: 0.8, soft: 0.5, patch: (p) => Math.sin(p[0] * 13 + p[2] * 9) + 0.2, lumps: [{ at: H(0.35, -0.75, 0), r: [1.05, 0.95, 1.35], turn: lie() }],
    grows: [
      { every: 0.27, way: (p) => { const [a, , c] = inHead(p); return dirIn(HEAD, [1, 0.1 + 0.2 * Math.sin(a * 9), c * 0.3 + 0.2 * Math.sin(c * 11 + a * 5)]) }, long: 2.5, wide: 0.1, lift: 0.62, curl: 1.15, wild: 0.8, wave: 0.55, round: 0.8, root: 0.6, leaf: [0.6, 1, 0.95, 0.8, 0.5, 0], where: (_, n) => (dot(n, HEAD.y) > 0.05 ? 1 : 0) },
      { every: 0.4, way: (p) => { const c = inHead(p)[2]; return dirIn(HEAD, [-0.5, 0.3, c + 0.4 * Math.sin(c * 17)]) }, long: 1.7, wide: 0.1, lift: 0.7, curl: 1.2, wild: 0.9, wave: 0.6, root: 0.6, near: 1, leaf: [0.6, 1, 0.9, 0.6, 0] },
    ],
  },
  {
    stuff: 'flesh', paint: 'nose', bone: 'head', cell: 0.24, soft: 0.3, worn: (p) => 0.55 + 0.45 * clamp((inHead(p)[0] - 8.3) / 0.4), band: () => 0.075,
    lumps: [
      { at: H(8.35, -1.5, 0), r: [0.72, 0.86, 1.42], turn: lie() }, { at: H(8.3, -2.25, 0), r: [0.62, 0.52, 1.1], turn: lie(0.1) }, ...both((k) => [{ at: H(8.45, -1.3, 0.95 * k), r: [0.62, 0.66, 0.62], turn: lie(0, -0.3 * k), soft: 0.25 }]),
      ...both((k) => [{ at: H(8.98, -1.32, 0.98 * k), r: [0.42, 0.24, 0.32], turn: lie(-0.35, -0.75 * k, 0.5 * k), cut: true, soft: 0.14 }]),
      // A groove down the middle.
      { at: H(9.16, -1.95, 0), r: [0.12, 0.7, 0.05], turn: lie(), cut: true, soft: 0.14 },
    ],
  },
  // It is dark in there.
  ...([1, -1] as const).map((k): S => ({ stuff: 'dark', paint: 'tip', bone: 'head', bead: { at: H(8.6, -1.3, 1.0 * k), r: [0.42, 0.27, 0.34], out: dirIn(HEAD, [1, 0.3, 0.75 * k]) } })),
  { stuff: 'wire', paint: 'brass', bone: 'ring', line: { path: (t) => { const a = t * Math.PI * 2; return H(8.72 + 0.22 * (1 - Math.cos(a)), -2.0 - 0.82 * (1 - Math.cos(a)) + 0.1, 0.86 * Math.sin(a)) }, r: 0.095, steps: 40, closed: true, sides: 10 } },
  ...([1, -1] as const).map((k): S => ({
    stuff: 'hoof', paint: ['horn', 'tip'], bone: 'head', worn: (p) => smooth((inHead(p)[1] - 1.4) / 2.6), seam: () => 9,
    line: { path: (t) => { const p = horn(t); return H(p[0], p[1], p[2] * k) }, r: (t) => 0.66 * (1 - 0.86 * t ** 1.25) + 0.05 * Math.sin(t * 60) * (1 - t) * smooth((0.5 - t) * 3), steps: 44, sides: 18 },
  })),
  ...eye(1), ...eye(-1), ear(1), ear(-1),
]

// ---- the tail, the strap

const tailPoints = (['tail1', 'tail2', 'tail3', 'tail4', 'tail5'] as const).map((n) => REST[n])
const TIP: V3 = [-33, 7.5, 0.6]
const tail: S[] = [
  {
    stuff: 'hide', paint: 'hide', bone: 'tail1', cell: 0.75, soft: 0.7,
    lumps: tailPoints.map((p, i) => ({ at: p, to: tailPoints[i + 1] ?? TIP, r: [1.15, 0.92, 0.78, 0.66, 0.56][i]!, thin: [0.92, 0.78, 0.66, 0.56, 0.4][i]!, bone: `tail${i + 1}` as Bone })),
    grows: [{ every: 0.5, way: () => [-1, -0.35, 0], long: 1, wide: 0.16, lift: 0.18, curl: 0.3, root: 0.9, leaf: [0.8, 1, 0], near: 1 }],
  },
  {
    stuff: 'coat', paint: ['dark', 'hide'], bone: 'tail5', cell: 1, soft: 0.5, patch: (p) => Math.sin(p[2] * 11 + p[1] * 7) - 0.3, lumps: [{ at: [-29.4, 8.85, 1.1], to: TIP, r: 0.62, thin: 0.42 }],
    grows: [{ every: 0.36, way: (p) => [-1, -0.2, 0.25 * Math.sin(p[2] * 9 + p[0] * 3)], long: 3, wide: 0.17, lift: 0.24, curl: 0.3, wild: 0.8, wave: 0.3, round: 0.8, root: 0.7, leaf: [0.6, 1, 0.9, 0.7, 0] }],
  },
]
/** Where the strap lies: a plane through his neck. */
const STRAP: V3 = [8.6, 14.6, 0], ALONG = unit([0.62, 0.78, 0] as V3), DOWN = unit(cross(ALONG, [0, 0, 1])), WIDE = 1.15
const round = (t: number, out = 0): V3 => { const a = t * Math.PI * 2, w = add(mul(DOWN, Math.cos(a)), [0, 0, 1], Math.sin(a)); return add(outTo(STRAP, w), w, out) }
/** How far out the strap lies, all the way round: it goes over hollows and folds, as leather does, and not into them. */
const GIRTH = (() => { const far = Array.from({ length: 48 }, (_, i) => Math.hypot(...sub(round(i / 48), STRAP))), near = (n: number, by: (v: number[]) => number) => (_: number, i: number, all: number[]) => by(Array.from({ length: 2 * n + 1 }, (_, k) => all[(i + k - n + 48) % 48]!)); return far.map(near(2, (v) => Math.max(...v))).map(near(3, (v) => v.reduce((a, b) => a + b) / v.length)) })()
const loop = (() => { const all = Array.from({ length: 49 }, (_, i) => { const p = sub(round(i / 48), STRAP); return add(STRAP, unit(p), GIRTH[i % 48]!) }); return through([...all, all[1]!]) })()
/** Where the bell hangs from, as he was made: below his throat. */
export const HOOK: V3 = add(round(0), DOWN, 0.5)
const strap: S[] = [
  // Brass nails along it.
  ...Array.from({ length: 17 }, (_, i): S => { const t = 0.02 + i / 17, p = round(t, 0.36), out = unit(sub(p, STRAP)); return { stuff: 'wire', paint: 'brass', bone: 'neck1', near: 1, lathe: { at: p, axis: out, rows: [[0.02, 0.26], [0.1, 0.24], [0.2, 0.13], [0.23, 0.001]], sides: 12 } } }),
  { stuff: 'leather', paint: 'leather', bone: 'neck1', worn: 0.55, line: { path: (t) => { const p = loop((t * 48) / 49); return add(p, unit(sub(p, STRAP)), 0.2) }, r: 0.17, flat: () => mul(ALONG, WIDE), steps: 60, closed: true, sides: 14 }, seam: (p) => WIDE - 0.26 - Math.abs(dot(sub(p, STRAP), ALONG)) },
  { stuff: 'wire', paint: 'brass', bone: 'neck1', line: { path: (t) => { const a = t * Math.PI * 2, o = round(0.12, 0.42), w = unit(sub(o, STRAP)), s = cross(ALONG, w), q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55; return add(add(o, ALONG, q(Math.cos(a)) * 1.35), s, q(Math.sin(a)) * 0.95) }, r: 0.15, steps: 36, closed: true, sides: 8 } },
  { stuff: 'wire', paint: 'brass', bone: 'neck1', line: { path: (t) => { const a = t * Math.PI * 2; return add(add(HOOK, DOWN, 0.1 - 0.5 * Math.cos(a)), [0, 0, 1], 0.5 * Math.sin(a)) }, r: 0.13, steps: 22, closed: true, sides: 8 } },
]

export const GREG = figure({
  id: 'greg', cell: 0.56, reach: 24, easy: 1.7, stays: true, alp: true, deep: 7, bones: REST,
  paints: { hide: 0x874e2c, dark: 0x5c2f1c, blaze: 0xf0e4cf, cream: 0xc9a57a, nose: 0x9c6258, horn: 0xe2d2ab, tip: 0x3a3028, brass: 0xb98d38, leather: 0x6d4022, iris: 0x96602c },
  skins: [
    { stuff: 'hide', paint: ['hide', 'cream'], bone: 'body', soft: 1.6, lumps: trunk, rough: ribs, patch: (p) => p[1] - 3 - 0.5 * Math.sin(p[0] * 0.9) - 3 * smooth((p[0] - 8) / 3) * smooth((4 - Math.abs(p[2])) / 3), grows: pelt },
    ...leg(LEGS.hindR, -0.15), ...leg(LEGS.hindL, 0.15), ...leg(LEGS.foreR, Math.PI - 0.15), ...leg(LEGS.foreL, -0.05),
    ...face, ...tail, ...strap,
  ],
})

// ---- what he does

/** All of it plain numbers; whatever is left out is as he was made. */
export interface GregPose {
  /** Seconds: he breathes, blinks and looks about by them. */
  now?: number
  /** His head to his left, up, and tilted to his right, in radians; and how far his neck goes along. */
  turn?: number; nod?: number; tilt?: number
  /** How far the jaw is down, 0 to 1, and to his left, -1 to 1. */
  chew?: number; slide?: number
  /** His lids: 0 wide open, 0.5 as always, 1 shut. */
  lids?: number
  /** Where his eyes go: to his left, and up. */
  left?: number; up?: number
  /** Each ear: forwards (1), back (-1); and how far it hangs. */
  earR?: number; earL?: number; hang?: number
  /** In and out, -1 to 1. */
  breath?: number
  /** How his skin shivers now, right, left and on his back: metres. */
  shiverR?: number; shiverL?: number; shiverB?: number
  /** His tail: how far its end is lifted, and to his left. */
  tail?: number; swing?: number
  /** His ring, how far it swings. */
  ring?: number
}
const from = (f: Frame, a: Bone, b: Bone, yaw = 0, pitch = 0, roll = 0): Frame => at(f, sub(REST[b], REST[a]), yaw, pitch, roll)

/** Returns his head and the frame of his neck, for whatever hangs there. */
export function drawGreg(s: Sink, f: Frame, p: GregPose): { head: Frame; neck: Frame } {
  const { now = 0, turn = 0, nod = 0, tilt = 0, chew = 0, slide = 0, lids = 0.5, breath = Math.sin(now * 1.1), swing = 0, hang = 0 } = p
  const b: Partial<Record<Bone, Frame>> = { body: f }
  b.belly = sized(from(f, 'body', 'belly'), [1, 1 + 0.018 * breath, 1 + 0.03 * breath])
  b.back = at(f, [REST.back[0], REST.back[1] + 0.12 * breath + (p.shiverB ?? 0), 0])
  b.flankR = at(f, add(REST.flankR, [0, 0, 0.16 * breath + (p.shiverR ?? 0)]))
  b.flankL = at(f, add(REST.flankL, [0, 0, -0.16 * breath - (p.shiverL ?? 0)]))
  // The neck takes the turn in three pieces, and leans into it.
  b.neck1 = from(f, 'body', 'neck1', turn * 0.3, turn * 0.05, nod * 0.25)
  b.neck2 = from(b.neck1, 'neck1', 'neck2', turn * 0.33, turn * 0.08, nod * 0.3 - Math.abs(turn) * 0.05)
  const head = (b.head = from(b.neck2, 'neck2', 'head', turn * 0.37, turn * 0.1 + tilt, nod * 0.45))
  b.jaw = at(head, add(sub(REST.jaw, REST.head), [0, -0.05 * chew, -0.42 * slide]), slide * 0.05, 0, -0.1 * chew)
  b.ring = from(head, 'head', 'ring', 0, 0, -nod * 0.8 + (p.ring ?? 0))
  b.earR = from(head, 'head', 'earR', -0.55 * (p.earR ?? 0), 0.3 * hang, 0)
  b.earL = from(head, 'head', 'earL', 0.55 * (p.earL ?? 0), -0.3 * hang, 0)
  const shut = Math.max(lids, blink(now * 0.7, 5))
  for (const k of [1, -1] as const) b[k > 0 ? 'lidR' : 'lidL'] = spun(from(head, 'head', k > 0 ? 'lidR' : 'lidL'), hinge(eyeAt(k)), opens(eyeAt(k), HEAD.y) * (0.5 - shut) * 1.7)
  let t = (b.tail1 = from(f, 'body', 'tail1', 0, 0, 0))
  for (const [i, n] of (['tail2', 'tail3', 'tail4', 'tail5'] as const).entries()) t = b[n] = from(t, `tail${i + 1}` as Bone, n, -swing * 0.12 * i, 0, -(p.tail ?? 0) * 0.16 * i)
  const mien: Mien = { shut, gaze: [p.left ?? 0, p.up ?? 0], seed: 3 }
  show(s, GREG, b, mien)
  return { head, neck: b.neck1 }
}

// ---- what one can stand on

const still: L[] = [...trunk.filter((l) => l.bone !== 'neck1' && l.bone !== 'neck2' && l.bone !== 'head'), ...Object.values(LEGS).flatMap(chain)]
/** How high he is at `x`, over his spine. */
export function topAt(x: number): number {
  let y = 24
  for (let i = 0; i < 60; i++) { const d = body.at(x, y, 0); if (d < 0.02) break; y -= Math.max(0.03, d * 0.7) }
  return y
}
/** Trunk and legs as plain triangles, a hand's breadth inside his skin: what moves with his breath lies over it (greg.ts). */
export const gregSolid = (s: Sink, f: Frame): Generator<void, void, void> => hull(s, f, still, 1.4, 1.5, 0.3)
/** His legs as one sees them, hair and hoof and all, a box round each bone: for the lens alone (Actor.hides). What one rolls on lies a hand's breadth inside of his skin, and over that the lens had looked as if nothing were there, at the whole length of a foreleg (2027-01-01). */
export const legsSeen = (f: Frame): { f: Frame; half: V3 }[] => Object.values(LEGS).flatMap((points) => points.slice(1).map(([p, r], i) => {
  const [q, was] = points[i]!, a = atIn(f, q), b = atIn(f, p), way = sub(b, a), l = Math.hypot(...way) || 1, x: V3 = [way[0] / l, way[1] / l, way[2] / l], z = unit(cross(x, [0, 1, 0])), thick = (r + was) / 2 + 0.55
  return { f: { o: mix3(a, b, 0.5), x, y: cross(z, x), z }, half: [l / 2 + r + 0.3, thick, thick] as V3 }
}))
/** The joints of his tail as he was made, and how thick it is there: it lies on the bank, and one rolls up on it. */
export const TAIL: readonly (readonly [p: V3, r: number])[] = [...tailPoints.map((p, i) => [p, [1.15, 0.92, 0.78, 0.66, 0.56][i]!] as const), [TIP, 0.45]]
