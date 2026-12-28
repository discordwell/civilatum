// The rules of rolling. A pure step at 60 ticks a second: the same seed and keys give the same run, and the state is
// plain JSON. The wheel leans, turns the way it leans, and tips over by itself past an edge that depends on its speed.
import { CONES, SHORT, STRIPS, ground, long, under } from './course'
import { GOAL, RIVER, onWay, toWay } from './way'
import type { Hit } from './course'
import { beginFall, fallOn } from './fall'
import { has, moment, roll, tell } from './state'
import { DRIVE, FALL, G, JUMP, LAND, LEAN, TICK, TURN, WHEEL } from './tuning'
import type { FallKind, RollInput, RollState } from './types'

export { create } from './state'

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** How steady it is: 0 standing, 1 at speed. */
const steady = (v: number): number => clamp((Math.abs(v) - 0.5) / (LEAN.steadyAt - 0.5), 0, 1)
/** The lean past which it tips over by itself. */
export const edgeOf = (v: number): number => lerp(LEAN.edge[0]!, LEAN.edge[1]!, steady(v))

/** Seconds from now to the nearest thunk at this speed, before or after. */
export const toThunk = (s: RollState): number => {
  const a = has(s, 'cube') ? wrap(s.turn * 4) / 4 : wrap(s.turn)
  return Math.abs(a) / Math.max(0.6, Math.abs(s.v) / WHEEL.r)
}

function fall(s: RollState, kind: FallKind): void {
  const drop = beginFall(s, kind)
  s.falls.push({ t: s.t, s: s.s, drop, kind })
  if (drop > 3.8) s.dents++
  moment(s, 'fall', kind === 'tip' ? 1 : 1.6 + drop / 3, drop)
  tell(s, kind === 'splash' ? 'splash' : 'fall', drop / 10)
}

/** Its lean, for one tick on the ground. True when it has gone over. */
function balance(s: RollState, cross: number): boolean {
  const k = steady(s.v)
  const edge = edgeOf(s.v)
  const over = Math.abs(s.lean) - edge
  const side = Math.sign(s.lean)
  let push = over < 0 ? -lerp(LEAN.right[0]!, LEAN.right[1]!,
    k) * s.lean * (1 - (s.lean / edge) ** 2) : LEAN.tip * over * side
  const rescue = s.shift * side < 0 && over > -0.12 ? LEAN.rescue : 1
  push += LEAN.weight * s.shift * rescue
  const t = s.t * TICK + (s.seed % 97)
  push += LEAN.unrest * (0.4 + 0.6 * k) * (Math.sin(t * 2.3) * 0.6 + Math.sin(t * 3.7 + 1) * 0.4)
  push += 0.8 * cross
  // Just after a landing the mouse is given a hand, and nobody notices.
  const help = s.help > 0 ? 1 : 0
  if (help) push -= 3.2 * s.lean
  const damp = lerp(LEAN.damp[0]!, LEAN.damp[1]!, Math.abs(s.shift)) + 2 * help
  s.leanV += (push - damp * s.leanV) * TICK
  s.lean += s.leanV * TICK
  if (Math.abs(s.lean) > edge) s.danger = Math.max(s.danger, Math.abs(s.lean))
  else if (s.danger > 0 && Math.abs(s.lean) < edge * 0.6) {
    s.saves++
    moment(s, 'save', 1 + (s.danger - edge) * 7)
    tell(s, 'save', (s.danger - edge) * 3)
    s.danger = 0
  }
  return Math.abs(s.lean) > LEAN.down
}

