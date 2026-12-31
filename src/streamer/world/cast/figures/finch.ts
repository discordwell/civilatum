import { add, clamp, cross, mix3, mul, smooth, sub, turned, unit, within, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { through } from '../craft/clay'
import { figure, show, type Mien, type Skin } from '../craft/figure'

// The goldfinch (Carduelis carduelis), twelve centimetres of him: two metres here, as large as the mouse is without his wheel. He is made as he flies, body, neck and head on one line along +x, the middle of his
// body in the origin; sitting, his body stands up and his head bends over (`finch`). He has two pairs of wings: one that lies folded, and one to fly with. Only one of them is there at a time.

type Bone = 'body' | 'head' | 'jaw' | 'tail' | 'foldR' | 'foldL' | 'armR' | 'armL' | 'handR' | 'handL' | 'footR' | 'footL'
type Paint = 'tawny' | 'white' | 'black' | 'red' | 'yellow' | 'bill' | 'horn' | 'leg' | 'brown'
type Part = Skin<Bone, Paint>

const HEAD: V3 = [0.6, 0.13, 0], NECK: V3 = [0.4, 0.07, 0], TAIL: V3 = [-0.6, 0.075, 0]
const EYE: V3 = unit([0.44, 0.06, 0.9])
const h = (x: number, y: number, z = 0): V3 => [HEAD[0] + x, HEAD[1] + y, z]
/** Where a wing is fixed as it flies, and where it bends. */
const SHOULDER: V3 = [0.24, 0.13, 0.25], WRIST: V3 = [0.05, 0, 0.56]

// ---- his colours: metres to where each of them ends, less than nothing on it

const least = Math.min, most = Math.max
/** Round his head: how far a point lies from the way his beak points, in radians. */
const fromBill = ([x, y, z]: V3): number => { const dx = x - HEAD[0] + 0.02, dy = y - HEAD[1] + 0.012; return Math.atan2(Math.hypot(dy + 0.06 * dx, z), dx) }
/** The red mask: over the forehead to above his eyes, a little behind them, and down to his chin. */
const mask = (p: V3): number => { const dy = (p[1] - HEAD[1]) / 0.24; return (fromBill(p) - (1.3 - 0.12 * clamp(-dy, 0, 1) - 0.2 * smooth((dy - 0.35) / 0.5))) * 0.24 }
/** Black: his crown, and from it down behind each cheek a sickle; a line from his beak to his eye, and round his beak. */
const black = (p: V3): number => {
  const dx = p[0] - HEAD[0], dy = p[1] - HEAD[1], az = Math.abs(p[2]), a = fromBill(p)
  const crown = most(0.115 - dy + 0.25 * most(0, az - 0.12), (1.0 - a) * 0.24, -0.27 - dx)
  // The sickle gets thinner down to its point.
  const back = -0.175 + 0.3 * most(0, 0.02 - dy), wide = 0.05 * clamp((dy + 0.17) / 0.16) + 0.004, sickle = most(Math.abs(dx - back) - wide, dy - 0.2, -0.14 - dy, 0.1 - az)
  const lore = most(Math.abs(dy - 0.012) - 0.026, 0.12 - dx, 0.04 - az), round = (a - 0.3) * 0.24
  return least(most(crown, -mask(p)), sickle, lore, round)
}
/** White: his cheeks and his throat, down the middle of his breast, all of his belly; and his rump, which one sees as he flies away. */
const white = (p: V3): number => {
  const [x, y, z] = p, dx = x - HEAD[0], down = Math.atan2(Math.abs(z), -(y - 0.02))
  const cheek = most(-0.19 - dx - 0.25 * most(0, HEAD[1] - 0.02 - y), y - HEAD[1] - 0.16), ends = 0.24 + 1.2 * smooth((x - 0.3) / 0.13) + 0.8 * smooth((0.16 - x) / 0.34) + 0.35 * smooth((-0.2 - x) / 0.3)
  // A pale spot in his neck.
  const nape = Math.hypot((dx + 0.29) * 1.1, (y - HEAD[1] - 0.13) * 0.8, z * 0.7) - 0.06
  const rump = most(Math.abs(x + 0.53) - 0.085, (2.0 - down) * 0.2)
  return least(cheek, (down - ends) * 0.34, nape, rump)
}
/** How many rows of small feathers lie before that place: short ones on his face, long ones on his back. */
const ROWS = ((): readonly number[] => { const out = [0]; for (let i = 1; i <= 100; i++) { const s = (i / 100) * 1.8; out.push(out[i - 1]! + 0.018 / (0.034 + 0.05 * smooth((s - 0.12) / 0.6))) } return out })()
const rows = ([x]: V3): number => { const u = clamp((0.9 - x) / 1.8) * 99.99, i = Math.floor(u); return ROWS[i]! + (ROWS[i + 1]! - ROWS[i]!) * (u - i) }

// ---- feathers one flies with

/** Along a feather the points lie closer towards its end, for that is round. */
const ease = (t: number): number => 1 - (1 - t) ** 1.7
interface Quill { bone: Bone; at: readonly V3[]; /** Half its width, and which way that goes. */ wide: number; side: V3 | ((t: number) => V3); paint: Part['paint']; patch?: (l: number, p: V3) => number; band?: (l: number, p: V3) => number; thin?: number; steps?: number; table?: string; near?: 1 | 2; blunt?: number }
/** A feather through some points. `patch` and `band` ask how far along it a point is, in metres. */
function quill({ bone, at, wide, side, paint, patch, band, thin = 0.5, steps = 9, table, near, blunt = 0.16 }: Quill): Part {
  const path = through(at), a = at[0]!, way = unit(sub(at.at(-1)!, a)), l = (p: V3): number => (p[0] - a[0]) * way[0] + (p[1] - a[1]) * way[1] + (p[2] - a[2]) * way[2]
  const half = (t: number): number => wide * (0.45 + 0.55 * smooth(t / 0.3)) * Math.sqrt(most(0.0004, 1 - most(0, (t - 1 + blunt) / blunt) ** 2))
  return {
    stuff: 'vane', paint, bone, table, near, worn: thin, pair: true, patch: patch && ((p) => patch(l(p), p)), band: band && ((p) => band(l(p), p)),
    line: { path: (t) => path(ease(t)), r: (t) => 0.011 - 0.006 * t, flat: (t) => mul(typeof side === 'function' ? side(ease(t)) : side, half(ease(t))), steps, sides: 6 },
  }
}

/** His side, where a folded wing lies on it: how far out it is there. */
const out = (x: number, y: number): number => {
  const w = x > 0 ? 0.375 - 0.35 * x * x : 0.375 - 0.44 * x * x + 0.1 * most(0, -x - 0.62)
  return most(0.05, w) * Math.sqrt(most(0.12, 1 - ((y - 0.04) / (0.42 - 0.18 * smooth(-x / 0.8))) ** 2))
}
const on = (x: number, y: number, lay: number): V3 => [x, y, out(x, y) + lay]
/** Which way is up along his side there. */
const upOn = (x: number, y: number): V3 => unit([0, 0.02, out(x, y + 0.01) - out(x, y - 0.01)])
const lies = (from: readonly [number, number], to: readonly [number, number], sag: number, lay: number, own: Omit<Quill, 'at' | 'side' | 'bone'>): Part => {
  const p = (t: number): readonly [number, number] => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * Math.sin(t * Math.PI)]
  return quill({ ...own, bone: 'foldR', at: [0, 0.33, 0.66, 1].map((t) => on(...p(t), lay)), side: (t) => { const [x, y] = p(t), u = upOn(x, y); return [u[0], u[1], u[2] + 0.22] } })
}
const FOLDED: readonly Part[] = [
  // The longest ones lie lowest, and over his tail.
  ...[0, 1, 2, 3, 4, 5].map((k) => lies([0.02 - 0.03 * k, -0.15 + 0.026 * k], [-0.99 + 0.058 * k, 0.02 + 0.014 * k], 0.02, 0.012 + 0.006 * k, { wide: 0.05, paint: ['black', 'yellow', 'white'], patch: (l) => l - 0.6 + 0.05 * k, band: (l) => 1.0 - 0.075 * k - l - 0.02, thin: 0.35 })),
  // Those nearer to him over them, the last three broad, with white ends.
  ...[0, 1, 2, 3, 4, 5].map((k) => lies([0.12 - 0.015 * k, -0.115 + 0.062 * k], [-0.6 + 0.045 * k, 0.0 + 0.043 * k], 0.024 - 0.006 * k, 0.03 + 0.009 * k, { wide: 0.058 + 0.006 * most(0, k - 2), paint: ['black', 'yellow', 'white'], patch: (l) => l - 0.33 + 0.01 * k, band: (l) => 0.655 - 0.055 * k - l, thin: 0.35 })),
  // The row that covers them: yellow, and black where it begins.
  ...[0, 1, 2, 3, 4, 5].map((k) => lies([0.22 - 0.008 * k, -0.14 + 0.062 * k], [-0.09 + 0.012 * k, -0.135 + 0.066 * k], 0.006, 0.066 + 0.006 * k, { wide: 0.05, paint: ['black', 'yellow'], patch: (l) => 0.12 - l, steps: 7, blunt: 0.3 })),
  // And small ones over those, up to his shoulder.
  ...[0, 1, 2, 3, 4].map((k) => lies([0.3, -0.115 + 0.07 * k], [0.06, -0.12 + 0.072 * k], 0, 0.079 + 0.005 * k, { wide: 0.052, paint: 'black', steps: 6, near: 1, blunt: 0.4 })),
  ...[0, 1, 2, 3].map((k) => lies([0.36, -0.075 + 0.075 * k], [0.165, -0.085 + 0.078 * k], 0, 0.084 + 0.005 * k, { wide: 0.054, paint: ['black', 'tawny'], patch: (l) => l - 0.05, steps: 6, blunt: 0.4 })),
]
/** To the back and out: which way a feather of a stretched wing points, `a` radians from straight back. */
const fan = (a: number): V3 => [-Math.cos(a), 0, Math.sin(a)]
const flies = (bone: Bone, from: V3, a: number, long: number, own: Omit<Quill, 'at' | 'side' | 'bone'>): Part => {
  const way = fan(a), to = add(from, way, long), mid = add(mix3(from, to, 0.5), [0, 0.035 * long, 0])
  return quill({ ...own, bone, table: 'wing', at: [from, mid, add(to, [0, -0.02, 0])], side: [-way[2] * -1, 0, -way[0]] })
}
const STRETCHED: readonly Part[] = [
  // Nine out on the hand: in a fan, and between the last ones one sees the sky.
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const long = [0.66, 0.7, 0.75, 0.82, 0.9, 0.97, 1.0, 0.98, 0.9][k]!; return flies('handR', [WRIST[0] - 0.02 + 0.006 * k, -0.004 * k, WRIST[2] + 0.02 + 0.03 * k], 0.2 + 0.128 * k + 0.004 * k * k, long, { wide: 0.072 - 0.0035 * k, paint: ['black', 'yellow', 'white'], patch: (l) => most(0.14 - l, l - long * (0.58 - 0.012 * k)), band: (l) => long * 0.955 - l, thin: 0.8 }) }),
  // Seven on the arm.
  ...[0, 1, 2, 3, 4, 5, 6].map((k) => { const long = 0.6 + 0.008 * k; return flies('armR', [0.0 + 0.007 * k, 0.006, 0.03 + 0.083 * k], 0.02 + 0.03 * k, long, { wide: 0.07, paint: ['black', 'yellow', 'white'], patch: (l) => most(0.12 - l, l - 0.35), band: (l) => long * 0.93 - l, thin: 0.8 }) }),
  // The covers over their roots: yellow ends, and small black ones before them.
  ...[0, 1, 2, 3, 4, 5].map((k) => flies('armR', [0.035 + 0.006 * k, 0.035, 0.05 + 0.095 * k], 0.02 + 0.03 * k, 0.25, { wide: 0.066, paint: ['black', 'yellow'], patch: (l) => 0.13 - l, thin: 0.7, steps: 6, blunt: 0.35 })),
  ...[0, 1, 2, 3].map((k) => flies('handR', [WRIST[0] + 0.02, 0.028, WRIST[2] + 0.05 + 0.06 * k], 0.25 + 0.2 * k, 0.24, { wide: 0.05, paint: 'black', thin: 0.6, steps: 6, blunt: 0.35, near: 1 })),
  { stuff: 'plume', paint: 'black', bone: 'armR', pair: true, table: 'wing', soft: 0.05, cell: 0.9, up: [-1, 0, 0], worn: (p) => 20 - p[0] * 11, lumps: [{ at: [-0.02, 0.012, 0], to: [0.05, 0.012, 0.55], r: 0.06, thin: 0.052 }, { at: [-0.05, 0.02, 0.26], r: [0.13, 0.034, 0.32], turn: [-0.08] }] },
  { stuff: 'plume', paint: 'black', bone: 'handR', pair: true, table: 'wing', soft: 0.04, cell: 0.9, up: [-1, 0, 0], worn: (p) => 20 - p[0] * 11, lumps: [{ at: WRIST, to: [0.085, 0.0, 0.82], r: 0.052, thin: 0.022 }, { at: [0.0, 0.012, 0.66], r: [0.1, 0.028, 0.16], turn: [-0.5] }] },
]

