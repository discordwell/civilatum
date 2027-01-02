// State.act.kind, with tick on the engine clock. Clear act to let go. For a free-standing mouse set State.foot.
export const acts = {
  'Flight & landings': [
    'fly',     // Wind in his ears, arms out, still trying to run.
    'sail',    // Spread wide and very pleased to have left the car.
    'dive',    // Both paws together, nose down.
    'belly',   // Skidding on his stomach, chin just clear.
    'bucket',  // Sitting in the bucket, legs over the rim.
    'ears',    // Just two listening ears at the mouth of the cannon.
    'flat',    // One second of paper, then he peels himself up.
    'sticker', // He and the cheese together, on the ground, for act.what ticks. land/stage.ts presses them.
    'hang',    // Both paws fixed overhead, feet looking for purchase. In a car over nothing he looks down, then at you, and then lets go.
    'wires',   // Splayed against the wire, vibrating.
    'climb',   // Alternate paws, opposite feet.
  ],
  'Looks & signs': [
    'look',    // Looks straight at the player. With act.what 'hi' he waves as well, and neither paw is before his face; with 'glad' he is glad that somebody is there.
    'lookUp',  // Follows the car that never came down. With act.at he turns to that, and his face stays to be seen: a bell. games/alp/struck.ts
    'hat',     // Up at what he has on his head, out of the corners of his eyes: it stays where it is. Then at you.
    'under',   // At what he stands on: down before his feet, and a little to both sides. isle/finale
    'point',   // Points at act.at in world space.
    'gape',    // Round to act.at he turns, by the side one sees his face from, and leans away from it: that was close.
    'sign',    // Raises a board with act.what on it in marker pen. Without it both paws go up under a sign the game draws itself.
    'breath',  // Full cheeks. Redder every second.
    'shrug',   // Palms up.
    'bow',     // A deep bow and a slow return.
    'cheer',   // Both paws off the wheel.
    'cry',     // One tear.
    'yawn',    // Stretches and covers his mouth.
    'tada',    // Both paws up, over his shoulder to you.
    'where',   // Left, right, you.
    'peers',   // Before his toes the world ends: he throws himself back, looks down, his arms go round and his tail is a stick, and then he looks at you. ride/onward.ts
    'stumped', // It does not go on here: up and down at act.at, and over his shoulder to you, and again. ride/onward.ts
    'flee',    // It is right behind him: over his shoulder, and to whoever looks, again and again.
    'sit',     // Beside Grandma, and at the long table: there he looks at act.at, and with what 'chews' has his mouth full. Takes eighteen ticks to get up.
  ],
  'At the wheel': [
    'nothing', // Goes on steering, looks down, looks at you.
    'feet',    // Runs through the floor.
    'duck',    // Gets out of Greg’s way.
    'reins',   // Snaps the reins.
    'out',     // Hauls himself up to see the other drivers.
    'tip',     // Squeezed in the giant cone.
    'wheelie', // Hangs off the steering wheel.
    'hole',    // Looks down, looks at you, and goes down on his knees as if there were one. 92 ticks.
  ],
  'With things': [
    'carry',   // Heavy luggage. HeroFrames.carry is the underside.
    'shove',   // Packs with both feet.
    'pull',    // Hauls the cheese out of the boot.
    'paw',     // One gentle paw on the rind.
    'bite',    // Open wide. HeroFrames.mouth is the centre of the black.
    'push',    // Braces against the paper ball.
    'ball',    // Stuck to the surface of a rolling ball.
    'buttons', // Back to us on the arcade controls.
  ],
} as const

