import { atIn, mix3, mul, turned, within, type Frame } from '../deadwatch/ending/mesh'
import { FACES } from '../world/hero/faces'
import { along, missed, passes } from './arcs'
import { courseOf, slope, STEEP, tilt } from './course'
import { clamp, ease, mix, TAU } from './math'
import { perch, spotAt } from './model'
import { between, helpless, pair, riding, standing, tee, toward, US, type Pose } from './pose'
import { T } from './tuning'
import type { Fall, State } from './types'

// The acting of a fall, in five beats: he hangs there and looks at you; he goes; something silly has him, and throws him back;
// he sits and sees stars; the cheese comes in from behind, mouth open, and he is on it again before he knows. Down a long way
// he lies back and waits. arcs.ts says where both are, this says how.

/** Everything that can kick kicks. */
const kicking = (t: number): Partial<Pose> => ({
  ...FACES.scream, yaw: -1.15, hips: -0.7, turn: -0.2, nod: 0.2, cock: 0, ears: 1, shell: 0.2, slip: 0.1, curl: 0.1, lift: 1.5, wag: 1, coil: 0,
  hands: [[0.3 + 0.25 * Math.sin(t * 27), 0.95, -0.8], [0.3 - 0.25 * Math.sin(t * 27), 0.95, 0.8]],
  feet: [[0.1 + 0.5 * Math.sin(t * 31), 0, -0.3], [0.1 - 0.5 * Math.sin(t * 31), 0, 0.3]], toes: [0.4, 0.4],
})
/** Folded up: on his back in something, his hands and feet in the air. */
const folded: Partial<Pose> = { ...FACES.ouch, yaw: -0.5, hips: -0.4, coil: 0.9, nod: -0.25, shell: 0, slip: 0, ears: -0.7,
  hands: pair(1.02, 0.4, 0.5), feet: pair(0.98, 0.5, 0.36), toes: [1.2, 1.2], curl: -0.2, lift: -3.3 }
/** Hugging his knees, so that he goes round. */
const ball: Partial<Pose> = { ...FACES.ouch, yaw: -0.5, hips: -0.5, coil: 0.55, nod: -0.4, turn: -0.2, shell: 0.03, slip: 0, ears: -0.8,
  hands: pair(0.66, -0.22, 0.34), feet: pair(0.5, 0.2, 0.25), toes: [0.4, 0.4], wag: 0.6 }
/** Arms and legs out: on the canvas, or flat against the junk. */
const star: Partial<Pose> = { ...FACES.alarm, yaw: US, hips: US, coil: 0, turn: 0, nod: 0, cock: 0,
  wide: 1, mouth: 0.45, you: 1, ears: 0.4, shell: 0, slip: 0.06, hands: pair(0.1, 0.72, 1.02), feet: pair(0.05, -0.05, 0.74), toes: [0, 0], curl: 0.5, lift: 1.7, wag: 0 }
/** Thrown up by his belly, everything else comes after. */
const hanging: Partial<Pose> = { ...FACES.alarm, yaw: -0.7, hips: -0.5, coil: 0, wide: 0.6, mouth: 0.3, nod: 0.5, turn: 0, ears: -1, shell: 0.12, slip: 0.3,
  hands: pair(-0.75, 0.7, 0.55), feet: pair(-0.62, 0.1, 0.3), toes: [-0.6, -0.6], curl: 0, lift: -0.2, wag: 0.4 }
/** Sat down, and stars. */
const dizzy = (t: number): Partial<Pose> => ({ ...FACES.unsure, yaw: -0.95, hips: -0.8, coil: 0.12, roll: 0.1,
  turn: 0.35 * Math.sin(t * 9), cock: 0.3 * Math.cos(t * 9), nod: 0,
  dizzy: 1, mouth: 0.22, ears: -0.4, shell: 0, slip: 0.16, hands: pair(0.2, -0.2, 0.66), feet: pair(0.68, 0.2, 0.3),
  toes: [1.1, 1.1], curl: 1, lift: 1.5, wag: 0.1 })
/** Something has come down behind him. */
const startled: Partial<Pose> = { ...FACES.scream, yaw: US, hips: -0.4, coil: 0, roll: 0, dizzy: 0, mouth: 0.8, turn: -0.3, nod: 0.3, cock: 0, ears: 1, shell: 0.3, slip: 0.1,
  hands: pair(0.2, 0.9, 0.95), feet: pair(0.1, 0.1, 0.36), toes: [-0.5, -0.5], curl: 0, lift: 0.8, wag: 0 }

