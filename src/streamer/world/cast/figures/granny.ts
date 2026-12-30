import { atIn, clamp, dice, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard, type Live } from '../craft/alive'
import { bow, elbowOf, figure, show, type Mien, type Skin } from '../craft/figure'
import { at, sized } from '../paint'

// Grandma, knitted, by herself: stitches all over, eyes that are two buttons, glasses of wire, and a bun that is a ball of wool with the needles stuck in it.
// She looks along +x. Her body's frame is where her skirt begins; head, hands and feet are where whoever draws her wants them.

/** Her eye, and how far to the side it looks. */
const EYE: V3 = [0.618, 0.02, 0.292], OUT = 0.34
const ring = (r: number, off = 0) => (t: number): V3 => {
  const a = t * Math.PI * 2, x = Math.cos(a) * r, [s, c] = [Math.sin(OUT), Math.cos(OUT)]
  return [EYE[0] + off * c - x * s, EYE[1] + Math.sin(a) * r, EYE[2] + off * s + x * c]
}
/** From the middle of a button: across it, up, and out of it. */
const button = (x: number, y: number, out: number): V3 => [EYE[0] + out * Math.cos(OUT) - x * Math.sin(OUT), EYE[1] + y, EYE[2] + out * Math.sin(OUT) + x * Math.cos(OUT)]
const ARM = 1.15, LEG = 1.1
const limbs = ['armR1', 'armR2', 'armR3', 'legR1', 'legR2', 'legR3', 'armL1', 'armL2', 'armL3', 'legL1', 'legL2', 'legL3'] as const
const none: V3 = [0, 0, 0]
const hair = { stuff: 'yarn', paint: 'hair', bone: 'head', gauge: 0.062, table: 'head' } as const

