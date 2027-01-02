import { add, clamp, unit, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard } from '../../cast/craft/alive'
import type { Lump } from '../../cast/craft/clay'
import { bow, elbowOf, figure, show, type Skin } from '../../cast/craft/figure'
import { at, atIn, sized, smooth } from '../../cast/paint'
import { against } from '../../hero/dome'
import type { Lift } from '../../isle/lift'
import type { LiftPose } from '../../isle/pose'
import { framed, round, skinOf, Soft } from './kit'

// The hedgehog's child: a ball with a nose. Nobody can sit on him, and he is so sorry. When he is frightened he rolls up, and then there is only the ball. He looks along +x, his belly over y 0.1.

const MIDDLE: V3 = [-0.1, 0.92, 0], HEAD: V3 = [0.62, 0.74, 0], NOSE: V3 = [1.24, 0.6, 0], EYE: V3 = [0.86, 0.88, 0.24]
type Bone = 'body' | 'head' | 'brow' | 'nose' | 'mouth' | 'earR' | 'earL' | 'eyeR' | 'eyeL' | `${'arm' | 'leg'}${'R' | 'L'}${'' | '2' | '3'}` | `${'hand' | 'foot'}${'R' | 'L'}`
type Paint = 'quill' | 'ring' | 'fur' | 'pale' | 'skin' | 'black' | 'iris' | 'tips' | 'tongue'
const FACE: readonly Lump<Bone>[] = [
  { at: HEAD, r: [0.4, 0.38, 0.42], bone: 'head' },
  { at: [0.8, 0.66, 0], to: [1.13, 0.6, 0], r: 0.23, thin: 0.105, bone: 'head', soft: 0.18 },
  { at: [0.84, 0.6, 0.17], r: [0.17, 0.15, 0.14], bone: 'head', soft: 0.12 },
  { at: [0.84, 0.6, -0.17], r: [0.17, 0.15, 0.14], bone: 'head', soft: 0.12 },
]
const face = skinOf(FACE, 0.16), onFace = (z: number, y: number, x = 2, off = 0): V3 => face([x, y, z * 2.4], [-1, 0, -z * 1.4], off)
const paw = (bone: Bone, long: number, wide: number): Skin<Bone, Paint> => ({ stuff: 'pelt', paint: 'skin', bone, pair: true, table: 'paw', soft: 0.04, cell: 0.42, near: 1,
  lumps: [{ at: [long * 0.35, 0, 0], r: [long * 0.52, 0.05, wide] }, ...[-1, -0.33, 0.33, 1].map((u) => ({ at: [long * 0.7, 0, u * wide * 0.7] as V3, to: [long * (1.25 - 0.12 * u * u), -0.01, u * wide * 1.2] as V3, r: 0.036, thin: 0.026 }))] })