/** Turned back by something solid: `nx`, `nz` point away from it. A `long` one, a wall, is something to roll along. */
function bump(s: RollState, nx: number, nz: number, isLong: boolean): void {
  const [fx, fz] = [Math.sin(s.yaw), -Math.cos(s.yaw)]
  const dir = Math.sign(s.v) || 1
  const into = -(fx * nx + fz * nz) * dir
  if (into <= 0.02) return
  const hard = into * Math.abs(s.v)
  if (hard > 0.7) tell(s, 'bump', hard / 5)
  // Which way it is turned: along the wall, the way the course goes when it hits it square.
  const right = -fz * nx + fx * nz
  const along = into > 0.75 && isLong ? Math.sign(-onWay(s.s).tz * nx + onWay(s.s).tx * nz) || 1 : Math.sign(right) || 1
  if (into > 0.75) {
    s.leanV += (roll(s) - 0.5) * hard * 0.35
    s.v *= -0.25
    if (isLong && dir > 0) s.yaw = wrap(s.yaw + along * Math.min(0.35, hard * 0.16 + 0.03))
    return
  }
  s.yaw = wrap(s.yaw + along * dir * (Math.asin(clamp(into, 0, 1)) + 0.07))
  s.leanV += along * clamp(hard * 0.35 - 0.2, 0, 1)
  s.v *= 1 - 0.4 * into
}

/** Keeps it between the walls of the strips it is on, and out of whatever is higher than it. */
function walls(s: RollState): void {
  for (const h of under(s.x, s.z, 0.3)) {
    const room = h.w / 2 - 0.34
    if (Math.abs(h.d) < room || !(h.d < 0 ? h.left : h.right) || s.y < h.y - 0.4 || s.y > h.y +
      (s.mode === 'air' ? 3 : 0.4)) continue
    const side = Math.sign(h.d)
    const [rx, rz] = [-h.tz * side, h.tx * side]
    const back = Math.abs(h.d) - room
    s.x -= rx * back
    s.z -= rz * back
    bump(s, -rx, -rz, true)
  }
  const step = s.mode === 'air' ? LAND.lip : LAND.step
  for (const h of under(s.x, s.z, 0.26)) {
    if (h.y <= s.y + step || h.y > s.y + 6) continue
    const st = STRIPS[h.strip]!
    // A strip that starts lower and rises is a slope, met at its foot.
    const side = h.w / 2 + 0.26 - Math.abs(h.d)
    const [front, rear] = [h.l + 0.26, long(st.id) + 0.26 - h.l]
    const end = Math.min(front, rear)
    if (end < side) {
      const sign = front < rear ? -1 : 1
      s.x += h.tx * sign * end
      s.z += h.tz * sign * end
      bump(s, h.tx * sign, h.tz * sign, false)
    } else {
      const sign = Math.sign(h.d) || 1
      s.x += -h.tz * sign * side
      s.z += h.tx * sign * side
      bump(s, -h.tz * sign, h.tx * sign, true)
    }
  }
}

function cones(s: RollState): void {
  CONES.forEach((c, i) => {
    const it = s.cones[i]!
    if (it.t || Math.abs(c.y - s.y) > 0.9 || (c.x - s.x) ** 2 + (c.z - s.z) ** 2 > 0.3) return
    it.t = s.t
    it.yaw = s.yaw + (roll(s) - 0.5) * 1.2
    const right = Math.cos(s.yaw) * (c.x - s.x) + Math.sin(s.yaw) * (c.z - s.z)
    s.leanV += (right > 0 ? -1 : 1) * LAND.cone * Math.min(1, Math.abs(s.v) / 4)
    s.v *= 0.94
    tell(s, 'cone', Math.abs(s.v) / 5)
  })
}

function land(s: RollState, on: Hit): void {
  const hard = -s.vy
  s.y = on.y
  s.strip = on.strip
  s.vy = 0
  if (STRIPS[on.strip]!.kind === 'canvas') {
    // The wagon's canvas throws it on.
    s.vy = LAND.canvas
    s.v = Math.max(s.v, 4.5)
    s.lean *= 0.5
    s.leanV *= 0.3
    return tell(s, 'boing', 0.8)
  }
  s.mode = 'roll'
  s.stood = on.y
  s.leanV = s.leanV * 0.6 + s.lean * hard * LAND.shake + (roll(s) * 2 - 1) * hard * LAND.jolt
  s.lean *= LAND.calm
  s.help = 14
  if (hard > 1.2) tell(s, 'land', hard / 11)
  if (hard > 13.5 || Math.abs(s.lean) > 0.9) fall(s, 'tip')
}

