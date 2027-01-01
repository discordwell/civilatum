import { local } from '../../roll/head'
import { clamp, ease, wrap } from '../../roll/math'
import { between, pair, toward, type Pose } from '../../roll/pose'
import type { Frame, State, V3, Wheel } from '../types'
import { FACES, turnsInto } from './faces'

const TAU = 2 * Math.PI
/** Paws that have to be somewhere: how much, and where, seen from the place he stands on. */
export interface Planted { u: number; paws: [V3, V3] }

/** Rolling along, and nothing happens: between two looks at you (`rest`, ride/regard.ts) he finds some small thing to do, for himself, and the next look is about that. `turns`: how far the
 * cheese has rolled round. */
export function hums(p: Pose, t: number, eye: number, turns: number, rest: { nth: number; at: number; of: number }, much: number) {
  const u = much * between(rest.at, 0.2, rest.of + 0.2, 0.35), beat = Math.sin(turns * 2), which = rest.nth % 4
  if (u <= 0) return
  // The tune the cheese plays (noise/): he whistles it.
  if (which === 0) toward(p, u, { ...FACES.whistles, nod: p.nod + 0.07 * beat, cock: p.cock + 0.09 * Math.sin(turns), ears: 0.2 + 0.2 * beat, up: p.up + 0.03 * beat })
  // Clouds.
  else if (which === 1) toward(p, u, { ...FACES.glad, mouth: 0.14, nod: 0.24, gaze: [3, 5, 0], ears: 0.35 })
  // Down at what he stands on: it runs.
  else if (which === 2) toward(p, u, { ...FACES.calm, smile: 0.3, arch: 0.3, nod: 0.02 + 0.03 * beat, gaze: [1.3, -0.5, 0], ears: 0.15 })
  // Something smells.
  else toward(p, u, { ...FACES.calm, arch: 0.5, pucker: 0.3 + 0.25 * Math.sin(t * 19), nod: 0.14 + 0.03 * Math.sin(t * 19), ears: 0.5, gaze: [4, 1.6, 0] })
}

/** Back on it after a fall, `t` ticks ago, with nothing to do yet: he shakes it off, sets the helmet straight, sees that you have seen it; and yawns, forty ticks, as if nothing had been. */
export function recovers(p: Pose, t: number, eye: number, stands: number) {
  if (t > 190) return
  const near = Math.sign(-eye) || 1, shakes = between(t, 2, 26, 5)
  toward(p, shakes, { ...FACES.ouch, grit: 0, dizzy: 0.5 * (1 - t / 26), turn: eye * 0.4 + 0.5 * Math.sin(t * 0.95), cock: 0.28 * Math.sin(t * 0.95 + 0.8), nod: -0.05, ears: -0.2, shell: 0.05 })
  const looks = between(t, 28, 92, 8), paws = pair(0.1, -0.24, 0.6)
  paws[near > 0 ? 0 : 1] = [0.14, 1.0, -near * 0.8]
  toward(p, looks, { ...FACES.sheepish, wry: 0.6 * near, yaw: eye * 0.24, turn: eye * 0.46, nod: 0.04, cock: -0.16 * near, ears: -0.25, you: 1 })
  toward(p, stands * between(t, 34, 70, 7), { hands: paws, slip: 0.12 * Math.sin(t * 0.5), shell: 0.05 })
  yawns(p, (t - 100) / 40, eye, stands)
}

/** Out of the water, `u` 0 to 1 of it: eyes shut, and his ears fly. The drops that come off them are fx/alp/water.ts `shaken`. */
export function shakesEars(p: Pose, u: number, eye: number) {
  const t = u * 26, much = Math.sin(Math.PI * u) ** 0.5
  toward(p, much, { ...FACES.strain, grit: 0.3, shut: 1, mouth: 0.1, turn: eye * 0.4 + 0.42 * Math.sin(t * 1.25), cock: 0.34 * Math.sin(t * 1.25 + 0.8), nod: -0.06, ears: 0.75 * Math.sin(t * 1.25 + 1.9), droop: 0.3, shell: 0.05, you: 0 })
}

