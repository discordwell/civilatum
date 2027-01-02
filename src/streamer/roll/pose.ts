import { mix3, type V3 } from '../deadwatch/ending/mesh'
import { FACES } from '../world/hero/faces'
import { courseOf, slope } from './course'
import { clamp, ease, mix, TAU, wrap } from './math'
import { has } from './state'
import { T } from './tuning'
import type { State } from './types'

// How he holds himself, as numbers: mouse.ts draws them. All of it is worked out from the state, so the same state gives
// the same mouse. Here he rides, wobbles, waits, sleeps and dances; tumble.ts has him fall.

/** Pairs are [the far one, the near one]. */
export interface Pose {
  /** His middle: over his feet, and before them. */
  up: number
  fore: number
  /** Which way chest and feet point: 0 up the way, -PI / 2 at us, -PI back down it. */
  yaw: number
  hips: number
  /** The chest: over to a side, and + backwards. */
  side: number
  roll: number
  /** Pressed together, 0 to 1. */
  coil: number
  /** The head on it: turned, + looking up, cocked to a shoulder. */
  turn: number
  nod: number
  cock: number
  /** The helmet: lifted, and + into his neck, - over his eyes. */
  shell: number
  slip: number
  /** From his middle, turned with the chest; and how long his arms are, which shows in his elbows. */
  hands: [V3, V3]
  arms: number
  /** On the alp: on which side of him, for whoever looks, his right hand comes out: 1 the right one, -1 the left one; the other hand on the other (world/hero/arms.ts). Left out where nobody asks. */
  aside?: 1 | -1
  /** From the ground under him, turned with the hips; and how far the toes point up. */
  feet: [V3, V3]
  toes: [number, number]
  /** How much of him stands on each foot, 0 to 1 (world/hero/stride.ts). Left out where nobody asks. */
  bears?: [number, number]
  /** How far its toes are spread, 0 to 1. Left out where nobody asks. */
  spreads?: [number, number]
  /** The face, each 0 to 1. */
  wide: number
  shut: number
  dizzy: number
  mouth: number
  cheeks: number
  /** The lower lids, pushed up from below; and what he is about: brows down and together at -1, up in the middle at 1; both of them higher; one corner of the mouth and the brow over it, + the right ones. */
  low: number
  brow: number
  arch: number
  wry: number
  /** More of a smile than he has by himself, or less; lips pushed forward, round a whistle or a breath; teeth together. */
  smile: number
  pucker: number
  grit: number
  /** Where his eyes go: a point over the ground he stands on; and from there to whoever looks at him, 0 to 1. */
  gaze: V3
  you: number
  /** 1: he has something else to look at than whoever stands before him. */
  mine: number
  /** Ears: 1 up in alarm, -1 back in the wind; and hanging, 0 to 1. */
  ears: number
  droop: number
  /** Only one of them goes back, so many radians: + the right one. */
  lop: number
  /** Fingers: spread at 1, a fist at -1. */
  splay: number
  /** The tail: its curl, 1 as he likes it and 0 straight; up or down at its root; how much it whips. */
  curl: number
  lift: number
  wag: number
  /** What he holds in his paws, and the bubble at his nose: how big. */
  crumb: number
  bubble: number
}

export const US = -Math.PI / 2
/** From a chest turned to us, his head goes this much further to look into the eye. */
export const EYE = { turn: -0.42, nod: 0.24 }

export const pair = (x: number, y: number, z: number): [V3, V3] => [[x, y, -z], [x, y, z]]
export const standing = (): Pose => ({
  up: 0.54, fore: 0, yaw: -0.54, hips: 0, side: 0, roll: 0, coil: 0, turn: -0.4, nod: 0.07, cock: 0, shell: 0, slip: 0,
  hands: pair(0.43, 0.045, 0.43), arms: 0.92, feet: pair(0.079, 0.078, 0.238), toes: [0, 0],
  wide: 0, shut: 0, dizzy: 0, mouth: 0, cheeks: 0, low: 0, brow: 0, arch: 0, wry: 0, smile: 0, pucker: 0, grit: 0, gaze: [6, 0.8, 0], you: 0, mine: 0,
  ears: 0, droop: 0, lop: 0, splay: 0, curl: 1, lift: 0, wag: 0.3, crumb: 0, bubble: 0,
})

