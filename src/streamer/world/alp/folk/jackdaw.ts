import { add, clamp, mix3, unit, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import type { Lump, Vane } from '../../cast/craft/clay'
import { figure, show, type Skin } from '../../cast/craft/figure'
import { at, atIn, sized } from '../../cast/paint'
import { framed, legged, Soft } from './kit'

// The jackdaw: black, a grey neck, and an eye that is all but white. Beside a mouse she is as large as a dragon, five and a half metres of her. She was made standing, her bill along +x and her feet on y 0, and
// a wing stretched out to the side; folded it is another one, that lies on her. What she does is in fetch.ts.

const HEAD: V3 = [1.52, 3.62, 0], EYE: V3 = [1.83, 3.74, 0.47], ROOT: V3 = [2.02, 3.55, 0], TIP: V3 = [2.86, 3.4, 0], HIP: V3 = [-0.1, 1.78, 0.5]
/** The three joints of a wing as it is made: shoulder, elbow, wrist. */
const WING: readonly V3[] = [[0.75, 3.0, 0.62], [0.4, 3.0, 1.95], [0.95, 3.0, 3.35]]
const left = ([x, y, z]: V3): V3 => [x, y, -z]
const THIGH = 1.0, SHANK = 0.98
type Bone = 'body' | 'neck' | 'head' | 'bill' | 'eyeR' | 'eyeL' | 'tail' | 'foldR' | 'foldL' | `${'w1' | 'w2' | 'w3' | 'thigh' | 'shank' | 'foot'}${'R' | 'L'}`
type Paint = 'black' | 'grey' | 'gloss' | 'horn' | 'pale' | 'pupil' | 'lid' | 'gape'
type Part = Skin<Bone, Paint>
const BODY: readonly Lump<Bone>[] = [
  { at: [-0.1, 2.5, 0], r: [1.42, 0.86, 0.86], turn: [0, 0, 0.36] },
  { at: [0.62, 2.72, 0], r: [0.82, 0.84, 0.82] },
  { at: [-1.1, 2.12, 0], r: [0.8, 0.46, 0.56], turn: [0, 0, 0.3] },
  { at: [0.95, 3.02, 0], to: [1.4, 3.5, 0], r: 0.66, thin: 0.55, bone: 'neck', soft: 0.4 },
  { at: HEAD, r: [0.66, 0.58, 0.6], bone: 'head', soft: 0.3 },
  { at: [1.86, 3.56, 0], r: [0.36, 0.34, 0.36], bone: 'head', soft: 0.2 },
]
/** A row of flight feathers: from where to where their roots are, which way the first and the last of them go, and how long they are. */
const row = (n: number, from: V3, to: V3, first: V3, last: V3, long: (u: number) => number, wide: number, up: V3 = [0, 1, 0], droops = 0.05): Vane[] =>
  Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = add(mix3(from, to, u), up, 0.012 * i); return { at: a, to: add(a, unit(mix3(first, last, u)), long(u)), up: unit(add(up, [0.1, 0, 0.12])), wide, droops } })