const HEDGEHOG_FIGURE = figure({
  id: 'alp.hedgehog', cell: 0.075, reach: 1.9,
  bones: { body: MIDDLE, head: HEAD, brow: [0.55, 1.0, 0], nose: NOSE, mouth: [1.04, 0.5, 0], earR: [0.52, 0.98, 0.35], earL: [0.52, 0.98, -0.35], eyeR: EYE, eyeL: [EYE[0], EYE[1], -EYE[2]],
    armR: [0, 0, 0], armR2: [0, 0, 0], armR3: [0, 0, 0], armL: [0, 0, 0], armL2: [0, 0, 0], armL3: [0, 0, 0], legR: [0, 0, 0], legR2: [0, 0, 0], legR3: [0, 0, 0], legL: [0, 0, 0], legL2: [0, 0, 0], legL3: [0, 0, 0], handR: [0, 0, 0], handL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0] },
  paints: { quill: 0xd9c6a2, ring: 0x3a2a1f, fur: 0x9a7b58, pale: 0xe6d6b8, skin: 0xb98a76, black: 0x17100d, iris: 0x4a2a16, tips: 0xc7a982, tongue: 0xc96a6a },
  skins: [
    // His back: skin that nobody sees, and what stands in it.
    { stuff: 'quill', paint: ['ring', 'ring', 'ring'], bone: 'body', soft: 0.2, lumps: [{ at: MIDDLE, r: [0.86, 0.76, 0.8] }, { at: [0.35, 1.02, 0], r: [0.4, 0.38, 0.5], bone: 'brow' }] },
    {
      stuff: 'quill', paint: ['quill', 'quill', 'ring'], bone: 'body', soft: 0.2, cell: 1.2, carve: (p) => Math.max(0.42 - p[1] + 0.35 * clamp((p[0] - 0.1) * 1.6), p[0] - 0.9),
      lumps: [{ at: MIDDLE, r: [0.85, 0.75, 0.79] }, { at: [0.35, 1.02, 0], r: [0.39, 0.37, 0.49], bone: 'brow' }],
      hair: { many: 2300, long: (p) => 0.4 - 0.2 * clamp((p[0] - 0.25) * 2.6), wide: 0.03, stands: 0.62, wild: 0.62, bends: 0, form: 'quill', way: (p) => [-1, 0.25 * (p[1] - 0.9) + 1.4 * clamp((p[0] - 0.3) * 2), p[2] * (0.4 + clamp((p[0] - 0.3) * 2))] },
    },
    // His belly, his skirt and his face.
    { stuff: 'pelt', paint: ['fur', 'pale', 'tips'], bone: 'body', soft: 0.2, patch: (p) => Math.hypot(p[0] * 0.9 - 0.25, p[2] * 1.2) - 0.42, lumps: [{ at: [0, 0.6, 0], r: [0.84, 0.5, 0.78] }], carve: (p) => p[1] - 0.72,
      hair: { many: 1300, long: 0.17, wide: 0.028, stands: 0.4, wild: 0.4, way: (p) => [-0.5, -0.8, p[2] * 0.4] } },
    { stuff: 'pelt', paint: ['fur', 'pale', 'tips'], bone: 'head', soft: 0.16, lumps: FACE, patch: (p) => Math.min(p[1] - 0.57 - 0.1 * clamp((0.9 - p[0]) * 3), 0.07 - Math.hypot(p[0] - 0.62, p[1] - 0.86, Math.abs(p[2]) - 0.36) + 0.1),
      hair: { many: 2900, wide: 0.018, stands: 0.3, wild: 0.35, dense: (p) => (p[0] > 0.75 ? 2.2 : 1), way: (p) => [p[0] - 1.35, (p[1] - 0.6) * 0.8, p[2]],
        long: (p) => { const eye = Math.hypot(p[0] - EYE[0], p[1] - EYE[1], Math.abs(p[2]) - EYE[2]), nose = Math.hypot(p[0] - NOSE[0], p[1] - NOSE[1], p[2]); return eye < 0.135 || nose < 0.11 ? 0 : 0.03 + 0.12 * clamp((nose - 0.25) * 2.4) * clamp((eye - 0.13) * 5) } } },
    { stuff: 'wetskin', paint: 'black', bone: 'nose', table: 'nose', soft: 0.04, cell: 0.42, near: 1, lumps: [{ at: NOSE, r: [0.075, 0.075, 0.095] }, { at: add(NOSE, [0.045, -0.01, 0.045]), r: 0.02, cut: true, soft: 0.02 }, { at: add(NOSE, [0.045, -0.01, -0.045]), r: 0.02, cut: true, soft: 0.02 }] },
    { stuff: 'dark', paint: 'black', bone: 'mouth', near: 1, line: { path: (t) => { const u = t * 2 - 1; return onFace(0.115 * u, 0.515 - 0.045 * u * u, 2, 0.001) }, r: 0.009, steps: 18, sides: 5 } },
    { stuff: 'pelt', paint: ['fur', 'skin'], bone: 'earR', pair: true, table: 'ear', patch: (p) => Math.hypot(p[1] - 1.05, Math.abs(p[2]) - 0.4) - 0.09, sheet: { at: [0.53, 1.05, 0.4], out: [0.8, 0.1, 0.55], up: [-0.1, 1, 0.4], outline: round(0.12, 0.13), thick: 0.035, bulge: -0.04 } },
    { stuff: 'pearl', paint: ['fur', 'iris'], bone: 'eyeR', pair: true, table: 'eye', bead: { at: EYE, r: [0.13, 0.14, 0.085], out: [0.8, 0.12, 0.58] } },
    { stuff: 'pelt', paint: 'fur', pair: true, limb: { bones: ['armR', 'armR2', 'armR3'], long: 0.4, r: (t) => 0.12 - 0.05 * t }, hair: { many: 160, long: 0.09, wide: 0.022, stands: 0.35, way: () => [0, 1, 0] } },
    { stuff: 'pelt', paint: 'fur', pair: true, limb: { bones: ['legR', 'legR2', 'legR3'], long: 0.36, r: (t) => 0.14 - 0.06 * t }, hair: { many: 140, long: 0.09, wide: 0.022, stands: 0.35, way: () => [0, 1, 0] } },
    paw('handR', 0.13, 0.065), paw('footR', 0.2, 0.075),
    ...[1, -1].flatMap((k) => [0, 1, 2].map((i): Skin<Bone, Paint> => ({ stuff: 'wire', paint: 'black', bone: 'head', near: 1, line: { path: (t) => add(onFace(0.08 * k, 0.6 - 0.022 * i, 2, -0.01), [0.1 * t - 0.24 * t * t, (0.06 - 0.06 * i) * t - 0.08 * t * t, k * 0.42 * t]), r: (t) => 0.0055 * (1 - 0.8 * t), steps: 7, sides: 4 } }))),
  ],
})