/** `y`, 0 to 1, through a yawn: none of it stands still. The corners of his mouth go down and his brows up, or it is a laugh (it had been taken for one, 2026-12-31). */
function yawns(p: Pose, y: number, eye: number, much = 1) {
  if (y <= 0 || y >= 1) return
  const near = Math.sign(-eye) || 1, u = Math.sin(Math.PI * y) ** 0.7
  toward(p, u * much, { mouth: 0.95, shut: 1, low: 0, arch: 1, brow: 0.9, smile: -1.3, pucker: 0.6, yaw: eye * 0.3, turn: eye * 0.4, nod: 0.42 * Math.sin(Math.PI * y), cock: 0.3 * Math.sin(TAU * y) * near, roll: 0.14 * u,
    ears: -0.8, droop: 0.4 * u, up: p.up + 0.06, hands: pair(-0.1, 0.1 + 0.5 * u, 1.0), splay: 1, curl: 0.4 })
}

// ---- nobody steers

/** What the rest of him does then: paws that have to be somewhere, how his helmet sits, and where on the cheese a star of light stands, seen from the place he stands on, and for how many ticks. */
export interface Idles { planted?: Planted | null; /** His feet are where he has put them, and not where the wheel has. */ steps?: boolean; cap?: (lid: Frame) => Frame; star?: { at: V3; since: number } }
/** Who asks: from which side one looks at him, which paw is on that side (0 or 1), and how large he stands there. */
interface Me { eye: number; near: number; n: 0 | 1; f: 0 | 1 }
/** Something he tries, and it goes a little wrong. `t`: seconds since he has begun, `long`: how many it takes. `free`: only with nothing on his head; `level`: only with both feet beside each other, and not on the two edges of the gap. */
interface Idea { long: number; free?: boolean; level?: boolean; plays(p: Pose, t: number, me: Me): Idles | void }

const both = (me: Me, near: V3, far: V3): Pose['hands'] => (me.n ? [far, near] : [near, far])
/** Well? Was there anything? */
const innocent = (p: Pose, u: number, { eye, near }: Me): void => toward(p, u, { ...FACES.proud, shut: 0.2, wry: 0.6 * near, yaw: eye * 0.3, turn: eye * 0.5, nod: 0.04, cock: -0.14 * near, hands: pair(0.02, -0.28, 0.5), feet: p.feet, you: 1 })

/** The great master: on one leg, eyes shut, all calm. All calm. He tips, rows, and stands there as if that had been part of it. */
const crane: Idea = { long: 3.1, level: true, plays(p, t, me) {
  const { eye, near, n, f } = me, up = between(t, 0.05, 2.5, 0.34), tips = ease((t - 1.35) / 0.75), falls = between(t, 1.95, 2.55, 0.12), mills = t * 24
  const foot: V3 = [0.16, 0.66 + 0.1 * tips + 0.04 * Math.sin(t * 3), near * (0.42 + 0.3 * tips)], stands: V3 = [p.feet[f][0], p.feet[f][1], p.feet[f][2] * (1 - 0.6 * up)]
  const wing = 0.06 * Math.sin(t * 3)
  toward(p, up, { ...FACES.calm, shut: 1, low: 0.1, smile: 0.4, arch: 0.5, yaw: eye * 0.84, hips: eye * 0.76, turn: eye * 0.1, nod: 0.16, cock: 0.05 * near, ears: 0.1, up: 0.98, roll: 0.05,
    side: near * (0.08 - 0.52 * tips), hands: both(me, [0.1, 0.42 + wing, near * 1.24], [0.1, 0.42 - wing, -near * 1.24]), arms: 1.1, splay: -0.35, curl: 0.9, lift: 0.4, wag: 0.05, you: 0 })
  toward(p, falls, { ...FACES.alarm, wide: 1, mouth: 0.5, you: 1, ears: 1, splay: 1, up: 0.86, hands: both(me, [0.3 * Math.cos(mills), 0.5 + 0.6 * Math.sin(mills), near], [0.3 * Math.cos(mills + 2), 0.5 + 0.6 * Math.sin(mills + 2), -near]), wag: 1, lift: 0.9 })
  if (up) p.feet = both(me, [0, 1, 2].map((i) => p.feet[n][i]! + (foot[i]! - p.feet[n][i]!) * up) as unknown as V3, stands)
  if (up) p.toes = n ? [p.toes[0], -0.5 * up] : [-0.5 * up, p.toes[1]]
  innocent(p, ease((t - 2.55) / 0.16) * ease((3.1 - t) / 0.16), me)
  return { steps: true }
} }