/** On his back in mid-air, his paws behind the helmet, one leg over the other, and waits for it to be over. */
function lounging(t: number, yawn: number): Pose {
  // The foot that is up keeps time.
  const beats = Math.sin(t * 10)
  const p: Pose = { ...standing(), ...FACES.calm, yaw: -0.8, hips: -0.7, turn: -0.4, nod: 0.12, hands: pair(-0.24, 0.86, 0.5), arms: 1.5,
    feet: [[0.16, -0.36, -0.14], [0.6, -0.12, 0.02 + 0.05 * beats]], toes: [1.2, 0.7 + 0.45 * beats],
    shut: 0.6, mouth: 0.1, ears: -0.2, curl: 0.9, lift: 0.3, wag: 0.4, shell: 0.06, slip: 0.1 }
  toward(p, yawn, { mouth: 1.2, shut: 1, nod: 0.45, cock: 0.2 })
  p.hands[1] = mix3(p.hands[1], [0.95, 0.42, 0.3], yawn)
  return p
}

/** How he holds himself: the pose, how far he has turned over (+ backwards), turned aside, how much he lies, how flat he is, and
 * how much he sits on the way, tilted with it. */
interface Held { p: Pose; roll: number; yaw: number; low: number; flat: number; sits: number }
/** Grandma has him on her lap; everything else on his back, and the canvas flat out. */
const rests = (f: Fall) => f.by === 'grandma' ? 0.55 : f.by === 'canvas' ? 1.2 : 1.05

/** Over the edge, `t` seconds after he hung there. */
function goes(h: Held, f: Fall, t: number) {
  const { p } = h
  const wall = f.by === 'junk'
  const u = (t - f.hang) / (f.hit - f.hang)
  if (f.kind !== 'slip') {
    // Down a long way he lies back; he yawns just as he goes through Grandma's arms.
    const lies = ease((t - f.hang) / 0.32)
    const yawn = missed(f) ? between(t, f.hang + 0.35, passes(f) + 0.35, 0.18) : 0
    Object.assign(p, mixed(p, lounging(t, yawn), ease((t - f.hang) / 0.3)))
    // Onto the car he sits down, onto the canvas he lets himself fall.
    h.roll = mix(h.roll, f.by === 'canvas' ? 1.2 : mix(1.2, 0.5, ease((u - 0.9) / 0.1)), lies) + 0.1 * Math.sin(t * 3)
    h.yaw = -0.35 * ease(u * 4)
    toward(p, ease((u - 0.86) / 0.12), f.by === 'canvas' ? star : folded)
    return
  }
  toward(p, ease(u / 0.25), kicking(t))
  // Head first and round onto his back; whoever tips backwards is nearly there.
  h.roll = mix(h.roll, wall ? 0 : f.side > 0 ? rests(f) - TAU : rests(f), ease(u * 1.08))
  toward(p, ease((u - 0.8) / 0.2), wall ? star : f.by === 'umbrella' || f.by === 'grandma' ? { hands: pair(0.8, 0.3, 0.5), coil: 0.4 } : folded)
  h.low = wall ? 0 : ease((u - 0.6) / 0.4)
}

/** It has him. */
function caught(h: Held, f: Fall, t: number) {
  if (f.by === 'junk') {
    toward(h.p, 1, star)
    // It hurts for a moment; then he looks at you, and slides down it.
    toward(h.p, 1 - ease((t - f.hit - 0.08) / 0.05), { ...FACES.ouch, mouth: 0.9, grit: 0 })
    h.roll = 0.12 * ease(((t - f.hit) / (f.leaves - f.hit) - 0.4) / 0.6)
    h.flat = 1
    return
  }
  toward(h.p, 1, f.by === 'canvas' ? star : folded)
  if (f.by === 'grandma') toward(h.p, 1, { ...FACES.sheepish, wide: 0.6, mouth: 0.2 })
  h.roll = rests(f)
  h.yaw = f.kind === 'slip' ? 0 : -0.35
  h.low = 1
}