/** Brings a pose this much of the way to another; what `to` leaves out stays. */
export function toward(p: Pose, u: number, to: Partial<Pose>) {
  if (u <= 0) return
  const pose = p as unknown as Record<string, unknown>, goal = to as Record<string, unknown>
  for (const k in goal) pose[k] = nearer(pose[k], goal[k], u)
}
const nearer = (a: unknown, b: unknown, u: number): unknown => typeof b === 'number' ? (a as number) + (b - (a as number)) * u
  : (b as unknown[]).map((v, i) => nearer((a as unknown[])[i], v, u))
/** Goes through [time, value] and stays a while at each: from one to the next in a quarter of a second. */
function stops(t: number, list: readonly (readonly [number, number])[]) {
  let v = 0
  for (const [at, to] of list) v = mix(v, to, ease((t - at) / 0.25))
  return v
}
/** Up and down again between a and b, in and out within `soft`. */
export const between = (t: number, a: number, b: number, soft = 0.1) => ease((t - a) / soft) * ease((b - t) / soft)

/** MOUSE GAME (1): somebody has put him in as he came, arms out, turned to the wrong side. */
export const tee = (): Pose => ({ ...standing(), up: 0.8, yaw: US, hips: US, turn: 0, nod: 0, hands: pair(0, 0.12, 1.24),
  feet: pair(0, 0.078, 0.2), wag: 0 })

/** His feet and arms on the wheel, faster with it. */
function trot(p: Pose, s: State) {
  const v = Math.abs(s.speed)
  const stride = clamp(v / 2)
  const swing = Math.cos(s.gait) * stride
  const fast = clamp((v - 3) / 2.2)
  const steep = s.speed > 0.4 ? ease((slope(courseOf(s), s.x) - 0.09) / 0.2) : 0
  const reach = 0.44 + 0.08 * fast + 0.16 * steep
  for (const i of [0, 1] as const) {
    const side = i * 2 - 1
    const step = swing * side
    const high = Math.max(0, -Math.sin(s.gait) * side) * stride
    p.feet[i] = [step * reach + 0.079 - 0.16 * steep, 0.078 + (0.22 + 0.1 * fast) * high - step * step * 0.092, side * 0.238]
    p.toes[i] = step * 0.47
    p.hands[i] = [0.43 - step * (0.36 + 0.14 * fast), 0.045 + step * (0.1 + 0.16 * fast + 0.3 * steep) - 0.05 * steep, side * 0.43]
  }
  const hop = Math.abs(Math.sin(s.gait)) * stride * (0.115 + 0.03 * fast)
  p.up += Math.sin(s.tick / 17) * 0.025 + hop - 0.05 * steep
  p.fore = 0.05 * fast + 0.2 * steep
  p.roll = -stride * 0.16 - 0.1 * fast - 0.48 * steep
  p.nod += 0.1 * fast + 0.2 * steep
  p.ears = -0.9 * fast
  p.curl = 1 - 0.62 * fast
  p.lift = -0.25 * fast
  p.wag = 0.3 + 0.5 * stride
  toward(p, 0.85 * steep, FACES.strain)
}

