import { add, atIn, clamp, cross, dirIn, dot, mix3, mul, sub, turned, unit, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blink } from '../../../cast/craft/alive'
import { Shape, through, type Lump } from '../../../cast/craft/clay'
import { figure, show, type Mien, type Skin } from '../../../cast/craft/figure'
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

// The same comb guides the hairs and the skin between their roots, even where he is too far away to draw a strand.
const backwards = ([x, y, z]: V3): V3 => {
  const down = smooth(Math.abs(z) / 7), haunch = smooth((-5 - x) / 4) * smooth((13 - y) / 5)
  const u = x + 4.1, v = y - 11.8, radius = Math.hypot(u, v)
  const whirl = smooth((5 - radius) / 2.5) * smooth((Math.abs(z) - 3) / 2) / (radius + 0.01)
  const wave = 0.1 * Math.sin(1.9 * x + 0.7 * y + 2 * z) + 0.07 * Math.sin(1.4 * y - 3 * z)
  return [
    -1 + 0.7 * haunch + (0.8 * u - 1.45 * v) * whirl,
    -0.12 - 0.75 * down - 0.7 * haunch + (1.45 * u + 0.8 * v) * whirl + wave,
    0.38 * Math.tanh(z) + wave,
  ]
}
// A wheel is two metres across. The wet hairs round the lip barely stand up at all.
const short = (way: (p: V3) => V3, many: number): NonNullable<S['hair']> => ({
  form: 'strand', way, many, long: 0.156, wide: 0.03, stands: 0.32, wild: 0.22, sheer: true,
})
const pelt: NonNullable<S['hair']> = {
  ...short(backwards, 21700),
  // Most of the close views are from his back. Don't spend those hairs underneath him.
  dense: ([x, y]) => y < 3 ? 0 : 0.35 + smooth((y - 9) / 5) * (1 + 2 * smooth((x + 6) / 6)),
  stands: 0.36,
}
const ribs = (p: V3): number => {
  const on = smooth((3.5 - Math.abs(p[0])) / 3) * smooth((14.5 - p[1]) / 3) * smooth((p[1] - 7) / 3)
  return -0.13 * on * Math.sin(p[0] * 2.5 - p[1] * 0.35) + 0.1 * Math.sin(p[0] * 0.9 + p[1] * 0.7) * Math.sin(p[1] * 0.8 - p[2] * 0.6)
    // The curtain hangs in folds.
    + 0.13 * smooth((p[0] - 10.5) / 2) * smooth((17 - p[1]) / 3) * Math.sin(p[1] * 2.1 + p[0] * 0.8)
}

// ---- legs

/**
 * Two claws, each turned on the lathe and then pulled into its shape: flat towards the other, with a gap one can see through, longest at the toe, and its wall leans back as it goes up to the hair. It grows a ring a month, all of them level with that; its edge is worn pale.
 * (As two lumps side by side nobody knew what lay there: an art director, 2027-01-02.)
 */
const CLAW = { long: 1.02, high: 1.3, wide: 0.66, leans: 0.62 } as const
const claws = (o: V3, yaw: number): S[] => [-1, 1].map((c): S => {
  const f = turned([o[0], 0, o[2]], yaw + 0.07 * c)
  return {
    stuff: 'hoof', paint: ['tip', 'horn'], bone: 'body', seam: () => 12, worn: ([, y]) => 0.08 + 0.1 * smooth((y - 0.7) / 0.3) + 0.3 * smooth((0.16 - y) / 0.12),
    lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 18, rows: [[-0.04, 0.96], [0.05, 1.02], [0.24, 0.97], [0.46, 0.9], [0.7, 0.83], [0.88, 0.77], [0.98, 0.66], [1.03, 0.4], [1.05, 0.001]] },
    warp: ([x, y, z]) => atIn(f, [(x > 0 ? 1.28 * x : 0.82 * x) * CLAW.long + (0.3 - y) * CLAW.leans, y * CLAW.high, c * 0.3 + (z * c > 0 ? z * (1 - 0.3 * Math.max(x, 0) ** 2) : 0.3 * z) * CLAW.wide]),
  }
})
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
    worn: -1, lies: downwards(points),
    hair: {
      ...short(downwards(points), 1200),
      dense: (p) => p[1] < 0.3 || body.at(...p) < -0.2 ? 0 : 1,
    },
  },
  ...claws(add(points[4]![0], [Math.cos(yaw) * 0.75, 0, -Math.sin(yaw) * 0.75]), yaw),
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
const muzzle = (a: number, b: number, c: number) =>
  smooth((a - 5.35) / 1.1) * smooth((-b - 0.26) / 0.65) * smooth((Math.abs(c) - 0.47) / 0.55)