const TAILED: readonly Part[] = [0, 1, 2, 3, 4].map((k) => {
  // The outer ones are the longest: a fork.
  const long = 0.4 + 0.022 * k * k * 0.5 + 0.02 * k, a = 0.035 + 0.05 * k, z = 0.012 + 0.021 * k, from: V3 = [TAIL[0] - 0.02, TAIL[1] + 0.012 - 0.008 * k, z], way: V3 = [-Math.cos(a), 0.01, Math.sin(a)]
  return quill({ bone: 'tail', at: [from, add(from, way, long * 0.5), add(from, way, long)], wide: 0.047, side: [Math.sin(a), 0.1, Math.cos(a)], paint: ['black', 'white'], thin: 0.4, steps: 8, blunt: 0.12,
    patch: (l) => most(long * (k > 2 ? 0.6 : 0.86) - l, k > 2 ? l - long * 0.88 : -9) })
})

const claw = (a: number, long: number): Part => ({ stuff: 'hard', paint: ['leg', 'horn'], bone: 'footR', pair: true, worn: -0.35, patch: (p) => long - 0.045 - Math.hypot(p[0], p[2]),
  line: { path: through([[0, 0.035, 0], [Math.cos(a) * long * 0.5, 0.034, Math.sin(a) * long * 0.5], [Math.cos(a) * long * 0.92, 0.008, Math.sin(a) * long * 0.92], [Math.cos(a) * long, -0.05, Math.sin(a) * long]]), r: (t) => 0.021 - 0.015 * t * t, steps: 8, sides: 8 } })

