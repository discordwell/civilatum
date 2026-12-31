import { add, clamp, mix3, unit, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import type { Lump } from '../../cast/craft/clay'
import { bow, elbowOf, figure, show, type Skin } from '../../cast/craft/figure'
import { at, atIn, sized, smooth } from '../../cast/paint'
import type { Lift } from '../../isle/lift'
import type { LiftPose } from '../../isle/pose'
import { framed, round, skinOf, Soft } from './kit'

// The dormouse. He sleeps. He sleeps by the path, on top of six hats, in the air and where he has come down, and when he has to run he does it asleep. He was made stretched out along +x, his belly
// at y 0.1; each of his poses says where his hips, his chest, his head and the five joints of his tail are.

const HIPS: V3 = [0, 0.5, 0], CHEST: V3 = [0.52, 0.5, 0], HEAD: V3 = [1.02, 0.6, 0], NOSE: V3 = [1.4, 0.52, 0], EYE: V3 = [1.2, 0.68, 0.225]
const TAIL: readonly V3[] = [[-0.4, 0.45, 0], [-0.75, 0.45, 0], [-1.1, 0.45, 0], [-1.45, 0.45, 0], [-1.8, 0.45, 0]]
type Bone = 'hips' | 'chest' | 'head' | 'puff' | 'earR' | 'earL' | 'eyeR' | 'eyeL' | 'tail1' | 'tail2' | 'tail3' | 'tail4' | 'tail5'
  | `${'arm' | 'leg'}${'R' | 'L'}${'' | '2' | '3'}` | `${'hand' | 'foot'}${'R' | 'L'}`
type Paint = 'coat' | 'belly' | 'tips' | 'pink' | 'nose' | 'black' | 'lid' | 'white'
const FACE: readonly Lump<Bone>[] = [
  { at: HEAD, r: [0.36, 0.33, 0.35], bone: 'head' },
  { at: [1.2, 0.5, 0], r: [0.24, 0.19, 0.25], bone: 'head', soft: 0.14 },
  { at: [1.19, 0.47, 0.13], r: [0.17, 0.145, 0.15], bone: 'puff', soft: 0.1 },
  { at: [1.19, 0.47, -0.13], r: [0.17, 0.145, 0.15], bone: 'puff', soft: 0.1 },
  { at: [1.32, 0.52, 0], r: 0.1, bone: 'head', soft: 0.1 },
]
const BODY: readonly Lump<Bone>[] = [
  { at: HIPS, r: [0.5, 0.42, 0.44], bone: 'hips' },
  { at: [-0.1, 0.42, 0.2], r: [0.34, 0.32, 0.26], bone: 'hips' },
  { at: [-0.1, 0.42, -0.2], r: [0.34, 0.32, 0.26], bone: 'hips' },
  { at: CHEST, r: [0.4, 0.35, 0.36], bone: 'chest' },
  ...FACE,
]
const tail: readonly Lump<Bone>[] = TAIL.map((o, i) => ({ at: o, to: TAIL[i + 1] ?? [-2.05, 0.45, 0], r: 0.085 - 0.004 * i, thin: 0.085 - 0.004 * (i + 1), bone: `tail${i + 1}` as Bone, soft: 0.08 }))
const face = skinOf(FACE, 0.18), onFace = (z: number, y: number, off = 0): V3 => face([2.4, NOSE[1] + y, z * 1.5], [-1, 0, -z * 0.5], off)
/** Metres to the edge of his pale side: chin, throat, belly. */
const pale = (p: V3): number => (p[0] > 0.86 ? p[1] - 0.47 - 0.14 * clamp((p[0] - 1.1) * 3) + 0.2 * clamp((1.02 - p[0]) * 4) : p[1] - 0.27 - 0.1 * clamp((p[0] - 0.4) * 2))
/** Short round his eyes and on his snout, long on his back. */
const tall = (p: V3): number => {
  if (p[0] < 0.9) return 0.15
  const eye = Math.hypot(p[0] - EYE[0], p[1] - EYE[1], Math.abs(p[2]) - EYE[2]), nose = Math.hypot(p[0] - NOSE[0], p[1] - NOSE[1], p[2])
  return eye < 0.118 || nose < 0.062 ? 0 : 0.034 + 0.1 * clamp((eye - 0.13) * 4) * clamp((nose - 0.12) * 3)
}
const paw = (bone: Bone, long: number, wide: number, toes: number): Skin<Bone, Paint> => ({
  stuff: 'pelt', paint: 'pink', bone, pair: true, table: 'paw', soft: 0.035, cell: 0.42, near: 1,
  lumps: [{ at: [long * 0.35, 0, 0], r: [long * 0.5, 0.045, wide] }, ...Array.from({ length: toes }, (_, i) => { const u = (i / (toes - 1)) * 2 - 1; return { at: [long * 0.72, 0, u * wide * 0.72] as V3, to: [long * (1.32 - 0.16 * u * u), -0.012, u * wide * 1.25] as V3, r: 0.034, thin: 0.03 } })],
})
export const DORMOUSE_FIGURE = figure({
  id: 'alp.dormouse', cell: 0.066, reach: 1.9,
  bones: { hips: HIPS, chest: CHEST, head: HEAD, puff: [1.19, 0.47, 0], earR: [0.95, 0.86, 0.22], earL: [0.95, 0.86, -0.22], eyeR: EYE, eyeL: [EYE[0], EYE[1], -EYE[2]], tail1: TAIL[0]!, tail2: TAIL[1]!, tail3: TAIL[2]!, tail4: TAIL[3]!, tail5: TAIL[4]!,
    armR: [0, 0, 0], armR2: [0, 0, 0], armR3: [0, 0, 0], armL: [0, 0, 0], armL2: [0, 0, 0], armL3: [0, 0, 0], legR: [0, 0, 0], legR2: [0, 0, 0], legR3: [0, 0, 0], legL: [0, 0, 0], legL2: [0, 0, 0], legL3: [0, 0, 0],
    handR: [0, 0, 0], handL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0] },
  paints: { coat: 0xa9794a, belly: 0xeadfca, tips: 0xd8ae78, pink: 0xd9a08e, nose: 0xb0675f, black: 0x1c1210, lid: 0xa2764a, white: 0xffffff },
  skins: [
    { stuff: 'pelt', paint: ['coat', 'belly', 'tips'], soft: 0.2, patch: pale, lumps: BODY, hair: { many: 5600, long: tall, wide: 0.027, stands: 0.34, wild: 0.34, dense: (p) => (p[0] > 1.05 ? 3 : 1),
      way: (p) => (p[0] > 0.9 ? add(p, [NOSE[0] - 0.05, NOSE[1] - 0.02, 0], -1) : [-1, -0.32, 0]) } },
    { stuff: 'pelt', paint: ['coat', 'belly', 'tips'], soft: 0.08, lumps: tail, hair: { many: 1700, long: (p) => 0.19 + 0.05 * Math.sin(p[0] * 3) - 0.05 * clamp(p[0] + 0.7), wide: 0.028, stands: 0.62, wild: 0.4, way: () => [-1, 0, 0] } },
    { stuff: 'pelt', paint: ['coat', 'belly'], pair: true, limb: { bones: ['armR', 'armR2', 'armR3'], long: 0.5, r: (t) => 0.115 - 0.055 * t }, hair: { many: 200, long: 0.085, wide: 0.024, stands: 0.3, way: () => [0, 1, 0] } },
    { stuff: 'pelt', paint: ['coat', 'belly'], pair: true, limb: { bones: ['legR', 'legR2', 'legR3'], long: 0.5, r: (t) => 0.15 - 0.09 * t }, hair: { many: 200, long: 0.09, wide: 0.024, stands: 0.3, way: () => [0, 1, 0] } },
    paw('handR', 0.13, 0.062, 4), paw('footR', 0.2, 0.066, 5),
    { stuff: 'pelt', paint: ['coat', 'pink'], bone: 'earR', pair: true, table: 'ear', patch: (p) => Math.hypot((p[1] - 1) * 0.95, Math.abs(p[2]) - 0.29) - 0.115, sheet: { at: [0.94, 1, 0.29], out: [0.86, 0.05, 0.4], up: [-0.1, 1, 0.3], outline: round(0.15, 0.175), thick: 0.035, bulge: -0.05 },
      hair: { many: 120, long: 0.06, wide: 0.018, stands: 0.4, way: (p) => [-0.4, p[1] - 0.95, p[2] > 0 ? p[2] - 0.29 : p[2] + 0.29] } },
    { stuff: 'pearl', paint: ['lid', 'black'], bone: 'eyeR', pair: true, table: 'eye', worn: -1, bead: { at: EYE, r: [0.125, 0.125, 0.062], out: [0.78, 0.12, 0.62] } },
    { stuff: 'wetskin', paint: 'nose', bone: 'head', table: 'nose', soft: 0.03, cell: 0.4, near: 1, lumps: [{ at: add(NOSE, [-0.005, 0.045, 0]), r: [0.05, 0.042, 0.062] }, { at: add(NOSE, [0.005, 0.02, 0]), r: [0.035, 0.03, 0.03] }] },
    { stuff: 'dark', paint: 'black', bone: 'puff', near: 1, line: { path: (t) => { const u = t * 2 - 1, v = Math.abs(u); return onFace(0.14 * u, -0.075 - 0.032 * Math.sin(v * 3.1) + 0.05 * v ** 3, 0.001) }, r: 0.0075, steps: 22, sides: 5 } },
    ...[1, -1].flatMap((k) => [0, 1, 2, 3, 4].map((i): Skin<Bone, Paint> => ({ stuff: 'wire', paint: 'black', bone: 'puff', near: 1, line: { path: (t) => add(onFace(0.115 * k, 0.012 - 0.018 * i, -0.01), [0.16 * t - 0.3 * t * t, (0.13 - 0.075 * i) * t - 0.12 * t * t, k * (0.56 + 0.04 * i) * t]), r: (t) => 0.0052 * (1 - 0.8 * t), steps: 9, sides: 4 } }))),
  ],
})