/** Out of the whorl between his eyes: up to the poll, to the sides, and down to the nose. */
const faceway = (p: V3): V3 => {
  const [a, b, c] = inHead(p), u = a - 2.84, radius = Math.hypot(u, c)
  const spin = 2.2 * smooth((2.25 - radius) / 1.8) * smooth((b + 1) / 0.94)
  const cheek = smooth((-b - 0.45) / 1.55), side = muzzle(a, b, c)
  return dirIn(HEAD, [
    u * (1 - cheek) - 1.3 * cheek - spin * c - side * (1.2 + 0.36 * Math.cos(b * 6 + c)),
    -0.38 * Math.abs(c) + 0.37 * b + side * (0.73 + 0.29 * Math.sin(b * 8 - a)),
    1.1 * c + spin * u + 0.05 * Math.sin(a * 3.1),
  ])
}
const blaze = (p: V3): number => {
  const [a, b, c] = inHead(p)
  const wide = 0.55 + 0.62 * smooth((3.4 - a) / 2.2) - 0.5 * smooth((1.3 - a) / 1.4) + 1.27 * smooth((a - 6.2) / 1.5)
  const jaw = 7.4 + 0.45 * Math.sin(b * 4.1 + c * 1.7) + 0.2 * Math.sin(b * 11 - c * 5)
  const front = Math.abs(c) - wide - 0.1 * Math.sin(a * 2.7 + c)
    + 0.9 * Math.max(0, -b - 2.2) * smooth((jaw - a) / 2.2)
  // Across his cheek the blaze widens faster than the hairs can overlap. Measure back along
  // the nose instead, letting neighbouring tufts share a colour where they trail into the brown.
  const edge = 6.94 - 0.46 * smooth((-b - 2.45) / 1.55) + 0.17 * Math.sin(4.3 * b + 0.7 * c)
    + 0.1 * Math.sin(9.2 * b + 1.75 * c) + 0.065 * Math.sin(14 * b - 3 * c)
  return front + muzzle(a, b, c) * (0.62 * (edge - a) - front)
}
const horn = through([[0.75, -0.75, 1.1], [0.35, -0.35, 2.6], [0.25, 0.15, 4.1], [0.75, 1.2, 5.5], [1.75, 2.75, 6.1], [2.7, 4.4, 5.9]])
const damp = (p: V3) => smooth((inHead(p)[0] - 5.7) / 2.2)
const clearOfEye = (p: V3) => {
  const [a, b, c] = inHead(p)
  return smooth((Math.hypot(a - EYE.a, b - EYE.b, Math.abs(c) - EYE.c) - EYE.r * 1.06) / 0.35)
}