/** Where the rind is missing there is nothing under him. Rolling he hops over it, his feet tucked up; at a standstill he has a foot on each of its two corners. */
function overGap(p: Pose, s: State) {
  if (s.walking || s.odd.flat || has(s, 'cubeWheel')) return
  // How far the middle of the gap is past the top, and how far he is inside of it.
  const off = wrap(s.angle - Math.PI), deep = T.wedge - Math.abs(off)
  const rolls = ease((Math.abs(s.speed) - 0.8) / 1.6), still = 1 - ease(s.air / 0.1)
  const hop = rolls * still * ease((deep + 0.12) / 0.45)
  p.up += 0.27 * hop
  toward(p, hop, { feet: [[0.17, 0.4, -0.22], [-0.1, 0.34, 0.22]], toes: [0.35, -0.3], hands: pair(0.16, 0.5, 0.94), ears: 0.35, arch: 0.4 })
  const stands = (1 - rolls) * still * ease((deep + 0.12) / 0.2)
  p.up -= 0.15 * stands
  for (const i of [0, 1] as const) {
    const side = i * 2 - 1, a = off + side * (T.wedge + 0.08)
    p.feet[i] = mix3(p.feet[i], [Math.sin(a), Math.cos(a) - 0.92, side * 0.2], stands)
    p.toes[i] = mix(p.toes[i], -a, stands)
  }
}

/**
 * Three steps to a fall: his arms go out; they go round like a mill, one foot in the air; and he gives up and looks at you.
 */
function wobble(p: Pose, s: State) {
  const far = Math.abs(s.lean)
  const over = Math.sign(s.lean) || 1
  const t = s.tick / 60
  toward(p, ease((far - 0.2) / 0.2), { yaw: -1.2, hands: pair(0.14, 0.42, 1.2), curl: 0.7 })
  const mill = ease((far - 0.46) / 0.12)
  if (mill > 0) {
    const round = (a: number, side: number): V3 => [0.3, 0.3 + 0.9 * Math.sin(a), side * (0.78 + 0.5 * Math.cos(a))]
    toward(p, mill, { ...FACES.alarm, you: 1, yaw: -1.4, roll: 0.1 * over, turn: -0.2, wide: 1, mouth: 0.45, ears: 1, curl: 0.35, lift: 1, wag: 1,
      hands: [round(t * 25, -1), round(t * 25 + Math.PI, 1)], shell: 0.05 + 0.04 * Math.sin(t * 31) })
    // The foot on the side he leaves comes up.
    const kick: V3 = [-0.62 * over, 0.5 + 0.09 * Math.sin(t * 19), 0.12]
    p.feet[1] = mix3(p.feet[1], kick, mill)
    p.toes[1] = mix(p.toes[1], -0.7 * over, mill)
  }
  toward(p, ease((far - 0.8) / 0.1), helpless())
}
/** "Oh." */
export const helpless = (): Partial<Pose> => ({ ...FACES.scream, you: 1, yaw: US, roll: 0, ...EYE, cock: 0, mouth: 0.22, ears: 1,
  hands: pair(0.3, 0.62, 0.86), shell: 0.06, slip: 0.12, curl: 0.45, lift: 1.7, wag: 0 })

/** Saved: the back of his paw over his forehead, and on. */
function phew(p: Pose, age: number) {
  const u = between(age, 0.02, 0.78, 0.13)
  if (u <= 0) return
  const wipe = ease((age - 0.16) / 0.34)
  const flick = ease((age - 0.5) / 0.12)
  toward(p, u, { ...FACES.phew, yaw: -1.05, turn: -0.3, nod: 0.32, cock: 0.18 - 0.3 * wipe, shut: 1, slip: 0.3, ears: -0.3 })
  const paw: V3 = [0.92 - 0.1 * flick, 0.84 - 0.7 * flick, mix(0.5, -0.42, wipe) + 1.2 * flick]
  p.hands[1] = mix3(p.hands[1], paw, u)
}

