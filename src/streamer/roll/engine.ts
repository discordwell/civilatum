import { TAU, clamp, bank, deck, ease, floor, gapAt, mix, rail, slope, width } from './course'
import { T } from './tuning'

export type Bug = 'missing' | 'cube' | 'walk'
export type Input = { drive?: number; lean?: number; jump?: boolean }
export interface Moment {
  tick: number
  kind: 'thunk' | 'fall' | 'save' | 'goal'
  weight: number
}
interface Fall {
  time: number
  from: number
  top: number
  side: number
  to: number
  low: number
  drop: number
}
export interface State {
  seed: number
  dice: number
  bugs: Bug[]
  tick: number
  x: number
  z: number
  height: number
  best: number
  goal: boolean
  goalTick: number | null
  speed: number
  vy: number
  angle: number
  turn: number
  gait: number
  lean: number
  omega: number
  peril: boolean
  charge: number
  air: number
  jumping: boolean
  high: boolean
  boost: boolean
  fall: Fall | null
  falls: { tick: number; drop: number }[]
  saves: number
  thunkJumps: number
  dent: boolean
  moments: Moment[]
  landed: number
  thud: number
  launch: number
  save: number
  reset: number
  parked: { x: number; z: number; y: number; angle: number } | null
  walking: number
}
const dt = 1 / 60
// Axle angle zero has the missing wedge directly underneath. The run-up puts it underfoot before each lip.
const { phase } = T
export const flat = (x: number) => x - TAU * Math.round(x / TAU)
export const dip = (angle: number) => ease(1 - Math.abs(flat(angle)) / 0.62)
export function create({ seed = 7, bugs = [] }: { seed?: number; bugs?: Bug[] } = {}): State {
  return {
    seed, dice: seed >>> 0, bugs: [...bugs], tick: 0, x: 0, z: 0, height: 0, best: 0, goal: false, goalTick: null,
    speed: 0, vy: 0, angle: phase, turn: 0, gait: 0, lean: 0, omega: 0, peril: false, charge: 0,
    air: 0, jumping: false, high: false, boost: false, fall: null, falls: [], saves: 0, thunkJumps: 0,
    dent: false, moments: [], landed: -100, thud: -100, launch: -100, save: -100, reset: -100, parked: null, walking: 0,
  }
}
function dice(s: State) {
  s.dice = (Math.imul(s.dice, 1664525) + 1013904223) >>> 0
  return s.dice / 4294967296
}
function record(s: State, kind: Moment['kind'], weight: number) {
  s.moments.push({ kind, weight, tick: s.tick })
}
function spill(s: State) {
  let to = Math.max(0, s.x - T.rollback - dice(s) * 2)
  for (const [a, b] of T.gaps) {
    if (to > a - 7 && to < b + 1) to = s.x > b + 2 ? b + 1 : a - 8
  }
  const top = s.height
  const low = floor(to)
  const drop = Math.max(0, top - low) + 2.05 + dice(s) * 1.15
  const side = Math.sign(s.lean || s.z || 1)
  s.fall = { time: 0, from: s.x, top, to, low, drop, side }
  s.falls.push({ tick: s.tick, drop })
  s.speed = s.vy = s.charge = s.air = 0
  s.high = s.peril = s.jumping = s.boost = false
  record(s, 'fall', drop > T.dent ? 5 : 3)
}

// Overshoot the edge, hit a spring, return to an earlier piece of road. The loose wheel follows late.
export function tumble(s: State, t: number) {
  const f = s.fall!
  const kick = ease(t / 0.43)
  const rebound = clamp((t - 0.43) / 0.57)
  const x = mix(f.from + 1.2 * Math.sin(Math.PI * kick), f.to, ease(rebound))
  const y = mix(f.top, f.top - f.drop, kick * kick) + 0.58 * Math.sin(kick * Math.PI)
    + rebound * (f.low - f.top + f.drop + 7 * (1 - rebound))
  const z = mix(4.5, 0, ease(rebound)) * ease(t / 0.33)
  return { x, y, z }
}
function falling(s: State) {
  const f = s.fall!
  const t = f.time = Math.min(1, f.time + dt / T.tumble)
  const { x, y, z } = tumble(s, t)
  s.x = x
  s.height = y
  s.z = mix(s.z, z, clamp(t * 4))
  if (t >= 0.43 && f.drop > T.dent) s.dent = true
  if (t < 1) return
  s.fall = null
  s.landed = s.reset = s.tick
  s.angle = s.x + phase
  s.lean = s.omega = 0
}

