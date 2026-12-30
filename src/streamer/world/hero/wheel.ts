import { add, hex, mix3, mul, stamp, sub, turned, within } from '../../deadwatch/ending/mesh'
import { cheese, openRind, spin } from '../../roll/cheese'
import { cube } from '../../roll/glitches'
import { local } from '../../roll/head'
import { clamp, ease, mix, wrap } from '../../roll/math'
import { between, pair, standing, toward, type Pose } from '../../roll/pose'
import { lathe } from '../../roll/props/kit'
import { T } from '../../roll/tuning'
import { bodyOf } from '../ride/body'
import type { Frame, Shot, Sink, State, V3, Wheel, World } from '../types'
import { bird } from './bird'
import { bearing, ground, part, scale, size } from './frame'
import { eachFrame, type HeroFrames } from './props'
import { buoy } from './water'
import { mouse } from './mouse'
import { afoot, cubeHigh, giant, GIANT, sign, tumbled } from './odd'

const rind = openRind(), whole = openRind(true)
/** Nobody has bitten it, and nobody has drawn the holes: a yellow cylinder. */
const blank = part(m => lathe(m, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] },
  [[-0.49, 0.98], [-0.47, 1], [0.47, 1], [0.49, 0.98]], hex(0xffcf33), 44))
export function drawWheel(m: Sink, s: State, hub: Frame, radius: number) {
  if (s.bugs.includes('cubeWheel')) return stamp(m, cube, hub, radius)
  const grey = s.style === 'grey' || (!s.style && (s.map === 'grey' || s.map.startsWith('mouseGame')))
  if (s.ride.kind === 'wheel' && s.ride.whole) stamp(m, grey ? blank : whole, hub, radius)
  else if (grey) cheese(m, scale(hub, radius), true)
  else stamp(m, rind, hub, radius)
}

/** What his body does by itself (ride/body.ts): it goes where the key says before the cheese does, head and arms against it. */
function throws(p: Pose, s: State, r: Wheel, eye: number) {
  const { over, fore, squash, glee, look = 0 } = bodyOf(s)
  p.side += over * 0.62
  p.cock -= over * 0.5
  p.roll -= fore * 0.34
  // About to go over his arms do something of their own (watchOut).
  const calm = 1 - 0.85 * clamp(r.danger * 6)
  const arm = (i: 0 | 1): V3 => {
    const d = i * 2 - 1, away = Math.max(0, -over * d) * calm, along = Math.max(0, over * d) * calm
    const [x, y, z] = p.hands[i]
    return [x - fore * 0.3, y + away * 0.72 - along * 0.12, z + d * (away * 0.5 - along * 0.16)]
  }
  p.hands = [arm(0), arm(1)]
  p.lift += Math.abs(over) * 0.3
  // Fast, the wind has him: low, forward, everything on him blown back.
  if (!r.air) toward(p, 0.85 * ease((Math.abs(r.v) - 8.6) / 6), { roll: -0.62, up: 0.62, fore: 0.1, nod: 0.5, ears: -1, shut: 0.35, curl: 0.12, lift: -0.05, wag: 1, slip: 0.12,
    hands: [[-0.55, 0.05, -0.8], [-0.55, 0.05, 0.8]] })
  p.mouth = Math.max(p.mouth, glee * 0.8)
  p.ears += glee * 0.3
  // Deep in a bend that holds he looks round at you: did you see that?
  const proud = r.air ? 0 : ease((Math.abs(r.lean) - 0.4) / 0.12) * clamp((Math.abs(r.v) - 5) / 3) * calm
  toward(p, proud, { yaw: eye * 0.34, turn: eye * 0.42, nod: 0.3, mouth: 0.72, shut: 0.1, ears: 0.1 })
  // And after everything that went well, and over his shoulder now and then.
  toward(p, look * calm, { yaw: eye * 0.4, turn: eye * 0.5, nod: 0.36, cock: 0.12 * Math.sign(eye), shut: 0.05, ears: 0.35 })
  if (r.twirl != null) runs(p, r.twirl, s.tick)
  if (squash > 0) toward(p, clamp(squash), { coil: 0.95, up: 0.46, shut: 0.9, ears: -0.6, hands: pair(0.17, 0.72, 1.14) })
  else p.up -= squash * 0.42
}

