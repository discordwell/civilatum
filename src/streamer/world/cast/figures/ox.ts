import { clamp, hex, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard, type Live } from '../craft/alive'
import { bow, figure, show, type Mien, type Skin } from '../craft/figure'
import { at, sized } from '../paint'

// An ox of plush that somebody has loved for years: worn bald along the back, a patch for a belly, horns of felt, a ring of brass, and one ear that has been sewn on again
// with whatever wool there was. He looks along +x and is four metres long; his body, his head and his legs are where whoever draws him wants them.

const BODY: V3 = [-0.2, 1.5, 0], HEAD: V3 = [1.72, 2.16, 0]
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, z]
/** An egg's surface, about: how far a point is from where it would cut a skin. */
const egg = (p: V3, o: V3, r: V3): number => (Math.hypot((p[0] - o[0]) / r[0], (p[1] - o[1]) / r[1], (p[2] - o[2]) / r[2]) - 1) * Math.min(...r)
/** Two seams as one: whichever is nearer. Where neither is, no line may come between them. */
export const both = (a: number, b: number): number => Math.sign(a) * Math.sign(b) * Math.min(Math.abs(a), Math.abs(b))
/** A seam that ends: `out` metres beyond its end it is as thin as a hair. */
const ends_ = (d: number, out: number): number => d * (1 + 60 * Math.max(0, out))
const LEG = 1.4, TAIL = 1.15
/** Through points, as an arm of a clock would draw it: for horns. */
const through = (points: readonly V3[]) => (t: number): V3 => {
  const u = Math.min(points.length - 1.0001, t * (points.length - 1)), i = Math.floor(u), f = u - i
  const p = (k: number) => points[clamp(i + k, 0, points.length - 1)]!, [a, b, c, d] = [p(-1), p(0), p(1), p(2)]
  return [0, 1, 2].map((k) => b[k]! + 0.5 * f * (c[k]! - a[k]! + f * (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]! + f * (3 * (b[k]! - c[k]!) + d[k]! - a[k]!)))) as unknown as V3
}
const horn = through([[0, 0.5, 0.45], [0, 0.6, 1.03], [0.17, 0.74, 1.44], [0.43, 1.03, 1.64], [0.62, 1.48, 1.7]])
const EAR: V3 = h(-0.13, 0.2, 0.7)

const joints = ['foreR1', 'foreR2', 'foreR3', 'hindR1', 'hindR2', 'hindR3', 'foreL1', 'foreL2', 'foreL3', 'hindL1', 'hindL2', 'hindL3', 'tail1', 'tail2', 'tail3'] as const
const ends = ['foreHoofR', 'hindHoofR', 'foreHoofL', 'hindHoofL', 'tuft'] as const
type Bone = 'body' | 'head' | 'jaw' | 'earR' | 'earL' | typeof joints[number] | typeof ends[number]
type Paint = 'hide' | 'belly' | 'dark' | 'nose' | 'blaze' | 'belt' | 'horn' | 'brass' | 'wool' | 'white'
const none: V3 = [0, 0, 0]