const lie: NonNullable<Part['hair']> = { many: 2100, long: (p) => 0.42 - 0.16 * clamp((p[0] - 0.9) * 1.4) - 0.1 * clamp((p[0] - 1.6) * 3), wide: 0.24, stands: 0.13, wild: 0.16, bends: 0.2, form: 'feather', way: (p) => [-1, -0.42 + 0.3 * clamp(p[0] - 1), 0] }
const wing: Part[] = [
  // Arm and hand, and what lies over the roots of the flight feathers: one smooth surface of small feathers, flat as a shingle roof, and only at its rim one sees single ones (an art director, 2027-01-01: wings like slats).
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'w1R', pair: true, table: 'wing', soft: 0.16, cell: 1.2, lumps: [{ at: WING[0]!, to: WING[1]!, r: 0.28, thin: 0.19 }, { at: [0.06, 3.0, 1.28], r: [0.78, 0.085, 0.82] }], hair: { many: 300, long: 0.4, wide: 0.27, stands: 0.035, wild: 0.05, form: 'feather', way: () => [-1, 0, 0.12] } },
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'w2R', pair: true, table: 'wing', soft: 0.14, cell: 1.2, lumps: [{ at: WING[1]!, to: WING[2]!, r: 0.19, thin: 0.13 }, { at: [0.2, 3.0, 2.62], r: [0.72, 0.07, 0.92], turn: [0, 0.34, 0] }], hair: { many: 320, long: 0.4, wide: 0.26, stands: 0.03, wild: 0.05, form: 'feather', way: () => [-1, 0, 0.16] } },
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'w3R', pair: true, table: 'wing', soft: 0.1, cell: 1.1, lumps: [{ at: WING[2]!, to: [0.62, 3.0, 4.3], r: 0.13, thin: 0.06 }, { at: [0.42, 3.0, 3.86], r: [0.6, 0.05, 0.62] }], hair: { many: 170, long: 0.42, wide: 0.22, stands: 0.025, wild: 0.05, form: 'feather', way: () => [-0.9, 0, 0.5] } },
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'w1R', pair: true, table: 'wing', vanes: row(5, [0.3, 2.96, 0.75], [0.3, 2.96, 1.9], [-1, 0, 0.02], [-1, 0, 0.1], () => 1.75, 0.46) },
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'w2R', pair: true, table: 'wing', vanes: row(8, [0.32, 2.97, 2.05], [0.82, 2.97, 3.3], [-1, 0, 0.12], [-1, 0, 0.3], (u) => 1.8 + 0.25 * u, 0.44) },
  // The hand has ten of them, and between their ends one sees the sky.
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'w3R', pair: true, table: 'wing', vanes: row(9, [0.86, 2.98, 3.42], [0.62, 2.98, 4.3], [-1, 0, 0.42], [-0.16, 0, 1], (u) => 2.25 + 0.55 * Math.sin(u * 2.4), 0.36, [0, 1, 0], -0.05) },
  // The other one, folded: back along her side, the long ones crossed over her tail.
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'foldR', pair: true, table: 'fold', soft: 0.2, cell: 1.2, lumps: [{ at: [0.35, 2.74, 0.68], r: [0.86, 0.5, 0.2], turn: [0.1, 0, 0.32] }, { at: [-0.5, 2.44, 0.66], r: [0.7, 0.34, 0.15], turn: [0.06, 0, 0.3] }],
    hair: { many: 330, long: 0.58, wide: 0.26, stands: 0.1, wild: 0.1, form: 'feather', way: () => [-1, -0.36, -0.05] } },
  { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'foldR', pair: true, table: 'fold', vanes: row(9, [-0.15, 2.62, 0.84], [-0.85, 2.18, 0.8], [-1, -0.2, -0.12], [-1, -0.34, -0.2], (u) => 1.5 + 0.75 * Math.sin(u * 2.6), 0.36, [0.1, 0.35, 1], 0.02) },
]
const toes = (bone: Bone): Part[] => [[1, 0.42, 0.66], [1, 0, 0.8], [1, -0.42, 0.66], [-1, 0.05, 0.6]].map(([x, z, l]) => { const d = unit([x!, 0, z!])
  return { stuff: 'chitin', paint: 'horn', worn: 0.8, bone, pair: true, table: 'foot', near: 1, line: { path: (t) => { const u = Math.min(1, t * 1.2); return [d[0] * l! * u, 0.1 + 0.05 * Math.sin(u * 3.1) - 0.09 * clamp((t - 0.8) * 5), d[2] * l! * u] }, r: (t) => 0.075 * (1 - 0.35 * t) * (t > 0.84 ? 1 - (t - 0.84) * 5.4 : 1), steps: 12, sides: 7 } } as Part })