export const FINCH = figure({
  id: 'goldfinch', cell: 0.04, reach: 1.95,
  bones: { body: [0, 0, 0], head: NECK, jaw: h(0.17, -0.055), tail: TAIL, foldR: [0.3, 0.1, 0.3], foldL: [0.3, 0.1, -0.3], armR: [0, 0, 0], armL: [0, 0, 0], handR: WRIST, handL: [WRIST[0], WRIST[1], -WRIST[2]], footR: [0, 0, 0], footL: [0, 0, 0] },
  paints: { tawny: 0xa97b4c, white: 0xf1e9da, black: 0x17141a, red: 0xb51a14, yellow: 0xf2bd16, bill: 0xe6cdb4, horn: 0x4a3b38, leg: 0xb98872, brown: 0x3a2013 },
  skins: [
    {
      stuff: 'plume', paint: ['tawny', 'white', 'black'], bone: 'body', soft: 0.12, up: [-1, 0.06, 0], round: [0.1, 0.05, 0], patch: white, seam: mask, band: black, worn: rows,
      lumps: [
        { at: [-0.02, 0, 0], r: [0.54, 0.37, 0.36] }, { at: [0.2, -0.045, 0], r: [0.36, 0.35, 0.345] },
        { at: [-0.3, 0.04, 0], to: [-0.68, 0.075, 0], r: 0.24, thin: 0.075, soft: 0.16 },
        { at: [0.3, 0.05, 0], to: [0.5, 0.1, 0], r: 0.29, thin: 0.235, soft: 0.16 },
        { at: HEAD, r: [0.25, 0.235, 0.228], bone: 'head', soft: 0.1 }, { at: h(0.08, -0.02), to: h(0.2, -0.035), r: 0.165, thin: 0.105, bone: 'head', soft: 0.08 },
        { at: h(0.02, -0.07, 0.09), r: 0.145, bone: 'head', soft: 0.1 }, { at: h(0.02, -0.07, -0.09), r: 0.145, bone: 'head', soft: 0.1 },
        // Round his eyes.
        { at: h(0.088, 0.038, 0.142), r: 0.082, bone: 'head', soft: 0.05 }, { at: h(0.088, 0.038, -0.142), r: 0.082, bone: 'head', soft: 0.05 },
        // Trousers.
        { at: [-0.1, -0.29, 0.14], r: [0.15, 0.13, 0.105], soft: 0.1 }, { at: [-0.1, -0.29, -0.14], r: [0.15, 0.13, 0.105], soft: 0.1 },
      ],
      rough: (p) => 0.006 * Math.sin(p[0] * 17 + p[1] * 9) * Math.sin(p[2] * 15 - p[1] * 13 + 1),
    },
    // A beak to pull seeds out of thistles with: like a pair of tweezers, and as sharp.
    { stuff: 'hard', paint: ['bill', 'horn'], bone: 'head', worn: -0.25, patch: (p) => 0.415 - (p[0] - HEAD[0]) - 0.9 * most(0, p[1] - HEAD[1] + 0.03), line: { path: through([h(0.17, -0.02), h(0.27, -0.035), h(0.36, -0.058), h(0.435, -0.085)]), r: (t) => 0.082 * (1 - t) ** 0.8 + 0.004, wide: () => 0.86, steps: 12, sides: 14 } },
    { stuff: 'hard', paint: ['bill', 'horn'], bone: 'jaw', worn: -0.25, patch: (p) => 0.395 - (p[0] - HEAD[0]), line: { path: through([h(0.16, -0.075), h(0.25, -0.083), h(0.33, -0.086), h(0.405, -0.088)]), r: (t) => 0.056 * (1 - t) ** 0.8 + 0.003, wide: () => 0.95, steps: 9, sides: 12 } },
    { stuff: 'dark', paint: 'horn', bone: 'head', pair: true, near: 1, bead: { at: h(0.245, 0.018, 0.045), r: [0.016, 0.009, 0.007], out: [0.4, 0.5, 0.75] } },
    { stuff: 'orb', paint: ['black', 'brown'], bone: 'head', pair: true, bead: { at: h(0.102, 0.04, 0.192), r: [0.058, 0.057, 0.046], out: EYE } },
    ...TAILED, ...FOLDED, ...STRETCHED,
    { stuff: 'hard', paint: 'leg', bone: 'footR', pair: true, worn: -0.35, line: { path: through([[0, 0.03, 0], [-0.03, 0.16, 0.0], [-0.02, 0.3, 0.0]]), r: (t) => 0.021 + 0.03 * t ** 5, steps: 6, sides: 8 } },
    ...[-0.4, 0.02, 0.44].map((a) => claw(a, 0.21)), claw(Math.PI, 0.17),
  ],
})

