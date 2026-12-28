// From the run's state to where the wheel and the mouse are and how they hold themselves. What only the eye needs, a
// tail that lags and a helmet that slips, is kept here and not in the state.
import { add, atIn, clamp, facing, lerp, mix3, mul, smooth, sub, turned, unit, within } from '../deadwatch/ending/mesh'
import type { Frame, V3 } from '../deadwatch/ending/mesh'
import { FLAG_TURN } from './camera'
import { edgeOf, wrap } from './engine'
import { alongArcs } from './fall'
import { has } from './state'
import { TICK, WHEEL } from './tuning'
import type { RollState } from './types'
import type { MousePose } from './mouse'

/** What is drawn between two ticks. */
export interface Now {
  x: number
  y: number
  z: number
  yaw: number
  lean: number
  turn: number
}
export const nowOf = (s: RollState): Now => ({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, lean: s.lean, turn: s.turn })
export function between(a: Now, b: Now, u: number): Now {
  // A jump to somewhere else is not to be drawn as a flight there.
  if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 1) return b
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u), yaw: a.yaw + wrap(b.yaw - a.yaw) * u,
    lean: lerp(a.lean, b.lean, u),
    turn: lerp(a.turn, b.turn, u) }
}

export interface Loose {
  tail: V3[]
  tailV: V3[]
  askew: [number, number]
  askewV: [number, number]
  stepAt: number
  blink: number
  look: [number, number]
  squash: number
  squashV: number
  air: number
  flail: number
  t: number
}
export const loose = (): Loose => ({ tail: [], tailV: [], askew: [0, 0], askewV: [0, 0], stepAt: 0, blink: 0,
  look: [0, 0], squash: 0, squashV: 0, air: 0,
  flail: 0, t: 0 })

/** The wheel's own axes: x its axle to the right, y up through its middle, z backwards. */
function wheelFrame(o: V3, yaw: number, lean: number, turn: number): Frame {
  const right: V3 = [Math.cos(yaw), 0, Math.sin(yaw)]
  const back: V3 = [-Math.sin(yaw), 0, Math.cos(yaw)]
  const x: V3 = add(mul(right, Math.cos(lean)), [0, -Math.sin(lean), 0])
  const y: V3 = add(mul(right, Math.sin(lean)), [0, Math.cos(lean), 0])
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return { o, x, y: add(mul(y, c), back, -s), z: add(mul(back, c), y, s) }
}
/** How far the wheel sinks into its gap, or a cube falls on its side. */
export function dipOf(turn: number, cube: boolean): number {
  if (cube) {
    const a = wrap(turn * 4) / 4
    return WHEEL.r * (1 - 1.3 * Math.cos(Math.PI / 4 - Math.abs(a))) * 0.9
  }
  const a = Math.abs(wrap(turn))
  return a < WHEEL.gap / 2 ? WHEEL.dip * Math.cos((a / WHEEL.gap) * Math.PI) : 0
}

export interface Drawn {
  wheel: Frame
  mouse: MousePose | null
  /** What the camera follows and the shadow lies under. */
  heart: V3
}