/** And throws him back. */
function flung(h: Held, f: Fall, t: number, grade: number) {
  const { p } = h
  const wall = f.by === 'junk'
  const u = (t - f.leaves) / (f.seat - f.leaves)
  h.low = 1 - ease(u / 0.2)
  if (f.by === 'canvas') {
    // Up like a wet towel, slowly over, and down with everything kicking.
    toward(p, 1, star)
    toward(p, ease(u / 0.12), hanging)
    toward(p, ease((u - 0.5) / 0.12), kicking(t))
    h.roll = mix(1.2, 1.35, ease(u / 0.3)) + (TAU - 1.35) * ease((u - 0.38) / 0.5)
  } else {
    toward(p, 1, wall ? star : folded)
    toward(p, ease(u / 0.15), ball)
    toward(p, ease((u - 0.1) / 0.15), { curl: 0.2, lift: 0.4 })
    const turns = f.by === 'ox' || f.by === 'grandma' ? 2 : 1
    h.roll = wall ? mix(0.12, TAU, ease(u * 1.05)) : mix(rests(f), TAU * turns, ease(u * 0.95 + 0.02))
    h.flat = wall ? 1 - ease(u / 0.14) : 0
  }
  toward(p, ease((u - 0.8) / 0.18), dizzy(t))
  h.sits = ease((u - 0.8) / 0.2)
  h.roll += grade * h.sits
}

/** He sits. Then there is a cheese behind him. */
function sat(h: Held, f: Fall, t: number, grade: number) {
  const { p } = h
  h.roll = grade
  h.sits = 1
  toward(p, 1, dizzy(t))
  p.coil += 0.7 * Math.sin(Math.PI * clamp((t - f.seat) / 0.16))
  // It comes down on his helmet; or it goes over his head, and he ducks.
  if (f.onHead) p.coil += 0.9 * between(t, f.seat + 0.07, f.scoop, 0.05)
  else toward(p, between(t, f.scoop - 0.17, f.scoop - 0.02, 0.05),
    { roll: -0.3, coil: 0.7, nod: -0.3, lift: 0.3, hands: pair(0.3, 0.02, 0.6) })
  p.coil = clamp(p.coil)
  toward(p, ease((t - f.scoop + 0.05) / 0.06), startled)
  toward(p, ease((t - f.last + 0.08) / 0.08), { ...standing(), dizzy: 1, coil: 0.5, wide: 0, slip: 0.2 })
}

function held(s: State, f: Fall): Held {
  const t = f.time
  const { tip } = perch(s.lean)
  const grade = Math.atan(slope(courseOf(s), f.to))
  const h: Held = { p: standing(), roll: mix(-tip, -0.3 * tip, ease(t / f.hang)), yaw: 0, low: 0, flat: 0, sits: 0 }
  // He hangs there, and looks at you.
  toward(h.p, 1, helpless())
  h.p.feet = pair(0.02, 0.02 - 0.1 * ease(t / 0.1), 0.2)
  if (t < f.hang) return h
  if (t < f.hit) goes(h, f, t)
  else if (t < f.leaves) caught(h, f, t)
  else if (t < f.seat) flung(h, f, t, grade)
  else sat(h, f, t, grade)
  return h
}
const mixed = (a: Pose, b: Pose, u: number): Pose => {
  const p = { ...a }
  toward(p, u, b)
  return p
}

/** How high over the way he is by the end: up onto the wheel as it comes in under him, and a little higher first. */
function hop(f: Fall) {
  const u = clamp((f.time - f.scoop + 0.05) / (f.last - f.scoop + 0.05))
  return perch(0).up * (1 - (1 - u) ** 3) + 0.85 * Math.sin(Math.PI * u)
}