const ME = {}
/** Where his joints are in one of his poses. */
interface Lies { hips: Frame; chest: Frame; head: Frame; tail: readonly V3[]; hands: readonly [V3, V3]; feet: readonly [V3, V3]; /** Which way the toes look. */ toes: V3; fingers: V3 }

export function dormouse(s: Sink, p: LiftPose): void {
  const { now } = p, own = Soft.of(p.me ?? ME, now), rides = p.does === 'rides', walks = p.does === 'runs' || p.does === 'walks', air = p.does === 'flies' || p.does === 'hops' || p.does === 'leaves'
  // In and out, slowly, and out it whistles through his lips.
  const b = Math.sin(now * 1.9), breath = 0.5 + 0.5 * Math.sin(now * 1.9 + 0.4 * b)
  /** He runs in his dream: every eleven seconds or so, for two. */
  const dreams = Math.max(0, Math.sin(now * 0.57 + 1)) ** 8, kick = dreams * Math.sin(now * 24)
  // How he hangs: the world pulls down, and he comes after it late.
  const hang = own.swing('hang', clamp(p.lean * 2.1, -1.1, 1.1), 34, 3.4), blown = own.swing('blown', rides ? clamp(p.v / 11, -1, 1.2) : 0, 30, 4), up = own.swing('up', rides ? p.high : 0, 50, 4)
  const peeps = p.does === 'there' && p.t > 0.5 && p.t < 3.4 ? smooth((p.t - 0.5) / 0.3) * smooth((3.4 - p.t) / 0.3) : 0
  const moved = p.does === 'there' ? smooth((p.t - 1.7) / 0.7) : 0
  let l: Lies
  if (rides) {
    // Over the hats as a leopard on a branch: all that can hang hangs.
    const side = 0.2 * hang, roll = 0.55 * hang, bob = 0.02 * breath
    const hips = at(WORLD, [-0.3, 0.36 + bob, side], 0, -roll, 0), chest = at(WORLD, [0.2, 0.35 + bob, side * 1.25], 0.06 * hang, -roll * 1.1, -0.1)
    const neck = atIn(chest, [0.36, -0.02, 0])
    const head = at(WORLD, add(neck, [0.17, -0.12 + 0.16 * up, 0.14 * hang]), -0.5 * hang + 0.25, -0.42 - roll * 0.9, -0.5 + 0.5 * up)
    const dangle = (o: V3, long: number, i: number): V3 => { const w = 0.05 * Math.sin(now * 2.3 + i * 1.7) + 0.05 * Math.sin(now * 9 + i) * Math.min(1, blown); return add(o, unit([-0.62 * blown + w + 0.1, -1 + 1.5 * up, 0.85 * hang + w]), long) }
    const [ar, al, lr, ll] = [atIn(chest, [0.1, -0.12, 0.28]), atIn(chest, [0.1, -0.12, -0.28]), atIn(hips, [-0.1, -0.1, 0.36]), atIn(hips, [-0.1, -0.1, -0.36])]
    const t0 = atIn(hips, [-0.42, 0, 0]), way = unit([-0.55 - 1.1 * blown, -0.75 + 0.9 * blown * 0.7 + 1.2 * up, 0.9 * hang])
    const along = (i: number): V3 => add(t0, unit(mix3([-1, 0.05, 0.3 * hang], way, Math.min(1, i / 2.4))), 0.33 * i)
    l = { hips, chest, head, tail: [0, 1, 2, 3, 4, 5].map((i) => add(along(i), [0, 0.05 * Math.sin(now * 8 - i * 1.1) * Math.min(1, blown), 0.05 * Math.sin(now * 5 - i) * Math.min(1, blown)])),
      hands: [add(dangle(add(ar, [0, 0, 0.08]), 0.46, 0), [kick * 0.03, 0, 0]), dangle(add(al, [0, 0, -0.08]), 0.46, 1)], feet: [add(dangle(add(lr, [0, 0, 0.1]), 0.46, 2), [kick * 0.09, 0, 0]), add(dangle(add(ll, [0, 0, -0.1]), 0.46, 3), [-kick * 0.09, 0, 0])], toes: [0.35, -1, 0.3 * hang], fingers: [0.1, -1, 0.4 * hang] }
  } else if (walks) {
    // Asleep on his feet, hands before him.
    const c = now * 9, hop = Math.abs(Math.sin(c)) * 0.05
    const hips = at(WORLD, [-0.12, 0.62 + hop, 0], 0, 0.07 * Math.sin(c), 1.12), chest = at(WORLD, atIn(hips, [0.5, 0.02, 0]), 0, 0.05 * Math.sin(c), 0.95), head = at(WORLD, atIn(chest, [0.36, 0.0, 0]), 0, 0.2 + 0.1 * Math.sin(c * 0.5), -0.28)
    const foot = (k: number): V3 => [0.02 + 0.22 * Math.cos(c + (k > 0 ? 0 : Math.PI)), 0.05 + 0.14 * Math.max(0, Math.sin(c + (k > 0 ? 0 : Math.PI))), 0.2 * k], t0 = atIn(hips, [-0.38, 0, 0])
    l = { hips, chest, head, tail: [0, 1, 2, 3, 4, 5].map((i) => add(t0, [-0.3 * i, Math.max(-t0[1] + 0.12, -0.12 * i) + 0.03 * i * Math.sin(c - i), 0.05 * i * Math.sin(c * 0.5 - i * 0.6)])),
      hands: [1, -1].map((k) => add(atIn(chest, [0.12, -0.2, 0.2 * k]), [0.5, 0.06 + 0.03 * Math.sin(c + k), 0.02 * k])) as unknown as [V3, V3], feet: [foot(1), foot(-1)], toes: [1, 0, 0], fingers: [1, -0.55, 0] }
  } else if (air) {
    const f = Math.sin(now * 11) * 0.12
    const hips = at(WORLD, [-0.3, 0.62, 0], 0, 0, 0.35), chest = at(WORLD, atIn(hips, [0.46, -0.03, 0]), 0, 0, -0.1), head = at(WORLD, atIn(chest, [0.4, 0.0, 0]), 0.2, -0.3, -0.5 + f), t0 = atIn(hips, [-0.4, 0, 0])
    l = { hips, chest, head, tail: [0, 1, 2, 3, 4, 5].map((i) => add(t0, [-0.26 * i, 0.2 * i - 0.03 * i * i, 0.05 * i * Math.sin(now * 9 - i)])),
      hands: [1, -1].map((k) => add(atIn(chest, [0.1, -0.1, 0.25 * k]), [0.12, 0.3 + f * k, 0.32 * k])) as unknown as [V3, V3], feet: [1, -1].map((k) => add(atIn(hips, [-0.1, -0.15, 0.3 * k]), [-0.12, 0.26 - f * k, 0.32 * k])) as unknown as [V3, V3], toes: [-0.4, 1, 0], fingers: [0.4, 1, 0] }
  } else {
    // Rolled up: his tail comes round him and is his pillow.
    const lift = 0.016 * breath, over = -0.2 * moved
    const hips = at(WORLD, [-0.26, 0.4 + lift, -0.08 + over], 0.62, -0.12, 0), chest = at(WORLD, [0.14, 0.39 + lift, -0.24 + over], -0.42, -0.1, -0.12)
    const head = at(WORLD, [0.5, 0.36 + 0.03 * breath + 0.06 * peeps, 0.05 + over], -0.42 + 0.1 * peeps, -0.34 + 0.12 * peeps, -0.12 + 0.16 * peeps)
    const ring: readonly V3[] = [[-0.62, 0.3, 0.16], [-0.58, 0.18, 0.5], [-0.28, 0.17, 0.74], [0.12, 0.17, 0.78], [0.5, 0.17, 0.64], [0.82, 0.2, 0.3]]
    l = { hips, chest, head, tail: ring.map((q, i): V3 => [q[0], q[1] + 0.012 * i * Math.sin(now * 1.9), q[2] + over]), hands: [[0.72, 0.13, 0.27 + over], [0.82, 0.14, -0.12 + over]], feet: [[0.26, 0.13 + kick * 0.035, 0.44 + over], [0.34, 0.1 - kick * 0.035, 0.28 + over]], toes: [1, 0.35 + kick * 0.5, 0.35], fingers: [0.7, 0, 0.4] }
  }
  const { hips, chest, head } = l
  const arm = (i: 0 | 1): [Frame, Frame, Frame] => { const k = i ? -1 : 1, a = atIn(chest, [0.1, -0.13, 0.24 * k]), o = l.hands[i]; return bow(a, elbowOf(a, o, [-0.3, -0.2, k * 0.6], 0.06), o) }
  const leg = (i: 0 | 1): [Frame, Frame, Frame] => { const k = i ? -1 : 1, a = atIn(hips, [-0.08, -0.16, 0.3 * k]), o = l.feet[i]; return bow(a, elbowOf(a, o, [0.3, 0.1, k * 0.5], 0.08), o) }
  const [armR, armR2, armR3] = arm(0), [armL, armL2, armL3] = arm(1), [legR, legR2, legR3] = leg(0), [legL, legL2, legL3] = leg(1)
  const puff = sized(at(head, [1.19 - HEAD[0], 0.47 - HEAD[1], 0]), [1 + 0.035 * breath, 1 + 0.05 * breath, 1 + 0.06 * breath])
  const twitch = Math.max(0, Math.sin(now * 0.91)) ** 40 * Math.sin(now * 50) * 0.25
  const ear = (k: number): Frame => at(head, [0.95 - HEAD[0], 0.86 - HEAD[1], 0.22 * k], k * 0.15, 0, -0.12 - 0.5 * Math.min(1, blown) * +rides + (k > 0 ? twitch : 0) + 0.2 * up)
  const eye = (k: number): Frame => at(head, [EYE[0] - HEAD[0], EYE[1] - HEAD[1], EYE[2] * k])
  const bones = {
    hips: sized(hips, [1, 1 + 0.02 * breath, 1 + 0.02 * breath]), chest: sized(chest, [1, 1 + 0.03 * breath, 1 + 0.03 * breath]), head, puff, earR: ear(1), earL: ear(-1),
    ...Object.fromEntries(l.tail.slice(0, 5).map((o, i) => [`tail${i + 1}`, back(framed(o, add(l.tail[i + 1]!, o, -1)))])),
    armR, armR2, armR3, armL, armL2, armL3, legR, legR2, legR3, legL, legL2, legL3,
    handR: framed(l.hands[0], l.fingers), handL: framed(l.hands[1], l.fingers), footR: framed(l.feet[0], l.toes), footL: framed(l.feet[1], l.toes),
  }
  show(s, DORMOUSE_FIGURE, { ...bones, eyeR: eye(1), eyeL: eye(-1) }, peeps > 0.05 ? { shut: 1 - 0.8 * peeps, smile: 0.8 * peeps, gaze: [-0.3, 0.2] } : { shut: 1 })
}
/** The tail was made along -x: its frames look back. */
const back = (f: Frame): Frame => ({ o: f.o, x: [-f.x[0], -f.x[1], -f.x[2]], y: f.y, z: [-f.z[0], -f.z[1], -f.z[2]] })

export const DORMOUSE: Lift = { id: 'dormouse', at: [-200, 168, 0], to: [-178, 0, -14], tall: 0.78, weight: 0.8, draw: dormouse, bubble: 1.6 }