const leg = (which: 'fore' | 'hind'): Skin<Bone, Paint>[] => [
  {
    stuff: 'plush', paint: ['hide', 'belly'], pair: true, bone: `${which}R1`, patch: (p) => LEG * 0.6 - p[1] + 0.03 * Math.sin(p[0] * 9), seam: (p) => p[2], worn: (p) => 0.75 * clamp(1 - Math.abs(p[1] - LEG * 0.5) / 0.2) * clamp(p[0] * 5),
    limb: { bones: [`${which}R1`, `${which}R2`, `${which}R3`], long: LEG, r: (t) => 0.47 - 0.3 * Math.min(1, t * 1.5) + 0.1 * t * t },
  },
  { stuff: 'felt', paint: 'dark', pair: true, bone: `${which}HoofR`, table: 'hoof', soft: 0.06, cell: 0.8, seam: (p) => p[2], lumps: [{ at: [0.03, 0.1, 0], r: [0.34, 0.24, 0.31] }, { at: [0, -0.5, 0], r: [1, 0.44, 1], box: 0.02, cut: true, soft: 0.08 }] },
]
const skins: readonly Skin<Bone, Paint>[] = [
  {
    stuff: 'plush', paint: ['hide', 'belly', 'belt'], bone: 'body', soft: 0.4,
    // The belly is one large patch; the belt goes round the middle.
    patch: (p) => egg(p, [-0.25, 0.55, 0], [1.55, 0.78, 0.98]), band: (p) => Math.abs(p[0] + 0.52) - 0.44,
    seam: (p) => both(ends_(p[2], 1.9 - p[1]), p[0] - 0.86 - 0.05 * Math.sin(p[2] * 3)),
    worn: (p) => 1.1 * clamp((p[1] - 2.2) / 0.3) * clamp(1.5 - Math.abs(p[0] + 0.2) * 0.7) + 0.7 * clamp((-1.6 - p[0]) / 0.25),
    lumps: [
      { at: [-0.95, 1.52, 0], r: [1.08, 1.08, 1.04] }, { at: [0.5, 1.56, 0], r: [1.14, 1.1, 1.04] }, { at: [-0.25, 1.2, 0], r: [1.35, 0.86, 1.06] },
      { at: [0.72, 2.12, 0], r: [0.62, 0.5, 0.66] },
      // His neck comes along with the head.
      { at: [0.95, 1.85, 0], to: [1.35, 2.02, 0], r: 0.78, thin: 0.7, soft: 0.3 }, { at: h(-0.2, -0.05, 0), r: [0.62, 0.66, 0.68], bone: 'head', soft: 0.3 },
    ],
    rough: (p) => 0.012 * Math.sin(p[0] * 3.1 + p[1] * 2) * Math.sin(p[1] * 3.7 - p[2] * 2.2),
  },
  {
    stuff: 'plush', paint: ['hide', 'blaze'], bone: 'head', soft: 0.2,
    patch: (p) => (p[0] > HEAD[0] + 0.25 ? egg([HEAD[0], p[1], p[2]], h(0, 0.36, 0), [0.3, 0.52, 0.27]) : 1), seam: (p) => ends_(p[2], Math.max(p[0] - HEAD[0] - 0.2, HEAD[1] - p[1])), worn: (p) => 0.7 * clamp((p[1] - HEAD[1] - 0.72) / 0.15),
    lumps: [{ at: HEAD, r: [0.84, 0.91, 0.92] }, { at: h(0.42, -0.18, 0), r: [0.6, 0.6, 0.74] }, { at: h(0.55, 0.4, 0.42), r: [0.24, 0.16, 0.27] }, { at: h(0.55, 0.4, -0.42), r: [0.24, 0.16, 0.27] }],
  },
  {
    stuff: 'felt', paint: 'nose', bone: 'head', soft: 0.12, worn: (p) => 0.85 * clamp((p[0] - HEAD[0] - 1.28) / 0.16) * clamp((p[1] - HEAD[1] + 0.35) / 0.2), seam: (p) => p[1] - HEAD[1] + 0.52,
    lumps: [
      { at: h(0.91, -0.33, 0), r: [0.56, 0.43, 0.82] }, { at: h(1.12, -0.24, 0.3), r: [0.32, 0.3, 0.34] }, { at: h(1.12, -0.24, -0.3), r: [0.32, 0.3, 0.34] },
      { at: h(1.43, -0.22, 0.33), r: [0.11, 0.15, 0.1], turn: [-0.4], cut: true, soft: 0.05 }, { at: h(1.43, -0.22, -0.33), r: [0.11, 0.15, 0.1], turn: [0.4], cut: true, soft: 0.05 },
    ],
  },
  { stuff: 'dark', paint: 'dark', bone: 'head', pair: true, bead: { at: h(1.385, -0.215, 0.33), r: [0.082, 0.125, 0.035], out: [1, 0.1, 0.42] } },
  { stuff: 'wire', paint: 'brass', bone: 'head', line: { path: (t) => { const a = t * Math.PI * 2; return h(1.43 + 0.05 * Math.cos(a), -0.58 + 0.185 * Math.cos(a), 0.185 * Math.sin(a)) }, r: 0.04, steps: 30, closed: true, sides: 9 } },
  // Beads, with a rim of felt over each that makes him look as if he had heard it before.
  { stuff: 'eye', paint: 'hide', bone: 'head', pair: true, bead: { at: h(0.62, 0.17, 0.5), r: [0.235, 0.265, 0.235], out: [Math.cos(0.55), 0.04, Math.sin(0.55)] } },
  { stuff: 'felt', paint: 'horn', bone: 'head', pair: true, seam: (p) => Math.abs(p[2]) - 0.86, worn: (p) => 0.9 * clamp((p[1] - HEAD[1] - 1.1) / 0.3), line: { path: (t) => { const p = horn(t); return h(...p) }, r: (t) => 0.285 - t ** 1.4 * 0.215 - 0.05 * clamp((t - 0.93) / 0.07), steps: 26, sides: 16 } },
  { stuff: 'felt', paint: 'horn', bone: 'head', pair: true, near: 1, cell: 0.4, lumps: [{ at: h(...horn(1)), r: 0.045 }] },
  // A fringe.
  ...[-2, -1, 0, 1, 2].map((k): Skin<Bone, Paint> => ({ stuff: 'yarn', paint: 'dark', bone: 'head', near: 1, line: { path: (t) => h(0.12 + 0.62 * t - 0.12 * t * t * Math.abs(k), 0.93 - 0.42 * t * t + 0.1 * Math.sin(t * Math.PI), k * (0.07 + 0.12 * t) + 0.05 * Math.sin(t * 7 + k)), r: (t) => 0.062 - 0.03 * t, steps: 12 } })),
  { stuff: 'plush', paint: 'belly', bone: 'jaw', table: 'jaw', soft: 0.12, lumps: [{ at: none, r: [0.5, 0.23, 0.64] }, { at: [0.2, 0.02, 0], r: [0.34, 0.2, 0.5] }] },
  { stuff: 'felt', paint: 'nose', bone: 'jaw', table: 'jaw', near: 1, aside: true, lumps: [{ at: [0.1, 0.17, 0], r: [0.38, 0.06, 0.42] }] },
  // Two ears out of the same two pieces, lined with felt.
  {
    stuff: 'plush', paint: ['dark', 'nose'], bone: 'earR', pair: true, soft: 0.1, cell: 0.7, patch: (p) => 0.05 - (p[0] - EAR[0]) + 1.2 * Math.max(0, Math.abs(p[1] - EAR[1]) - 0.13) + 1.2 * Math.max(0, Math.abs(p[2] - EAR[2] - 0.44) - 0.36),
    lumps: [{ at: h(-0.13, 0.2, 1.1), r: [0.17, 0.255, 0.5] }, { at: h(-0.13, 0.2, 0.72), r: [0.14, 0.17, 0.24] }, { at: h(0.05, 0.2, 1.14), r: [0.09, 0.15, 0.36], cut: true, soft: 0.1 }],
  },
  // The left one has been off.
  ...Array.from({ length: 9 }, (_, i): Skin<Bone, Paint> => {
    const a = (i / 9) * Math.PI * 2, b = a + 0.34, put = (r: number, w: number, z: number): V3 => h(-0.13 + 0.178 * r * Math.cos(w), 0.2 + 0.262 * r * Math.sin(w), -0.9 - z)
    return { stuff: 'yarn', paint: 'wool', bone: 'earL', near: 1, line: { path: (t) => put(1 + 0.16 * Math.sin(t * Math.PI), a + (b - a) * t, -0.13 + 0.27 * t), r: 0.03, steps: 7 } }
  }),
  ...leg('fore'), ...leg('hind'),
  { stuff: 'plush', paint: 'hide', bone: 'tail1', seam: (p) => p[1] - 0.17, limb: { bones: ['tail1', 'tail2', 'tail3'], long: TAIL, r: (t) => 0.1 - 0.02 * t } },
  { stuff: 'yarn', paint: 'dark', bone: 'tuft', table: 'tuft', soft: 0.05, gauge: 0.07, lumps: [{ at: [0, 0.12, 0], r: [0.16, 0.28, 0.16] }, { at: [0.03, 0.36, 0.02], r: [0.09, 0.2, 0.09] }] },
]
const rests: Record<Bone, V3> = {
  body: BODY, head: HEAD, jaw: none, earR: EAR, earL: [EAR[0], EAR[1], -EAR[2]],
  ...(Object.fromEntries([...joints, ...ends].map((n) => [n, none])) as Record<typeof joints[number] | typeof ends[number], V3>),
}
export const OX = figure({
  id: 'ox', cell: 0.155, reach: 3.4, bones: rests,
  paints: { hide: 0xa64827, belly: 0xffdca4, dark: 0x5b2a38, nose: 0xff9c88, blaze: 0xffdca4, belt: 0xa64827, horn: 0xf7e8c6, brass: 0xd9a23a, wool: 0x3f86d8, white: 0xfff5d7 },
  skins,
})

