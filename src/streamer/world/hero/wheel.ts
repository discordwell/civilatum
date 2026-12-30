import { add, atIn, cross, dirIn, dot, hex, len, mix3, mul, stamp, sub, turned, unit, within } from '../../deadwatch/ending/mesh'
import { cheese, spin } from '../../roll/cheese'
import { cube } from '../../roll/glitches'
import { local } from '../../roll/head'
import { clamp, ease, mix, wrap } from '../../roll/math'
import { bodyOf as chestOf, headOf } from '../../roll/mouse'
import { between, pair, standing, toward, type Pose } from '../../roll/pose'
import { lathe } from '../../roll/props/kit'
import { T } from '../../roll/tuning'
import { bodyOf } from '../ride/body'
import type { Frame, Shot, Sink, State, V3, Wheel, World } from '../types'
import { bird } from './bird'
import { bearing, ground, part, relative, scale, size } from './frame'
import { eachFrame, type HeroFrames } from './props'
import { buoy } from './water'
import { drawStuck, roundAt } from '../isle/pocket/draw'
import { mouse } from './mouse'
import { grown } from './splat'
import { afoot, cubeHigh, giant, GIANT, sign, tumbled } from './odd'
import { bone, bounds } from './bones'

/** Nobody has bitten it, and nobody has drawn the holes: a yellow cylinder. */
const blank = part(m => lathe(m, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] },
  [[-0.49, 0.98], [-0.47, 1], [0.47, 1], [0.49, 0.98]], hex(0xffcf33), 44))
const spread = 1.16, squash = 0.45

export function drawWheel(m: Sink, s: State, hub: Frame, radius: number) {
  drawStuck(m, s, hub, radius)
  if (s.bugs.includes('cubeWheel')) return stamp(m, cube, hub, radius)
  const grey = s.style === 'grey' || (!s.style && (s.map === 'grey' || s.map.startsWith('mouseGame')))
  const whole = s.ride.kind === 'wheel' && s.ride.whole
  const f = scale(hub, radius)
  if (grey) return whole ? stamp(m, blank, hub, radius) : cheese(m, f, true)
  bone(m, f, whole ? 'whole' : 'wheel')
  bounds(m, f, 1, 1, 0.51)
}