export function pose(s: RollState, n: Now, l: Loose, dt: number): Drawn {
  l.t += dt
  const cube = has(s, 'cube')
  const walks = has(s, 'walks')
  const right: V3 = [Math.cos(n.yaw), 0, Math.sin(n.yaw)]
  const ahead: V3 = [Math.sin(n.yaw), 0, -Math.cos(n.yaw)]
  const up: V3 = unit(add(mul(right, Math.sin(n.lean)), [0, Math.cos(n.lean), 0]))
  const inAir = s.mode === 'air'
  const f = s.fall
  const ft = f ? (s.t - f.t) * TICK : 0

  const land = s.events.filter((e) => (e.kind === 'land' || e.kind === 'boing') && s.t - e.t < 2).length > 0
  if (land) l.squashV -= 2.2 * (s.events.find((e) => s.t - e.t < 2)?.k ?? 0.4) * 60 * dt
  l.squashV += (-190 * l.squash - 15 * l.squashV) * dt
  l.squash = clamp(l.squash + l.squashV * dt, -0.24, 0.14)

  const centre = add([n.x, n.y, n.z], up, WHEEL.r - (inAir ? 0 : dipOf(n.turn, cube)))
  let wheel = wheelFrame(centre, n.yaw, n.lean, n.turn)
  if (walks) wheel = wheelFrame([-5.6, 0.24, 48.6], 0.6, 1.3, 2)

  // The mouse on top of it: it stands where the rim is.
  // It hops over the missing wedge when that comes round to the top.
  const gap = Math.abs(wrap(n.turn - Math.PI))
  const over = cube || f ? 0 : 0.1 * smooth(1.35 - gap / (WHEEL.gap * 0.62)) * clamp(Math.abs(s.v))
  const top = add(centre, up, WHEEL.r + 0.02 + over)
  // It turns round to brake, and at the flag to whoever watches.
  const turnedRound = s.mode === 'goal' ? (Math.PI - FLAG_TURN) * smooth(((s.t - s.goalAt!) * TICK - 0.9) * 1.6) : lerp(Math.PI, 0, smooth((s.face + 1) / 2))
  const way = add(mul(ahead, Math.cos(turnedRound)), right, Math.sin(turnedRound))
  const lookUp = unit(mix3(up, [0, 1, 0], 0.35))
  let at = facing(walks ? [n.x, n.y, n.z] : top, way, lookUp)
  const speed = walks ? s.v * 1.1 : Math.abs(s.v)
  l.stepAt += (s.mode === 'air' || f ? 5 : 3.2 + speed * 3.1) * (speed > 0.2 || f ||
    inAir ? 1 : 0) * dt * (walks ? 1.1 : 1)
  const stride = f || inAir ? 0 : clamp(speed / 2.6) * (1 - s.crouch * 0.8)
  const risk = f || walks ? 0 : smooth((Math.abs(s.lean) / edgeOf(s.v) - 0.5) / 0.5)
  const ease = (a: number, b: number, k: number): number => a + (b - a) * (1 - Math.exp(-dt * k))
  l.flail = ease(l.flail, risk, 12)
  l.air = ease(l.air, inAir && (s.vy > -9) ? 1 : 0, 14)
  let recline = 0
  let sit = 0
  let cheer = 0
  let crouch = s.crouch
  let tilt = -s.shift * 0.8 * (s.face > 0 ? 1 : -1) + clamp(-n.lean * 0.9, -0.5, 0.5) * -0.6
  if (walks) tilt = 0

  if (f) {
    const drop = f.kind !== 'tip'
    const m = alongArcs(f.mouse, ft)
    const w = f.wheel.length ? alongArcs(f.wheel, ft) : null
    const done = f.ticks * TICK
    const facingUp = f.to
    const fwd: V3 = [Math.sin(facingUp.yaw), 0, -Math.cos(facingUp.yaw)]
    if (drop && w) {
      const [hung, downAt] = [f.mouse[0]!.t1, f.mouse[2]!.t1]
      const u = smooth((ft - hung * 0.6) / 0.3)
      // It lies back in the air, turned to whoever watches.
      const seen = n.yaw + wrap(facingUp.yaw - n.yaw) * smooth(ft / downAt) + Math.PI - 0.55 + Math.sin(ft * 3) * 0.25
      const face: V3 = [Math.sin(seen), 0, -Math.cos(seen)]
      const down = ft > downAt
      recline = down ? Math.max(0, 1 - (ft - downAt) * 7) : u
      sit = down ? 1 : 0
      l.air = 0
      const lying = facing([m.x, m.y - 0.25 * recline, m.z], mix3(way, face, smooth(ft / (hung * 0.5))))
      at = within(lying, turned([0, 0, 0], 0, 0, Math.sin(ft * 4) * 0.3 * recline))
      // The wheel tumbles all the way, comes down behind the mouse, and rolls.
      const tumble = ft < f.wheel[2]!.t0 ? 1 : Math.max(0, 1 - (ft - f.wheel[2]!.t0) / 0.15)
      const roll = clamp((ft - f.scoop) / (done - f.scoop))
      const o: V3 = roll > 0 ? mix3([w.x, w.y, w.z], [facingUp.x, facingUp.y + WHEEL.r, facingUp.z], roll) : [w.x, w.y,
        w.z]
      // It comes with its missing wedge in front, like a mouth.
      wheel = wheelFrame(o, lerp(facingUp.yaw, n.yaw + ft * 5, tumble), Math.sin(ft * 7) * 1.5 * tumble,
        tumble > 0 ? n.turn + ft * 11 : 3.5 + (ft - f.scoop) * 5)
      // Up onto it, as it comes by underneath.
      const hop = smooth((roll - 0.42) / 0.58)
      if (hop > 0) {
        sit = 1 - hop
        l.air = Math.sin(hop * Math.PI)
        at = facing(add(mix3(at.o, add(o, [0, WHEEL.r + 0.02, 0]), hop), [0, Math.sin(hop * Math.PI) * 0.45, 0]),
          mix3(face, fwd, hop))
      }
    } else {
      // Tipped over: off it rolls; it stamps on the rim, and the wheel flips up under it.
      const flip = smooth((ft - 0.68) / (done - 0.68))
      const over = Math.min(1.5, Math.abs(n.lean) + ft * ft * 26)
      const rattle = ft > 0.15 && ft < 0.68 ? Math.sin(ft * 42) * 0.07 * (0.68 - ft) * 3 : 0
      const base: V3 = mix3([n.x, n.y, n.z], [facingUp.x, facingUp.y, facingUp.z], flip)
      const lean = f.side * lerp(over + rattle, 0, flip)
      const tall = Math.max(WHEEL.half, Math.cos(lean) * WHEEL.r)
      wheel = wheelFrame([base[0] + right[0] * Math.sin(lean) * WHEEL.r * 0.9, base[1] + tall +
        Math.sin(flip * Math.PI) * 0.5, base[2] + right[2] * Math.sin(lean) * WHEEL.r * 0.9],
        lerp(n.yaw, facingUp.yaw, flip), lean, n.turn + flip * 6.28)
      const rolling = ft < 0.5 ? (ft / 0.5) * Math.PI * 2 * f.side : 0
      const on = add([facingUp.x, facingUp.y, facingUp.z], [0, WHEEL.r * 2 + 0.02, 0])
      const o = mix3([m.x, m.y, m.z], on, flip)
      at = within(facing(add(o, [0, Math.sin(flip * Math.PI) * 0.55, 0]), fwd),
        turned([0, rolling ? 0.2 : 0, 0], 0, 0, rolling))
      crouch = ft < 0.5 ? 0.8 : flip > 0 ? 0 : 0.2
      sit = 0
      l.air = flip > 0 && flip < 1 ? 1 : 0
    }
  }
  if (s.mode === 'goal') {
    cheer = smooth(((s.t - s.goalAt!) * TICK - 0.3) * 3)
    tilt = Math.sin(l.t * 5) * 0.3 * cheer
  }

  // It looks where it leans, and now and then at you.
  const idle = s.v < 0.2 && s.mode === 'roll' ? smooth((Math.sin(l.t * 0.9) - 0.2) * 2) : 0
  const wantLook: [number, number] = f && f.kind !== 'tip' && ft < f.mouse[2]!.t1 ? [0.1, 0.05] : [-s.shift * 0.5 +
    idle * 1.1, s.crouch * 0.25 + 0.3 * cheer]
  l.look[0] = ease(l.look[0], wantLook[0], 9)
  l.look[1] = ease(l.look[1], wantLook[1], 9)
  l.blink = Math.sin(l.t * 1.3) > 0.985 || Math.sin(l.t * 2.17 + 1) > 0.992 ? 1 : 0

  // The helmet is too big: it slips after every shove.
  const shove: [number, number] = [n.lean * 0.9 + s.leanV * 0.06, inAir ? clamp(s.vy * 0.035, -0.3,
    0.3) : l.squash * 1.6]
  for (const i of [0, 1] as const) {
    l.askewV[i] += ((shove[i] - l.askew[i]) * 120 - l.askewV[i] * 7) * dt
    l.askew[i] = clamp(l.askew[i] + l.askewV[i] * dt, -0.42, 0.42)
  }

  const mouse: MousePose = { at, step: l.stepAt, stride, crouch: clamp(crouch - l.squash * 1.8), tilt, flail: l.flail,
    air: f && f.kind !== 'tip' ? 0 : l.air, recline, sit, cheer,
    look: l.look, blink: f && f.kind !== 'tip' && ft > 0.12 && ft < 0.2 ? 1 : l.blink, tail: [], askew: l.askew,
      dents: s.dents }
  mouse.tail = tail(l, at, n.lean, recline, dt)
  return { wheel, mouse: has(s, 'noMouse') ? null : mouse, heart: f ? add(at.o, [0, 0.3, 0]) : centre }
}