/** In the air he runs on; on the thunk it is the best day of his life. */
function flying(p: Pose, s: State) {
  const t = s.tick / 60
  const u = ease((s.tick - s.launch) / 5) || ease(s.air / 0.1)
  const sinks = ease((-s.vy - 2) / 5)
  const legs = t * 27
  toward(p, u, {
    feet: [[0.06 + 0.5 * Math.cos(legs), 0.2 + 0.24 * Math.sin(legs), -0.3], [0.06 - 0.5 * Math.cos(legs), 0.2 - 0.24 * Math.sin(legs), 0.3]],
    toes: [0.5 * Math.cos(legs), -0.5 * Math.cos(legs)],
    ears: sinks > 0.3 ? 1 : -0.4, curl: 0.5, lift: mix(-0.35, 0.7, sinks), wag: 0.8, shell: 0.06 + 0.16 * sinks,
  })
  if (s.boost) {
    const wave = Math.sin(t * 17) * 0.12
    toward(p, u, { ...FACES.joy, yaw: -1.15, turn: -0.35, nod: 0.3, mouth: 0.8, roll: 0.12,
      hands: [[0.12, 1.3 + wave, -0.86], [0.12, 1.3 - wave, 0.86]] })
  } else toward(p, u, { nod: 0.2, hands: [[0.3 - 0.4 * Math.cos(legs), 0.1, -0.62], [0.5, 0.8, 0.66]] })
}

/** The wheel stands: when he looks about, knocks on the rind, eats of it, and begins again, in seconds. The eye goes off to
 * show the whole Heap while he looks about, and is with him again when he knocks (camera.ts). */
const IDLE = { looks: 2, knocks: 10, eats: 14, over: 19 }
/** Where in that he is after standing for `t` seconds. */
const idle = (t: number) => t < IDLE.over ? t : IDLE.looks + ((t - IDLE.looks) % (IDLE.over - IDLE.looks))
/** How much of the whole Heap the eye has meanwhile, 0 to 1. */
export function apart(t: number) {
  const at = idle(t)
  return ease((at - 3) / 4) * (1 - ease((at - IDLE.knocks + 1.3) / 1.3))
}

/** No key is down: by and by he finds something to do. `t` is how long already. */
function waiting(p: Pose, t: number) {
  if (t < IDLE.looks) return
  const at = idle(t)
  // Back, up the way, and at you.
  p.turn += stops(at, [[2, -1.15], [3.2, 0.3], [4.4, -0.75], [5.6, 0]])
  p.nod += stops(at, [[2, -0.1], [3.2, 0.45], [4.4, 0.18], [5.6, 0]])
  p.yaw += stops(at, [[2, -0.75], [3.2, 0], [4.4, -0.45], [5.6, 0]])
  // He knocks on the rind and listens.
  const since = at - IDLE.knocks
  const knock = between(since, 0, 3.4, 0.3)
  if (knock > 0) {
    const taps = [0.6, 0.85, 1.1, 2.3, 2.55].some((k) => since > k && since < k + 0.11) ? 0 : 1
    toward(p, knock, { yaw: -0.95, roll: -0.62, up: 0.5, fore: 0.1, turn: -0.1, nod: 0.1, cock: 0.42, ears: 0.7,
      hands: [[0.25, 0, -0.5], [0.74, -0.32 + 0.3 * taps, 0.34]] })
  }
  // He breaks off a crumb, and eats it.
  const bite = at - IDLE.eats
  const eats = between(at, IDLE.eats, IDLE.over, 0.3)
  if (eats > 0) {
    const down = 1 - ease((bite - 0.75) / 0.3)
    toward(p, eats, { ...eating(at), yaw: -1.15, roll: -0.62 * down, crumb: bite < 0.55 ? 0 : clamp((5.1 - bite) / 4) })
    toward(p, eats * down, { hands: pair(0.72, -0.34 + 0.05 * Math.sin(at * 40), 0.16), nod: -0.1, cheeks: 0, mouth: 0 })
  }
}
/** Both paws at his mouth, chewing. */
function eating(t: number): Partial<Pose> {
  const chew = Math.sin(t * 22)
  return { hands: pair(0.86, 0.33, 0.15), nod: 0.02 + 0.03 * chew, mouth: 0.12 + 0.12 * chew, cheeks: 0.6 + 0.4 * chew,
    shut: 0.45, turn: EYE.turn * 0.5 }
}