/** The cheese is whirling round under him, and he runs on nothing until it is back. */
function runs(p: Pose, u: number, tick: number) {
  const much = ease(Math.min(u, 1 - u) * 5), a = tick * 0.62
  const foot = (i: 0 | 1): V3 => [0.62 * Math.sin(a + i * Math.PI), 0.5 + 0.3 * Math.max(0, Math.cos(a + i * Math.PI)), (i * 2 - 1) * 0.24]
  toward(p, much, { up: 1.42, roll: -0.12, nod: 0.62, feet: [foot(0), foot(1)], hands: [[0.3 * Math.sin(a), 0.75, -1.2], [-0.3 * Math.sin(a), 0.75, 1.2]], ears: 0.9, mouth: 0.8, shut: 0 })
}

/** Four strides per turn. On the planted half the sole follows the tangent of
 * the tread. The other foot lifts and comes back for the next push. */
function stride(p: Pose, r: Wheel, t: number, backwards: boolean) {
  const pace = clamp(Math.abs(r.v) / 1.8)
  const push = clamp((9 - Math.abs(r.v)) / 5)
  const run = r.turn * (backwards ? -4 : 4)
  const reach = Math.PI / 8
  for (const i of [0, 1] as const) {
    const side = i * 2 - 1
    const a = wrap(run + i * Math.PI) / 4
    const plant = Math.abs(a) <= reach
    const angle = (plant ? a : Math.sign(a) * 2 * reach - a) * pace
    const high = plant ? 0 : -Math.cos(a * 4) * pace
    const radius = r.radius / size
    p.feet[i] = [(radius + 0.1) * Math.sin(angle), 0.1 + (Math.cos(angle) - 1) * radius + high * 0.38, side * 0.25]
    p.toes[i] = -angle - high * 0.62
    p.hands[i] = [0.24 - angle * 1.68, 0.09 - angle * 0.68, side * 0.58]
  }
  p.up += 0.04 * Math.sin(t * 4) + 0.125 * pace * Math.abs(Math.sin(run))
  p.roll = -pace * (0.21 + push * 0.11)
  p.fore = 0.1 * pace
  p.nod = 0.1 - p.roll * 0.6
  p.ears = -0.11 * pace
  p.curl = 1 - 0.44 * pace
  p.wag = 0.4 + 0.26 * pace
}