function drive(s: RollState, input: RollInput, slope: number): void {
  // Up a ramp it sprints.
  const grade = STRIPS[s.strip]!.kind === 'ramp' ? slope * DRIVE.ramp : slope
  const up = input.up && !input.down
  const down = input.down
  const push = input.jump ? DRIVE.crouched : 1
  let a = (-G * DRIVE.hill * grade) / (1 + 2 * Math.abs(grade)) - DRIVE.drag * s.v
  if (up) a += (s.v < 0 ? DRIVE.brake : DRIVE.push * Math.max(0, 1 - s.v / DRIVE.top)) * push
  if (down) a -= (s.v > 0.15 ? DRIVE.brake : DRIVE.push * 0.7 * Math.max(0, 1 + s.v / DRIVE.back)) * push
  const was = s.v
  s.v = clamp(s.v + a * TICK, -DRIVE.back, DRIVE.max)
  // Left alone and nearly still, the mouse stands on the brake.
  if (!up && !down && Math.abs(s.v) < 0.35 && Math.abs(was) < 0.4) s.v *= 0.9
  s.face += ((down && s.v > -0.4 ? -1 : 1) - s.face) * 0.16
}

/** It has got off, and simply walks: no lean, no trouble, and it jumps better too. */
function walk(s: RollState, input: RollInput): void {
  s.v += ((input.up ? 4.3 : 0) - (input.down ? 1.5 : 0) - s.v) * 0.12
  s.yaw += 1.9 * TICK * ((input.right ? 1 : 0) - (input.left ? 1 : 0))
  s.lean = 0
  s.leanV = 0
}

/** With no key held it bends with the way a little, on the ground and in the air. */
function follow(s: RollState, way: number): void {
  const off = wrap(way - s.yaw)
  if (Math.abs(s.shift) < 0.2 && s.v > 0.5 && Math.abs(off) < 0.8) s.yaw += clamp(off, -0.4,
    0.4) * TURN.follow * Math.min(1, s.v / 3) * TICK
}