// ---- what he wears and chews

const PETAL: readonly (readonly [number, number])[] = [[0, -0.17], [0.045, -0.1], [0.082, 0.02], [0.078, 0.11], [0.045, 0.165], [0, 0.15], [-0.045, 0.165], [-0.078, 0.11], [-0.082, 0.02], [-0.045, -0.1]]
const DAISY = figure({
  id: 'daisy', cell: 0.06, reach: 1.3, bones: { stem: none }, paints: { petal: 0xfff6e2, eye: 0xffbd17, green: 0x2f9a5b },
  skins: [
    { stuff: 'felt', paint: 'green', bone: 'stem', line: { path: (t) => [t * 0.94, 0.05 * Math.sin(t * 3), 0], r: 0.036, steps: 8 } },
    { stuff: 'felt', paint: 'green', bone: 'stem', near: 1, cell: 0.7, lumps: [{ at: [0.42, 0.1, 0.06], r: [0.17, 0.03, 0.07], turn: [0.3, 0, 0.6] }] },
    // Each petal is cut out by itself, and none lies quite like the next.
    ...Array.from({ length: 9 }, (_, i): Skin<'stem', 'petal'> => {
      const a = (i / 9) * Math.PI * 2 + 0.06 * Math.sin(i * 9), way: V3 = [0.1 * Math.sin(i * 5), Math.sin(a), Math.cos(a)]
      return { stuff: 'felt', paint: 'petal', bone: 'stem', sheet: { at: [0.95 + 0.014 * (i % 2), 0.235 * way[1], 0.235 * way[2]], out: [1, -0.12 * way[1], -0.12 * way[2]], up: way, outline: PETAL, thick: 0.035, bulge: 0.02 } }
    }),
    { stuff: 'yarn', paint: 'eye', bone: 'stem', cell: 0.7, gauge: 0.03, wound: true, up: [1, 0, 0], lumps: [{ at: [0.985, 0, 0], r: [0.05, 0.105, 0.105] }] },
  ],
})
const STRAW = figure({
  id: 'straw', cell: 0.06, reach: 1.3, bones: { stem: none }, paints: { straw: 0xf0c45a },
  skins: [
    { stuff: 'felt', paint: 'straw', bone: 'stem', line: { path: (t) => [t * 1.0, 0.06 * Math.sin(t * 2.6), 0.05 * t * t], r: 0.03, steps: 8 } },
    { stuff: 'felt', paint: 'straw', bone: 'stem', near: 1, soft: 0.02, cell: 0.55, lumps: [0, 1, 2, 3, 4, 5].map((i) => ({ at: [0.92 + i * 0.07, 0.045 - 0.025 * i, 0.045 + (i % 2 ? 0.055 : -0.055)] as const, r: [0.095, 0.05, 0.05] as const, turn: [i % 2 ? -0.5 : 0.5] as const })) },
  ],
})
const SCARF = figure({
  id: 'scarf', cell: 0.1, reach: 1.7, bones: { neck: none, bell: [0.62, -0.92, 0.26] }, paints: { wool: 0x0a9b9a, stripe: 0xfff3dc, brass: 0xe2ab3c, dark: 0x4a2a30 },
  skins: [
    { stuff: 'knit', paint: 'wool', bone: 'neck', up: [1, 0, 0], round: none, gauge: 0.12, lathe: { at: none, axis: [1, 0, 0], rows: [[-0.2, 0.9], [-0.19, 1.05], [-0.02, 1.13], [0.2, 1.1], [0.3, 0.98], [0.28, 0.8]], sides: 34 } },
    { stuff: 'knit', paint: ['wool', 'stripe'], bone: 'neck', soft: 0.05, gauge: 0.1, patch: (p) => Math.min(Math.abs(p[1] + 1.42), Math.abs(p[1] + 1.26)) - 0.035, round: [0.6, 0, -0.34], lumps: [{ at: [0.62, -1.22, -0.34], r: [0.085, 0.42, 0.24], box: 0.08, turn: [0, 0, 0.3] }, { at: [0.42, -0.9, -0.3], r: [0.2, 0.19, 0.25] }] },
    { stuff: 'wire', paint: 'brass', bone: 'bell', lathe: { at: [0.62, -1.34, 0.26], axis: [0, 1, 0], rows: [[0.02, 0.24], [0, 0.29], [0.03, 0.3], [0.1, 0.265], [0.22, 0.225], [0.33, 0.16], [0.38, 0.06], [0.39, 0.001]], sides: 24 } },
    { stuff: 'dark', paint: 'dark', bone: 'bell', near: 1, cell: 0.6, lumps: [{ at: [0.62, -1.34, 0.26], r: 0.1 }] },
  ],
})
export const daisy = (s: Sink, stem: Frame): void => show(s, DAISY, { stem }), straw = (s: Sink, stem: Frame): void => show(s, STRAW, { stem })
/** Round his neck, x the way it goes. `swings`: how far the bell has swung, ahead and to its right. */
export const scarf = (s: Sink, neck: Frame, swings: readonly [number, number] = [0, 0]): void => show(s, SCARF, { neck, bell: at(neck, [0.62, -0.92, 0.26], 0, swings[1], 0.27 + swings[0]) })