/** Is anybody looking? No. He breaks a little off; and chews; and somebody is looking. */
const snack: Idea = { long: 3.4, plays(p, t, me) {
  const { eye, near } = me, looks = between(t, 0, 0.62, 0.14), down = between(t, 0.55, 1.12, 0.14), tears = Math.max(0, 1 - Math.abs(t - 0.98) / 0.09), eats = between(t, 1.1, 2.12, 0.12), caught = between(t, 2.08, 2.68, 0.06), hides = ease((t - 2.6) / 0.16) * ease((3.4 - t) / 0.2)
  toward(p, looks, { ...FACES.unsure, smile: -0.2, yaw: eye * 0.4, turn: eye * (t < 0.32 ? 0.95 : 0.1), nod: 0.06, ears: 0.8, gaze: [t < 0.32 ? -1 : 4, 1, near * 2], hands: pair(0.4, 0.02, 0.16), you: 0 })
  // Not a hard face, he is up to something: with his brows down he looked as if he meant it badly.
  toward(p, down, { ...FACES.sheepish, brow: 0.15, smile: 0.45, low: 0.45, wry: 0.5 * near, grit: 0.5 * tears, yaw: eye * 0.3, hips: eye * 0.2, roll: -0.3 + 0.3 * tears, coil: 0.25, up: 0.5 + 0.1 * tears, fore: -0.06, turn: eye * 0.24, nod: -0.08, gaze: [0.5, 0, 0.3 * near], you: 0, ears: -0.3, lift: 0.6, wag: 1 })
  const chews = Math.sin(t * 34)
  toward(p, eats, { ...FACES.glad, shut: 0.75, low: 0.7, mouth: 0.26 + 0.2 * chews, cheeks: 0.9 + 0.3 * chews, yaw: eye * 0.36, turn: eye * 0.44, nod: -0.02 + 0.03 * chews, ears: 0.2 + 0.1 * chews, hands: pair(0.56, 0.24 + 0.02 * chews, 0.13), wag: 1, lift: 0.4, you: 0 })
  // Not a muscle moves.
  toward(p, caught, { ...FACES.alarm, wide: 1, mouth: 0, pucker: 0, smile: -0.7, cheeks: 1.9, yaw: eye * 0.36, turn: eye * 0.5, nod: 0.02, ears: 1, hands: pair(0.56, 0.16, 0.13), wag: 0, you: 1 })
  // Behind his back; a gulp; and there is such a lot to see up there.
  toward(p, hides, { ...FACES.whistles, cheeks: 1.4 * (1 - ease((t - 2.95) / 0.1)), yaw: eye * 0.42, turn: eye * 0.42, nod: 0.26, cock: 0.12 * near, ears: 0.1, hands: pair(-0.52, -0.16, 0.14), gaze: [3, 5, 3 * near], you: 0, wag: 0.8 })
  p.crumb = 1.05 * ease((t - 0.98) / 0.05) * (1 - 0.35 * eats * ease((t - 1.2) / 0.9)) * ease((3.3 - t) / 0.1)
  if (!down) return
  const at: V3 = [0.16, 0.05 + 0.3 * tears, near * 0.5]
  return { planted: { u: down, paws: both(me, at, [0.3, 0.03 + 0.24 * tears, near * 0.3]) } }
} }

/** There is something behind him. It has a tip, and that wags. He has nearly got it; and once more round; and then everything goes round. */
const tail: Idea = { long: 3.3, level: true, plays(p, t, me) {
  const { eye, near } = me, d = -near, sees = between(t, 0, 0.72, 0.14), goes = between(t, 0.6, 1.95, 0.12), round = d * TAU * ease((t - 0.62) / 1.25), giddy = between(t, 1.82, 2.85, 0.16), sways = Math.sin(t * 7)
  toward(p, sees, { ...FACES.alarm, wide: 0.4, mouth: 0, yaw: d * 0.7, turn: d * 1.3, nod: -0.16, ears: 0.9, gaze: [-3, 0.6, 2 * near], you: 0, curl: 0.55, lift: -0.1 + 0.25 * Math.sin(t * 15), wag: 1, hands: pair(0.2, 0.1, 0.7) })
  if (goes) {
    const steps = Math.sin(t * 38)
    toward(p, goes, { ...FACES.works, brow: -0.6, smile: 0.5, turn: d * 0.7, nod: -0.16, roll: -0.42, up: 0.6 + 0.05 * Math.abs(steps), side: near * 0.2, ears: -0.7, hands: pair(0.86, 0.12 + 0.1 * steps, 0.3), splay: 1, curl: 0.35, lift: 0.1, wag: 0.8, you: 0,
      feet: [[0.05, 0.08 + 0.2 * Math.max(0, steps), -0.2], [0.05, 0.08 + 0.2 * Math.max(0, -steps), 0.2]] })
    p.yaw = p.hips = d * 0.7 + round
  }
  toward(p, giddy, { ...FACES.unsure, dizzy: 0.85, mouth: 0.3, yaw: eye * 0.3, hips: 0, turn: eye * 0.44 + 0.16 * Math.cos(t * 7), cock: 0.26 * sways, side: 0.24 * sways, nod: 0.05, ears: -0.3 + 0.2 * sways, up: 0.5, hands: pair(0.1, 0.12 + 0.12 * sways, 0.95), curl: 0.6, lift: -0.3 })
  innocent(p, ease((t - 2.85) / 0.14) * ease((3.3 - t) / 0.16), me)
  return { steps: goes > 0 }
} }