export function step(s: RollState, input: RollInput): void {
  s.t++
  if (s.mode === 'fall') return fallOn(s)
  const walks = has(s, 'walks')
  const done = s.mode === 'goal'
  const want = done ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0)
  s.shift += (want - s.shift) * (1 - Math.exp(-TICK / LEAN.shift))
  if (s.help > 0) s.help--

  const here = ground(s.x, s.z, s.y + LAND.step)
  const [fx, fz] = [Math.sin(s.yaw), -Math.cos(s.yaw)]
  let grade = 0
  let cross = 0
  if (here) {
    grade = here.grade * (fx * here.tx + fz * here.tz)
    cross = here.grade * (-fz * here.tx + fx * here.tz)
  }

  if (s.mode !== 'air') {
    if (done) s.v *= 0.94
    else if (walks) walk(s, input)
    else drive(s, input, grade)
    if (has(s, 'cube')) s.v *= 1 - 0.0035 * (1 + Math.cos(s.turn * 4))
    if (!walks && balance(s, -cross)) return fall(s, 'tip')
    // It rolls the way it leans, forward or back.
    const go = clamp(Math.abs(s.v) / TURN.from, 0, 1) * Math.sign(s.v)
    s.yaw += TURN.gain * Math.sin(clamp(s.lean, -TURN.most, TURN.most)) * go * TICK
    if (here) follow(s, Math.atan2(here.tx, -here.tz))
  } else {
    s.vy -= G * TICK
    s.leanV += (LEAN.weight * 1.3 * s.shift - 7 * s.lean - 2 * s.leanV) * TICK
    s.lean = clamp(s.lean + s.leanV * TICK, -0.8, 0.8)
    s.yaw += TURN.air * s.shift * TICK
    follow(s, onWay(s.s + 1).yaw)
    if (input.up && s.v < JUMP.push) s.v += DRIVE.push * TICK
  }

  // The jump: crouch while it is held, go when it is let go.
  const may = s.mode === 'roll' || (s.mode === 'air' && s.slipped > 0 && s.t - s.slipped < JUMP.late / TICK)
  if (input.jump && !done) s.crouch = Math.min(1, s.crouch + TICK / JUMP.charge)
  else if (s.crouch > 0) {
    if (may && !done) {
      const full = s.crouch * (2 - s.crouch)
      const thunk = !walks && s.v > 1 && toThunk(s) < JUMP.window
      s.vy = lerp(JUMP.low, JUMP.high, full) * (thunk || walks ? JUMP.thunk : 1) +
        (s.mode === 'roll' ? Math.max(0, s.v * grade) : 0)
      s.mode = 'air'
      s.slipped = 0
      s.y += 0.01
      s.jumps++
      tell(s, 'jump', full)
      if (thunk) {
        s.thunkJumps++
        moment(s, 'thunk', 1 + 2 * full)
        tell(s, 'thunk', 1)
      }
    }
    s.crouch = 0
  }

  // Along.
  const before = s.y
  s.x += Math.sin(s.yaw) * s.v * TICK
  s.z -= Math.cos(s.yaw) * s.v * TICK
  const rolled = s.turn + (s.v / WHEEL.r) * TICK
  const sides = has(s, 'cube') ? 4 : 1
  if (s.mode === 'roll' && !walks &&
    Math.floor((rolled * sides) / (2 * Math.PI)) !== Math.floor((s.turn * sides) / (2 * Math.PI))) {
    tell(s, 'thunk', 0.35 * Math.min(1, Math.abs(s.v) / 4))
    s.leanV += Math.sign(s.lean || 1) * 0.07
  }
  s.turn = rolled
  if (s.mode === 'air') s.y += s.vy * TICK

  walls(s)
  cones(s)

  if (s.mode === 'air') {
    const on = s.vy <= 0 ? ground(s.x, s.z, before + LAND.lip) : null
    if (on && s.y <= on.y) land(s, on)
    else if (s.vy < 0 && s.y < s.stood - FALL.after && !ground(s.x, s.z, s.y)) return fall(s,
      overRiver(s) ? 'splash' : 'edge')
  } else {
    const on = ground(s.x, s.z, s.y + LAND.step)
    if (on && on.y > s.y - 0.12 - Math.abs(s.v) * 0.012) {
      s.y = on.y
      s.stood = on.y
      s.strip = on.strip
    } else {
      // Nothing under it any more: it goes on the way it was going.
      s.mode = 'air'
      s.vy = clamp(s.v * grade, -3, 4)
      s.stood = s.y
      s.slipped = s.t
      if (!on) s.leanV += Math.sign(s.lean) * 0.4
    }
  }
  progress(s, here)
  if (s.mode === 'roll' && s.s >= GOAL) {
    s.mode = 'goal'
    s.goalAt = s.t
    s.crouch = 0
    moment(s, 'goal', 5)
    tell(s, 'goal', 1)
  }
}

const overRiver = (s: RollState): boolean => s.s > RIVER.from - 1 && s.s < RIVER.to + 1

function progress(s: RollState, here: Hit | null): void {
  // The short-cut is far from the way, and knows itself how far along it is.
  if (here && here.strip >= SHORT) [s.s, s.d] = [here.s, here.d]
  else if (s.strip < SHORT) {
    const at = toWay(s.x, s.z, s.s)
    s.s = at.s
    s.d = at.d
  } else s.s += s.v * TICK
  s.height = s.y
  s.best = Math.max(s.best, s.y)
}