// ---- all of him

/** The herd: Greg first. */
interface Coat { hide: number; belly?: number; dark?: number; nose?: number; blaze?: number; belt?: number }
const COATS: readonly Coat[] = [
  { hide: 0xa64827 }, { hide: 0xe9973f, belly: 0xffe9c0, blaze: 0xffe9c0 }, { hide: 0x5a3247, belt: 0xfff0d2, belly: 0xfff0d2, blaze: 0x5a3247, nose: 0xf2a59b }, { hide: 0xf4d9a4, belly: 0xfff4dc, blaze: 0xfffaf0, dark: 0x8a4a35 },
  { hide: 0x8a3a2c, blaze: 0xfff0d2 }, { hide: 0xc9713f, belt: 0xffefd0, blaze: 0xffefd0 }, { hide: 0x9a7f94, belly: 0xeadfe6, blaze: 0xeadfe6 },
]
/** With what wool each of them has been mended. */
const WOOLS = [0x3f86d8, 0xd8453a, 0xf0b93a, 0x3aa56b, 0xe7e0ef, 0x8a4fc0, 0xf07a2a]
const dressed: (readonly (RGB | undefined)[])[] = COATS.map((c, i) => [hex(c.hide), c.belly && hex(c.belly), c.dark && hex(c.dark), c.nose && hex(c.nose), c.blaze && hex(c.blaze), hex(c.belt ?? c.hide), undefined, undefined, hex(WOOLS[i]!)].map((v) => v || undefined))

