import { add, atIn, box, FLOATS, hex, mix3, Sink, stamp, turned, within, WORLD, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { cheese, spin } from './cheese'
import { courseOf, slope, STEEP, tilt } from './course'
import { dip } from './engine'
import { clamp, ease, mix, TAU } from './math'
import { point } from './model'
import { mouse } from './mouse'
import { flamingo, missingMouse, missingText } from './props/bugs'
import { tumbling } from './rider'
import { has } from './state'
import { write } from './strokes'
import { at } from './toys'
import { STUFF, type Bug, type State } from './types'

// What the bugs make of him and his wheel. Any of them can be on together, so each changes its own part: which way the two
// lie, how big they are, and what is drawn in their places. litter.ts has what the bugs leave lying about, glitcheye.ts what
// they do to the eye.

const HIS: readonly Bug[] = ['cubeWheel', 'cheeseShrinks', 'mouseMissing', 'mouseWalks', 'mouseGiant', 'cannotFall', 'tipsAlone', 'flamingos']
const GIANT = 2.6
const ink = hex(0x302035)

const made = (build: (m: Sink) => void) => {
  const part = new Sink()
  build(part)
  return part
}
const bird = made((m) => flamingo(m))
const board = (...text: string[]) => made((m) => {
  missingMouse(m)
  write(m, at(WORLD, [missingText[0], missingText[1], missingText[2] + 0.02]), text, 0.07, ink, 0.55)
})
const missing = board('MOUSE IS', 'MISSING')
const still = board('STILL', 'MISSING')
/** A cube of cheese: wax on the four sides it rolls on, and a face like the wheel's on the other two. */
const cube = made((m) => {
  const R = 0.84
  box(m, WORLD, [R, R, 0.8], hex(0xff293c), STUFF.gloss)
  for (const side of [-1, 1]) {
    m.room(6)
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]])
      m.corner(x * R * 0.9, y * R * 0.9, side * 0.815, 0, 0, side, [x * 0.74, y * 0.74, side], STUFF.cheese)
  }
})

/** Moves every corner drawn since `from`. */
function bent(m: Sink, from: number, to: (p: V3) => V3) {
  for (let i = from; i < m.n; i += FLOATS) {
    const p = to([m.data[i], m.data[i + 1], m.data[i + 2]])
    for (const k of [0, 1, 2]) m.data[i + k] = p[k]
  }
}
/** So much along each axis of the frame, from its place. */
const swell = (f: Frame, [a, b, c]: V3) => (p: V3): V3 => {
  const d: V3 = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  const by = (n: V3) => d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
  return atIn(f, [by(f.x) * a, by(f.y) * b, by(f.z) * c])
}

/** A cube does not turn evenly: it lies on its side, heaves itself over the corner and slams down on the next. */
function tumbled(s: State, angle: number) {
  const q = Math.PI / 2
  const k = Math.floor(angle / q)
  const u = angle / q - k
  const fallen = u < 0.42 ? 0 : ((u - 0.42) / 0.58) ** 1.7
  // Standing, it lies.
  return (k + mix(Math.round(fallen), fallen, ease(Math.abs(s.speed) / 0.9))) * q
}

/** How much higher his head is than it should be (effects.ts). */
export const taller = (s: State) => (has(s, 'mouseGiant') ? 1.95 * (GIANT - 1) - 0.95 : 0) - 2 * (1 - s.radius)

interface Pose { wheel: Frame; angle: number; foot: Frame }

/** How far over they lie, 0 to 1: more than any lean one can still save. */
const laid = (s: State) => ease((Math.abs(s.lean) * 0.75 - 0.75) / 0.6)