/** The eye is behind him, and there his tail is: when he turns round it goes down, or it lies across his face. */
const LOW = -0.75
/** What his body does by itself (ride/body.ts): it goes where the key says before the cheese does, head and arms against it. Says how far he has turned round to whoever looks on, 0 to 1. */
function throws(p: Pose, s: State, r: Wheel, eye: number): number {
  const { over, fore, squash, glee, look = 0 } = bodyOf(s)
  p.side += over * 0.62
  p.cock -= over * 0.5
  p.roll -= fore * 0.34
  // About to go over his arms do something of their own (watchOut).
  const calm = 1 - 0.85 * clamp(r.danger * 6)
  const turns = look * calm
  // Deep in a bend that holds he looks round at you: did you see that?
  const proud = r.air ? 0 : ease((Math.abs(r.lean) - 0.37) / 0.1) * clamp((Math.abs(r.v) - 5) / 3) * calm
  const arms = calm * (1 - 0.85 * Math.max(clamp(look * 1.7), proud))
  const arm = (i: 0 | 1): V3 => {
    const d = i * 2 - 1, away = Math.max(0, -over * d) * arms, along = Math.max(0, over * d) * arms
    const [x, y, z] = p.hands[i]
    // Out to a place within reach, not on top of where balancePose has them already: his body leans too, and that lifts them again.
    const out = clamp(away * 1.4)
    return [x - fore * 0.3, mix(y, 0.6, out) - along * 0.12, mix(z, d * 1.5, out) - d * along * 0.16]
  }
  p.hands = [arm(0), arm(1)]
  p.lift += Math.abs(over) * 0.3
  // The faster, the more the wind has him: low, forward, everything on him blown back.
  if (!r.air) toward(p, 0.88 * clamp((Math.abs(r.v) - 4.5) / 8.5), { roll: -0.62, up: 0.62, fore: 0.1, nod: 0.5, ears: -1, shut: 0.35, curl: 0.12, lift: -0.05, wag: 1, slip: 0.12,
    hands: [[-0.55, 0.05, -0.8], [-0.55, 0.05, 0.8]] })
  p.mouth = Math.max(p.mouth, glee * 0.8)
  p.ears += glee * 0.3
  toward(p, proud, { yaw: eye * 0.34, turn: eye * 0.42, nod: 0.3, mouth: 0.72, shut: 0.1, ears: 0.1, lift: LOW })
  // And after everything that went well, and over his shoulder now and then.
  // The ears first, then the head, the shoulders last.
  toward(p, ease(turns * 2.6), { ears: 0.5 })
  toward(p, ease(turns * 1.7), { turn: eye * 0.52, nod: 0.36, cock: 0.12 * Math.sign(eye), shut: 0, mouth: 0.25 + 0.5 * glee, lift: LOW })
  toward(p, ease(turns * 1.7 - 0.7), { yaw: eye * 0.4 })
  // The arm on your side swings below his chin; lying away from you it would be the higher one, and there it trails behind him.
  const near = eye < 0 ? 1 : 0, d = near * 2 - 1, [x, y, z] = p.hands[near], away = clamp(-r.lean * d * 5)
  const rests: V3 = [mix(0.26 + x * 0.2, -0.55 + x * 0.12, away), mix(-0.3, 0.12, away) + y * 0.2, mix(z * 0.8, d * 0.8, away)]
  if (!r.air) p.hands[near] = mix3(p.hands[near], rests, ease(Math.max(turns, proud) * 2.4))
  if (r.twirl != null) runs(p, r.twirl, s.tick)
  if (squash > 0) toward(p, clamp(squash), { coil: 0.95, up: 0.46, shut: 0.9, ears: -0.6, hands: pair(0.17, 0.72, 1.14) })
  else p.up -= squash * 0.42
  return Math.max(proud, ease(turns * 1.7), r.air ? 0 : ease(r.danger * 6))
}

/** Turned round to you he looks into your eyes, whichever way he lies: leaning away from you he would show you his chin and the lining of his helmet. So far from below
 * and from above one may see his face, and from beside it; and nearer to the middle of it no paw is before it, and no arm, which is thrown out to the side instead, at most so far. In radians, and
 * in his heads. */
const MEETS = { below: 0.2, above: 0.36, beside: 0.32, paw: 0.98, arm: 0.62, wide: 1.45 }
function meets(p: Pose, s: State, foot: Frame, shot: Shot, u: number, danger: number): void {
  if (u <= 0) return
  const f = scale(foot, size * grown(s) * (s.tall ?? 1)), chest = chestOf(f, p), head = headOf(f, p)
  const from = unit(relative(head, shot.at))
  const [beside, high] = [Math.atan2(from[2], from[0]), Math.asin(clamp(from[1], -1, 1))]
  const [side, up] = [clamp(beside, -MEETS.beside, MEETS.beside), clamp(high, -MEETS.below, MEETS.above)]
  const to: V3 = [Math.cos(up) * Math.cos(side), Math.sin(up), Math.cos(up) * Math.sin(side)]
  const axis = cross(to, from), much = len(axis)
  let face = head
  if (much > 0.001) {
    // The shortest way from the one to the other, as his neck would.
    const k = mul(axis, 1 / much), a = Math.atan2(much, dot(to, from)) * u
    const spun = (v: V3): V3 => add(add(mul(v, Math.cos(a)), cross(k, v), Math.sin(a)), k, dot(k, v) * (1 - Math.cos(a)))
    face = { o: head.o, x: dirIn(head, spun([1, 0, 0])), y: dirIn(head, spun([0, 1, 0])), z: dirIn(head, spun([0, 0, 1])) }
    const [x, y, z] = [face.x, face.y, face.z].map((v) => unit([dot(v, chest.x), dot(v, chest.y), dot(v, chest.z)])) as [V3, V3, V3]
    Object.assign(p, { turn: Math.atan2(z[0], z[2]), cock: Math.asin(clamp(-z[1], -1, 1)), nod: Math.atan2(x[1], y[1]) })
  }
  const eye = unit(relative(face, shot.at))
  // About to go over he may wave them as he likes.
  const holds = ease(u * 2) * (1 - ease(danger * 6))
  const level = (v: V3): V3 => add(v, eye, -dot(v, eye))
  for (const i of [0, 1] as const) {
    const d = i * 2 - 1, shoulder = relative(face, atIn(chest, [0.075, 0.098, 0.31 * d]))
    let at = relative(face, atIn(chest, p.hands[i]))
    const near = dot(at, eye), up = mul(level(shoulder), -1), arm = level(add(at, shoulder, -1))
    if (near > -0.1 && len(up) > 0.05 && len(arm) > 0.05) {
      // To its own side; and the arm that points at you to his back.
      const out = Math.sign(dot(cross(up, level(relative({ ...face, o: [0, 0, 0] }, add(mul(chest.z, d), chest.x, -0.8)))), eye)) || 1
      const a = Math.atan2(dot(cross(up, arm), eye), dot(up, arm)) * out, clear = Math.min(MEETS.wide, Math.asin(Math.min(1, MEETS.arm / len(up))))
      if (a < clear && a > -clear) {
        const by = (clear - a) * out * holds
        at = add(add(add(mul(eye, near), level(shoulder)), arm, Math.cos(by)), cross(eye, arm), Math.sin(by))
        p.hands[i] = relative(chest, atIn(face, at))
      }
    }
    const beside = add(at, eye, -near), flat = add(beside, [0, 1, 0], -0.3 * MEETS.paw), far = len(flat)
    if (near < -0.1 || len(beside) >= MEETS.paw || far < 0.01) continue
    // Out of the way, and rather below his chin than over his brow.
    p.hands[i] = mix3(p.hands[i], relative(chest, atIn(face, add(mul(eye, near), flat, MEETS.paw / far))), ease(u * 2) * clamp((near + 0.1) * 4))
  }
}

