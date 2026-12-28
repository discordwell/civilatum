// How the mouse and the wheel move beyond what the engine says: they squash, the tail swings, the helmet slides, the legs
// run. All of it from the state, with a little memory of its own that matters to nobody else.
import {
  add,
  clamp,
  cross,
  dot,
  lerp,
  mix3,
  mul,
  smooth,
  sub,
  turned,
  unit,
  type Frame,
  type V3,
} from '../../deadwatch/ending/mesh'
import { placeAt, slopeAt } from '../course'
import { dipAt, wheelAt } from '../state'
import { JUMP } from '../tuning'
import type { RollInput, RollState } from '../types'
import type { Pose } from './mouse'

/** A thing on a spring. */
export interface Spring {
  x: number
  v: number
}
export const spring = (): Spring => ({ x: 0, v: 0 })
export function pull(s: Spring, to: number, stiff: number, calm: number, dt: number): number {
  for (let left = dt; left > 0; left -= 1 / 120) {
    const h = Math.min(left, 1 / 120)
    s.v += ((to - s.x) * stiff - s.v * calm) * h
    s.x += s.v * h
  }
  return s.x
}

export interface Actor {
  face: Spring
  squash: Spring
  hatNod: Spring
  hatTip: Spring
  arms: number
  steps: number
  low: number
  air: number
  tail: V3[]
  seen: V3
  pace: V3
  blink: number
}
export const createActor = (): Actor => ({
  face: { x: 1, v: 0 },
  squash: spring(),
  hatNod: spring(),
  hatTip: spring(),
  arms: 0,
  steps: 0,
  low: 0,
  air: 0,
  tail: [],
  seen: [0, 0, 0],
  pace: [0, 0, 0],
  blink: 2,
})

const UP: V3 = [0, 1, 0]

const TAIL = 9

/** The wheel's middle, turned and squashed. */
export function wheelFrame(s: RollState, a: Actor): Frame {
  if (s.fall) {
    const w = s.fall.wheel
    const tip = s.fall.stage === 'tumble' ? Math.sin(s.fall.t * 9) * 0.35 * Math.min(1, s.fall.t * 3) : 0
    return turned([w.x, w.y, w.z], 0, tip, -w.a)
  }
  const p = placeAt(s.s)
  const w = wheelAt(s)
  const t: V3 = [p.tx, 0, p.tz]
  const axle = cross(t, UP)
  const [c, q] = [Math.cos(s.turn), Math.sin(s.turn)]
  const o: V3 = [w.x, w.y - dipAt(s), w.z]
  const x = add(mul(t, c), UP, -q)
  const y = add(mul(t, q), UP, c)
  // Squashed along the world's up, whichever way the wheel is turned; on the ground its lowest point stays down.
  const k = clamp(1 - a.squash.x, 0.72, 1.25)
  const flat = (v: V3): V3 => [v[0] * (2 - k), v[1] * k, v[2] * (2 - k)]
  return { o: [o[0], o[1] - (s.ground ? 1 - k : 0), o[2]], x: flat(x), y: flat(y), z: axle }
}

/** What just happened, for whatever wobbles. */
export function feel(a: Actor, kind: string, size: number): void {
  if (kind === 'land' || kind === 'boing' || kind === 'honk') {
    a.squash.v += clamp(size * 0.32, 0, 3.4)
    a.hatNod.v += clamp(size * 0.9, 0, 9)
  }
  if (kind === 'gap') {
    a.squash.v += 0.35 + size * 0.1
    a.hatNod.v += 1 + size * 0.5
  }
  if (kind === 'jump') a.squash.v -= size * 0.3
  if (kind === 'bonk' || kind === 'cone') a.hatNod.v += 5
  if (kind === 'bounce') a.hatTip.v += 6
}