/** Up with it, once round, and it comes down on his head. It does. */
const toss: Idea = { long: 3.3, free: true, plays(p, t, me) {
  const { eye, near } = me, UP = 0.5, DOWN = 1.5, dips = between(t, 0.12, UP + 0.02, 0.12), flies = clamp((t - UP) / (DOWN - UP)), up = flies > 0 && flies < 1, since = t - DOWN, finds = between(t, DOWN + 0.62, 3, 0.14)
  toward(p, between(t, 0, UP + 0.05, 0.14), { ...FACES.proud, shut: 0.1, yaw: eye * 0.4, turn: eye * 0.42, nod: 0.1, cock: 0.1 * near, hands: pair(0.3, 1.0 - 0.1 * dips, 0.8), arms: 1.1, up: 0.56 - 0.12 * dips, coil: 0.4 * dips, ears: -0.2, you: 1 })
  // Nothing on his head, and he follows it with all he has.
  if (up) toward(p, ease(flies * 9), { ...turnsInto(FACES.glad, FACES.aims, ease(flies * 1.6)), yaw: eye * 0.4, turn: eye * 0.3, nod: 0.5, roll: 0.14, ears: 0.8, up: 0.68 - 0.08 * flies, hands: pair(0.16, 0.6 + 0.3 * Math.sin(Math.PI * flies), 1.06), splay: 1, gaze: [1.2, 9, 0], you: 0, wag: 1, cock: 0 })
  if (since >= 0) {
    // Dark. Then a paw comes, and pushes it up; and there you are.
    const knock = Math.exp(-since * 9) * Math.cos(since * 24), dark = 1 - ease((t - DOWN - 0.8) / 0.2), much = ease((3.3 - t) / 0.2)
    toward(p, much, { ...turnsInto(FACES.sheepish, FACES.unsure, dark), yaw: eye * 0.36, turn: eye * 0.44, nod: 0.03 - 0.14 * knock, cock: 0.16 * near * dark, slip: -0.6 * dark, shell: -0.03 * dark, up: 0.54 - 0.16 * knock, coil: 0.4 * Math.max(0, knock), ears: -0.6 * dark + 0.3, hands: pair(0.12, -0.05, 0.86), splay: 0.7 * dark, you: 1 })
    toward(p, finds, { hands: both(me, [0.12, -0.2, near * 0.66], [0.6, 0.7 + 0.18 * (1 - dark), -near * 0.62]), arms: 1.1 })
  }
  if (!up) return
  const high = 4 * flies * (1 - flies) * 1.5, turn = TAU * ease(flies)
  return { cap: (lid) => local(lid, [0.1 * Math.sin(Math.PI * flies), high, 0], 0, 0, turn) }
} }