/** The cheese is whirling round under him, and he runs on nothing until it is back. */
function runs(p: Pose, u: number, tick: number) {
  const much = ease(Math.min(u, 1 - u) * 5), a = tick * 0.62
  const foot = (i: 0 | 1): V3 => [0.62 * Math.sin(a + i * Math.PI), 0.5 + 0.3 * Math.max(0, Math.cos(a + i * Math.PI)), (i * 2 - 1) * 0.24]
  toward(p, much, { up: 1.42, roll: -0.12, nod: 0.62, feet: [foot(0), foot(1)], hands: [[0.3 * Math.sin(a), 0.75, -1.2], [-0.3 * Math.sin(a), 0.75, 1.2]], ears: 0.9, mouth: 0.8, shut: 0 })
}

// Eight footprints in the cheese's own frame. Skip the ninth where the slice
// is missing. During stance the same point on the rind stays under the heel.
function stride(p: Pose, s: State, r: Wheel, t: number, backwards: boolean) {
  const pace = clamp(Math.abs(r.v) / 1.8)
  const push = clamp((9 - Math.abs(r.v)) / 5)
  const a = wrap(r.turn - Math.PI)
  const walks = s.bugs.includes('mouseWalks')
  const block = !walks && s.bugs.includes('cubeWheel')
  const big = !walks && s.bugs.includes('mouseGiant')
  const whole = walks || block || r.whole
  const step = 2 * Math.PI / (whole ? 8 : 9)
  // Phase 0 is the instant the gap is straight up. The two steps on
  // either side take an extra half beat to make the reach.
  const dist = Math.abs(a)
  const phase = whole ? a / step
    : Math.sign(a) * (dist < 1.5 * step ? dist / (1.5 * step) : dist / step - 0.5)
  const mark = (i: number) => step * (i + 0.5 + (whole ? 0 : 0.5 * Math.sign(i + 0.5)))
  const j = Math.floor(phase)
  const u = phase - j
  const weight = Math.abs(j) % 2
  const radius = r.radius / size
  const across = whole ? 0 : ease((1.17 - dist) / 0.48)
  // What sticks in the gap fills it: he bounds over that as over the gap, but does not sink.
  const notch = whole || s.gifts?.in ? 0 : Math.max(0, T.wedge - dist)
  const stance = walks ? 0.25 : clamp(radius * 0.46, 0.123, 0.25)
  // At speed he bounds over the missing slice, tucking both feet up.
  // At a standstill he can still balance across its two corners.
  const hop = whole || big ? 0 : ease((0.53 - dist) / 0.49) * ease((Math.abs(r.v) - 1) / 2) * clamp(radius - 0.46)
  for (const i of [0, 1] as const) {
    const side = i * 2 - 1
    const plant = i === weight
    const at = plant ? mark(j) : mix(mark(j - 1), mark(j + 1), ease(u))
    const amount = mix(pace, 1, across)
    const high = plant ? 0 : Math.sin(Math.PI * u) * amount
    const reach = 1 - 0.59 * hop - high * across * 0.24
    const angle = (a - at) * amount * reach * (backwards ? -1 : 1)
    const lift = 0.067 + high * 0.37 + hop * 0.195
    let x = radius * Math.sin(angle)
    let y = radius * (Math.cos(angle) - Math.cos(notch * 0.68))
    let slope = -angle
    if (walks) {
      x = Math.sin(angle) * 1.27
      y = 0.019
      slope = 0
    } else if (block) {
      // Whichever of the two top faces is under this heel.
      const turn = tumbled(r), q = Math.PI / 2
      const roll = turn - q * Math.round(turn / q)
      const c = Math.cos(roll), d = Math.sin(roll), h = cubeHigh(r, 0) / size
      const top = (h - x * d) / c
      const corner = (h + Math.sign(d) * x * c) / Math.max(0.001, Math.abs(d))
      y = Math.min(top, corner) + 0.02 - cubeHigh(r, turn) / size
      slope = (corner < top ? Math.sign(d) * q : 0) - roll
    }
    if (big) {
      x *= spread / GIANT
      y *= squash / GIANT
      slope = Math.atan2(squash * Math.sin(slope), spread * Math.cos(slope))
    }
    p.feet[i] = [x - lift * Math.sin(slope), y + lift * Math.cos(slope), side * stance]
    p.toes[i] = slope - high * 0.53
    const swing = clamp(angle, -0.4, 0.4)
    p.hands[i] = [0.24 - swing * 1.68, 0.09 - swing * 0.68 + hop * 0.2, side * (0.58 + hop * 0.19)]
  }
  p.up += 0.04 * Math.sin(t * 4) + 0.125 * pace * Math.sin(Math.PI * u) + hop * 0.225
  p.roll = -pace * (0.21 + push * 0.11)
  p.fore = 0.1 * pace
  p.nod = 0.1 - p.roll * 0.6
  p.ears = -0.11 * pace
  p.curl = 0.77 - 0.21 * pace
  p.wag = 0.4 + 0.26 * pace
}