function idle(p: Pose, t: number, eye: number) {
  const a = t % 14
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

function watchOut(p: Pose, r: Wheel, eye: number, t: number) {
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
    hands: [[-1.17 * near, 0.27 + mill, -1.15], [1.3 * near, 0.59 - mill, 1.02]],
    wide: 1, ears: 1, mouth: 0.37 - hold * 0.21, shell: 0.09 + 0.05 * rock, slip: 0.08,
    curl: 0.14, lift: 0.45 + rudder, wag: 0.75 - 0.68 * hold, feet: pair(0.02, 0.086, 0.21), toes: [0, 0],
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

function action(p: Pose, s: State, r: Wheel, w: World, eye: number) {
  const t = s.tick / 60
  const { drive } = s.input
  p.yaw = eye * 0.1
  p.turn = eye * 0.26
  const near = eye < 0 ? 1 : -1
  stride(p, r, t, drive < 0)
  if (Math.abs(r.v) < 0.25 && !drive) idle(p, t, eye)
  const bank = clamp(r.lean, -0.8, 0.8)
  p.side = -bank * 0.35
  p.cock += bank * 0.31
  if (drive > 0) toward(p, ease((4 - r.v) / 3.7), {
    roll: -0.68, fore: 0.25, nod: 0.39, shut: 0.54, ears: -1,
    hands: [[-0.73, 0.28, -0.54], [0.87, 0.08, 0.55]], lift: 0.32,
  })
  if (drive < 0) toward(p, -drive, {
    yaw: eye * 0.76, hips: -near * Math.PI, turn: eye * 0.19, roll: -0.52, fore: -0.16, nod: 0.06,
    hands: pair(0.96, 0.13, 0.49), shut: 0.48, ears: -0.4, lift: 0.68,
  })
  if (s.rail && w.rails.find(a => a.id === s.rail?.id)?.kind === 'wire') {
    p.hands = [[-0.8 * near, 0.36, -1.23], [0.8 * near, 0.36, 1.23]]
    p.curl = 0.38
    p.lift = 0.32
    p.cock += Math.sin(t * 5) * 0.12
    p.nod -= 0.24
  }
  const wet = (w.map.sea !== null && r.at[1] < w.map.sea) ||
    w.waters.some(a => a.y > r.at[1] && a.inside(r.at[0], r.at[2]))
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
    toward(p, ease(r.air / 5), {
      roll: 0.04, up: big ? 1.34 : 1.12, nod: 0.38,
      hands: [[-0.68 * near, 1.28, -1.11], [0.76 * near, 1.28, 1.11]],
      feet: [[-0.66 * near, 0.74 - 0.16 * kick, -0.44], [0.72 * near, 0.74 + 0.16 * kick, 0.44]],
      toes: [-0.83 * near, 0.83 * near],
      ears: 0.55, curl: 0.33, lift: -0.66, shell: 0.13 + 0.08 * kick,
    })
    if (big) toward(p, ease(r.air / 8), { yaw: eye * 0.53, turn: eye * 0.44, mouth: 1, shut: 0.89,
      roll: 0.15, hands: pair(0, 1.38, 1.13), lift: 0.32, curl: 0.77 })
  } else {
    // The helmet comes down on him a moment later.
    p.shell += 0.28 * Math.sin(Math.PI * ease((clamp(age(s, 'land') / 22) - 0.18) / 0.82))
    watchOut(p, r, eye, t)
  }
}

export function wheel(m: Sink, s: State, r: Wheel, w: World, shot: Shot, frames?: HeroFrames) {
  const road = ground(r.at, r.yaw, r.up)
  const tilt = r.lean
  const notch = r.air || r.whole ? 0 : Math.max(0, T.wedge - Math.abs(wrap(r.turn)))
  const rim = r.radius * (Math.cos(tilt) * Math.cos(notch) + Math.abs(Math.sin(tilt)) * 0.45)
  const has = (bug: string) => s.bugs.includes(bug)
  const turn = has('cubeWheel') ? tumbled(r) : r.turn
  const hub = local(road, [0, has('cubeWheel') ? cubeHigh(r, turn) : rim, 0], 0, tilt)
  // Hard on the ground it gives, and springs back.
  const { dent } = bodyOf(s), flat = 1 - 0.13 * dent, fat = 1 + 0.07 * dent
  if (dent) Object.assign(hub, { o: local(road, [0, (has('cubeWheel') ? cubeHigh(r, turn) : rim) * flat, 0], 0, tilt).o, x: mul(hub.x, fat), y: mul(hub.y, flat), z: mul(hub.z, fat) })
  const from = m.n
  // Kicked round under him it whirls about its own height, quickest in the middle.
  drawWheel(m, s, within(r.twirl != null ? within(hub, turned([0, 0, 0], 2 * Math.PI * ease(r.twirl))) : hub, spin(turn)), r.radius)
  // Under a giant it has no air left in it.
  if (has('mouseGiant')) giant(m, from, r.at, 1.16, 0.45)
  const top = r.whole ? 0 : clamp(T.wedge - Math.abs(wrap(r.turn - Math.PI)), 0, T.wedge)
  const up = has('cubeWheel') ? cubeHigh(r, turn) * (r.air ? 0.8 : 1) : r.radius * Math.cos(top * 0.68)
  const seat = local(dent ? { ...hub, x: mul(hub.x, 1 / fat), y: mul(hub.y, 1 / flat), z: mul(hub.z, 1 / fat) } : hub, [0, up * flat - (has('mouseGiant') ? 1.05 : 0), 0])
  const foot = has('mouseWalks') ? afoot(s, r, w) : seat
  if (r.ring) buoy(m, road, r, s.tick)
  const eye = bearing(foot, shot)
  if (s.gear?.flamingo) return bird(m, foot, { turn: eye * 0.33, nod: 0.07 * Math.sin(s.tick / 6), wobble: r.lean * -0.46 })
  const p = standing()
  action(p, s, r, w, eye)
  throws(p, s, r, eye)
  // When the gap reaches his toes he takes one big step across it.
  if (top > 0 && !r.air) {
    const split = ease(top / T.wedge)
    for (const i of [0, 1] as const) {
      const side = i * 2 - 1
      if (r.danger && r.lean * side < 0) continue
      p.feet[i] = mix3(p.feet[i], [side * 0.86, -0.03, side * 0.26], split)
      p.toes[i] = mix(p.toes[i], -side * 0.56, split)
    }
  }
  if (has('mouseMissing')) return sign(m, s, foot)
  const begins = m.n
  const lid = mouse(m, s, foot, p, r.danger ? -Math.sign(r.lean || 1) : Math.sign(eye) || -1, shot, frames)
  if (!has('mouseGiant')) return lid
  giant(m, begins, foot.o, GIANT)
  const grown = (f: Frame): Frame => ({ ...scale(f, GIANT), o: add(foot.o, sub(f.o, foot.o), GIANT) })
  if (frames) eachFrame(frames, grown)
  return grown(lid)
}