const JACKDAW = figure({
  // She keeps out of his way by herself (staged.ts), and with him in her bill she is before him: out of the clouds he had flown home by himself, his arms up.
  id: 'alp.jackdaw', cell: 0.13, reach: 5.6, stays: true,
  bones: { body: [0, 0, 0], neck: [0.95, 3.02, 0], head: HEAD, bill: [2.0, 3.48, 0], eyeR: EYE, eyeL: [EYE[0], EYE[1], -EYE[2]], tail: [-1.55, 2.0, 0], foldR: [0.75, 2.9, 0.6], foldL: [0.75, 2.9, -0.6],
    w1R: WING[0]!, w1L: left(WING[0]!), w2R: WING[1]!, w2L: left(WING[1]!), w3R: WING[2]!, w3L: left(WING[2]!), thighR: [0, 0, 0], thighL: [0, 0, 0], shankR: [0, 0, 0], shankL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0] },
  paints: { black: 0x474c5a, grey: 0xb2b7c2, gloss: 0x566a92, horn: 0x26252c, pale: 0xe9edf2, pupil: 0x08080a, lid: 0x454954, gape: 0x8a4a4a },
  skins: [
    { stuff: 'plume', paint: ['black', 'grey', 'gloss'], soft: 0.3, lumps: BODY, hair: { ...lie, dense: (p) => 1 + 1.2 * clamp((p[0] - 0.9) * 1.6) },
      // The grey goes from behind her eye over the nape, and stops where the back begins.
      patch: (p) => Math.max(Math.abs(p[0] - 1.02 - (p[1] - 3.2) * 0.42) - 0.44, 2.86 - p[1], p[0] + p[1] * 0.2 - 2.2, p[0] > 1.35 ? p[1] - 3.98 : -1) },
    // Her bill: strong, a little bent, with bristles over its root. And an open one says something.
    { stuff: 'chitin', paint: 'horn', worn: 0.45, bone: 'head', table: 'bill', soft: 0.1, cell: 0.5, lumps: [{ at: ROOT, to: [2.5, 3.52, 0], r: 0.21, thin: 0.14 }, { at: [2.5, 3.52, 0], to: TIP, r: 0.14, thin: 0.035, soft: 0.12 }], carve: (p) => 3.47 - 0.05 * (p[0] - 2) - p[1] },
    { stuff: 'chitin', paint: 'horn', worn: 0.45, bone: 'bill', table: 'bill2', soft: 0.08, cell: 0.5, lumps: [{ at: [2.02, 3.44, 0], to: [2.76, 3.385, 0], r: 0.14, thin: 0.03 }], carve: (p) => p[1] - 3.468 + 0.05 * (p[0] - 2) },
    { stuff: 'wetskin', paint: 'gape', bone: 'bill', table: 'bill2', near: 1, lumps: [{ at: [2.05, 3.45, 0], to: [2.5, 3.43, 0], r: 0.07, thin: 0.04 }], cell: 0.5 },
    { stuff: 'plume', paint: 'black', bone: 'head', pair: true, near: 1, vanes: row(5, [1.98, 3.66, 0.06], [1.98, 3.5, 0.2], [1, -0.06, 0.05], [1, 0.02, 0.12], () => 0.42, 0.085, [0, 0.8, 0.6], 0.08) },
    { stuff: 'pearl', paint: ['lid', 'pale', 'pupil'], bone: 'eyeR', pair: true, table: 'eye', bead: { at: EYE, r: [0.17, 0.17, 0.1], out: [0.42, 0.06, 0.9] } },
    { stuff: 'plume', paint: ['black', 'black', 'gloss'], bone: 'tail', table: 'tail', vanes: [...row(6, [-1.5, 2.06, 0.05], [-1.45, 1.98, 0.32], [-1, -0.28, 0.03], [-1, -0.3, 0.2], () => 1.95, 0.44, [-0.2, 1, 0], 0.03), ...row(6, [-1.5, 2.05, -0.05], [-1.45, 1.97, -0.32], [-1, -0.28, -0.03], [-1, -0.3, -0.2], () => 1.95, 0.44, [-0.2, 1, 0], 0.03)] },
    ...wing,
    { stuff: 'plume', paint: 'black', bone: 'thighR', pair: true, table: 'leg', soft: 0.1, lumps: [{ at: [0, 0, 0], to: [THIGH * 0.92, 0, 0], r: 0.38, thin: 0.15 }], hair: { many: 190, long: 0.42, wide: 0.17, stands: 0.2, wild: 0.3, form: 'feather', way: () => [1, 0, 0] } },
    { stuff: 'chitin', paint: 'horn', worn: 0.8, bone: 'shankR', pair: true, table: 'shank', line: { path: (t) => [SHANK * t, 0, 0], r: (t) => 0.095 - 0.02 * Math.sin(t * 3.1), steps: 6, sides: 8 }, seam: (p) => ((p[0] * 7) % 1) * 0.14 - 0.07 },
    ...toes('footR'),
  ],
})