function idle(p: Pose, t: number, eye: number) {
  const a = t % 14
  p.cock = -0.053 * Math.sin(t * 2.3 + 0.6)
  p.hands[1] = [0.31, 0.132 + 0.047 * Math.sin(t * 4.2), 0.703]
  toward(p, between(a, 1.2, 4.4, 0.44), { turn: 0.79, nod: 0.49, ears: 0.55 })
  toward(p, between(a, 4.2, 6.55, 0.32), { yaw: eye * 0.51, turn: eye * 0.49, nod: 0.3, cock: 0.18 })
  const knock = between(a, 7, 10, 0.36)
  if (knock) {
    const taps = Math.sin(Math.min(a - 7, 1.25) * 15)
    toward(p, knock, { yaw: -0.22, roll: -0.64, coil: 0.45, turn: -0.41, nod: 0.12, cock: 0.31, ears: 0.85,
      hands: [[0.36, -0.1, -0.48], [0.79, 0.29 + 0.31 * taps, 0.32]] })
  }
  toward(p, between(a, 10.6, 13.5, 0.72), { yaw: eye * 0.38, turn: eye * 0.4, nod: 0.7, shut: 1, mouth: 1,
    hands: [[0, 1.02, -1.14], [0.98, 0.78, 0.26]], roll: 0.14, ears: -0.52, curl: 0.86 })
}

/** About the lean at which the wheel begins to go over by itself, at a middle speed (ride/tuning.ts LEAN.edge). */
export const EDGE = 0.7