function balance(s: State, steer: number) {
  const v = Math.abs(s.speed) / T.speed
  const moving = clamp(v)
  const hand = clamp(steer, -1, 1)
  const wild = clamp((Math.abs(s.lean) - 0.29) * 3) * moving
  const wind = Math.sin(s.x * 0.58 + s.seed * 17) * T.sway
  const camber = s.high ? 0 : bank(s.x) * T.drift
  const steady = clamp((s.tick - s.landed) / 32)
  const push = (camber + wind) * moving * steady + hand * T.lean
  const torque = push + s.lean * (T.runaway * wild - T.centre - 4 * (1 - moving))
  s.omega += (torque - T.damping * s.omega) * dt
  s.lean += s.omega * dt
  s.z += (T.steer * s.lean - s.z * 0.55) * v * dt
  if (Math.abs(s.lean) > T.danger) s.peril = true
  if (s.peril && Math.abs(s.lean) < T.saved) {
    s.peril = false
    s.save = s.tick
    s.saves++
    record(s, 'save', 3)
  }
  if (Math.abs(s.lean) >= T.tip || Math.abs(s.z) > width(s.x)) spill(s)
}

function leave(s: State) {
  s.boost = Math.abs(flat(s.angle)) < T.window * T.speed
    && !s.bugs.includes('cube') && !s.bugs.includes('walk')
  s.vy = mix(T.hop, T.jump, s.charge) + (s.boost ? T.thunk : 0) + Math.max(0, slope(s.x) * s.speed * 0.5)
  s.launch = s.tick
  s.jumping = true
  if (s.boost) {
    s.thunkJumps++
    record(s, 'thunk', 4)
  }
}

function fly(s: State, prev: number) {
  s.air += dt
  s.vy -= T.gravity * dt
  s.height += s.vy * dt
  const gap = gapAt(s.x)
  const land = gap && (s.jumping && gap[1] - s.x < T.lip) ? gap[1] : s.x
  const shelf = rail(land)
  const high = shelf > 0 && Math.abs(s.z) <= T.railWidth && prev >= floor(land) + shelf
  const target = deck(land, high)
  if (s.vy <= 0 && (!gap || land !== s.x) && s.height <= target && s.height >= target - T.landing) {
    s.x = land
    s.height = target
    s.high = high
    s.jumping = s.boost = false
    s.air = s.vy = 0
    s.landed = s.tick
    s.omega *= 0.3
    s.lean *= 0.68
  } else if (s.height < floor(s.x) - T.landing) spill(s)
}

function roll(s: State, i: Input) {
  const drive = clamp(i.drive ?? 0, -1, 1)
  const walking = s.bugs.includes('walk')
  if (walking && !s.parked) s.parked = { x: s.x, z: s.z, y: s.height, angle: s.angle }
  if (!walking) s.parked = null
  s.walking = clamp(s.walking + (walking ? 1 : -1) * dt * 2)
  const top = s.high ? T.railSpeed : T.speed
  const desired = drive * (drive < 0 ? T.reverse : top)
  const rate = drive === 0 ? T.coast : s.speed * drive < 0 ? T.brake : T.push
  const change = rate * dt * (s.air ? 0.24 : 1) * (s.high ? 2 : 1)
  s.speed += clamp(desired - s.speed, -change, change)
  if (drive !== 0) s.turn = clamp(s.turn - Math.sign(drive) * dt * 4)
  const old = s.x
  s.x = clamp(s.x + s.speed * dt, 0, T.goal + 3)
  if (s.x === 0 && s.speed < 0) s.speed = 0
  s.gait += (s.x - old) * 5.4
  const was = flat(s.angle)
  s.angle = s.x + phase
  if (was * flat(s.angle) <= 0 && Math.abs(was) < 0.2 && old !== s.x && !s.air && !walking) {
    s.thud = s.tick
    if (!s.bugs.includes('cube')) {
      s.omega += (dice(s) - 0.5) * Math.abs(s.speed) * 0.22
      record(s, 'thunk', 1)
    }
  }
  if (!walking) balance(s, i.lean ?? 0)
  else {
    s.lean = s.z = s.omega = 0
    s.peril = false
  }
  if (s.fall) return

  if (!s.jumping && s.air <= T.grace) {
    if (i.jump) s.charge = clamp(s.charge + dt / T.charge)
    else if (s.charge > 0) {
      leave(s)
      s.charge = 0
    }
  }
  if (s.high && (!rail(s.x) || Math.abs(s.z) > T.railWidth)) {
    s.high = false
    s.jumping = true
  }
  if (s.air || s.jumping || gapAt(s.x)) fly(s, s.height)
  else s.height = deck(s.x, s.high)
  if (s.fall) return
  s.best = Math.max(s.best, s.height)
  if (s.x >= T.goal && !s.air) {
    s.goal = true
    s.peril = false
    s.goalTick = s.tick
    s.speed = s.charge = 0
    record(s, 'goal', 5)
  }
}

/** Advances the supplied JSON state in place, one fixed tick. */
export function step(s: State, input: Input = {}) {
  s.tick++
  if (s.fall) falling(s)
  else if (!s.goal) roll(s, input)
  else {
    s.lean *= 0.9
    s.turn *= 0.9
  }
  return s
}