/** How she is held in a picture. She stands on `ground` or flies: then her feet hang and `flap` goes round and round, 1 a stroke. */
export interface Daw {
  frame: Frame
  /** 0 she stands, her wings on her back; 1 she flies. */
  flies: number
  flap: number
  /** How hard she strokes, 0 to 1: 0 she sails. */
  works: number
  /** Her head: to her left, up, and tipped over to her right, in radians. And how far down she reaches with it, 0 to 1: what she carries hangs from the tip of her bill. */
  look: readonly [turn: number, nod: number, tilt: number]
  reach: number
  gape: number
  shut: number
  gaze?: readonly [number, number]
  /** She walks: how far she is in a step. */
  step?: number
  /** In the air: her wings drawn in, as she comes down steeply, 0 to 1; and how far her feet hang down, 1 as she lands or carries somebody: else they lie under her tail. */
  tuck?: number
  feet?: number
  me: object
  now: number
}
/** She was made an eighth too large: so much of it is a jackdaw of thirty-four centimetres, whose wings are seventy-four across. */
export const SIZE = 0.88
/** Where the tip of her bill is while she carries, along her axes, in the middle of a stroke: a little behind his crown, so that his face is before her and not behind her head. */
export const BEAK: V3 = [2.72 * SIZE, 0.5 * SIZE, 0]
/** So far her wings are bent as they come out of their folds, in radians: they open out of them, and are not wide open from one picture to the next. */
const OPENS = 1.35
export function jackdaw(s: Sink, { frame: given, ...d }: Daw): void {
  const frame = sized(given, SIZE)
  const own = Soft.of(d.me, d.now), f = own.to('flies', d.flies, 12), tuck = f * (d.tuck ?? 0), hang = own.to('feet', d.feet ?? 1, 9), reach = own.to('reach', d.reach, 9), a = d.flap * Math.PI * 2, beat = Math.sin(a), work = f * d.works
  // In the air she lies level; every stroke lifts her a little, and lets her down again.
  const body = at(frame, [0, -0.26 * work * Math.cos(a) * 0.5, 0], 0, 0, -0.34 * f - 0.05 * work * Math.cos(a) + 0.02 * Math.sin(d.now * 1.7) * (1 - f)), off = (q: V3, from: V3): V3 => [q[0] - from[0], q[1] - from[1], q[2] - from[2]]
  const [turn, nod, tilt] = d.look
  const neck = at(body, [0.95 + 0.2 * f, 3.02 - 0.05 * f - 0.15 * reach, 0], turn * 0.35, 0, nod * 0.3 - 0.95 * reach - 0.1 * f), head = at(neck, off(HEAD, [0.95, 3.02, 0]), turn * 0.65, tilt, nod * 0.7 + 0.2 * f - 0.3 * reach)
  const eye = (k: number): Frame => at(head, off([EYE[0], EYE[1], EYE[2] * k], HEAD)), bill = at(head, off([2.0, 3.48, 0], HEAD), 0, 0, -0.32 * d.gape)
  // A wing goes down stretched and comes up bent, and its hand is always a little late.
  const side = (k: 1 | -1): Partial<Record<Bone, Frame>> => {
    const n = k > 0 ? 'R' : 'L'
    if (f < 0.35) return { [`fold${n}`]: at(body, [0.75, 2.9 + 0.02 * Math.sin(d.now * 2), 0.6 * k], 0, k * 0.5 * f, 0.02 * Math.sin(d.now * 0.8)) }
    const late = Math.sin(a - 0.75), up = Math.max(0, Math.cos(a)), lift = (0.12 + 0.24 * reach + (0.62 - 0.2 * reach) * work * beat) * f, bent = 0.38 * work * up * (1 - tuck) + OPENS * (1 - f) + 0.72 * tuck
    // Turned about the way she flies: up is up on both sides.
    const roll = (at_: Frame, by: number, sweep: number): Frame => { const c = Math.cos(by), z = Math.sin(by), q: Frame = { o: at_.o, x: at_.x, y: add(mul3(at_.y, c), at_.z, -z * k), z: add(mul3(at_.z, c), at_.y, z * k) }; return at(q, [0, 0, 0], sweep * k) }
    const w = WING.map((p): V3 => [p[0], p[1], p[2] * k]), w1 = roll({ ...body, o: atIn(body, w[0]!) }, lift, bent * 0.8), w2 = roll({ ...w1, o: atIn(w1, off(w[1]!, w[0]!)) }, 0.1 * f + 0.34 * work * late, -bent * 1.3), w3 = roll({ ...w2, o: atIn(w2, off(w[2]!, w[1]!)) }, 0.06 + 0.42 * work * Math.sin(a - 1.4), bent * 1.5)
    return { [`w1${n}`]: w1, [`w2${n}`]: w2, [`w3${n}`]: w3 }
  }
  const leg = (k: 1 | -1): Partial<Record<Bone, Frame>> => {
    const n = k > 0 ? 'R' : 'L', hip = atIn(body, [HIP[0], HIP[1] + 0.3, HIP[2] * k]), c = (d.step ?? 0) * Math.PI * 2 + (k > 0 ? 0 : Math.PI), goes = d.step === undefined ? 0 : 1
    const stands = atIn(frame, [0.28 + 0.5 * goes * Math.cos(c), 0.12 + 0.35 * goes * Math.max(0, Math.sin(c)), 0.46 * k]), hangs = atIn(body, mix3([-1.75, 1.72, 0.2 * k], [-0.55, 0.95 - 0.1 * Math.sin(a), 0.36 * k], hang)), l = legged(hip, mix3(stands, hangs, f), THIGH * SIZE, SHANK * SIZE, add(mul3(given.x, -0.4 + 1.4 * f), given.y, 0.2))
    return { [`thigh${n}`]: sized(l.upper, SIZE), [`shank${n}`]: sized(l.lower, SIZE), [`foot${n}`]: f < 0.5 ? { ...frame, o: add(l.end, given.y, -0.1) } : sized(framed(l.end, mix3(mul3(given.x, -1), add(mul3(given.x, -0.5), given.y, -1), hang), mix3(mul3(given.y, -1), given.x, hang)), SIZE) }
  }
  show(s, JACKDAW, { body, neck, head, bill, eyeR: eye(1), eyeL: eye(-1), tail: sized(at(body, [-1.55, 2.0, 0], 0.05 * Math.sin(d.now * 1.1), 0, 0.21 * f - 0.1 * work * Math.cos(a) + 0.1 * reach), [1, 1, 1 + (0.15 + 0.75 * hang) * f]), ...side(1), ...side(-1), ...leg(1), ...leg(-1) },
    { shut: d.shut, gaze: d.gaze ?? [0, 0], wide: 0.4 })
}
const mul3 = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k]
export const standing = (o: V3, yaw: number): Frame => at({ ...WORLD, o }, [0, 0, 0], yaw)