/** His body answers the key before the wheel has had time to move. The feet stay on their marks below. */
function balancePose(p: Pose, r: Wheel, t: number) {
  const shift = clamp(r.shift, -1, 1)
  const lean = clamp(r.lean, -1.2, 1.2)
  // How far he is on the way to where the wheel goes over by itself. `danger` only begins just before that.
  const far = clamp(Math.abs(lean) / EDGE)
  const side = Math.sign(lean || shift) || 1
  const high = -side
  const highIndex = high > 0 ? 1 : 0
  const lowIndex = 1 - highIndex
  // A visible 15 degree answer makes A and D feel immediate, even while the wheel is still centred.
  p.roll += shift * 0.27
  p.side += shift * 0.11 - lean * 0.13
  p.cock -= shift * 0.18
  p.turn += shift * 0.25
  p.hips -= shift * 0.29
  if (far < 0.3) {
    // Stride has already placed the paws. Keep its swing and add only a living correction.
    const fidget = Math.sin(t * 8.7) * 0.045 + Math.sin(t * 17.1) * 0.018
    for (const i of [0, 1] as const) {
      const [x, y, z] = p.hands[i]
      p.hands[i] = [x + fidget * (i ? -1 : 1), y + shift * (i ? -0.05 : 0.05), z + shift * (i ? 0.08 : -0.08)]
    }
    p.arms = Math.max(p.arms, 0.86)
    return
  }
  const brace = ease((far - 0.3) / 0.35)
  p.arms = mix(p.arms, 1.1, brace)
  p.side = mix(p.side, high * 0.2, brace)
  const highHand: V3 = [0, 0.95, high * (1.35 + 0.35 * brace)]
  const lowHand: V3 = [0, -0.25, -high * (1.35 + 0.08 * brace)]
  p.hands[highIndex] = mix3(p.hands[highIndex], highHand, brace)
  p.hands[lowIndex] = mix3(p.hands[lowIndex], lowHand, brace)
  p.hips -= side * 0.2 * brace
  p.lift += high * 0.16 * brace
  p.nod -= 0.32 * brace
  p.shut = Math.max(p.shut, 0.3 * brace)
  p.feet[highIndex] = mix3(p.feet[highIndex], [p.feet[highIndex][0] - side * 0.12, .2 + .2 * brace, high * .34], brace)
  p.toes[highIndex] = mix(p.toes[highIndex], -side * 0.42, brace)
}

function watchOut(p: Pose, r: Wheel, eye: number, t: number) {
  // His ears hear it coming before he has to throw his arms out.
  const alert = ease((Math.abs(r.lean) - 0.31) / 0.29)
  if (alert) toward(p, alert, { wide: 0.89, mouth: 0.51, ears: 0.79, shut: 0 })
  const u = ease(r.danger * 6)
  if (!u) return
  const over = Math.sign(r.lean) || 1
  const kick = over > 0 ? 0 : 1
  const near = eye < 0 ? 1 : -1
  const rock = Math.sin(t * 17)
  const hold = ease((r.danger - 0.58) * 3.4)
  const rudder = clamp(r.leanV * over * 0.12, -0.15, 0.27)
  const mill = 0.44 * Math.sin(t * 21) * (1 - r.danger * 0.72)
  toward(p, u, {
    yaw: eye * 0.48, turn: eye * 0.52, roll: 0, nod: 0.48, cock: 0.15 * over,
    side: -r.lean * 0.87 + 0.07 * rock, fore: 0, up: 0.71,
    // Arms thrown wide, the one on the high side up: from behind that is all one sees of his fear.
    hands: over > 0 ? [[0, 0.95 + mill, -1.45], [0, -0.1 - mill, 1.4]] : [[0, -0.1 + mill, -1.4], [0, 0.95 - mill, 1.45]],
    wide: 1, shut: 0, ears: 1, mouth: 0.77 - hold * 0.23, shell: 0.09 + 0.05 * rock, slip: 0.08,
    // Seen from behind it hangs down: up it would stand right before his face.
    curl: 0.14, lift: mix(0.45, -0.95, clamp((Math.abs(eye) - 1) / 0.6)) + rudder, wag: 0.75 - 0.68 * hold, feet: pair(0.02, 0.086, 0.21), toes: [0, 0],
  })
  p.feet[kick] = mix3(p.feet[kick], [-0.32, 0.44 + 0.11 * rock, -over * 0.82], u)
  p.toes[kick] = mix(p.toes[kick], -0.69, u)
}