/** His eyes lie at the sides of his head and look ahead a little; he is half asleep. */
const eyeAt = (k: 1 | -1): Eye => ({ at: H(EYE.a, EYE.b, EYE.c * k), r: EYE.r, out: dirIn(HEAD, [0.42, 0.2, k]), corner: dirIn(HEAD, [1, 0.42, 0]), high: 0.26, low: 0.44 })
const eye = (k: 1 | -1): S[] => {
  const e = eyeAt(k), out = unit(e.out), axis = hinge(e), up = mul(cross(axis, out), opens(e, HEAD.y))
  // Sweep away from the wet rim on both lids so nothing grows over the reflection when he blinks.
  const away = (p: V3) => add(mul(axis, -0.65), up, Math.sign(dot(sub(p, e.at), up)))
  return eyeOf<Bone, Paint>(e, HEAD.y, {
    head: 'head', lid: k > 0 ? 'lidR' : 'lidL', iris: 'iris', white: 'tip', skin: 'hide', edge: 'dark',
    stuff: 'hide', pupil: 1, lashes: 0.95,
    // The socket would shade both lids as if they were inside his head. Most of the cap is hidden there.
    nap: {
      table: 'lids', worn: -0.75, lies: away,
      hair: {
        ...short(away, 640), long: 0.112, wide: 0.02, stands: 0.37, wild: 0.32,
        dense: (p) => smooth((dot(sub(p, e.at), out) / e.r - 0.23) / 0.65),
      },
    },
  })
}

const ear = (k: 1 | -1): S => ({
  stuff: 'hide', paint: ['hide', 'dark'], bone: k > 0 ? 'earR' : 'earL', cell: 0.4, soft: 0.3,
  patch: (p) => {
    const [a, , c] = inHead(p)
    return 1.3 * Math.max(2.5 - Math.abs(c), 1.32 - a)
  },
  lumps: [
    { at: H(1.15, -1.3, 1.9 * k), to: H(1.1, -1.4, 2.8 * k), r: 0.6, thin: 0.75 }, { at: H(1, -1.55, 3.9 * k), r: [0.5, 1.02, 1.7], turn: lie(0, 0, 0.12 * k) },
    { at: H(1.55, -1.5, 3.85 * k), r: [0.55, 0.74, 1.42], turn: lie(0, 0, 0.12 * k), cut: true, soft: 0.25 },
  ],
  worn: -1,
  lies: () => dirIn(HEAD, [0, -0.25, k]),
  hair: {
    ...short((p) => dirIn(HEAD, [0.3, inHead(p)[1] > -1.5 ? -0.28 : 0.28, k]), 1350),
    stands: 0.46, wild: 0.34,
  },
})

// The centre of a lock sweeps to one side. The loose ends turn back just before they reach the blaze.
const forelock: S['leaves'] = Array.from({ length: 475 }, (_, i) => {
  const lock = i % 15, side = (lock - 7) / 7, spread = Math.sin(i * 14.79)
  const root = 0.93 * side + 0.18 * spread
  const lift = 0.48 + 0.09 * Math.sin(5.2 * lock) + 0.12 * Math.sin(i * 8.53)
  const long = 2.12 - 0.54 * side * side + 0.28 * Math.cos(lock * 2.9) + 0.19 * Math.cos(i * 3.8)
  const sweep = 0.21 * Math.sin(lock * 1.4) - 0.27 + 0.09 * Math.cos(i * 0.17)
  // The forehead slopes away steeply. First grow back over the poll, high enough to clear
  // the nape from the rider's side, then drop into the same fringe over the blaze.
  const high = (1 - 0.48 * side * side) * (0.64 + 0.21 * Math.sin(lock * 2.5) + 0.16 * Math.cos(i * 3.1))
  const back = 0.66 + 0.32 * Math.sin(lock * 1.76) + 0.12 * spread
  const lean = 0.28 + 0.39 * Math.cos(side * 4.5) + 0.1 * spread
  return {
    path: (t) => {
      const curl = (i % 5 < 2 ? 0.12 : high) * 6.75 * t * (1 - t) ** 2
      const a = (-0.18 + 0.38 * Math.sin(i * 2.8)) * (1 - t) + long * (1 - Math.cos(1.78 * t)) / 1.208
      const c = root + 0.21 * side * t + sweep * Math.sin(t * 3.8) + 0.07 * Math.sin(i + t * 6.2)
      const b = 0.04 + 0.19 * t - 0.24 * c * c + lift * Math.sin(Math.PI * t) + 0.045 * spread
      // Bury even the outside roots. One looks down on them from the strap.
      return H(a - back * curl, b + curl - 0.55 * (1 - t) ** 5, c - lean * curl)
    },
    // A constant normal would twist the ribbon where it first grows straight up.
    out: (t) => dirIn(HEAD, [
      -1 + 1.55 * smooth((t - 0.1) / 0.44), 1.35 * smooth(t / 0.34) - 0.35, side * 0.7 + 0.45 * spread,
    ]),
    wide: 0.02 + 0.007 * Math.sin(1.78 * i),
    round: 0.46, root: 0.6, leaf: [0.71, 1, 1, 0.91, 0.85, 0.8, 0.65, 0.45, 0.23, 0],
  }
})