/** Where he is in a fall and how he lies, and where his cheese is. The foot of the frame is the ground under him. */
export function tumbling(s: State, f: Fall): { foot: Frame; pose: Pose; wheel: Frame; angle: number } {
  const t = f.time
  const a = along(f.mouse, t)
  const w = along(f.wheel, t)
  const wheel = rolling(s, f)
  const hub = turned(spotAt([w.turn, w.out, w.up + (1.02 + 0.16 * Math.abs(Math.sin(wheel.tilt))) * s.radius]), w.turn + wheel.yaw, wheel.tilt)
  if (f.kind === 'up') return { foot: within(hub, turned([0, 0.985 * s.radius, 0], 0)), pose: thrown(t), wheel: hub, angle: wheel.angle }
  if (f.by === 'void') {
    // As stiff as he came.
    const still = f.time < f.leaves ? perch(s.lean) : perch(0)
    const foot = within(turned(spotAt([a.turn, a.out, a.up]), a.turn, still.tilt * 0.15), turned([0, 0, 0], 0, 0, -still.tip))
    return { foot, pose: tee(), wheel: hub, angle: wheel.angle }
  }
  const h = held(s, f)
  const o = spotAt([a.turn, a.out, a.up])
  // On the wheel he leans over from his feet; off it he turns about his middle.
  const { tip, tilt: over } = perch(s.lean)
  const leaning = turned(o, a.turn, over * 0.15)
  const middle = mix(0.9, 0.5, h.low)
  const from = atIn(leaning, [0.9 * Math.sin(tip), 0.9 * Math.cos(tip), 0])
  const boards = Math.atan(tilt(courseOf(s), f.to) * STEEP)
  // Turned about his middle on a slope he would sit in it, and not on it.
  const slopes = h.sits * middle * (1 / Math.cos(boards) / Math.cos(Math.atan(slope(courseOf(s), f.to))) - 1)
  // Up and onto the wheel, or as high as it is where it comes in under him.
  const off = Math.max(0, Math.hypot((w.turn - a.turn) * a.out, w.out - a.out) - 0.35)
  const rides = off < 1 ? w.up - a.up + 1.02 + 0.98 * Math.sqrt(1 - off * off) : 0
  const up = slopes + (t > f.scoop - 0.05 ? Math.max(hop(f), t > f.scoop ? rides : 0) : 0)
  const at = mix3(from, [o[0], o[1] + up + middle, o[2]], ease(t / 0.24))
  const across = over * 0.15 * (1 - ease(t / f.hang)) + h.sits * boards
  const lying = within(turned(at, a.turn + h.yaw, across), turned([0, 0, 0], 0, 0, h.roll))
  const foot = within(lying, turned([0, -middle, 0], 0))
  // Flat as a stamp: thin towards us, larger, and at first larger still.
  const k = 1 + (0.2 + 0.4 * Math.exp(-(t - f.hit) * 16) * Math.cos((t - f.hit) * 40)) * h.flat
  const flat = h.flat ? { o: foot.o, x: mul(foot.x, k), y: mul(foot.y, k), z: mul(foot.z, 1 - 0.85 * h.flat) } : foot
  return { foot: flat, pose: h.p, wheel: hub, angle: wheel.angle }
}
/** The canvas has thrown him up the well: the best thing that has happened to him today. */
function thrown(t: number): Pose {
  const p = standing()
  const wave = Math.sin(t * 15) * 0.14
  toward(p, 1, { ...FACES.joy, yaw: -1.2, turn: -0.4, nod: 0.3, mouth: 0.85, ears: -0.8, curl: 0.2, wag: 1, shell: 0.12,
    hands: [[0.1, 1.28 + wave, -0.84], [0.1, 1.28 - wave, 0.84]] })
  return p
}

/** Its turning: with the missing wedge first like a mouth as it lands behind him, and at the end as the rules will have it. */
function rolling(s: State, f: Fall) {
  const t = f.time
  const lands = f.scoop - 0.03
  if (f.kind === 'up') return { angle: s.angle + t * 9, tilt: Math.sin(t * 5) * 0.25, yaw: 0 }
  if (f.by === 'void') return { angle: t < f.leaves ? s.angle : f.to + T.phase, tilt: t < f.leaves ? s.lean * 0.75 : 0, yaw: 0 }
  // The wedge points up the way at three quarters of a turn.
  const mouth = 0.75 * TAU
  const loose = 1 - ease((t - f.seat + 0.1) / Math.max(0.05, lands - f.seat))
  const from = s.angle + Math.round((mouth - s.angle) / TAU - 2) * TAU
  const start = s.angle - from
  const bites = 0.3 * Math.sin((t - lands) * 34) * clamp((t - lands) / 0.04) * (1 - ease((t - f.scoop - 0.06) / 0.05))
  const end = mouth + (((f.to + T.phase - mouth) % TAU) + TAU) % TAU
  const angle = t < lands ? mix(start, mouth, clamp(t / (lands - 0.1))) : mix(mouth, end, ease((t - f.scoop - 0.04) / (f.last - f.scoop - 0.04))) + bites
  const topple = s.lean * 0.75 * (1 - ease(t / (f.hang + 0.1)))
  return { angle, tilt: topple + Math.sin(t * 7) * 0.9 * loose * ease((t - f.hang) / 0.3), yaw: Math.sin(t * 4.3) * 0.5 * loose * ease((t - f.hang) / 0.3) }
}

/** How he holds himself now, whatever he is doing. */
export const poseOf = (s: State): Pose => !s.fall ? riding(s) : tumbling(s, s.fall).pose
