import { add, atIn, clamp, dirIn, dot, sub, turned, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { type Lump } from '../../../cast/craft/clay'
import { hull } from './hull'
import { figure, show, type Skin } from '../../../cast/craft/figure'
import type { Leaf } from '../../../cast/craft/plant'
import { at, sized } from '../../../cast/paint'
import { eyeOf, hinge, opens, spun, type Eye } from './eyes'

// The cat, asleep: grey tabby with white feet, seven metres of her along +x, her face towards +z, where the bench ends and one looks up at her. Y 0 is what she lies on; a paw and her tail hang down before it.

type Bone = 'body' | 'belly' | 'head' | 'earR' | 'earL' | 'lidR' | 'lidL' | 'paw' | 'toes' | 'tail1' | 'tail2' | 'tail3' | 'tail4' | 'tail5'
type Paint = 'grey' | 'dark' | 'white' | 'nose' | 'inner' | 'iris' | 'ball' | 'rim'
type S = Skin<Bone, Paint>
type L = Lump<Bone>
const smooth = (v: number): number => { const u = clamp(v); return u * u * (3 - 2 * u) }
const both = <T>(f: (k: 1 | -1) => T[]): T[] => [...f(1), ...f(-1)]

/** Her face: ahead (a), up (b), to her right (c), from the middle of her head. */
const FACE = turned([2.35, 1.62, 1.05], -1.12, 0.1, -0.1)
const C = (a: number, b: number, c: number): V3 => atIn(FACE, [a, b, c])
const inFace = (p: V3): V3 => { const d = sub(p, FACE.o); return [dot(d, FACE.x), dot(d, FACE.y), dot(d, FACE.z)] }
/** As `turned` has it, for a lump that lies as her head does. */
const lie = [-1.12, 0.1, -0.1] as const

const EYE = (k: 1 | -1): Eye => ({ at: C(0.55, 0.08, 0.47 * k), r: 0.48, out: dirIn(FACE, [1, 0.06, 0.42 * k]), corner: dirIn(FACE, [0.25, -0.26, -k]), high: 0.62, low: 0.5 })
const TAIL: readonly V3[] = [[-3.35, 1.15, 0.2], [-3.95, 0.85, 1.1], [-3.75, 0.42, 1.95], [-3.55, -0.7, 2.42], [-3.5, -2.1, 2.5]], END: V3 = [-3.45, -3.7, 2.45]
const REST: Record<Bone, V3> = {
  body: [0, 1.4, 0], belly: [-0.7, 1.3, 0], head: C(-0.5, -0.3, 0), earR: C(-0.05, 0.78, 0.62), earL: C(-0.05, 0.78, -0.62), lidR: EYE(1).at, lidL: EYE(-1).at, paw: [1.15, 0.55, 1.75], toes: [1.2, -0.95, 2.35],
  tail1: TAIL[0]!, tail2: TAIL[1]!, tail3: TAIL[2]!, tail4: TAIL[3]!, tail5: TAIL[4]!,
}
const trunk: L[] = [
  { at: [-2.05, 1.45, 0], r: [1.75, 1.6, 1.62] }, { at: [-0.4, 1.4, 0], r: [2.1, 1.5, 1.55], bone: 'belly' }, { at: [1.15, 1.42, -0.1], r: [1.35, 1.35, 1.3] },
  { at: [-2.4, 2.1, -0.1], to: [1.3, 2.15, -0.15], r: 0.72, thin: 0.66, soft: 0.7 },
  // Her haunch, and the foot that comes out from under it.
  { at: [-2, 1.15, 1.2], r: [1.25, 1.12, 0.66], soft: 0.3 }, { at: [-2.4, 0.42, 1.6], to: [-0.95, 0.36, 1.95], r: 0.4, thin: 0.36, soft: 0.2 },
  // What her chin lies on.
  { at: [1.2, 0.6, 0.8], to: [2.9, 0.42, 1.75], r: 0.5, thin: 0.38, soft: 0.3 },
  { at: [1.75, 1.6, 0.35], r: [1.05, 1.02, 1], soft: 0.5 },
]
const skull: L[] = [
  { at: C(0, 0.05, 0), r: [1.06, 0.95, 1.08], turn: lie }, ...both((k): L[] => [{ at: C(0.25, -0.35, 0.68 * k), r: [0.62, 0.55, 0.5], turn: lie, soft: 0.3 }, { at: C(0.98, -0.42, 0.22 * k), r: [0.36, 0.27, 0.31], turn: lie, soft: 0.12 }, { at: C(0.78, 0.42, 0.5 * k), r: [0.35, 0.2, 0.36], turn: lie, soft: 0.25 }]),
  { at: C(0.4, 0.3, 0), to: C(1.12, -0.14, 0), r: 0.42, thin: 0.23, soft: 0.25 }, { at: C(0.88, -0.68, 0), r: [0.3, 0.19, 0.28], turn: lie, soft: 0.1 },
  ...both((k): L[] => [{ at: C(1.04, 0.08, 0.52 * k), r: [0.3, 0.27, 0.36], turn: lie, cut: true, soft: 0.2 }]),
]
/** Stripes round her, as on a mackerel, broken and never two alike; less than nothing: dark. */
const stripes = (p: V3): number => {
  const bend = 0.35 * Math.sin(p[1] * 1.7 + 1) + 0.22 * Math.sin(p[2] * 2.1 + p[0] * 0.6), w = Math.sin((p[0] + bend) * 4.6 + 0.5 * Math.sin(p[0] * 1.3)), low = smooth((p[1] - 0.4) / 0.9), spine = Math.abs(p[2] + 0.12) - 0.2
  return Math.min((0.55 + 0.5 * Math.sin(p[1] * 3.1 + p[0] * 2.3) * 0.5 + (1 - low) - w) * 0.16, p[1] > 2.4 ? spine : 1)
}
/** On her forehead they stand upright, on her cheeks they lie. */
const masks = (p: V3): number => {
  const [a, b, c] = inFace(p), z = Math.abs(c)
  if (b > 0.32) return (Math.abs(Math.sin(z * 6.4 + 0.35)) - 0.5 + 0.45 * smooth((a - 0.85) / 0.2)) * 0.12
  return z > 0.72 ? (Math.abs(Math.sin(b * 6 + z * 1.6 + 0.4)) - 0.4) * 0.12 : 1
}
const whites = (p: V3): number => { const [a, b, c] = inFace(p); return Math.min(0.5, Math.hypot((a - 1.05) * 0.8, (b + 0.62) * 1.05, c * 0.85) - 0.5) }
const backwards = (p: V3): V3 => [-1, -0.35 - 0.3 * Math.abs(p[2]), 0.25 * Math.sign(p[2])]
const faceway = (p: V3): V3 => { const [a, b, c] = inFace(p); return dirIn(FACE, [-1.1 + 0.4 * a, 0.35 * b + (b < -0.25 ? -0.55 : 0.25), c * 0.9]) }
const apart = (p: V3): number => Math.min(...([1, -1] as const).map((k) => Math.hypot(...sub(p, EYE(k).at))))
const foot = (y: number) => (p: V3): number => p[1] - y

const ear = (k: 1 | -1): S => ({
  stuff: 'coat', paint: ['grey', 'inner'], bone: k > 0 ? 'earR' : 'earL', cell: 0.8, soft: 0.1, 
  // Rose where it is hollow.
  patch: (p) => { const [a, b, c] = inFace(p), t = clamp((b - 0.86) / 0.64), d = Math.hypot(a - 0.36 + 0.24 * t, (Math.abs(c) - 0.62 - 0.24 * t) * 1.05); return b > 0.8 ? d - 0.4 * (1 - 0.8 * t) : 1 },
  lumps: [{ at: C(-0.08, 0.72, 0.6 * k), to: C(-0.12, 1.55, 0.88 * k), r: 0.46, thin: 0.07 }, { at: C(0.36, 0.86, 0.62 * k), to: C(0.12, 1.5, 0.86 * k), r: 0.38, thin: 0.06, cut: true, soft: 0.07 }],
  grows: [
    { every: 0.13, way: (p) => dirIn(FACE, [0, 1, 0.3 * k + 0 * p[0]]), long: 0.22, wide: 0.03, lift: 0.2, curl: 0.2, root: 0.85, where: (p) => (inFace(p)[0] > 0.04 ? 0 : 1) },
    { every: 0.12, way: () => dirIn(FACE, [0.3, 0.9, -0.5 * k]), long: 0.5, wide: 0.022, lift: 0.5, curl: 0.4, root: 0.9, near: 1, where: (p) => { const [a, b] = inFace(p); return a > 0.05 && b < 1.15 ? 0.7 : 0 } },
  ],
})
const hair = (long: number, every: number): NonNullable<S['grows']>[number] => ({ every, way: backwards, long, wide: 0.05, lift: 0.22, curl: 0.3, wild: 0.6, round: 0.5, root: 0.86, leaf: [0.7, 1, 0.8, 0], near: 1, where: (_, n) => (n[1] < -0.35 ? 0 : 1) })
const whisker = (k: number, i: number): Leaf => {
  const o = C(1.12, -0.42 - 0.07 * (i % 3), (0.32 + 0.05 * (i % 2)) * k), d = dirIn(FACE, [0.35 - 0.1 * (i % 2), 0.16 - 0.13 * i, k])
  return { path: (t) => add(add(o, d, 1.75 * t * (0.75 + 0.1 * i)), [0, -0.35, 0], t * t), out: [0, 1, 0], wide: 0.013, leaf: [1, 0.9, 0.6, 0.25], round: 0.9, root: 0.95 }
}
export const CAT = figure({
  id: 'cat', cell: 0.17, reach: 5.4, easy: 1.4, stays: true, alp: true, deep: 1.6, bones: REST,
  paints: { grey: 0x8d877c, dark: 0x393430, white: 0xe9e4da, nose: 0xc58a80, inner: 0xc9a093, iris: 0x86a83a, ball: 0x5e7a2c, rim: 0x2e2420 },
  skins: [
    { stuff: 'coat', paint: ['grey', 'dark', 'white'], bone: 'body', soft: 0.42, lumps: trunk, patch: stripes, band: (p) => (p[2] > 1.2 && p[1] < 0.85 ? Math.min(p[1] - 0.86, 0.05 - Math.max(p[0] + 1.5, -9) * (p[0] < 0 ? 1 : 9)) : 0.5), grows: [hair(0.52, 0.138), { ...hair(0.8, 0.5), wide: 0.035, lift: 0.5, curl: 0.55, near: 2 }] },
    {
      stuff: 'coat', paint: ['grey', 'dark', 'white'], bone: 'head', soft: 0.24, cell: 0.62, lumps: skull, patch: masks, band: whites,
      grows: [{ ...hair(0.3, 0.105), way: faceway, wide: 0.036, long: (p) => 0.24 + 0.28 * smooth((Math.abs(inFace(p)[2]) - 0.6) / 0.4) * smooth((0.35 - inFace(p)[1]) / 0.3), where: (p) => (apart(p) < 0.5 || inFace(p)[0] > 1.26 ? 0 : 1) }],
    },
    ear(1), ear(-1),
    ...both((k) => eyeOf<Bone, Paint>(EYE(k), FACE.y, { head: 'head', lid: k > 0 ? 'lidR' : 'lidL', iris: 'iris', white: 'ball', skin: 'grey', edge: 'rim', stuff: 'coat', pupil: 2, hair: { way: faceway, long: 0.24, wide: 0.036, many: 70 } })),
    { stuff: 'flesh', paint: 'nose', bone: 'head', cell: 0.2, soft: 0.06, worn: 0.6, band: () => 0.014, lumps: [{ at: C(1.27, -0.2, 0), r: [0.1, 0.085, 0.17], turn: lie }, { at: C(1.27, -0.29, 0), r: [0.08, 0.1, 0.07], turn: lie }, ...both((k): L[] => [{ at: C(1.37, -0.225, 0.1 * k), r: [0.05, 0.03, 0.04], turn: lie, cut: true, soft: 0.02 }])] },
    // The line from her nose down and to both sides: she smiles, and does not know it.
    ...both((k): S[] => [{ stuff: 'flesh', paint: 'rim', bone: 'head', worn: 0.2, band: () => 7, line: { path: (t) => (t < 0.3 ? C(1.31 - 0.1 * t, -0.36 - 0.5 * t, 0.01 * k) : C(1.28 - 0.42 * (t - 0.3), -0.51 - 0.12 * Math.sin((t - 0.3) * 4.4), (0.01 + 0.62 * (t - 0.3)) * k)), r: (t) => 0.0095 * (1 - 0.6 * t), steps: 14, sides: 5 } }]),
    { stuff: 'coat', paint: 'white', bone: 'head', near: 1, leaves: both((k) => [0, 1, 2, 3, 4].map((i) => whisker(k, i))) },
    // One paw hangs down, as if somebody had forgotten it there.
    {
      stuff: 'coat', paint: ['grey', 'dark', 'white'], bone: 'paw', cell: 0.8, soft: 0.2, patch: (p) => (Math.sin(p[1] * 6 + 0.6 * Math.sin(p[0] * 5)) + 0.45) * 0.1, band: foot(-0.75),
      lumps: [{ at: [1.05, 0.75, 1.3], to: [1.18, 0.35, 2.15], r: 0.52, thin: 0.44 }, { at: [1.18, 0.35, 2.15], to: [1.2, -0.95, 2.36], r: 0.43, thin: 0.36 }, { at: [1.2, -1.2, 2.42], r: [0.42, 0.4, 0.42], bone: 'toes' }, ...[-0.26, -0.09, 0.09, 0.26].map((z): L => ({ at: [1.2 + z * 1.05, -1.5 + Math.abs(z) * 0.4, 2.52 - Math.abs(z) * 0.3], r: [0.14, 0.18, 0.19], bone: 'toes', soft: 0.07 }))],
      grows: [{ ...hair(0.3, 0.15), way: () => [0, -1, 0.15], wide: 0.055 }],
    },
    {
      stuff: 'coat', paint: ['grey', 'dark'], bone: 'tail1', cell: 1, soft: 0.3, patch: (p) => (p[1] < -3.1 ? -0.1 : (Math.sin((p[1] * 1.2 - p[2] * 0.7) * 4.2) + 0.25) * 0.12),
      lumps: TAIL.map((p, i): L => ({ at: p, to: TAIL[i + 1] ?? END, r: [0.44, 0.42, 0.4, 0.38, 0.35][i]!, thin: [0.42, 0.4, 0.38, 0.35, 0.24][i]!, bone: `tail${i + 1}` as Bone })),
      grows: [{ ...hair(0.5, 0.17), way: (p) => (p[1] > 0.5 ? [-0.2, -0.3, 1] : [0, -1, 0]), lift: 0.4, curl: 0.35 }],
    },
  ],
})
export interface CatPose {
  now?: number
  /** Each eye, 0 shut to 1 open; how wide her pupils are; where she looks: to her left, and up. */
  right?: number; left?: number; wide?: number; gazeX?: number; gazeY?: number
  /** Each ear, turned out to whoever makes a noise, 0 to 1; a twitch of both, -1 to 1. */
  earR?: number; earL?: number; flick?: number
  /** In and out, -1 to 1. */
  breath?: number
  /** Her tail: how far its end swings to her left, and how much of a hook it makes. */
  tail?: number; hook?: number
  /** She has taken it up out of somebody's way, 0 to 1. */
  lift?: number
  /** Her paw, when she dreams. */
  dreams?: number
}
export function drawCat(s: Sink, f: Frame, p: CatPose): Frame {
  const { now = 0, right = 0, left = 0, breath = Math.sin(now * 1.35), flick = 0, tail = 0, hook = 0, dreams = 0, lift = 0 } = p
  const body = at(f, REST.body), b: Partial<Record<Bone, Frame>> = { body }, joint = (from: Frame, a: Bone, n: Bone, yaw = 0, pitch = 0, roll = 0): Frame => at(from, sub(REST[n], REST[a]), yaw, pitch, roll)
  b.belly = sized(joint(body, 'body', 'belly'), [1, 1 + 0.03 * breath, 1 + 0.045 * breath])
  const head = (b.head = joint(body, 'body', 'head', 0, 0.012 * breath, 0.012 * breath))
  for (const [n, k, t] of [['earR', 1, p.earR ?? 0], ['earL', -1, p.earL ?? 0]] as const) b[n] = spun(joint(head, 'head', n), FACE.y, -k * 0.75 * t + 0.35 * k * flick)
  for (const [n, k, open] of [['lidR', 1, right], ['lidL', -1, left]] as const) b[n] = spun(joint(head, 'head', n), hinge(EYE(k)), -opens(EYE(k), FACE.y) * (1 - open) * 1.1)
  b.paw = joint(body, 'body', 'paw', 0, 0, 0.05 * Math.sin(now * 0.7) + 0.1 * dreams * Math.sin(now * 17))
  b.toes = joint(b.paw, 'paw', 'toes', 0, 0, 0.35 * dreams * Math.sin(now * 17 + 1))
  let t = (b.tail1 = joint(body, 'body', 'tail1'))
  // Where it bends over the edge it bends back up, and its end stands there and waits.
  for (const [i, n] of (['tail2', 'tail3', 'tail4', 'tail5'] as const).entries()) t = b[n] = joint(t, `tail${i + 1}` as Bone, n, 0, (i > 2 ? -hook * 0.5 : 0) - lift * [0.35, 0.8, 0.6, 1][i]!, i > 1 ? tail * 0.35 * (i - 1) * (1 - 0.7 * lift) : 0)
  show(s, CAT, b, { wide: p.wide ?? 0.2, gaze: [p.gazeX ?? 0, p.gazeY ?? 0], shut: 1 - Math.max(right, left), seed: 2 })
  return head
}
/** The middle of her face, how far along her it is, and the ways ahead and to its right: for whoever has to know what she could see. */
export const FACE_AT = { o: FACE.o, x: FACE.o[0], f: FACE.x, r: FACE.z } as const
export const catSolid = (s: Sink, f: Frame): Generator<void, void, void> => hull(s, f, [...trunk, { at: FACE.o, r: [1.1, 1, 1.1] }], 0.4, 0.55, 0.06)