const face: S[] = [
  {
    stuff: 'hide', paint: ['hide', 'blaze'], bone: 'head', cell: 0.42, soft: 0.6, lumps: skull, patch: blaze,
    // The line of his mouth.
    rough: (p) => { const [a, b] = inHead(p); return 0.09 * clamp((a - 4.7) / 0.8) * Math.exp(-(((b + 2.66 - 0.05 * (a - 6)) / 0.07) ** 2)) },
    lies: faceway, worn: (p) => -1 - damp(p),
    hair: {
      ...short(faceway, 13100),
      long: (p) => (0.156 - 0.08 * damp(p) * (1 - 0.8 * smooth(1 - Math.abs(blaze(p)) / 0.36))) * clearOfEye(p),
      stands: (p) => 0.35 - 0.2 * damp(p),
      dense: (p) => inHead(p)[0] > 8.4 ? 0 : 1 + 1.5 * smooth(1 - Math.abs(blaze(p)) / 0.6),
      wide: 0.027, sheer: false,
    },
  },
  {
    stuff: 'coat', paint: 'hide', bone: 'head', cell: 0.8, soft: 0.5, worn: -3,
    lumps: [{ at: H(0.35, -0.75, 0), r: [1.05, 0.95, 1.35], turn: lie() }],
  },
  { stuff: 'coat', paint: 'hide', bone: 'head', worn: -3, near: 1, leaves: forelock.slice(0, 245) },
  { stuff: 'coat', paint: 'hide', bone: 'head', worn: -3, near: 2, leaves: forelock.slice(245) },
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
// The hair here needs the moving plane of the strap, even where he is still (draw/toys.ts).
const neck = 16 + Object.keys(REST).indexOf('neck1')
const round = (t: number, out = 0): V3 => { const a = t * Math.PI * 2, w = add(mul(DOWN, Math.cos(a)), [0, 0, 1], Math.sin(a)); return add(outTo(STRAP, w), w, out) }
/** How far out something lies all the way round, `out` from the middle of his neck or so far along it: it goes over hollows and folds, as leather does, and not into them. */
const girth = (along: number): number[] => {
  const o = add(STRAP, ALONG, along), far = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return Math.hypot(...sub(outTo(o, add(mul(DOWN, Math.cos(a)), [0, 0, 1], Math.sin(a))), o)) })
  const near = (n: number, by: (v: number[]) => number) => (_: number, i: number, all: number[]) => by(Array.from({ length: 2 * n + 1 }, (_, k) => all[(i + k - n + 48) % 48]!))
  return far.map(near(1, (v) => Math.max(...v))).map(near(2, (v) => v.reduce((a, b) => a + b) / v.length))
}
/** Both of its edges lie on him, and the strap leans from the one to the other: where his neck comes out of his shoulders it widens, and a band that stood straight up had been a hoop round nothing there (an art director, 2027-01-01). */
const [LOW, MID, HIGH] = [-WIDE, 0, WIDE].map(girth) as [number[], number[], number[]]
const outAt = (i: number): V3 => { const a = ((i % 48) / 48) * Math.PI * 2; return add(mul(DOWN, Math.cos(a)), [0, 0, 1], Math.sin(a)) }
// (Where he is rounder than a band can be it is pulled a little into him in its middle: laid on that, both its edges had stood a hand over the hair.)
const loop = (() => { const all = Array.from({ length: 49 }, (_, i) => { const flat = (LOW[i % 48]! + HIGH[i % 48]!) / 2; return add(STRAP, outAt(i), (Math.max(MID[i % 48]!, flat) + flat) / 2) }); return through([...all, all[1]!]) })()
/** Which way its width goes there, half of it as long as that. */
const across = (t: number): V3 => { const q = (((t % 1) + 1) % 1) * 48, i = Math.floor(q), u = q - i, lean = (k: number): number => HIGH[k % 48]! - LOW[k % 48]!, w = unit(mix3(outAt(i), outAt(i + 1), u)); return mul(unit(add(mul(ALONG, 2 * WIDE), w, lean(i) * (1 - u) + lean(i + 1) * u)), WIDE) }
const NAMES = Object.keys(REST) as Bone[], hide = new Shape(trunk, 1.6, (n) => NAMES.indexOf((n ?? 'body') as Bone))
/** What holds the strap: his neck, and by as much as it holds his skin under it whatever else does, so that it goes along with every fold of his. Only below his throat it is his neck's alone, for there hangs the bell. (All of it on the one bone, it swung out over his withers as he turned his head, and stood off him like a black bag: an art director, 2027-01-02.) */
const bound = (p: V3): readonly [Bone, Bone, number] => {
  const d = sub(p, STRAP), { bones, weights } = hide.held(...p), of_ = (i: number): Bone => NAMES[bones[i]!]!
  const own = bones.findIndex((_, i) => of_(i) === 'neck1'), next = bones.findIndex((_, i) => of_(i) !== 'neck1'), [n, o] = [weights[own] ?? 0, weights[next] ?? 0]
  return [next < 0 ? 'neck1' : of_(next), 'neck1', Math.max(n / (n + o || 1), smooth((dot(d, DOWN) / (Math.hypot(...d) || 1) - 0.45) / 0.45))]
}
/** Where the bell hangs from, as he was made: below his throat. */
export const HOOK: V3 = add(round(0), DOWN, 0.5)
const strap: S[] = [
  // A turned edge catches a narrow line of light above the roots pressed into the neck.
  ...[-1, 1].map((side): S => ({
    stuff: 'leather', paint: 'leather', bone: 'neck1', worn: 0.75, near: 1, hold: bound,
    line: {
      path: (t) => {
        const p = loop(t * 48 / 49)
        return add(add(p, unit(sub(p, STRAP)), 0.15), across(t), side * (1 - 0.052 / WIDE))
      },
      r: 0.064, steps: 60, closed: true, sides: 6,
    },
  })),
  // (On a table of its own: how open it lies is asked where it is made, and there it is in his neck.)
  // Under it a pad of felt, as under every collar that carries a bell as heavy as that: it goes into his hair, and where he turns his head and the leather comes off his withers one looks at that. (There had been a black wedge: one looked in between: two art directors, 2027-01-02.)
  { stuff: 'leather', paint: 'hide', bone: 'neck1', worn: 0.1, table: 'pad', hold: bound, line: { path: (t) => { const p = loop((t * 48) / 49); return add(p, unit(sub(p, STRAP)), -0.42) }, r: 0.47, flat: (t) => mul(across(t), 0.84), steps: 48, closed: true, sides: 8 } },
  // Brass nails along it.
  ...Array.from({ length: 17 }, (_, i): S => { const t = 0.02 + i / 17, q = loop((t * 48) / 49), out = unit(sub(q, STRAP)), p = add(q, out, 0.26); return { stuff: 'wire', paint: 'brass', bone: 'neck1', near: 1, hold: () => bound(q), lathe: { at: p, axis: out, rows: [[0.02, 0.26], [0.1, 0.24], [0.2, 0.13], [0.23, 0.001]], sides: 12 } } }),
  { stuff: 'leather', paint: 'leather', bone: 'neck1', worn: 0.55, hold: bound, line: { path: (t) => { const p = loop((t * 48) / 49); return add(p, unit(sub(p, STRAP)), 0.1) }, r: 0.17, flat: across, steps: 60, closed: true, sides: 14 }, seam: (p) => WIDE - 0.26 - Math.abs(dot(sub(p, STRAP), ALONG)) },
  { stuff: 'wire', paint: 'brass', bone: 'neck1', line: { path: (t) => { const a = t * Math.PI * 2, o = round(0.12, 0.42), w = unit(sub(o, STRAP)), s = cross(ALONG, w), q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55; return add(add(o, ALONG, q(Math.cos(a)) * 1.35), s, q(Math.sin(a)) * 0.95) }, r: 0.15, steps: 36, closed: true, sides: 8 } },
  { stuff: 'wire', paint: 'brass', bone: 'neck1', line: { path: (t) => { const a = t * Math.PI * 2; return add(add(HOOK, DOWN, 0.1 - 0.5 * Math.cos(a)), [0, 0, 1], 0.5 * Math.sin(a)) }, r: 0.13, steps: 22, closed: true, sides: 8 } },
]