const ME = {}
/** Up there he takes half a step so often a second, now with the one foot and now with the other, for so much of the time between two; so high, so far aside and ahead. And so much of the lean of what is under him he takes back, for he would like to stand upright. */
const STEPS = { often: 0.62, takes: 0.2, high: 0.2, aside: 0.3, ahead: 0.16 } as const, LEANS = 0.5
const own_ = (me?: object): number => ((me as { nth?: number } | undefined)?.nth ?? 0) * 0.37
export function hedgehog(s: Sink, p: LiftPose): void {
  const { now } = p, own = Soft.of(p.me ?? ME, now), rides = p.does === 'rides', air = p.does === 'flies', walks = p.does === 'runs' || p.does === 'walks'
  // Rolled up: in the air, where he has fallen, and before every bend.
  const ball = own.to('ball', air ? 1 : p.does === 'sits' ? 1 - smooth((p.t - 0.35) / 0.35) : clamp((p.danger - 0.55) * 3), 14), sorry = own.to('sorry', rides ? 1 : p.does === 'cross' ? 1 : 0.35, 3)
  // Half a step to one side, and half a one back: what he stands on is never still.
  const beat = rides && !ball ? now * STEPS.often + own_(p.me) : 0, nth = Math.floor(beat), step_ = rides && !ball ? Math.sin(Math.PI * clamp((beat - nth) / STEPS.takes)) : 0, foot = nth % 2 ? 1 : -1
  const c = now * 13, bob = walks ? Math.abs(Math.sin(c)) * 0.07 : 0, b = breath(now, 3)
  const body = at(WORLD, [0, bob, 0], walks ? 0.06 * Math.sin(c) : 0, walks ? 0.07 * Math.cos(c) : -(rides ? LEANS : 0.1) * p.lean + 0.05 * foot * step_, 0), mid = at(body, MIDDLE, 0, 0, 0.03 * Math.sin(now * 0.8) + (rides ? -0.04 : 0))
  const him = p.him && !p.asleep ? regard({ now, seed: 3, him: p.him, me: p.me ?? ME }, at(body, HEAD), 0.5) : regard({ now, seed: 3, him: null, me: p.me ?? ME }, at(body, HEAD), 0.4)
  // So sorry: he looks up from below, to one side, and draws his head in.
  const shy = Math.sin(now * 0.7) > -0.2 ? 0.16 : -0.14, head = at(body, [HEAD[0] - 0.3 * ball - 0.05 * sorry, HEAD[1] - 0.16 * ball - 0.035 * sorry, 0], him.turn * 0.8 + shy * sorry * (1 - ball), 0.1 * shy * sorry, him.nod * 0.3 - 0.12 * sorry - 1.1 * ball + (walks ? 0.05 * Math.sin(c * 2) : 0))
  const sniff = Math.max(0, Math.sin(now * 1.7)) * Math.sin(now * 27), off = (q: V3, from: V3 = HEAD): V3 => [q[0] - from[0], q[1] - from[1], q[2] - from[2]]
  const brow = at(mid, off([0.55, 1.0, 0], MIDDLE), 0, 0, -0.5 * ball + 0.1 * sorry), nose = at(head, off(NOSE), 0.13 * sniff, 0, 0.1 * Math.sin(now * 2.1) + 0.06 * sniff)
  const eye = (k: number): Frame => sized(at(head, off([EYE[0], EYE[1], EYE[2] * k])), 1 + 0.06 * sorry), ear = (k: number): Frame => at(head, off([0.52, 0.98, 0.35 * k]), 0, 0, -0.35 * sorry + 0.12 * Math.sin(now * 3 + k) * Math.max(0, Math.sin(now * 0.6)))
  // He holds his own hands.
  const hold = (k: number): V3 => (walks ? add(atIn(body, [0.52, 0.12, 0.3 * k]), [0.24 * Math.cos(c + (k > 0 ? 0 : Math.PI)), 0.12 * Math.max(0, Math.sin(c + (k > 0 ? 0 : Math.PI))), 0]) : atIn(body, [0.86 - 0.35 * ball, 0.3 + 0.02 * Math.sin(now * 5) * sorry, 0.075 * k]))
  const stand = (k: number): V3 => { const at_ = stands(k); return rides && p.dome ? against(p.dome, at_, 0.12 + 0.12 * ball).at : at_ }
  const stands = (k: number): V3 => (rides && k === foot && step_ > 0 ? [0.42 - 0.2 * ball + STEPS.ahead * step_ * (nth % 4 < 2 ? 1 : -1), 0.09 + STEPS.high * step_, (0.33 + STEPS.aside * step_) * k] : walks ? add([-0.25, 0.08, 0.38 * k], [0.26 * Math.cos(c + (k > 0 ? Math.PI : 0)), 0.12 * Math.max(0, Math.sin(c + (k > 0 ? Math.PI : 0))), 0]) : [0.42 - 0.2 * ball, 0.09 + 0.12 * ball, 0.33 * k])
  const limb = (from: V3, to: V3, way: V3): [Frame, Frame, Frame] => bow(from, elbowOf(from, to, way, 0.07), to), arms = [1, -1].map((k) => limb(atIn(body, [0.5, 0.46, 0.34 * k]), hold(k), [-0.3, -0.5, 0.9 * k])), legs = [1, -1].map((k) => limb(atIn(body, [0.05, 0.3, 0.36 * k]), stand(k), [0.3, 0.1, k]))
  const [[armR, armR2, armR3], [armL, armL2, armL3]] = arms as [[Frame, Frame, Frame], [Frame, Frame, Frame]], [[legR, legR2, legR3], [legL, legL2, legL3]] = legs as [[Frame, Frame, Frame], [Frame, Frame, Frame]]
  const toe: V3 = walks ? [1, 0, 0] : unit([0.55, 0.85, 0]), finger = (k: number): V3 => (walks ? [1, -0.1, 0] : [0.5, 0.35, -0.75 * k])
  show(s, HEDGEHOG_FIGURE, {
    body: sized(mid, [1 + 0.008 * b, 1 + 0.012 * b, 1 + 0.012 * b]), brow, ...(ball < 0.86 && { head, nose, mouth: sized(at(head, off([1.04, 0.5, 0])), [1, 1, 1 - 0.25 * sorry]), eyeR: eye(1), eyeL: eye(-1), earR: ear(1), earL: ear(-1),
      armR, armR2, armR3, armL, armL2, armL3, handR: framed(hold(1), finger(1)), handL: framed(hold(-1), finger(-1)) }),
    legR, legR2, legR3, legL, legL2, legL3, footR: framed(stand(1), toe), footL: framed(stand(-1), toe),
  }, { shut: Math.max(p.asleep ?? 0, blink(now, 6), 0.16 * sorry), wide: p.danger, gaze: [him.gaze[0], him.gaze[1] + 0.35 * sorry] })
}
export const HEDGEHOG: Lift = { id: 'hedgehog', at: [-60, 118, 0], to: [146, 0, 132], tall: 1.72, weight: 1, draw: hedgehog, bubble: 2.6 }