function age(s: State, kind: string) {
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const e = s.moments[i]
    if (e.kind === kind) return s.tick - e.tick
  }
  return Infinity
}

/** A save gets a short frozen scare, then one of three small bits of relief. */
function saved(p: Pose, s: State, eye: number) {
  let latest = -1, variant = 0, prior = -1
  for (let i = 0; i < s.moments.length; i++) if (s.moments[i]!.kind === 'save') {
    const next = s.moments[i]!.tick % 3
    variant = prior < 0 || next !== variant ? next : (next + 1) % 3
    prior = i
    latest = i
  }
  if (latest < 0) return
  const event = s.moments[latest]!
  const since = (s.tick - event.tick) / 60
  if (since < 0 || since > 0.5) return
  if (since < 0.15) {
    toward(p, 1, { wide: 1, shut: 0, mouth: 0.42, ears: 1 })
    return
  }
  const u = between(since, 0.15, 0.5, 0.1)
  toward(p, u, { yaw: eye * 0.4, turn: eye * 0.45, nod: 0.3, cock: 0.16, shut: 1, mouth: 0.16, ears: -0.3, wide: 0 })
  if (variant === 0) p.hands[1] = mix3(p.hands[1], [0.92, 0.84, 0.54], u)
  else if (variant === 1) p.hands = [mix3(p.hands[0], [0.18, 1.03, -0.67], u), mix3(p.hands[1], [0.18, 1.03, 0.67], u)]
  else {
    p.hands[1] = mix3(p.hands[1], [0.83, 0.77, 0.24], u)
    p.shell += 0.12 * u
    p.mouth = Math.max(p.mouth, 0.42 * u)
  }
}

/** On it again after he has come down from high up: did anybody see that? To one side, to the other; and then he looks at you (ride/fall.ts). */
function asks(p: Pose, s: State) {
  const t = age(s, 'up')
  if (t > 44 || Math.min(age(s, 'pancake'), age(s, 'imprint'), age(s, 'through')) > 320) return
  toward(p, between(t, 1, 44, 6), { turn: 1.05 * Math.sin(t * 0.17), nod: 0.2, ears: 0.5, wide: 0.45, shut: 0, mouth: 0 })
}