/** A spot. He breathes on it, rubs it, and there is somebody in it: handsome, that one. So near one should not go. */
const polish: Idea = { long: 3.4, plays(p, t, me) {
  const { eye, near } = me, bends = between(t, 0.08, 2.55, 0.22), breath = between(t, 0.3, 0.72, 0.1), rubs = between(t, 0.72, 1.7, 0.12), looks = between(t, 1.66, 2.3, 0.12), slips = between(t, 2.26, 2.62, 0.05), a = t * 21
  toward(p, bends, { ...FACES.calm, yaw: eye * 0.42, hips: eye * 0.24, roll: -0.34, coil: 0.12, fore: -0.08, up: 0.58, turn: eye * 0.16, nod: -0.22, ears: 0.2, gaze: [0.35, 0, near * 0.6], lift: 0.5, wag: 0.5, you: 0 })
  toward(p, breath, { mouth: 0.4, pucker: 0.9, cheeks: 0.7 * between(t, 0.26, 0.46, 0.08), arch: 0.5, nod: -0.32 })
  toward(p, rubs, { ...FACES.works, brow: -0.25, smile: -0.2, wry: 0.7 * near, side: 0.05 * Math.sin(a), nod: -0.24 + 0.03 * Math.sin(a) })
  // This side; the other side; that smile.
  toward(p, looks, { ...FACES.glad, mouth: 0.3, arch: 0.7, nod: -0.36, cock: 0.3 * near * Math.sin((t - 1.66) * 9), up: 0.5, ears: 0.6 })
  toward(p, slips, { ...FACES.alarm, wide: 1, mouth: 0.4, roll: -0.62, up: 0.42, nod: 0.1, ears: 1, wag: 1, lift: 1 })
  innocent(p, ease((t - 2.62) / 0.16) * ease((3.4 - t) / 0.16), me)
  if (!bends) return
  const spot: V3 = [0.22, 0.05, near * 0.52], paw: V3 = [spot[0] + 0.1 * rubs * Math.cos(a) + 0.34 * slips, spot[1] + 0.1 * (1 - rubs) * (1 - slips) - 0.1 * slips, spot[2] + 0.09 * rubs * Math.sin(a) + 0.16 * near * slips]
  return { planted: { u: bends * (1 - 0.5 * breath), paws: both(me, paw, [0.44, 0.12, -near * 0.12]) }, star: looks > 0 ? { at: spot, since: (t - 1.66) * 60 } : undefined }
} }

/** His fist comes down on the rind beside his feet, three times and once more; between that he holds his ear to it. */
const knock: Idea = { long: 2.8, plays(p, t, me) {
  const { eye, near } = me, u = between(t, 0, 2.8, 0.34), beat = [0.6, 0.85, 1.1, 2.2].reduce((h, at) => Math.max(h, 1 - Math.abs(t - at) / 0.115), 0), hears = between(t, 1.25, 2.1, 0.16)
  toward(p, u, { ...FACES.calm, smile: -0.4, pucker: 0.3, arch: 0.3 * hears, yaw: eye * 0.44, hips: eye * 0.24, roll: -0.3, coil: 0.08, fore: -0.1, up: 0.62, turn: eye * (0.18 + 0.1 * hears), nod: -0.1 * (1 - hears) - 0.06 * beat, cock: 0.32 * near * hears,
    ears: 0.2 + 0.7 * hears, gaze: [0.1, 0, near * 0.7], you: hears, splay: -1 })
  return { planted: { u, paws: both(me, [0.02, 0.06 + 0.36 * (1 - ease(beat)), near * 0.6], [0.5, -0.04, -near * 0.12]) } }
} }
const whistle: Idea = { long: 2.6, plays(p, t, { eye, near }) {
  toward(p, between(t, 0, 2.6, 0.3), { ...FACES.whistles, yaw: eye * 0.2, turn: eye * (0.4 + 0.06 * Math.sin(t * 2.1)), nod: 0.12 + 0.07 * Math.sin(t * 8.4), cock: 0.1 * Math.sin(t * 4.2), up: p.up + 0.03 * Math.sin(t * 8.4), gaze: [3, 4, near * 2], ears: 0.3, hands: pair(-0.22, -0.3, 0.42) })
} }
const yawn: Idea = { long: 1.3, plays(p, t, { eye }) { yawns(p, t / 1.3, eye) } }