type Bone = 'body' | 'head' | 'eyeR' | 'eyeL' | 'lidR' | 'lidL' | 'browR' | 'browL' | 'handR' | 'handL' | 'footR' | 'footL' | typeof limbs[number]
type Paint = 'dress' | 'skin' | 'hair' | 'red' | 'white' | 'dark'
const skins: readonly Skin<Bone, Paint>[] = [
  {
    stuff: 'knit', paint: ['dress', 'red'], bone: 'body', soft: 0.2, gauge: 0.082, patch: (p) => p[1] + 0.13, round: none, seam: (p) => p[1] + 0.135,
    lumps: [
      { at: [0, -0.2, 0], to: [0, 0.62, 0], r: 0.6, thin: 0.43 },
      { at: [0, 0.7, 0], r: [0.34, 0.22, 0.44] },
      { at: [0.05, 0.42, 0], r: [0.5, 0.3, 0.42] },
      { at: [0, -1.24, 0], r: [2, 1, 2], box: 0.01, cut: true, soft: 0.05 },
    ],
  },
  {
    stuff: 'knit', paint: 'skin', bone: 'head', table: 'head', soft: 0.16, gauge: 0.06, round: none,
    lumps: [
      { at: [0.01, -0.02, 0], r: [0.655, 0.665, 0.675] },
      { at: [0.25, -0.24, 0.24], r: [0.36, 0.3, 0.36] }, { at: [0.25, -0.24, -0.24], r: [0.36, 0.3, 0.36] },
      { at: [EYE[0] + 0.12, 0.02, EYE[2]], r: [0.13, 0.15, 0.15], cut: true, soft: 0.16 }, { at: [EYE[0] + 0.12, 0.02, -EYE[2]], r: [0.13, 0.15, 0.15], cut: true, soft: 0.16 },
    ],
  },
  { stuff: 'knit', paint: 'skin', bone: 'body', gauge: 0.06, lumps: [{ at: [0.02, 0.86, 0], r: [0.23, 0.25, 0.24] }] },
  { stuff: 'knit', paint: 'skin', bone: 'head', table: 'head', gauge: 0.05, cell: 0.7, up: [1, 0, 0], lumps: [{ at: [0.72, -0.115, 0], r: [0.13, 0.125, 0.145] }] },
  { stuff: 'knit', paint: 'skin', bone: 'head', table: 'head', pair: true, gauge: 0.05, cell: 0.8, up: [0, 0, 1], lumps: [{ at: [0.03, -0.1, 0.665], r: [0.13, 0.16, 0.09] }, { at: [0.07, -0.1, 0.74], r: [0.06, 0.09, 0.05], cut: true, soft: 0.05 }] },
  { stuff: 'hard', paint: 'white', bone: 'head', table: 'head', pair: true, near: 1, cell: 0.5, lumps: [{ at: [0.05, -0.34, 0.715], r: 0.068 }] },
  // Her hair: combed back to the bun, a roll over each temple.
  {
    ...hair, up: [-0.36, 0.93, 0], round: [-0.1, 0.14, 0], soft: 0.08,
    lumps: [{ at: [-0.13, 0.15, 0], r: [0.7, 0.71, 0.765] }, { at: [0.62, -0.32, 0], r: [0.62, 0.72, 0.9], cut: true, soft: 0.1 }],
  },
  { ...hair, pair: true, up: [0.1, 0.42, -0.9], lumps: [{ at: [0.35, 0.53, 0.33], r: [0.25, 0.2, 0.4], turn: [0.14, 0.42, 0] }] },
  { ...hair, wound: true, up: [0.3, 1, 0.3], soft: 0.05, lumps: [{ at: [-0.3, 0.93, 0], r: [0.385, 0.31, 0.385], turn: [0, 0.29, -0.28] }] },
  { ...hair, wound: true, up: [0.8, 0.2, 0.5], lumps: [{ at: [-0.3, 0.93, 0], r: [0.3, 0.375, 0.39], turn: [-0.6, 0, 0.1] }] },
  { ...hair, wound: true, up: [-0.4, 0.5, -0.9], lumps: [{ at: [-0.3, 0.93, 0], r: [0.385, 0.36, 0.32], turn: [0.4, -0.4, 0] }] },
  { stuff: 'knit', paint: 'red', bone: 'head', table: 'head', gauge: 0.05, cell: 0.7, lathe: { at: [-0.27, 0.66, 0], axis: [-0.12, 1, 0], rows: [[-0.06, 0.34], [-0.03, 0.4], [0.03, 0.41], [0.08, 0.38], [0.1, 0.33]], sides: 26 } },
  // The needles, for the next time.
  ...[0.45, -0.5].map((k): Skin<Bone, Paint> => ({ stuff: 'wire', paint: 'white', bone: 'head', table: 'head', line: { path: (t) => [-0.3 + (t - 0.5) * 0.5, 0.86 + (t - 0.4) * 1.05 * Math.abs(k), (t - 0.5) * 2.3 * k], r: 0.022, steps: 2, sides: 8 } })),
  ...[0.45, -0.5].map((k): Skin<Bone, Paint> => ({ stuff: 'hard', paint: 'red', bone: 'head', table: 'head', cell: 0.5, near: 1, lumps: [{ at: [-0.05, 0.86 + 0.63 * Math.abs(k), 1.15 * k], r: 0.055 }] })),
  // Her eyes: two buttons off a coat, sewn on with black; the light in them is a knot of white thread, on the same side of both.
  { stuff: 'hard', paint: 'dark', bone: 'eyeR', table: 'head', pair: true, worn: -0.93, lathe: { at: button(0, 0, -0.03), axis: [Math.cos(OUT), 0, Math.sin(OUT)], rows: [[0, 0.142], [0.035, 0.16], [0.06, 0.152], [0.07, 0.132], [0.05, 0.106], [0.047, 0.001]], sides: 28 } },
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]): Skin<Bone, Paint> => ({ stuff: 'dark', paint: 'dark', bone: 'eyeR', table: 'head', pair: true, near: 2, lathe: { at: button(0.03 * a!, 0.03 * b!, 0.0185), axis: [Math.cos(OUT), 0, Math.sin(OUT)], rows: [[0, 0.017], [0.0005, 0.0001]], sides: 9 } })),
  ...[1, -1].map((k): Skin<Bone, Paint> => {
    const [a, b, c] = button(0.052 * k, 0.058, 0.03)
    return { stuff: 'yarn', paint: 'white', bone: k > 0 ? 'eyeR' : 'eyeL', near: 1, cell: 0.24, gauge: 0.02, wound: true, table: 'knots', lumps: [{ at: [a, b, c * k], r: 0.046 }] }
  }),
  { stuff: 'knit', paint: 'skin', bone: 'lidR', table: 'head', pair: true, gauge: 0.05, cell: 0.55, aside: true, soft: 0.02, round: EYE, lumps: [{ at: EYE, r: [0.115, 0.178, 0.178], turn: [-OUT] }, { at: [EYE[0], EYE[1] - 0.5, EYE[2]], r: [0.5, 0.5, 0.5], box: 0.01, cut: true, soft: 0.03 }] },
  // Her glasses were a piece of fence.
  { stuff: 'wire', paint: 'dark', bone: 'head', table: 'head', pair: true, line: { path: ring(0.243, 0.075), r: 0.025, steps: 34, closed: true, sides: 9 } },
  { stuff: 'wire', paint: 'dark', bone: 'head', table: 'head', line: { path: (t) => [0.735 + 0.05 * Math.sin(t * Math.PI), 0.06 + 0.045 * Math.sin(t * Math.PI), (t - 0.5) * 0.17], r: 0.023, steps: 8 } },
  { stuff: 'wire', paint: 'dark', bone: 'head', table: 'head', pair: true, line: { path: (t) => [0.6 - 0.62 * t, 0.06 - 0.1 * t ** 5, 0.545 + 0.17 * Math.sin(t * 1.75)], r: 0.021, steps: 10 } },
  { stuff: 'yarn', paint: 'hair', bone: 'browR', table: 'head', pair: true, near: 1, line: { path: (t) => [0.6 - 0.16 * t * t, 0.325 + 0.05 * Math.sin(t * Math.PI), 0.14 + 0.32 * t], r: (t) => 0.034 * Math.sin((0.12 + 0.76 * t) * Math.PI), steps: 8 } },
  // Pearls.
  { stuff: 'hard', paint: 'white', bone: 'body', near: 1, soft: 0.004, cell: 0.3, lumps: [-3, -2, -1, 0, 1, 2, 3].map((j) => ({ at: [0.475 - j * j * 0.03, 0.62 + j * j * 0.027, j * 0.125] as const, r: 0.072 })) },
  {
    stuff: 'knit', paint: ['dress', 'skin'], pair: true, bone: 'armR1', gauge: 0.062, patch: (p) => ARM * 0.52 - p[1], seam: (p) => ARM * 0.52 - p[1],
    limb: { bones: ['armR1', 'armR2', 'armR3'], long: ARM, r: (t) => (t < 0.52 ? 0.215 - 0.09 * t : 0.13 - 0.02 * (t - 0.52)) },
  },
  {
    stuff: 'knit', paint: 'skin', bone: 'handR', table: 'hand', pair: true, soft: 0.09, gauge: 0.05, cell: 0.72, round: none,
    lumps: [{ at: [0, 0.06, 0], r: [0.1, 0.175, 0.135] }, { at: [0.02, 0.02, -0.11], to: [0.05, 0.13, -0.185], r: 0.06, thin: 0.05 }],
  },
  {
    stuff: 'knit', paint: ['white', 'red', 'red'], pair: true, bone: 'legR1', gauge: 0.055, patch: (p) => p[1] - LEG * 0.4, band: (p) => 0.055 * Math.cos((p[1] - LEG * 0.62) / 0.045) * (p[1] > LEG * 0.52 ? 1 : 0) + (p[1] > LEG * 0.52 ? 0.012 : 1),
    limb: { bones: ['legR1', 'legR2', 'legR3'], long: LEG, r: (t) => (t < 0.4 ? 0.21 - 0.06 * t : 0.14) },
  },
  // Red shoes with a strap.
  {
    stuff: 'felt', paint: 'red', bone: 'footR', table: 'foot', pair: true, soft: 0.1, cell: 0.7, seam: (p) => p[1] + 0.1, worn: (p) => 0.8 * clamp((p[0] - 0.32) / 0.12),
    lumps: [{ at: [0.13, -0.05, 0], r: [0.345, 0.135, 0.2] }, { at: [-0.08, -0.01, 0], r: [0.17, 0.15, 0.175] }, { at: [0, -0.4, 0], r: [1, 0.25, 1], box: 0.01, cut: true, soft: 0.05 }, { at: [0.05, 0.14, 0], r: [0.2, 0.13, 0.14], cut: true, soft: 0.05 }],
  },
  { stuff: 'felt', paint: 'red', bone: 'footR', table: 'foot', pair: true, near: 1, line: { path: (t) => { const a = (t - 0.5) * 2.9; return [0.13, -0.05 + 0.155 * Math.cos(a), 0.195 * Math.sin(a)] }, r: 0.026, steps: 12 } },
  { stuff: 'hard', paint: 'white', bone: 'footR', table: 'foot', pair: true, near: 1, cell: 0.4, lumps: [{ at: [0.13, 0.06, 0.155], r: 0.035 }] },
]
const pairs = (at_: V3, name: string) => ({ [`${name}R`]: at_, [`${name}L`]: [at_[0], at_[1], -at_[2]] })
export const GRANNY = figure({
  id: 'granny', cell: 0.098, reach: 2.5,
  bones: { body: none, head: none, ...pairs(EYE, 'eye'), ...pairs(EYE, 'lid'), ...pairs(none, 'brow'), ...pairs(none, 'hand'), ...pairs(none, 'foot'), ...Object.fromEntries(limbs.map((l) => [l, none])) } as Record<Bone, V3>,
  paints: { dress: 0x8a4fc0, skin: 0xffcda6, hair: 0xd9dcef, red: 0xe8344a, white: 0xfff3dc, dark: 0x1a0f1e },
  face: { at: EYE, out: OUT, size: 0.2, tall: 0.3, real: true, mouth: { at: [0.6, -0.35, 0], wide: 0.235 } },
  skins,
})