/** Three ducks have liked it (things.ts `judge`): as soon as he is down he bows, and rolls on while he does. */
function honoured(p: Pose, s: State) {
  if (!s.jury || s.landed < s.jury.tick || s.reset > s.jury.tick || s.jury.marks.reduce((a, b) => a + b, 0) < 24) return
  const t = (s.tick - s.landed) / 60, u = between(t, 0.2, 1.35, 0.2) * (s.peril ? 0 : 1), deep = between(t, 0.34, 1.05, 0.22)
  toward(p, u, { ...FACES.proud, yaw: US * 0.62, turn: EYE.turn * 0.4, nod: 0.12 - 0.42 * deep, roll: -0.86 * deep, shut: 0.25 + 0.75 * deep, ears: 0.3 - 0.9 * deep, lift: 0.6 * deep, hands: [[0.42, -0.22, 0.12], [-0.35, 0.34 + 0.2 * deep, 0.96]], arms: 1.1 })
}
/** They have not. He is on his cheese again, and there it still hangs: he looks at it; it is what he thinks it is; and he looks at you. */
function sentenced(p: Pose, s: State) {
  if (!s.jury || s.reset < s.jury.tick) return
  const t = (s.tick - s.reset) / 60, looks = between(t, 0.3, 1.22, 0.14), you = between(t, 1.12, 3.2, 0.14) * (s.air ? 0 : 1)
  toward(p, looks, { ...FACES.unsure, dizzy: 0, wide: 0.4, yaw: -0.5, turn: 0.12, nod: 0.36 + 0.03 * Math.sin(t * 9), cock: 0.2, ears: 0.8, up: p.up + 0.06, gaze: [9, 3.4, -2], you: 0, hands: pair(0.34, -0.1, 0.56) })
  // It takes a moment, and then the air goes out of him.
  const sinks = ease((t - 1.75) / 0.3)
  toward(p, you, { ...FACES.sheepish, dizzy: 0, yaw: US * 0.72, ...EYE, cock: -0.14 - 0.14 * sinks, ears: -0.2 - 0.7 * sinks, droop: 0.7 * sinks, you: 1, up: p.up - 0.02 - 0.12 * sinks, slip: 0.1 - 0.24 * sinks, hands: pair(0.3 - 0.16 * sinks, -0.16 - 0.16 * sinks, 0.6) })
}

/** The button is down: he looks at you, and then it takes hold of him. */
function dancing(p: Pose, age: number) {
  toward(p, ease((age - 0.12) / 0.2), { ...FACES.glad, you: 1, yaw: US, ...EYE, hips: 0, roll: 0, mouth: 0.5, wide: 0.5, ears: 0.6, hands: pair(0.4, 0.1, 0.5) })
  if (age < 0.95) return
  const beat = (age - 0.95) / 0.4
  const n = Math.floor(beat)
  const u = beat - n
  const left = n % 2 ? 1 : -1
  const hop = Math.sin(Math.PI * u)
  // Every fourth bar he goes round once.
  const spin = n % 8 >= 6 ? ease((beat % 8 - 6) / 2) * TAU : 0
  const high: V3 = [0.2, 0.5 + 0.85 * hop, 0.72], low: V3 = [0.42, 0.12 - 0.2 * hop, 0.62]
  const flip = ([x, y, z]: V3): V3 => [x, y, -z], laughs = n % 4 > 1
  toward(p, ease((age - 0.95) / 0.15), {
    ...(laughs ? FACES.joy : { ...FACES.glad, wide: 0.4 }),
    hands: left > 0 ? [flip(low), high] : [flip(high), low], yaw: US - 0.3 * left * hop - spin, hips: US - spin,
    side: 0.2 * left * hop, up: 0.52 + 0.16 * hop, cock: -0.24 * left * hop, shell: 0.1 * hop, wag: 1,
    mouth: 0.75,
    feet: left > 0 ? [[0.1, 0.078, -0.24], [0.16, 0.078 + 0.36 * hop, 0.42]] : [[0.16, 0.078 + 0.36 * hop, -0.42], [0.1, 0.078, 0.24]],
  })
}