function action(p: Pose, s: State, r: Wheel, w: World, eye: number) {
  const t = s.tick / 60
  const { drive } = s.input
  p.yaw = eye * 0.1
  p.turn = eye * 0.26
  const near = eye < 0 ? 1 : -1
  stride(p, s, r, t, drive < 0)
  const soles = p.feet, toes = p.toes
  if (Math.abs(r.v) < 0.25 && !drive) idle(p, t, eye)
  const bank = clamp(r.lean, -0.8, 0.8)
  p.side = -bank * 0.35 + r.shift * 0.11 - r.lean * 0.13
  p.cock += bank * 0.31
  if (drive > 0) toward(p, ease((4 - r.v) / 3.7), {
    roll: -0.68, fore: 0.25, nod: 0.39, shut: 0.54, ears: -1,
    hands: [[-0.73, 0.28, -0.54], [0.87, 0.08, 0.55]], lift: 0.32,
  })
  if (drive < 0) toward(p, -drive, {
    yaw: eye * 0.76, hips: -near * Math.PI, turn: eye * 0.19, roll: -0.52, fore: -0.16, nod: 0.06,
    hands: pair(0.96, 0.13, 0.49), shut: 0.48, ears: -0.4, lift: 0.68,
  })
  if (!r.air && !s.fall && Math.abs(r.v) > 0.8) balancePose(p, r, t)
  if (s.rail && w.rails.find(a => a.id === s.rail?.id)?.kind === 'wire') {
    p.hands = [[-0.8 * near, 0.36, -1.23], [0.8 * near, 0.36, 1.23]]
    p.curl = 0.38
    p.lift = 0.32
    p.cock += Math.sin(t * 5) * 0.12
    p.nod -= 0.24
  }
  const wet = !s.carry?.deep && !(s.carry?.swims) && ((w.map.sea !== null && r.at[1] < w.map.sea) ||
    w.waters.some(a => a.y > r.at[1] && a.inside(r.at[0], r.at[2])))
  if (wet && !r.ring) {
    const paddle = t * 7 + 1.28
    toward(p, 1, { coil: 0.45, roll: -0.43, nod: 0.47, side: 0.12 * Math.sin(paddle),
      feet: pair(0.04, -0.26, 0.91), hands: pair(0, 0, 0.95), ears: -0.5, curl: 0.2, lift: -0.43 })
    for (const i of [0, 1] as const) {
      const d = 2 * i - 1
      p.hands[i] = [d * 0.77 * Math.cos(paddle), -0.71 + d * 0.67 * Math.sin(paddle), d * 0.94]
    }
  }
  toward(p, ease(r.crouch), { roll: -0.56, up: 0.5, coil: 1, nod: 0.1, slip: -0.3, shell: -0.1, shut: 0.8,
    hands: pair(0.39, 0, 0.6), feet: pair(0, 0.075, 0.37), ears: -1, curl: 0.13, lift: -0.21 })
  if (r.air) {
    const big = age(s, 'thunk') <= r.air + 6 || age(s, 'boost') <= r.air + 1
    const kick = Math.sin(t * 22)
    const takeoff = ease(r.air / 5), top = ease((r.air - 5) / 9), down = ease((-r.vy - 3.5) / 4)
    // Four readable silhouettes. The top is a star for as long as he hangs there, and only a fall reaches down for its cheese.
    toward(p, takeoff, {
      roll: 0.04, up: big ? 1.34 : 1.12, nod: 0.38,
      hands: [[-0.68 * near, 1.28, -1.11], [0.76 * near, 1.28, 1.11]],
      feet: [[-0.66 * near, 0.74 - 0.16 * kick, -0.44], [0.72 * near, 0.74 + 0.16 * kick, 0.44]],
      toes: [-0.83 * near, 0.83 * near], ears: 0.55, curl: 0.33, lift: -0.66, shell: 0.13 + 0.08 * kick,
    })
    toward(p, top, {
      yaw: eye * 0.38, turn: eye * 0.24, wide: 1, mouth: .58, roll: 0, up: 1.45,
      hands: pair(0, 1.34, 1.34), feet: [[-.62, .56 + .16 * kick, -.61], [.62, .56 - .16 * kick, .61]],
      toes: [-.72, .72], ears: .82, curl: .54, lift: .2,
    })
    toward(p, down, {
      yaw: eye * .12, turn: eye * .08, nod: -.34, wide: .25, mouth: .18, up: .98,
      hands: pair(.16, .42, .76), feet: [[-.1, .12, -.4], [.1, .12, .4]], toes: [-.18, .18], ears: 1,
      curl: .25, lift: -.2,
    })
    if (big) toward(p, ease(r.air / 8), { yaw: eye * 0.53, turn: eye * 0.44, mouth: 1, shut: 0.89,
      roll: 0.15, hands: pair(0, 1.38, 1.13), lift: 0.32, curl: 0.77 })
  } else {
    const u = clamp(age(s, 'land') / 22)
    if (u > 0 && u < 1) p.ears -= 0.7 * Math.sin(u * 7.8) * (1 - u)
    // The helmet comes down on him a moment later.
    p.shell += 0.28 * Math.sin(Math.PI * ease((u - 0.18) / 0.82))
    watchOut(p, r, eye, t)
    if (!wet && !r.ring) {
      // Whatever the shoulders do, keep the weight-bearing foot on its mark.
      for (const i of [0, 1] as const) {
        if (r.danger && (i ? 1 : -1) * r.lean < 0) continue
        p.feet[i] = soles[i]
        p.toes[i] = toes[i]
      }
    }
  }
  if (!r.air && !s.fall) saved(p, s, eye)
  if (!r.danger) asks(p, s)
}