/** There is a marker in his cheese (isle/pocket/pen.ts), and he has seen what comes of it: he looks at the line behind him, all the way back; at what he stands on; and at you. */
const drew: Idea = { long: 2.75, plays(p, t, me) {
  const { eye, near } = me, back = between(t, 0, 1.12, 0.17), down = between(t, 1, 1.78, 0.13), you = between(t, 1.68, 2.75, 0.12), sees = ease((t - 0.5) / 0.14)
  toward(p, back, { ...turnsInto(FACES.calm, FACES.unsure, sees), arch: 0.4 + 0.5 * sees, yaw: eye * 0.72, hips: eye * 0.2, turn: eye * (1.02 + 0.08 * Math.sin(t * 5)), nod: 0.02 + 0.14 * sees, up: p.up + 0.05, ears: 0.3 + 0.6 * sees, gaze: [-7, -0.6 + 1.4 * sees, near * 2.4], you: 0, hands: both(me, [-0.1, -0.12, near * 0.8], [0.3, 0.1, -near * 0.62]) })
  toward(p, down, { ...FACES.calm, arch: 0.7, pucker: 0.35, yaw: eye * 0.42, hips: eye * 0.2, roll: -0.3, coil: 0.1, fore: -0.06, up: 0.56, turn: eye * 0.2, nod: -0.3, ears: 0.5, gaze: [0.5, -0.7, near * 0.7], you: 0, hands: both(me, [0.1, 0.02, near * 0.7], [0.4, 0, -near * 0.5]) })
  toward(p, you, { ...turnsInto(FACES.unsure, FACES.glad, ease((t - 2) / 0.2)), yaw: eye * 0.4, turn: eye * 0.5, nod: 0.06, cock: 0.16 * near, ears: 0.6, wag: 0.8, up: p.up + 0.04 * Math.abs(Math.sin(t * 7)), you: 1 })
} }
/** So many metres of line he has to have drawn for that. */
const DREW = 9

/** In this order, and each time he stops he begins with another one (`Poise.idea`): with one that goes wrong. */
export const IDEAS = { crane, snack, knock, tail, toss, whistle, polish, yawn } as const
export type Idling = keyof typeof IDEAS
const ORDER = Object.keys(IDEAS) as Idling[]
export const FIRSTS: readonly Idling[] = ['crane', 'snack', 'tail', 'toss', 'polish']
/** Seconds he only stands there before the first; and between two of them he looks at whoever looks at him, or about. And so much quicker all of it goes than it is written down: none is longer than three. */
const BEGINS = 0.8, RESTS = 1, PACE = 1.13
/** Seconds it really takes. */
export const lasts = (k: Idling): number => IDEAS[k].long / PACE

/** Nobody steers: `still` ticks he has stood there now, and `idea` says with what he begins. He looks about, has an idea, looks at you, has another one. */
export function bored(p: Pose, s: State, r: Wheel, still: number, idea: number, eye: number): Idles {
  const t = still / 60 - BEGINS, near = Math.sign(-eye) || 1, breath = Math.sin(still * 0.043), me: Me = { eye, near, n: near > 0 ? 1 : 0, f: near > 0 ? 0 : 1 }
  p.cock = -0.05 * Math.sin(still * 0.038 + 0.6)
  p.up += 0.016 * breath
  toward(p, 1, { hands: pair(0.26, -0.1 + 0.02 * breath, 0.62), gaze: [5, 0.8, 0] })
  // To one side, ears first.
  toward(p, between(t, -0.6, 0.1, 0.2), { turn: eye * 0.24, nod: 0.2, ears: 0.6, gaze: [3, 2.4, near * -2] })
  if (t < 0) return {}
  if (s.gifts?.in?.kind === 'pen' && s.gifts.in.n > DREW && t < drew.long / PACE) return drew.plays(p, t * PACE, me) ?? {}
  const bare = !s.hats.length && !s.rider && !s.gear?.head, wide = !r.whole && Math.abs(wrap(r.turn - Math.PI)) < 0.95
  const his = ORDER.filter((k) => { const { free, level } = IDEAS[k] as Idea; return (!free || bare) && (!level || !wide) })
  let i = ORDER.indexOf(FIRSTS[idea % FIRSTS.length]!)
  while (!his.includes(ORDER[i % ORDER.length]!)) i++
  i = his.indexOf(ORDER[i % ORDER.length]!)
  let left = t % his.reduce((sum, k) => sum + lasts(k) + RESTS, 0)
  for (;; i++) {
    const k = his[i % his.length]!
    if (left < lasts(k)) return IDEAS[k].plays(p, left * PACE, me) ?? {}
    left -= lasts(k)
    if (left < RESTS) break
    left -= RESTS
  }
  const u = between(left, 0, RESTS, 0.2)
  if (i % 2) toward(p, u, { turn: eye * 0.42, nod: 0.2, ears: 0.8, gaze: [1, 2, near * 5], brow: 0.2, arch: 0.5, cock: -0.2 * near })
  else toward(p, u, { ...FACES.calm, smile: 0.35, arch: 0.5 * between(left, 0.3, 0.8, 0.12), yaw: eye * 0.4, turn: eye * 0.52, nod: 0.1, cock: 0.2 * near, ears: 0.1 + 0.6 * between(left, 0.3, 0.8, 0.1), you: 1 })
  return {}
}