/** Five points that hang on each other: the tail swings out against the lean. */
function tail(l: Loose, at: Frame, lean: number, recline: number, dt: number): V3[] {
  const root = atIn(at, [0, 0.16, -0.2])
  const want = [1, 2, 3, 4, 5].map((i): V3 => {
    const u = i / 5
    const side = lean * 1.1 * u + 0.16 * Math.sin(u * 3.4) + Math.sin(l.t * 3 - u * 3) * 0.05 * u
    const up = (0.5 * u * u + 0.04 * u) * (1 - recline)
    return add(add(root, at.z, -0.42 * Math.sin(u * 1.5)), add(mul(at.x, side), [0, up, 0]))
  })
  if (l.tail.length !== 5 || Math.hypot(...sub(l.tail[0]!, root)) > 2) {
    l.tail = want
    l.tailV = want.map((): V3 => [0, 0, 0])
  }
  const k = Math.min(dt, 1 / 30)
  l.tail = l.tail.map((p, i) => {
    const pull = sub(want[i]!, p)
    const v = add(mul(l.tailV[i]!, Math.exp(-k * 9)), pull, (260 - i * 34) * k)
    l.tailV[i] = v
    return add(p, v, k)
  })
  // No further from each other than it is long.
  let last = root
  l.tail = l.tail.map((p) => {
    const d = sub(p, last)
    const q = add(last, unit(d), Math.min(0.17, Math.hypot(...d)))
    last = q
    return q
  })
  return l.tail
}