/** Thistledown, a tuft of it as he pulls it out: hairs that spread from one point, white, and so thin that they are only light. It hangs from the origin upwards. */
export const TUFT = figure({
  id: 'thistledown', cell: 0.05, reach: 0.42, bones: { all: [0, 0, 0] }, paints: { white: 0xf6f1e6, seed: 0x6a4a2a },
  skins: [
    ...Array.from({ length: 22 }, (_, i): Skin<'all', 'white' | 'seed'> => {
      const a = i * 2.39996, up = 1.32 - 1.25 * ((i + 0.5) / 22), long = 0.31 + 0.05 * Math.sin(i * 5.3), way: V3 = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)]
      return { stuff: 'vane', paint: 'white', worn: 1, line: { path: (t) => [way[0] * long * t, way[1] * long * t + 0.05 * t * t, way[2] * long * t], r: 0.0035, flat: (t) => mul(unit([-way[2], 0.001, way[0]]), 0.012 - 0.008 * t), steps: 3, sides: 4 } }
    }),
    { stuff: 'chitin', paint: 'seed', line: { path: (t) => [0, -0.07 * t, 0], r: (t) => 0.014 * Math.sin((0.15 + 0.7 * t) * Math.PI), steps: 4, sides: 6 } },
  ],
})

/** What he does now. Everything left out is 0: he sits, his wings folded, and looks ahead. */
export interface Finch {
  /** Sitting: how far he stands up, in radians more than he would; and how low he crouches, 0 to 1. */
  rears?: number
  crouch?: number
  /** Flying, 0 to 1: his body lies level, his feet are away. Then `f` is the middle of him, and he goes where it points. */
  flies?: number
  /** His head to its left, up, and tipped to its side, in radians, from straight ahead and level. */
  turn?: number
  nod?: number
  tips?: number
  /** His wings: 0 folded, up to 1 stretched; how high they are, in radians, and how far their ends hang back from that. */
  open?: number
  lift?: number
  bends?: number
  /** His tail: spread, 0 to 1, and up, in radians. */
  fans?: number
  tail?: number
  /** His beak, 0 to 1; and how he has fluffed himself up. */
  gape?: number
  puff?: number
  mien?: Mien
}
const swell = (f: Frame, x: number, y: number, z: number): Frame => ({ o: f.o, x: mul(f.x, x), y: mul(f.y, y), z: mul(f.z, z) })
/** How he sits: his back up by so much, and the middle of him so high over his feet. */
const SITS = 0.72, HIGH = 0.585
/** His head is a little larger than life. */
const LARGE = 1.12