/** How she sits or stands. Everything in the space of whoever draws her; right before left. */
export interface Knitted {
  /** Where her skirt begins, upright, and the middle of her head: whole frames, as large as each of them should be. */
  body: Frame
  head: Frame
  hands: readonly [V3, V3]
  elbows?: readonly [V3, V3]
  hips?: readonly [V3, V3]
  knees: readonly [V3, V3]
  /** Her ankles; the shoe points along x. */
  feet: readonly [Frame, Frame]
  /** How thick her arms and legs are, 1 as she was made. */
  thick?: number
  mien?: Mien
  live?: Live
  /** Her left eye by itself, 0 to 1. */
  wink?: number
}
export function knitted(s: Sink, p: Knitted): Frame {
  const { body, live, thick = 1, mien = {} } = p, k = Math.hypot(...body.y)
  const sees = live && (mien.shut ?? 0) < 0.5 ? regard(live, p.head, 0.7) : null
  const nod = sees ? sees.nod * 0.6 : 0
  const head = sees ? at(p.head, none, sees.turn, 0, nod) : p.head
  const [left, up] = sees?.gaze ?? mien.gaze ?? [0, 0], shut = Math.max(mien.shut ?? 0, live ? blink(live.now, live.seed) : 0)
  const brow = mien.brow ?? 0.25, wide = mien.wide ?? 0
  const bones: Partial<Record<Bone, Frame>> = { body: live ? sized(body, 1 + 0.008 * breath(live.now, live.seed)) : body, head }
  for (const [i, e] of (['R', 'L'] as const).entries()) {
    const q = i ? -1 : 1
    const eye = (yaw: number, roll: number, x = 0, y = 0): Frame => at(head, [EYE[0] - x * q * Math.sin(OUT), EYE[1] + y, q * EYE[2] + x * Math.cos(OUT)], yaw, 0, roll)
    // To her left is towards -z.
    bones[`eye${e}`] = sized(eye(0, 0, -left * 0.055, up * 0.05), 1 + 0.16 * wide)
    // Open they lie behind the button.
    const lid = i ? Math.max(shut, p.wink ?? 0) : shut
    if (lid > 0.02) bones[`lid${e}`] = eye(0, 1.25 - 2.15 * lid)
    // Crochet is never the same on both sides.
    bones[`brow${e}`] = at(head, [0, 0.05 * wide + (dice(i + 4) - 0.5) * 0.02 - 0.02 * shut, 0], 0, -q * 0.32 * brow, 0)
    const shoulder = atIn(body, [0.02, 0.655, q * 0.36]), hand = p.hands[i]!
    const arm = bow(shoulder, p.elbows?.[i] ?? elbowOf(shoulder, hand, [body.y[0] * -0.7 - body.x[0] * 0.4 + body.z[0] * q * 0.8, body.y[1] * -0.7 - body.x[1] * 0.4 + body.z[1] * q * 0.8, body.y[2] * -0.7 - body.x[2] * 0.4 + body.z[2] * q * 0.8], 0.22 * k), hand, body.x)
    const hip = p.hips?.[i] ?? atIn(body, [0.02, -0.12, q * 0.25]), leg = bow(hip, p.knees[i]!, p.feet[i]!.o, body.z)
    for (let j = 0; j < 3; j++) {
      bones[`arm${e}${(j + 1) as 1 | 2 | 3}`] = sized(arm[j]!, thick)
      bones[`leg${e}${(j + 1) as 1 | 2 | 3}`] = sized(leg[j]!, thick)
    }
    // Thumbs forward.
    const f = arm[2]!, out = { ...f, z: [-f.z[0], -f.z[1], -f.z[2]] as V3 }
    bones[`hand${e}`] = sized(i ? out : f, thick)
    bones[`foot${e}`] = sized(p.feet[i]!, thick)
  }
  show(s, GRANNY, bones, { smile: 0.8, ...mien })
  return head
}
export const upright = (o: V3): Frame => turned(o, 0)