function rides(s: State): Pose {
  const c = courseOf(s)
  const [r, h] = [s.radius, 0.485]
  const lean = s.lean * 0.75
  const flat = laid(s)
  const g = s.air ? 0 : Math.atan(slope(c, s.x))
  const isCube = has(s, 'cubeWheel')
  const angle = isCube ? tumbled(s, s.angle) : s.angle - g
  // Each time a cube comes down he hops, and lands as it heaves itself up again.
  const thud = (s.tick - s.thud) / 60
  const hop = isCube && !s.air && thud < 0.26 ? Math.sin((thud / 0.26) * Math.PI) * 0.34 * clamp(s.speed / 3) : 0
  const stands = isCube ? 0.84 * r * (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)))
    : (1.02 + Math.abs(lean) * 0.21 - dip(s.angle) * 0.162) * r
  const rise = mix(stands, (Math.cos(lean) + h * Math.abs(Math.sin(lean))) * r, flat)
  // Keeling over he turns about the edge of the wheel, sliding it slips away under him.
  const aside = s.odd.faint === null ? 0 : Math.sign(lean) * (h * (1 - Math.cos(lean)) + Math.abs(Math.sin(lean))) * r
  const base = turned(point(c, s.x, s.height, s.z), c.shape.bearing(s.x), Math.atan(tilt(c, s.x) * STEEP) * flat, g * flat)
  // Keeling over he turns as a coin does, so that one sees his face and not the soles of his feet.
  const way = (s.odd.faint === null ? s.odd.way : s.odd.side < 0 ? -1.15 : -1.95) * flat
  const wheel = within(base, turned([aside * Math.sin(way), rise, aside * Math.cos(way)], way, lean))
  const tip = clamp(s.lean, -1, 1) * 0.8 * (1 - flat)
  const bob = Math.sin(s.tick * 0.36) * 0.15 * ease((Math.abs(tip) - 0.27) / 0.4)
  const top = isCube ? mix(stands, 0.84 * r, flat) : 0.985 * r
  const foot = within(wheel, turned([tip * 0.55, top + hop - tip * tip * 0.12, 0], 0, -lean * 0.85 * (1 - flat), -tip + bob))
  return { wheel, angle, foot }
}

/** On foot, and the wheel wherever it has got to; it hops when he stands, it is so glad. */
function walks(s: State): Pose {
  const c = courseOf(s)
  const w = s.loose!
  const on = ease(s.walking)
  const g = Math.atan(slope(c, s.x))
  const from = rides({ ...s, lean: 0 })
  const glad = (1 - ease(Math.abs(s.speed) / 0.8)) * Math.abs(Math.sin(s.tick * 0.2)) * 0.16
  const angle = has(s, 'cubeWheel') ? tumbled(s, w.angle) : w.angle
  const lies = has(s, 'cannotFall') ? s.lean * 0.75 : Math.sin(s.tick * 0.1) * 0.12 * on
  const rise = Math.cos(lies) * s.radius + 0.485 * Math.abs(Math.sin(lies))
  const wheel = turned(point(c, w.x, w.height + rise + glad * on, w.z), c.shape.bearing(w.x) + s.odd.way * laid(s), lies)
  // A sign has no legs: it hops.
  const hops = has(s, 'mouseMissing') && !s.air ? Math.abs(Math.sin(s.gait * 0.32)) * 0.42 * ease(Math.abs(s.speed) / 1.5) : 0
  const down = point(c, s.x + 0.4, s.height + Math.sin(on * Math.PI) * 0.75 + hops, s.z)
  const stiff = s.odd.faint === null ? 0 : s.lean * 0.75
  const foot = turned(mix3(from.foot.o, down, on), c.shape.bearing(s.x), stiff, g)
  return { wheel, angle, foot }
}

function wheel(m: Sink, s: State, { wheel, angle }: Pose, squash: number) {
  const from = m.n
  const f = within(wheel, spin(angle))
  if (has(s, 'cubeWheel')) stamp(m, cube, f, s.radius)
  else {
    cheese(m, f, false)
    if (s.radius < 1) bent(m, from, swell(f, [s.radius, s.radius, s.radius]))
  }
  if (squash >= 1) return
  // As if it had no air left in it.
  const under: Frame = { ...WORLD, o: add(wheel.o, [0, 1, 0], -s.radius) }
  bent(m, from, swell(under, [1.2 - squash * 0.2, squash, 1.2 - squash * 0.2]))
}