/** Curled up on top of the cheese; his back goes up and down. `t` is how long already. */
function asleep(t: number): Pose {
  const breath = 0.5 - 0.5 * Math.cos(t * 1.9)
  return { ...standing(), up: 0.54 + 0.03 * breath, coil: 0.75 - 0.32 * breath, yaw: -1.15, hips: -1.15, roll: -0.35,
    turn: -0.35, nod: -0.02, cock: 0.3, slip: -0.16, shell: -0.04, hands: pair(0.62, -0.2, 0.2), feet: pair(0.26, 0.08, 0.36),
    shut: 1, ears: -0.6, lift: -0.6, curl: 1.15, wag: 0.05, bubble: Math.max(0, breath * (1 - 0.3 * Math.sin(t * 1.9))) }
}
/** In the pause he sits down, and there is a crumb. */
const resting = (t: number): Pose => {
  const p: Pose = { ...standing(), yaw: -1.2, hips: -1.2, coil: 0.2, feet: pair(0.62, 0.1, 0.27), toes: [0.9, 0.9] }
  toward(p, 1, { ...eating(t), crumb: 1 - ((t % 5) / 5) * 0.75 })
  return p
}

/** On his wheel or beside it. */
export function riding(s: State): Pose {
  if (s.course === 'test') return tee()
  if (s.menu?.kind === 'title') return asleep(s.menu.age / 60)
  if (s.menu?.kind === 'pause') return resting(s.menu.age / 60)
  const p = standing()
  Object.assign(p, FACES.calm)
  trot(p, s)
  if (!s.goal) overGap(p, s)
  // Turned round to brake, he pushes against it.
  const turn = ease(s.turn)
  toward(p, turn, { yaw: -2.84, turn: 0.37, hips: -Math.PI, roll: -0.42, fore: -0.1, nod: 0.12, shut: 0.55, curl: 0.8, ears: -0.4 })
  toward(p, turn * clamp(Math.abs(s.speed)), { hands: pair(0.92, 0.16, 0.34) })
  if (!s.goal) wobble(p, s)
  if (Math.abs(s.speed) < 0.3) waiting(p, s.still)
  phew(p, (s.tick - s.save) / 60)
  // Ducked, the helmet comes down over his eyes.
  toward(p, ease(s.charge), { coil: 1, slip: -0.34, shell: -0.13, nod: -0.05, hands: pair(-0.2, 0.02, 0.6), roll: -0.3 })
  if (s.air > 0) flying(p, s)
  // Down again: he gives, and the helmet arrives after him.
  const since = (s.tick - s.landed) / 60
  const give = Math.sin(TAU * clamp(since / 0.32)) * (1 - clamp(since / 0.32))
  p.coil += 0.62 * give
  p.up -= 0.13 * give
  const hops = since < 0.26 ? 0.42 * 4 * (since / 0.26) * (1 - since / 0.26) : since < 0.4 ? 0.1 * Math.sin(Math.PI * (since - 0.26) / 0.14) : 0
  p.shell += hops + 0.08 * ease(1 - (s.tick - s.thud) / 8)
  p.up -= 0.1 * ease(1 - (s.tick - s.thud) / 9)
  // Woken at the title: up with a start, and a stretch of nothing.
  const up = (s.tick - s.woke) / 60
  if (up < 0.6) {
    toward(p, 1 - ease(up / 0.12), { ...asleep(0), bubble: 0 })
    toward(p, between(up, 0.04, 0.5, 0.1), { up: 0.54 + 0.4 * Math.sin(Math.PI * clamp(up / 0.4)), yaw: -1.35, turn: -0.3, nod: 0.2,
      wide: 1, ears: 1, mouth: 0.4, shell: 0.25, hands: pair(0.25, 0.7, 0.8), curl: 0, lift: 1.4 })
  }
  // Just back on it, he still sees stars.
  toward(p, 1 - ease((s.tick - s.reset - 8) / 22), { dizzy: 1, cock: 0.3 * Math.sin((s.tick - s.reset) / 5), slip: 0.2 })
  honoured(p, s)
  sentenced(p, s)
  if (s.goal) dancing(p, (s.tick - s.goalTick!) / 60)
  return p
}