import { add, atIn, mix3, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { between, pair, standing, toward, type Pose } from '../../roll/pose'
import type { Act, Car, Frame, Shot, State, V3 } from '../types'
import { cues } from './cue'
import { FACES, turnsInto } from './faces'
import { bearing, relative, scale, size } from './frame'

export const kinds: string[] = Object.values(acts).flat()
const steps = (a: number, b: number, z: number): [V3, V3] => [[a, b, -z], [-a, b, z]]

/** `off`: how far his paws have left what they held, 1 if `hands` stands alone. */
type Gesture = Partial<Pose> & { off?: number }
/** One thing after the other over the pose he has: how much of each there is now. */
function beats(p: Pose, ...list: [number, Partial<Pose>][]) {
  const q = { ...p }
  for (const [k, to] of list) toward(q, k, to)
  return q
}
/** 0 while he looks up at it, 1 when he looks at you; `t` in seconds. */
export const hatIsHis = (t: number): number => ease((t - 0.5) / 0.14)
/** Nobody has cleared it, and there is nothing left of it: he rides on. */
export const over = (a: Act, tick: number): boolean => a.kind === 'flat' && tick - a.tick > 1.93 * 60
const paws = pair(0.24, 1.04, 1.42)
const driving = (s: State) => !s.foot && !s.fall && s.ride.kind === 'car'

function gesture(a: Act, t: number, foot: Frame, eye: number, pitch: number, p: Pose, s: State): Gesture {
  const wave = Math.sin(5 * t), fast = Math.sin(17 * t)
  const front = { yaw: eye * 0.58, turn: eye * 0.42, nod: pitch, roll: 0, side: 0, cock: 0, slip: 0, shut: 0, you: 1 }
  const face = { ...front, ...FACES.calm, hips: eye * 0.58, dizzy: 0, droop: 0 }
  const free = { ...standing(), yaw: 0, turn: 0, up: 0.61 }
  const you = { ...FACES.alarm, yaw: eye * 0.34, turn: eye * 0.62, nod: pitch, wide: 1, ears: 1, you: 1 }
  // Both paws away from him: his chest to us, or one hides behind the other.
  const chest = { yaw: eye * 0.86, turn: eye * 0.13 }
  const up = { ...chest, ...FACES.scream, mouth: 0.9 }
  // In a fall the game turns his whole body to where he flies.
  const flies = s.fall ? 0 : 1
  switch (a.kind) {
    case 'fly':
      return { ...free, ...FACES.scream, yaw: eye * 0.39 * flies, roll: (-0.54 + 0.09 * wave) * flies, nod: 0.56, turn: eye * 0.17, mouth: 0.6,
        side: 0.17 * wave, hands: pair(-0.43, 0.31 + 0.12 * fast, 1.53), feet: steps(0.5 * fast, -0.24, 0.52),
        toes: [-0.9, -0.55], ears: -1, curl: 0.08, lift: 0.47, wag: 1 }
    case 'sail':
      return { ...free, ...face, yaw: eye * 0.83, turn: eye * 0.17, hips: eye * 0.83, nod: pitch + 0.24,
        hands: pair(-0.17, 0.64 + 0.19 * wave, 1.58), feet: [[-0.22, -0.26, -0.42], [0.52, 0.08, 0.49]],
        toes: [-1.2, 0.91], ...FACES.glad, mouth: 0.75, ears: 0.48, curl: 0.54, lift: -0.49 }
    case 'dive':
      return { ...free, ...FACES.strain, up: 0.94, roll: -2.25 * flies, fore: 0.12, nod: 1.37, ears: -1,
        hands: pair(-0.16, 1.94, 0.34),
        feet: pair(-0.56, 1.64, 0.2), toes: [-0.82, -0.82], curl: 0.12, lift: 1.3, wag: 0.66 }
    case 'belly':
    case 'ball': {
      const stuck = a.kind === 'ball'
      return { ...free, up: 0.58, fore: -0.26, roll: -1.45, nod: stuck ? 1.23 : 1.46, turn: eye * 0.12,
        hands: pair(stuck ? 0.65 : 0.58, stuck ? 0.47 : 1.23, stuck ? 1.08 : 0.64),
        feet: pair(-1.02, stuck ? -0.15 : 0.25 + 0.13 * wave, 0.48), toes: [-0.86, -0.86], ears: -1,
        ...(stuck ? FACES.ouch : FACES.scream), lift: 0.59, curl: 0.28, wag: 1 }
    }
    case 'bucket':
      return { ...free, ...face, yaw: eye, turn: 0, hips: eye, up: 0.28, roll: 0.14,
        feet: [[1.29, 0.14 + 0.16 * wave, -0.58], [1.29, 0.14 - 0.16 * wave, 0.58]], toes: [1.13, 1.13],
        hands: pair(0.27, -0.09, 0.87), ears: 0.85, shell: 0.1 * Math.abs(fast) * clamp(1 - t * 2) }
    case 'ears': return { ...free, ...FACES.alarm, yaw: eye, ears: 1, cock: 0.15 * wave, up: 0.45 }
    case 'flat': {
      const peel = ease((t - 1) / 0.54)
      const pop = Math.sin(Math.PI * ease((t - 1.25) / 0.4))
      // Then he goes on with what he was doing, even if nobody clears the act.
      return beats(p, [1 - ease((t - 1.72) / 0.2), { ...free, roll: (1 - peel) * 1.57 - pop * 0.31, up: 0.63 + pop * 0.24,
        fore: -0.42 * (1 - peel), nod: -0.59 * Math.sin(peel * Math.PI), ears: 1, wide: 1 - peel, shut: pop, shell: pop * 0.23,
        feet: pair(0.68 * (1 - peel), mix(0.44, 0.1, peel), 0.46), hands: pair(0, 0.12, 1.41 - peel * 0.76),
        curl: 0.44, lift: 0.18 }])
    }
    // He lies on his right side, and it is his left one that one sees: so he has his chest and his face there, and all four of him away from him.
    case 'sticker':
      return { ...free, yaw: Math.PI / 2, hips: Math.PI / 2, up: 0.74, nod: 0.08, hands: [[0.05, 0.72, -1.32], [0.05, 0.2, 1.4]], feet: [[0, 0.12, -0.72], [0, 0.3, 0.86]], toes: [0.4, -0.2],
        wide: 1, mouth: 0.5, dizzy: 0, ears: 0.8, slip: 0.14, lift: -0.2, wag: 0 }
    case 'hang':
      if (driving(s)) return { ...beats(p, [ease(t / 0.08) * (1 - ease((t - 0.23) / 0.08)), { nod: -0.85, turn: 0.35, wide: 0.6 }],
        [ease((t - 0.23) / 0.08), you], [ease((t - 0.63) / 0.07), up]), hands: paws, off: ease((t - 0.63) / 0.07) }
      return { ...free, ...FACES.alarm, turn: clamp(eye, -1.4, 1.4), up: 0.84, nod: 0.51, ears: -0.4, wide: 1, you: 1,
        hands: pair(0.06, 1.73, 0.82), feet: steps(0.39 * fast, -0.27, 0.38), toes: [-1, -1],
        curl: 0.39, lift: -1.26, wag: 1 }
    case 'wires':
      return { ...free, fore: 0.075 * Math.sin(t * 46), up: 0.72,
        hands: [[0.26, 1.14, -1.27], [0.17, 0.52, 1.34]], feet: pair(0, 0.15, 0.99),
        toes: [0.6, -0.55], ...FACES.ouch, cock: 0.54, slip: -0.43, cheeks: 1, lift: -0.62 }
    case 'climb': {
      const k = Math.sin(t * 9)
      return { ...free, ...FACES.works, up: 0.55 + 0.09 * k * k, roll: -0.23, nod: 0.94, side: 0.17 * k,
        hands: [[0.89, 0.85 + 0.57 * k, -0.61], [0.89, 0.85 - 0.57 * k, 0.61]],
        feet: [[0.71, 0.18 - 0.36 * k, -0.43], [0.71, 0.18 + 0.36 * k, 0.43]], toes: [1.18, 1.18], lift: -0.42 }
    }
    case 'look': {
      const look = { ...front, ...(a.what === 'glad' ? turnsInto(FACES.calm, FACES.glad, ease((t - 0.3) / 0.25)) : FACES.calm), ears: 0.34, wag: 0, dizzy: 0, shell: 0 }
      if (a.what !== 'hi') return look
      // The paw that is nearer to us, beside his ear and not before it.
      const wags = Math.sin(13 * t), left = Math.sin(eye) > 0, up: V3 = [0.2, 0.86 + 0.2 * wags, 1.42 - 0.1 * wags], out: V3 = [0.12, 0.02, 1.16]
      return { ...look, ...chest, ...FACES.glad, ears: 0.6, cock: 0.1 * wags, hands: left ? [[up[0], up[1], -up[2]], out] : [[out[0], out[1], -out[2]], up] }
    }
    case 'lookUp': {
      const whistles = { ...FACES.whistles, roll: 0.13, cock: 0, dizzy: 0, nod: 0.96, wide: 0.6, ears: 1, you: 0 }
      if (!a.at) return { ...whistles, yaw: eye * 0.15, hips: eye * 0.15, turn: 0, gaze: [2, 9, 0] }
      // To where it hangs he turns, by the side one sees his face from, and no farther than that one still sees it.
      const [x, y, z] = relative(foot, a.at), to = Math.atan2(-z, x), side = eye + clamp(wrap(to - eye), -1.25, 1.25)
      return { ...whistles, yaw: side * 0.66, hips: side * 0.4, turn: side * 0.34, nod: clamp(Math.atan2(y - 0.8, Math.hypot(x, z)), -0.8, 0.96), gaze: [x, y, z] }
    }
    case 'under': return { roll: -0.2, yaw: eye * 0.3, hips: eye * 0.3, turn: eye * 0.12 + 0.3 * Math.sin(2.6 * t), nod: -0.86, cock: 0, dizzy: 0, ...FACES.alarm, wide: 0.7, ears: 0.6, lift: 0.3, gaze: [1.4, -2, 0], you: 0 }
    case 'hat': {
      const us = hatIsHis(t)
      // His chest to us, and one hand up beside the brim: never before his face.
      const hands = pair(0.12, 0.05, 0.92)
      hands[1] = [0.4, 1.02 + 0.05 * fast * (1 - us), 1.2]
      return { ...front, ...chest, ...turnsInto(FACES.whistles, FACES.glad, us), hips: eye * 0.5, nod: mix(0.2, pitch, us), cock: 0.1 * (1 - us), ears: 1, gaze: [2, 9, 0], you: us, hands, dizzy: 0 }
    }
    case 'point': {
      const target = a.at ?? atIn(foot, [4, 2, 0])
      const [x, y, z] = relative(foot, target)
      const there = Math.atan2(-z, x), round = wrap(eye - there)
      // Do you see it too? His arm stays where it is, and he comes round to you, by the shorter way; and once more after each time he has not got it (isle/antics.ts jumps at 1 s and at 1.9 s).
      const us = Math.max(between(t, 0.45, 1.05, 0.12), between(t, 1.5, 1.95, 0.12), between(t, 2.45, 3.3, 0.12))
      const yaw = there + clamp(round, -1.3, 1.3) * us, turn = clamp(round - clamp(round, -1.3, 1.3), -1.6, 1.6) * us
      const body = bodyOf(scale(foot, size), { ...p, yaw, side: 0, roll: 0 })
      const i = Math.sin(eye - yaw) > 0 ? 0 : 1
      const shoulder: V3 = [0.09, 0.12, (2 * i - 1) * 0.37]
      const hands = pair(0.15, -0.26, 0.59)
      hands[i] = add(shoulder, unit(sub(relative(body, target), shoulder)), 1.36)
      return { yaw, hips: there, side: 0, roll: 0, turn, hands, nod: mix(Math.atan2(y - 0.8, Math.hypot(x, z)), pitch, us), ears: 0.48, ...turnsInto(FACES.glad, { ...FACES.glad, arch: 0.8 }, us), gaze: [x, y, z], you: us }
    }
    case 'gape': {
      const [x, y, z] = relative(foot, a.at ?? atIn(foot, [-4, 1.5, 0])), side = Math.sign(eye) || 1
      const to = clamp(side * Math.abs(Math.atan2(-z, x)), -2.7, 2.7), shy = 0.04 * Math.sin(31 * t)
      return { yaw: to * 0.62, hips: to * 0.5, turn: clamp(to * 0.38, -1.1, 1.1), nod: clamp(Math.atan2(y - 0.8, Math.hypot(x, z)), -0.3, 0.5), roll: 0.3, side: shy, cock: 0, slip: 0, dizzy: 0,
        ...FACES.scream, mouth: 0.8, gaze: [x, y, z], you: 0, ears: 1, hands: pair(0.52, 0.72 + shy, 0.5), lift: 0.9, wag: 0.1 }
    }
    case 'sign':
      if (!a.what) return { ...face, yaw: 0, turn: eye * 0.3, hands: pair(0.4, 1.68, 1.02), up: 0.72 + 0.02 * wave,
        hips: 0, nod: 0.16, mouth: 0.5, ears: 0.5 }
      return { ...face, yaw: eye, turn: 0, hands: [[0.38, 0.37, -1.32], [0.29, 0, 0.58]], cock: 0.12 }
    case 'breath':
      return { ...front, ...FACES.alarm, cheeks: 1.65, wide: 1, mouth: 0, pucker: 0.5, ears: 1, shell: 0.09, cock: 0.034 * fast, wag: 0.06 }
    case 'shrug': return { ...face, ...FACES.unsure, ...chest, hips: eye * 0.86, droop: 0.3, hands: pair(0.49, 0.59 + 0.06 * wave, 1.18), cock: -0.28, ears: 0.72 }
    case 'bow': {
      const k = between(t, 0, 1.45, 0.38)
      return { ...face, yaw: eye * 0.26, turn: eye * 0.05, nod: -0.23 * k, roll: -0.78 * k, shut: k, low: 0.5 * k,
        hands: pair(0, -0.46, 0.53), lift: k * 0.62, ears: -k }
    }
    // (On the alp he hops for joy, one arm up and then the other: both up at once he had stood there like a signpost for a second, two strangers, 2027-01-02.)
    case 'cheer': if (s.map === 'alp') {
      const beat = Math.sin(t * 9.5), hop = Math.abs(beat), both = between(t % 1.35, 0.95, 1.35, 0.12)
      return { ...front, ...chest, ...FACES.joy, hands: [-1, 1].map((d): V3 => [0.4, 0.62 + 0.34 * both + 0.5 * beat * d * (1 - both), d * 1.18]) as [V3, V3], up: p.up + 0.16 * hop, side: 0.11 * beat, cock: -0.15 * beat, ears: 0.55 + 0.45 * hop,
        nod: pitch + 0.1 + 0.1 * both, shell: 0.12 * hop, mouth: 0.72 + 0.28 * hop, lift: 0.3 + 0.4 * beat }
    } else return { ...front, ...chest, hands: pair(0.42, 1.2 + wave * 0.24, 1.24), ...FACES.joy, ears: 1,
      nod: pitch + 0.15, shell: Math.abs(wave) * 0.13 }
    case 'cry': return { ...face, ...FACES.sad, nod: pitch + 0.1, hands: pair(0.59, -0.03, 0.14), ears: -0.2, droop: 1, wag: 0 }
    case 'yawn': {
      const k = between(t, 0, 2.18, 0.64)
      return { ...front, nod: pitch + 0.43 * k, cock: -0.2 * k, mouth: 0.95 * k, shut: k, low: 0, arch: k, brow: 0.9 * k, smile: -1.3 * k, pucker: 0.6 * k, ears: -0.3 * k, droop: 0.6 * k,
        hands: [[0.1, 0.12 + k, -1.22], [0.93, 0.21 + k * 0.24, 0.26]] }
    }
    case 'tada': return { ...chest, ...FACES.glad, you: 1, nod: pitch, hands: paws, up: 0.72 + 0.12 * Math.abs(Math.sin(12 * t)), mouth: 1,
      ears: 0.6, side: 0, roll: 0 }
    case 'where': return { ...beats(p, [between(t, 0, 0.4), { ...FACES.unsure, turn: 1, nod: 0.05, wide: 0.5, ears: 0.7, you: 0 }],
      [between(t, 0.4, 0.83), { ...FACES.unsure, turn: -1, nod: 0.05, wide: 0.5, ears: 0.7, you: 0 }], [ease((t - 0.83) / 0.1), { ...you, ears: 0.7 }]), off: 0 }
    case 'peers': {
      // One paw goes forward and the other back, faster than one can count, and then slower; and he is not over yet.
      const back = between(t, 0, 0.3, 0.07), down = between(t, 0.2, 1.02, 0.12), us = ease((t - 0.94) / 0.1), mills = 25 * t - 5 * t * t, much = ease(t / 0.1) * (1 - 0.75 * us), sways = Math.sin(t * 11) * (1 - us)
      const q = beats(p, [back, { ...FACES.scream, mouth: 0.6, roll: 0.5, fore: -0.14, nod: -0.1, ears: -0.9 }], [down, { ...FACES.alarm, wide: 1, mouth: 0.2, roll: -0.5 + 0.2 * sways, fore: 0.06 + 0.05 * sways, nod: -0.74, gaze: [2.2, -5, 0], you: 0, ears: 0.9 }], [us, { ...you, mouth: 0.1, roll: 0.06, ears: 0.8 }])
      return { ...q, yaw: eye * 0.3, hips: eye * 0.16, side: 0.1 * sways, dizzy: 0, slip: 0, up: 0.56, splay: 1, arms: 1.35, off: 1, curl: 0.03, lift: 0.95, wag: 0,
        hands: [0, 1].map((i): V3 => { const a = mills + i * 2.5, z = (2 * i - 1) * 1.3; return [mix(0.25, 0.85 * Math.cos(a), much), mix(-0.05, 0.5 + 0.85 * Math.sin(a), much), z] }) as [V3, V3] }
    }
    case 'stumped': {
      const [x, y, z] = relative(foot, a.at ?? atIn(foot, [3, 1, 0])), there = clamp(Math.atan2(-z, x), -1.2, 1.2), beat = t % 3.1, us = between(beat, 1.0, 2.35, 0.13), looks = Math.sin(beat * 5.2)
      // All the way up it, and down it again; and then: well?
      return { ...beats(p, [1, { ...FACES.works, brow: 0.2, smile: -0.4, turn: there * 0.7, nod: 0.18 + 0.42 * looks, gaze: [x, y + 2.4 * looks, z], you: 0, ears: 0.5, cock: 0.1 * Math.cos(beat * 2.6) }], [us, { ...FACES.unsure, yaw: eye * 0.32, turn: clamp(eye * 0.62, -1.7, 1.7), nod: pitch + 0.03, cock: -0.18 * (Math.sign(eye) || 1), ears: 0.3, you: 1 }]),
        hips: 0, roll: -0.08, side: 0, dizzy: 0, slip: 0, droop: 0, off: 1, hands: us > 0.5 ? pair(0.36, 0.42 + 0.05 * Math.sin(5 * t), 1.12) : pair(0.34, -0.12, 0.72), lift: 0.2, curl: 0.7, wag: 0.35 }
    }
    case 'flee': {
      const back = between(t % 1.7, 0.7, 1.25, 0.15), side = Math.floor(t / 1.7) % 2 ? 1 : -1
      return { roll: -0.2, yaw: eye * 0.3 * (1 - back) + 0.5 * side * back, turn: eye * 0.6 * (1 - back) + 1.25 * side * back, nod: pitch * (1 - back), ...FACES.scream, mouth: 0.85, ears: -1, dizzy: 0, you: 1 - back,
        hands: [[0.72 + 0.3 * fast, 0.8 + 0.25 * wave, -1.1], [0.72 - 0.3 * fast, 0.8 - 0.25 * wave, 1.1]], lift: 0.5, wag: 1 }
    }
    case 'sit': {
      // He turns to `at`, if he is told where to look; and what he is given he chews.
      const [x, , z] = a.at ? relative(foot, a.at) : [1, 0, 0]
      const to = clamp(Math.atan2(-z, x), -2.2, 2.2), chews = a.what === 'chews' ? 1 : 0
      return { ...free, up: 0.48 + 0.02 * wave, feet: [[0.25 + 0.16 * wave, -0.34, -0.97],
        [0.25 - 0.16 * wave, -0.34, 0.97]], toes: [-0.41, -0.41], hands: chews ? pair(0.62, 0.42, 0.2) : pair(0.36, -0.21, 0.59),
        yaw: to * 0.4, turn: to * 0.6, cheeks: chews * (1.1 + 0.3 * fast), shut: chews * 0.6,
        lift: -0.37, curl: 0.62, nod: 0.16, wag: 0.12 }
    }
    case 'nothing': {
      const down = between(t, 0.25, 0.75, 0.16), us = ease((t - 0.56) / 0.17)
      const steer = (s.ride.kind === 'car' ? s.ride.steer : 0) * 0.32 + wave * 0.12
      return { ...free, up: 0.52, roll: -0.15 * down, yaw: eye * 0.24 * us, turn: eye * 0.76 * us,
        nod: pitch * us - down * 0.78, ...FACES.alarm, wide: 0.4 + 0.6 * down, you: us, feet: pair(0.69, 0.14, 0.34), toes: [0.95, 0.95],
        // His wheel can be the last thing that is left.
        hands: [[1.16, 0.18 - steer, -0.63], [1.16, 0.18 + steer, 0.63]], off: driving(s) && (s.ride as Car).bare?.rim ? 0 : 1,
        curl: 0.51, lift: -0.56 }
    }
    case 'feet': {
      const k = Math.sin(t * 25), step = Math.cos(t * 25)
      const low = s.ride.kind === 'car' ? -(foot.o[1] - s.ride.at[1]) / size : -0.7
      return { feet: [[1.28 * k, low + 0.14 + Math.max(0, step) * 0.38, -0.62],
        [-1.28 * k, low + 0.14 + Math.max(0, -step) * 0.38, 0.62]], toes: [k, -k], ...FACES.strain, cheeks: 1, ears: -1 }
    }
    case 'duck': return { ...FACES.ouch, up: 0.41, coil: 1, roll: -0.86, nod: -0.28, slip: -0.38,
      hands: pair(0.48, 0.54, 0.78), ears: -1, lift: -0.08 }
    case 'reins': return { hands: pair(0.79 - 0.42 * wave, 0.35 + 0.82 * Math.sin(11 * t), 0.77),
      roll: -0.24 * Math.sin(11 * t - 0.7), ears: 0.48, ...FACES.glad, mouth: 0.6 }
    case 'out': {
      const up = ease((t - 0.09) / 0.46)
      const step = Math.sin(Math.PI * up)
      return { up: 0.56 + up * 0.64, fore: 0.14 + step * 0.22, roll: -0.45 * step,
        yaw: eye * 0.41 * up, turn: (eye * 0.54 + 0.35 * wave) * up, nod: pitch - 0.26 * step,
        hands: [[0.71, 0.24 - up * 0.73, -0.61], [0.83, 0.27 + 0.67 * up, 0.46]],
        feet: [[0.11, 0.09, -0.31], [0.26, 0.14 + 0.64 * step, 0.35 + 0.21 * up]], toes: [0, step], ears: -1 }
    }
    case 'tip': return { ...FACES.scream, fore: -0.19, cheeks: 0.6, ears: -1, slip: -0.1, mouth: 0.7 }
    case 'wheelie': return { fore: -0.27, roll: 0.46, nod: -0.39, feet: pair(0.83, 0.48, 0.41),
      toes: [1, 1], ears: -1, ...FACES.alarm, wide: 1 }
    case 'hole': return { ...beats(p, [ease(t / 0.1) * (1 - ease((t - 0.15) / 0.07)), { nod: -0.85, turn: 0.35, wide: 0.6 }],
      [between(t, 0.15, 1.4), you], [between(t, 0.3, 1.38), up]), hands: paws, off: between(t, 0.3, 1.38) }
    case 'carry': return { ...free, ...FACES.strain, up: 0.51 + 0.036 * fast, cheeks: 1, nod: 0.21,
      hands: pair(0.4, 1.46, 1.24), feet: pair(0.04, 0.12, 0.43), ears: -0.78 }
    case 'shove': {
      const k = ease((t - 0.14) / 0.14)
      return { ...free, roll: 0.19 + 0.91 * k, nod: -0.46 * k, up: 0.57 + 0.24 * k, ...FACES.strain, shut: 0.8, ears: -1,
        feet: pair(0.28 + 0.94 * k, 0.47 + 0.56 * k, 0.41), toes: [1.41, 1.41], hands: pair(-0.21, 0.25, 0.92) }
    }
    case 'pull':
      return { ...free, roll: 0.51 + 0.13 * wave, nod: -0.63, fore: -0.34, lift: -0.31, ears: -1, ...FACES.strain, shut: 0.7,
        hands: pair(1.14, -0.47, 0.65), feet: pair(0.54, 0.19, 0.44), toes: [1.25, 1.25], cheeks: 1 }
    case 'paw': return { ...free, ...FACES.unsure, roll: -0.17, turn: -0.24, nod: -0.29,
      hands: [[0.43, -0.18, -0.52], [1.11, 0.46 - 0.21 * ease(t / 0.56), 0.41]], ears: 0.54, wag: 0.08 }
    case 'bite': return { ...free, ...face, yaw: eye, turn: 0, hands: pair(0.21, -0.18, 0.85), ...FACES.alarm, wide: 1, mouth: 0, pucker: 0, ears: 1 }
    case 'push': return { ...free, ...FACES.strain, roll: -0.67, nod: 0.4, hands: pair(0.81, 0.96, 0.65), shut: 0.6, cheeks: 1,
      feet: [[-0.68 + 0.35 * wave, 0.11, -0.33], [-0.68 - 0.35 * wave, 0.11, 0.33]], lift: 0.47, ears: -1 }
    case 'buttons': return { ...free, up: 0.64, yaw: 0.12 * wave, nod: 0.67, hands: pair(0.64, 0.57, 0.69),
      feet: [[0, 0.11, -0.53], [0, 0.19 + wave * 0.08, 0.53]], ears: 0.7, lift: 0.32 }
    default: return {}
  }
}

/** Without a shot he only holds the pose he is given. */
export function act(s: State, foot: Frame, shot: Shot | undefined, p: Pose) {
  const fx = { flat: 0, tip: 0, breath: 0, full: 0, red: 0, deep: 0, tear: 0, drop: 0, bite: 0, ears: 0, sign: 0, carry: 0, what: '' }
  if (!shot || (!s.act && !s.acting)) return fx
  const { now, prev, end, enter, leave } = cues(s)
  const eye = bearing(foot, shot)
  const [x, y, z] = relative(foot, shot.at)
  const pitch = clamp(Math.atan2(y - 0.75, Math.hypot(x, z)), -0.6, 0.86)
  function pose(a: Act, tick: number, weight: number) {
    const t = Math.max(0, (tick - a.tick) / 60)
    switch (a.kind) {
      case 'flat': fx.flat += weight * (1 - ease((t - 1) / 0.43)); break
      case 'breath':
        fx.breath += weight
        fx.full += weight * ease(t / 1.7)
        fx.red += weight * clamp(t / 4)
        break
      case 'hole': fx.deep += weight * (1.35 * ease((t - 0.35) / 0.73) * (1 - ease((t - 1.28) / 0.15)) - 0.3 * between(t, 1.3, 1.53)); break
      case 'cry':
        fx.tear += weight * between(t, 0.19, 2.1, 0.3)
        fx.drop += weight * ease((t - 0.36) / 1.54)
        break
      case 'bite': fx.bite += weight * ease((t - 0.18) / 0.64); break
      case 'sign':
        if (a.what) fx.sign += weight
        fx.what ||= a.what ?? ''
        break
      case 'tip': case 'ears': case 'carry': fx[a.kind] += weight
    }
    const { off, ...target } = gesture(a, t, foot, eye, pitch, p, s)
    const free = target.hands ? off ?? 1 : 0
    if (free === 1) return target
    let held = p.hands
    // The wheel stays in the car when he turns to look at you or leans back on two tyres.
    if (driving(s) && (s.ride as Car).model !== 'wagon') {
      const seat = scale(foot, size)
      const from = bodyOf(seat, p), to = bodyOf(seat, { ...p, ...target })
      const grip = (hand: V3) => relative(to, atIn(from, hand))
      held = [grip(p.hands[0]), grip(p.hands[1])]
    }
    const { hands = held } = target
    target.hands = [mix3(held[0], hands[0], free), mix3(held[1], hands[1], free)]
    return target
  }
  const to = now && enter ? pose(now, s.tick, enter) : null
  if (prev && leave) {
    const back = to ? { ...p, ...to } : null
    toward(p, leave / (1 - enter), pose(prev, end, leave))
    if (back) toward(p, enter, back)
  } else if (to) toward(p, enter, to)
  return fx
}