/** Where the top of his helmet is from his feet. */
const crown = (s: State): V3 => [0.12, 1.93 - 0.5 * ease(s.charge), 0]

function him(m: Sink, s: State, foot: Frame) {
  const from = m.n
  if (has(s, 'mouseMissing')) {
    // Whoever stands and waits for him, or has just fallen: the sign turns round once, and says it again.
    const waits = s.still > 2.4
    const since = s.reset > 0 ? (s.tick - s.reset) / 60 : 99
    const spin = waits ? ease((s.still - 2.4) / 0.45) : since > 2.6 ? ease((since - 2.6) / 0.45) : 0
    stamp(m, (waits ? spin > 0.5 : since < 2.6 || (since < 3.1 && spin < 0.5)) ? still : missing, at(foot, [0, -0.06, 0], spin * TAU - 0.3), 0.86)
  } else mouse(m, foot, s)
  if (has(s, 'flamingos')) for (let i = 0; i < s.odd.birds; i++) {
    const [x, z] = [[0, 0], [-0.3, 0.3], [0.26, -0.26], [-0.28, -0.32]][i]
    const head = has(s, 'mouseMissing') ? [0, 2.46, 0] as V3 : crown(s)
    // They nod with every step, each a little later than the one before.
    stamp(m, bird, at(foot, add(head, [x, -Math.hypot(x, z) * 0.35, z]), -0.5 + i * 0.7, 0,
      Math.sin(s.tick * 0.3 - i) * 0.09 + s.lean * 0.3), 0.4 - i * 0.03)
  }
  if (has(s, 'mouseGiant')) bent(m, from, swell(foot, [GIANT, GIANT, GIANT]))
}

/** Asleep on his side: three Zs go up from him, one after the other. */
function snores(m: Sink, s: State, foot: Frame) {
  const c = courseOf(s)
  const from = atIn(foot, [0.3, 1.5, 0])
  const f = turned(from, c.shape.bearing(s.x) - 0.4, -0.37)
  for (let i = 0; i < 3; i++) {
    const u = (s.tick / 170 + i / 3) % 1
    write(m, at(f, [0.3 + u * 1.1 + Math.sin(u * 9) * 0.12, 0.7 + u * 3, 1], 0, 0, Math.sin(u * 7 + i) * 0.25), ['Z'],
      0.05 + 0.09 * u * (1 - ease((u - 0.85) / 0.15)), hex(0xffffff), 0.8)
  }
}

/** Draws the two as the bugs have them. False when none of them changes them. */
export function glitched(m: Sink, s: State): boolean {
  if (!HIS.some((b) => has(s, b))) return false
  const pose = s.fall ? tumbling(s, s.fall) : s.loose ? walks(s) : rides(s)
  const flat = s.fall ? 0 : laid(s)
  // The wheel under a giant gives, with each of his steps a little more.
  const pressed = has(s, 'mouseGiant') && !s.fall && !s.loose ? mix(0.5 + 0.06 * Math.cos(s.gait * 2), 1, flat) : 1
  // How much lower he stands on it than on a whole one.
  const sunk = pressed < 1 ? 2 * s.radius * (1 - pressed) : s.fall?.kind === 'up' ? 2 * (1 - s.radius) : 0
  const foot = sunk ? { ...pose.foot, o: add(pose.foot.o, [0, 1, 0], -sunk) } : pose.foot
  wheel(m, s, pose, pressed)
  // Lying there he thinks nothing of it: no trotting, no waving of arms, and soon his eyes are shut (mouse.ts blinks at 154).
  const fainted = s.odd.faint !== null
  const lies = fainted || (s.odd.flat > 0 && !s.loose)
  const asleep = fainted ? flat > 0.5 : lies && s.odd.flat > 0.8
  him(m, lies || s.loose ? { ...s, lean: 0, ...(lies && { speed: 0 }), ...(asleep && { tick: 154 }) } : s, foot)
  if (lies && s.odd.flat > 1.2 && !s.fall) snores(m, s, foot)
  return true
}