/** Sitting, `f` is where his feet are. Returns his head: x along his beak, as far out as its tip is. */
export function finch(s: Sink, f: Frame, { rears = 0, crouch = 0, flies = 0, turn = 0, nod = 0, tips = 0, open = 0, lift = 0, bends = 0, fans = 0, tail = 0, gape = 0, puff = 0, mien }: Finch = {}): Frame {
  const u = smooth(flies), up = (SITS + rears - 0.3 * crouch) * (1 - u)
  const body = within(f, turned([-0.02 * (1 - u), (HIGH - 0.17 * crouch) * (1 - u), 0], 0, 0, up)), wide = 1 + 0.13 * puff
  // His neck carries his head: level, whatever his body does, and drawn in as he sits.
  const joint: V3 = [NECK[0] - 0.13 * (1 - u), NECK[1] + 0.12 * (1 - u), 0], neck = within(body, turned(joint, 0, 0, -up))
  const head = within(neck, within(turned([0, 0, 0], turn), turned([0, 0, 0], 0, tips, nod))), legs = (n: number): Frame =>
    within(f, turned([0.02 - 0.2 * u, -0.27 * u, 0.115 * n], 0.1 * n, 0, -1.5 * u))
  const on: Partial<Record<Bone, Frame>> = {
    body: swell(body, 1 + 0.02 * puff, wide, wide), head: swell(head, LARGE, LARGE, LARGE), jaw: swell(within(head, turned(mul(sub(h(0.17, -0.055), NECK), LARGE), 0, 0, -0.42 * gape)), LARGE, LARGE, LARGE),
    tail: swell(within(body, turned(TAIL, 0, 0, tail - 0.1 * (1 - u))), 1, 1, 1 + 1.7 * fans), footR: legs(1), footL: legs(-1),
  }
  if (open <= 0.02) {
    on.foldR = within(body, turned([0.3, 0.1, 0.3 * wide], 0))
    on.foldL = within(body, turned([0.3, 0.1, -0.3 * wide], 0))
  } else for (const [e, k] of [['R', 1], ['L', -1]] as const) {
    // Half open the arm lies back along him and the hand comes forward over it: so both are bent at the wrist, to other sides.
    const shut = 1 - smooth(open), arm = within(body, wingAt([SHOULDER[0], SHOULDER[1], SHOULDER[2] * k], k, -0.95 * shut, lift * (1 - 0.4 * shut), -0.18 * lift))
    on[`arm${e}`] = arm
    on[`hand${e}`] = within(arm, wingAt([WRIST[0], WRIST[1], WRIST[2] * k], k, -0.1 * shut + 0.16, bends, 0))
  }
  show(s, FINCH, on, mien)
  return head
}
/** A frame of a wing: swept back by `back` radians, up by `lift`, its leading edge down by `twist`. The left one is the right one in a mirror. */
function wingAt(o: V3, k: number, back: number, lift: number, twist: number): Frame {
  const z = unit([Math.sin(back) * Math.cos(lift), Math.sin(lift), Math.cos(back) * Math.cos(lift)]), y0 = unit([-Math.sin(back) * Math.sin(lift) + Math.sin(twist), Math.cos(lift), -Math.cos(back) * Math.sin(lift)])
  const x = unit(cross(y0, z)), y = cross(z, x), m = (v: V3): V3 => [v[0], v[1], v[2] * k]
  return { o, x: m(x), y: m(y), z: mul(m(z), k) }
}