export const GREG = figure({
  id: 'greg', cell: 0.56, reach: 24, easy: 1.7, stays: true, alp: true, deep: 7, bones: REST,
  paints: { hide: 0x874e2c, dark: 0x5c2f1c, blaze: 0xf0e4cf, cream: 0xc9a57a, nose: 0x9c6258, horn: 0xe2d2ab, tip: 0x3a3028, brass: 0x95693a, leather: 0x6d4022, iris: 0x96602c },
  skins: [
    {
      stuff: 'hide', paint: ['hide', 'cream'], bone: 'body', soft: 1.6, lumps: trunk, rough: ribs,
      patch: ([x, y, z]) => y - 3 - 0.5 * Math.sin(x * 0.9) - 3 * smooth((x - 8) / 3) * smooth((4 - Math.abs(z)) / 3),
      lies: backwards, worn: -1, hair: pelt, band: () => neck,
    },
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

/** One of his eyes, 1 his right: where it is when his head is there, and which way it looks. */
export function eyeIn(head: Frame, k: 1 | -1): { at: V3; out: V3 } { const e = eyeAt(k); return { at: atIn(head, sub(e.at, REST.head)), out: dirIn(head, unit(e.out)) } }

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
/** His legs and his tail as one sees them, hair and hoof and all, a box round each bone: for the lens alone (Actor.hides). What one rolls on lies a hand's breadth inside of his skin, and over that the lens had looked as if nothing were there, at the whole length of a foreleg (2027-01-01); and behind his tail the cheese came down where nobody saw it (two art directors, 2027-01-02). */
export const legsSeen = (f: Frame): { f: Frame; half: V3 }[] => [...Object.values(LEGS), TAIL].flatMap((points) => points.slice(1).map(([p, r], i) => {
  const [q, was] = points[i]!, a = atIn(f, q), b = atIn(f, p), way = sub(b, a), l = Math.hypot(...way) || 1, x: V3 = [way[0] / l, way[1] / l, way[2] / l], z = unit(cross(x, [0, 1, 0])), thick = (r + was) / 2 + 0.55
  return { f: { o: mix3(a, b, 0.5), x, y: cross(z, x), z }, half: [l / 2 + r + 0.3, thick, thick] as V3 }
}))
/** The joints of his tail as he was made, and how thick it is there: it lies on the bank, and one rolls up on it. */
export const TAIL: readonly (readonly [p: V3, r: number])[] = [...tailPoints.map((p, i) => [p, [1.15, 0.92, 0.78, 0.66, 0.56][i]!] as const), [TIP, 0.45]]