export function act(s: RollState, a: Actor, input: RollInput, dt: number): Pose {
  const p = placeAt(s.s)
  const way: V3 = [p.tx, 0, p.tz]
  const f = s.fall
  const goal = s.phase === 'goal'
  a.low = lerp(a.low, s.held !== null ? 0.6 + 0.4 * clamp(s.held / JUMP.charge) : 0, clamp(dt * 18))
  a.air = lerp(a.air, s.ground || f ? 0 : 1, clamp(dt * 14))
  pull(a.squash, s.held !== null ? 0.1 * clamp(s.held / JUMP.charge) : 0, 420, 17, dt)
  const slipping = clamp((Math.abs(s.lean) - 0.38) / 0.4)
  a.arms += dt * (6 + 15 * slipping)

  // Which way it looks: along, half turned to whoever watches; round over the viewer's side, never away.
  const head = Math.atan2(way[0] * s.look, way[2] * s.look)
  const want = goal ? 0 : f ? (f.stage === 'tumble' ? a.face.x : 0.5 * p.tx) : head * 0.56
  pull(a.face, want, 95, 15, dt)
  const ahead: V3 = [Math.sin(a.face.x), 0, Math.cos(a.face.x)]

  let at: V3
  let up: V3
  let feet: [V3, V3]
  let hands: [V3, V3]
  let tall = 1
  let nod = 0
  let tip = 0
  let low = a.low
  let ears = 0
  let eyes = 0.62
  a.blink -= dt
  if (a.blink < 0) a.blink = 2.4 + Math.abs(Math.sin(s.t * 7.7)) * 3
  const x = unit(cross(UP, ahead))

  if (f && f.stage !== 'mount') {
    // Head over heels; then on its belly, seeing stars.
    const m = f.mouse
    const spin = -m.a
    const lying = f.stage === 'dizzy'
    up = lying ? unit([0.25 * Math.sin(s.t * 5), 1, 0.2]) : [Math.sin(-spin), Math.cos(-spin), 0]
    at = add([m.x, m.y, m.z], up, lying ? -0.5 : -0.62)
    const flap = Math.sin(s.t * 26)
    feet = [-1, 1].map((q) =>
      add(add(add(at, x, q * (0.3 + 0.06 * flap)), up, lying ? 0.02 : 0.06 + 0.1 * flap * q), ahead, 0.2),
    ) as [V3, V3]
    hands = [-1, 1].map((q) =>
      lying
        ? add(add(add(at, x, q * 0.42), up, 0.5), ahead, 0.25)
        : add(add(add(at, x, q * 0.56), up, 0.95 + 0.16 * flap * q), ahead, 0.1),
    ) as [V3, V3]
    low = lying ? 0.25 : 0
    eyes = lying ? 0.35 : 0.9
    nod = lying ? 0.15 + 0.12 * Math.sin(s.t * 6) : -0.15
    tip = lying ? 0.2 * Math.sin(s.t * 5 + 1) : 0
  } else if (f || s.breaks.includes('walks')) {
    const m = f?.mouse
    const ground = m ? m.y - 0.5 : s.y - 1
    const w = wheelAt(s)
    at = m ? [m.x, ground, m.z] : [w.x, ground, w.z]
    up = UP
    a.steps += dt * Math.abs(s.u) * 7
    const g = (q: number): V3 => {
      const c = a.steps + (q > 0 ? Math.PI : 0)
      return add(
        add(add(at, x, q * 0.15), way, -0.2 * Math.cos(c) * Math.sign(s.u) * Math.min(1, Math.abs(s.u))),
        UP,
        0.14 * Math.max(0, Math.sin(c)) * Math.min(1, Math.abs(s.u)),
      )
    }
    feet = [g(-1), g(1)]
    hands = [-1, 1].map((q) =>
      add(add(add(at, x, q * 0.36), UP, m ? 1.1 : 0.52), ahead, 0.12 + 0.12 * q * Math.sin(a.steps)),
    ) as [V3, V3]
  } else {
    // On the wheel. It stands where the lean says, and tips over with it: that is what you read.
    const c = wheelFrame(s, a)
    const k = clamp(1 - a.squash.x, 0.72, 1.25)
    const wide = 2 - k
    const top = (q: number): V3 => add(add(c.o, way, Math.sin(q) * 1.0 * wide), UP, Math.cos(q) * k)
    const rad = (q: number): V3 => add(mul(way, Math.sin(q)), UP, Math.cos(q))
    at = top(s.lean)
    const trying = 0.1 * Math.sin(a.arms * 1.3) * slipping
    const run = clamp(Math.abs(s.u) / 1.5)
    up = unit(rad(s.lean + trying + 0.05 * run * (1 - low) * Math.sin(a.steps)))
    // The feet go with the cheese and hop back: whoever rolls forward on a wheel walks backward.
    a.steps += dt * (s.u + (slipping > 0.3 ? 6 * Math.sign(s.lean) * slipping : 0)) * 6.4
    const stride = 0.17 * run + 0.08 * slipping
    const foot = (q: number): V3 => {
      const c1 = a.steps + (q > 0 ? Math.PI : 0)
      const lift = 0.13 * Math.max(0, -Math.sin(c1)) * Math.max(run, slipping) * (1 - 0.8 * low)
      const tuck = a.air * 0.16
      const o = top(s.lean - stride * Math.cos(c1) + a.air * 0.12 * q)
      return add(add(o, rad(s.lean), lift + tuck), x, q * (0.15 + 0.08 * low))
    }
    feet = [foot(-1), foot(1)]
    const bob = 0.055 * Math.sin(a.steps * 2) * run * (1 - low)
    at = add(at, up, bob + a.air * 0.1)
    tall = clamp(1 + s.vy * 0.012 * a.air + bob - 0.16 * low, 0.8, 1.16)
    // Hands: swinging, out for balance, whirling when it goes, down flat when it crouches, on the helmet in the air.
    const hand = (q: number): V3 => {
      const swing = add(add(add(at, x, q * 0.37), up, 0.55), ahead, 0.14 + 0.13 * q * Math.sin(a.steps) * run)
      const w = a.arms + (q > 0 ? 2.1 : 0)
      const whirl = add(
        add(add(at, x, q * (0.5 + 0.1 * Math.cos(w))), up, 0.86 + 0.34 * Math.sin(w)),
        way,
        0.34 * Math.cos(w) - 0.25 * Math.sign(s.lean),
      )
      const flat = add(add(add(at, x, q * 0.34), up, 0.1), ahead, 0.42)
      // The hand on the helmet is the one the viewer sees.
      const near = q * x[2] > 0
      const hat = near
        ? add(add(add(at, x, q * 0.36), up, 1.42 * tall), ahead, 0.08)
        : add(add(at, x, q * 0.62), up, 0.86 + 0.08 * Math.sin(s.t * 20))
      let h = mix3(swing, whirl, smooth(slipping * 1.3))
      h = mix3(h, hat, smooth(a.air) * (1 - slipping * 0.7))
      return mix3(h, flat, smooth(low * 1.2))
    }
    hands = [hand(-1), hand(1)]
    ears = clamp(Math.abs(s.u) * 0.05 + low * 0.8 + (s.vy > 2 ? 0.3 : 0))
    eyes = low > 0.3 ? 0.8 : slipping > 0.4 ? 0.95 : a.blink < 0.12 ? 0 : 0.62
    nod = -0.1 * low + 0.05 * Math.sin(a.steps * 2 + 1) * run + (input.move === 0 ? 0 : 0.03) + slopeNod(s)
    tip = -dot(way, x) * s.lean * 0.35
    if (goal) {
      const j = Math.abs(Math.sin(s.t * 7))
      at = add(at, UP, 0.34 * j)
      feet = [-1, 1].map((q) => add(add(at, x, q * 0.17), UP, -0.02 * j)) as [V3, V3]
      hands = [-1, 1].map((q) => add(add(at, x, q * 0.66), UP, 1.12 + 0.14 * Math.sin(s.t * 14 + q))) as [V3, V3]
      eyes = 0.12
      tip = 0.16 * Math.sin(s.t * 7)
    }
  }

  // The helmet comes after the head, and the tail after everything.
  const was = a.seen
  const v = dt > 0 ? mul(sub(at, was), 1 / Math.max(dt, 1e-3)) : a.pace
  a.seen = at
  const fast = Math.sqrt(dot(v, v)) > 40 ? a.pace : v
  const gain = sub(fast, a.pace)
  a.pace = add(a.pace, gain, clamp(dt * 12))
  pull(a.hatNod, clamp(-dot(gain, ahead) * 0.05, -0.3, 0.3), 150, 8, dt)
  pull(a.hatTip, clamp(tip * 0.7, -0.25, 0.25), 150, 8, dt)
  const root = add(add(at, up, 0.24 * tall), ahead, -0.3)
  swingTail(a, root, ahead, up, f ? 0 : slipping, dt)
  return {
    at,
    up,
    ahead,
    feet,
    hands,
    low,
    nod,
    turn: 0,
    tip,
    hat: [clamp(a.hatNod.x, -0.12, 0.34), clamp(a.hatTip.x, -0.3, 0.3)],
    dents: s.dents,
    ears,
    eyes,
    tail: a.tail,
    tall,
  }
}
const slopeNod = (s: RollState): number => (s.ground ? -0.3 * slopeAt(s.s) * s.look : clamp(-s.vy * 0.02, -0.2, 0.25))

function swingTail(a: Actor, root: V3, ahead: V3, up: V3, stiff: number, dt: number): void {
  const link = 0.135
  if (a.tail.length !== TAIL || dot(sub(a.tail[0]!, root), sub(a.tail[0]!, root)) > 4)
    a.tail = Array.from({ length: TAIL }, (_, i) => add(root, ahead, -link * i))
  a.tail[0] = root
  for (let i = 1; i < TAIL; i++) {
    const u = i / (TAIL - 1)
    // A tail wants to go back and curl up; behind that it follows.
    const rest = add(add(a.tail[i - 1]!, ahead, -link * (0.95 - 0.7 * u)), up, link * (-0.15 + 1.15 * u + 0.5 * stiff))
    const q = mix3(a.tail[i]!, rest, clamp(dt * (22 - 13 * u)))
    a.tail[i] = add(a.tail[i - 1]!, unit(sub(q, a.tail[i - 1]!)), link)
  }
}