/** A leg: from the hip past the knee to the hoof, which stands on its sole and points along its x. */
export interface Leg { hip: V3; knee: V3; hoof: Frame }
export interface Oxen {
  body: Frame
  /** The middle of his head. */
  head: Frame
  /** Right before left, in front before behind. */
  legs: readonly [Leg, Leg, Leg, Leg]
  /** Three points of his tail. */
  tail: readonly [V3, V3, V3]
  coat?: number
  /** How far the jaw is down, 0 to 1, and to its left. */
  chew?: number
  /** How far his ears are up: -1 they hang, 0 as always, 1 up. */
  ears?: number
  mien?: Mien
  live?: Live
}
/** Returns his head as it is drawn, and his jaw, for whatever he has in his mouth. */
export function oxen(s: Sink, p: Oxen): { head: Frame; jaw: Frame } {
  const { live, chew = 0, ears = 0, mien = {}, coat = 0 } = p
  const sees = live && (mien.shut ?? 0) < 0.8 && !mien.gaze ? regard(live, p.head, 0.45, 40) : null
  const head = sees ? at(p.head, none, sees.turn, 0, sees.nod * 0.5) : p.head
  // One ear, now and then, when a fly has come too near.
  const flick = (k: number): number => { if (!live) return 0; const t = (live.now * 0.31 + live.seed * 0.37 + (k > 0 ? 0 : 0.43)) % 1; return t < 0.07 ? Math.sin((t / 0.07) * Math.PI * 3) * 0.5 : 0 }
  const jaw = at(head, [0.85, -0.68 - chew * 0.13, chew * 0.14])
  const bones: Partial<Record<Bone, Frame>> = { body: live ? { ...p.body, y: sized(p.body, 1 + 0.012 * breath(live.now * 0.7, live.seed)).y, z: sized(p.body, 1 + 0.014 * breath(live.now * 0.7, live.seed)).z } : p.body, head, jaw }
  for (const [e, k] of [['R', 1], ['L', -1]] as const) bones[`ear${e}`] = at(head, [-0.13, 0.2, 0.7 * k], k * 0.22, k * (0.2 + ears * -0.45 - 0.45 * flick(k) + (k < 0 ? 0.16 : 0)), 0)
  p.legs.forEach(({ hip, knee, hoof }, i) => {
    const name = `${i < 2 ? 'fore' : 'hind'}` as const, e = i % 2 ? 'L' : 'R', top = Math.hypot(...hoof.y)
    bow(hip, knee, [hoof.o[0] + hoof.y[0] * 0.14, hoof.o[1] + hoof.y[1] * 0.14, hoof.o[2] + hoof.y[2] * 0.14], p.body.z).forEach((f, j) => { bones[`${name}${e}${(j + 1) as 1 | 2 | 3}`] = sized(f, top) })
    bones[`${name}Hoof${e}`] = hoof
  })
  const tail = bow(...p.tail, p.body.z).map((f) => sized(f, Math.hypot(...p.head.y)))
  tail.forEach((f, j) => { bones[`tail${(j + 1) as 1 | 2 | 3}`] = f })
  bones.tuft = tail[2]!
  show(s, OX, bones, { seed: live?.seed ?? coat, paints: dressed[coat % dressed.length], ...mien, gaze: mien.gaze ?? sees?.gaze, shut: Math.max(mien.shut ?? 0, live ? blink(live.now * 0.8, live.seed) : 0) })
  return { head, jaw }
}