export function wheel(m: Sink, s: State, r: Wheel, w: World, shot: Shot, frames?: HeroFrames) {
  const road = ground(r.at, r.yaw, r.up)
  const tilt = r.lean
  // Into the gap it sinks a little, and over what sticks in there it climbs.
  const rim = r.radius * (Math.cos(tilt) * roundAt(s, r) + Math.abs(Math.sin(tilt)) * 0.45)
  const has = (bug: string) => s.bugs.includes(bug)
  const turn = has('cubeWheel') ? tumbled(r) : r.turn
  const hub = local(road, [0, has('cubeWheel') ? cubeHigh(r, turn) : rim, 0], 0, tilt)
  // Hard on the ground it gives, and springs back.
  const { dent } = bodyOf(s), flat = 1 - 0.13 * dent, fat = 1 + 0.07 * dent
  if (dent) Object.assign(hub, { o: local(road, [0, (has('cubeWheel') ? cubeHigh(r, turn) : rim) * flat, 0], 0, tilt).o, x: mul(hub.x, fat), y: mul(hub.y, flat), z: mul(hub.z, fat) })
  const from = m.n
  // Kicked round under him it whirls about its own height, quickest in the middle.
  drawWheel(m, s, within(r.twirl != null || r.itch ? within(hub, turned([0, 0, 0], r.twirl != null ? 2 * Math.PI * ease(r.twirl) : r.itch ?? 0)) : hub, spin(turn)), r.radius)
  // Under a giant it has no air left in it.
  if (has('mouseGiant')) giant(m, from, r.at, spread, squash)
  const top = r.whole || s.gifts?.in ? 0 : clamp(T.wedge - Math.abs(wrap(r.turn - Math.PI)), 0, T.wedge)
  const up = has('cubeWheel') ? cubeHigh(r, turn) * (r.air ? 0.8 : 1) : r.radius * Math.cos(top * 0.68)
  const seat = local(dent ? { ...hub, x: mul(hub.x, 1 / fat), y: mul(hub.y, 1 / flat), z: mul(hub.z, 1 / fat) } : hub, [0, up * flat, 0])
  if (has('mouseGiant')) {
    const [x, y, z] = sub(seat.o, r.at)
    seat.o = add(r.at, [x * spread, y * squash, z * spread])
  }
  const foot = has('mouseWalks') ? afoot(s, r, w) : seat
  if (r.ring) buoy(m, road, r, s.tick)
  const eye = bearing(foot, shot)
  // Stiff as it is, it stands on two wires: they bend whichever way he throws himself, and in the air it looks up.
  if (s.gear?.flamingo) return bird(m, r.body ? local(foot, [0, 0, 0], 0, r.body.over * 0.36, -r.body.fore * 0.3) : foot, {
    turn: eye * 0.33, nod: 0.07 * Math.sin(s.tick / 6) + 0.05 * Math.min(8, r.air), wobble: r.lean * -0.46 + 0.05 * Math.sin(s.tick / 3.1) * Math.min(1, Math.abs(r.v) / 8),
  })
  const p = standing()
  action(p, s, r, w, eye)
  const round = throws(p, s, r, eye)
  // Leaning away from you, or turned round to you, he has his tail out on the far side: on yours it would lie across his cheek.
  p.aside = Math.sign(eye) * (r.air ? 0 : Math.max(ease(round * 2), ease((r.lean * 4 + bodyOf(s).over * 0.9) * Math.sign(eye))))
  // In the air and when he brakes he is turned to you by what he does there.
  meets(p, s, foot, shot, Math.max(round, ease((0.95 - Math.abs(eye - p.yaw - p.turn)) / 0.5)), r.danger)
  if (has('mouseMissing')) return sign(m, s, foot)
  const begins = m.n
  const lid = mouse(m, s, foot, p, r.danger ? -Math.sign(r.lean || 1) : Math.sign(eye) || -1, shot, frames)
  if (!has('mouseGiant')) return lid
  giant(m, begins, foot.o, GIANT)
  const grown = (f: Frame): Frame => ({ ...scale(f, GIANT), o: add(foot.o, sub(f.o, foot.o), GIANT) })
  if (frames) eachFrame(frames, grown)
  return grown(lid)
}
