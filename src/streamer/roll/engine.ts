import { courseOf, floor, gapAt, ground, sectionAt, slope, tilt } from './course'
import { begin, falling } from './fall'
import { clamp, ease, wrap } from './math'
import { create, dice, dt, gravity, has, record, slow, type Begin } from './state'
import { act, blocked, judge, room, runsDown, standing, touch, wind } from './things'
import { PACE, T } from './tuning'
import type { Gap, Input, State } from './types'

// A mouse on a wheel of cheese. Pure: a state of plain JSON, 60 ticks a second, its own dice; the same seed and hands give
// the same run. It knows the way only by x. What stands on it is in things.ts, how he falls in fall.ts.

export { create }
export type { State, Input }

/** How deep the missing wedge has the wheel sink, 0 to 1. */
export const dip = (angle: number) => ease(1 - Math.abs(wrap(angle)) / 0.62)

/** Puts him at x, standing: for the page's "start here", and for tests. */
export function startAt(o: Begin, x: number): State {
  const s = create(o)
  const c = courseOf(s)
  s.x = clamp(x, 0, c.goal - 1)
  const at = standing(s, s.x, 0, Infinity)
  s.height = s.best = at && at !== 'wall' ? at.y : floor(c, s.x)
  s.on = at && at !== 'wall' ? at.on : -1
  s.angle = s.x + T.phase
  return s
}

/** How much faster than the plan he is past the point where a wobble is a fall: the Feel panel's `warn`. */
const haste = (s: State) => (1.2 / s.feel.warn) ** 1.35

/** A key he fought the fall with is still down when he is up again. It may pull him upright, but not over once more. */
function awake(s: State, lean: number) {
  if (Math.sign(lean) !== s.stale || s.tick - s.reset > T.stale * 60) s.stale = 0
  return s.stale && s.lean * lean >= 0 ? 0 : lean
}

function balance(s: State, steer: number) {
  const c = courseOf(s)
  const v = Math.abs(s.speed) / s.feel.speed
  const moving = clamp(v)
  const wild = clamp((Math.abs(s.lean) - 0.29) * 3) * moving
  const steady = clamp((s.tick - s.landed) / 32)
  const leaning = s.on < 0 || c.things[s.on].kind === 'board' ? tilt(c, s.x) * T.drift * moving * steady : 0
  const push = (leaning + wind(s) * clamp(v * 2)) * slow(s) + clamp(steer, -1, 1) * s.feel.pull
  const torque = push + s.lean * (T.runaway * wild - T.centre - 4 * (1 - moving))
  s.omega += (torque - T.damping * s.omega) * dt
  const going = s.omega * s.lean > 0 && Math.abs(s.lean) > T.danger
  s.lean += s.omega * dt * (going ? haste(s) : 1)
  // The wheel finds back to the middle of what it rolls on, and a rail holds it there.
  const rail = s.on >= 0 && c.things[s.on].kind === 'rail' ? c.things[s.on] : null
  s.z += (T.steer * s.lean - (rail ? (s.z - rail.z) * T.hold : s.z * 0.55)) * (Math.abs(s.speed) / PACE) * dt
  const { wide, kerb } = sectionAt(c, s.x)
  if (kerb && Math.abs(s.z) > wide - 0.6) {
    s.z = Math.sign(s.z) * (wide - 0.6)
    if (s.lean * s.z > 0) s.omega -= Math.sign(s.z) * 9 * dt
  }
  if (Math.abs(s.lean) > T.danger) s.peril = true
  if (s.peril && Math.abs(s.lean) < T.saved) {
    s.peril = false
    s.save = s.tick
    s.saves++
    record(s, 'save', 3)
  }
  if (Math.abs(s.lean) >= T.tip || Math.abs(s.z) > wide) slip(s)
}

/** Tipped over, or off the edge. The tower's last metres go all the way down, once a run. */
function slip(s: State) {
  const long = s.x > T.long && s.course === 'full' && !s.falls.some((f) => f.kind === 'well' && f.from > T.long)
  begin(s, long ? 'well' : 'slip')
}

function leave(s: State, thunk: boolean) {
  const feel = Math.sqrt(s.feel.jump / 2.2) * slow(s)
  s.boost = thunk
  s.vy = (T.hop + (T.full - T.hop) * s.charge + (thunk ? T.thunk : 0)) * feel
    + Math.max(0, slope(courseOf(s), s.x) * s.speed * 0.5)
  s.launch = s.tick
  s.jumping = true
  s.wait = null
  s.charge = 0
  // Thrown back by something and still pushing: the jump goes at it, whenever it comes.
  if (s.tick - s.stopped < 120 && s.still === 0) s.speed = Math.max(s.speed, T.carry.from)
  if (!thunk) return
  s.thunkJumps++
  record(s, 'thunk', 4, 1)
}

/** Space comes up: at once, on the thunk, or held back a blink because the thunk is about to come. */
function letGo(s: State) {
  s.letGo = s.tick
  const off = wrap(s.angle)
  const round = !has(s, 'cubeWheel') && !has(s, 'mouseWalks') && s.speed > 1
  if (round && off < 0 && -off / s.speed < T.early) s.wait = { charge: s.charge, left: -off / s.speed + dt }
  else leave(s, round && Math.abs(off) < T.window * s.speed)
}

/** Stopped by something that stands in the way: it throws him back a little, so there is a run-up for the next try. */
function bonk(s: State) {
  const hard = clamp(Math.abs(s.speed) / 4)
  s.speed = -Math.sign(s.speed || 1) * (s.air ? 0.8 : T.bonk)
  s.stopped = s.tick
  s.omega += (dice(s) - 0.5) * 1.4 * hard
  if (hard > 0.15) record(s, 'bonk', 1, hard)
}

/** Short of the far side. */
function miss(s: State, gap: Gap) {
  const i = courseOf(s).gaps.indexOf(gap)
  s.misses[i]++
  s.x = Math.min(s.x, gap.to)
  if (gap.deep > 1 && gap.fall === 'slip') record(s, 'splash', 1, 1)
  if (gap.fall !== 'slip') return begin(s, gap.fall)
  begin(s, 'slip', s.course === 'test' ? 'void' : gap.deep > 1 ? 'ox' : 'tyres')
}

/** The canvas throws him over the river, or up the well when Space comes up just as he touches it. */
function boing(s: State) {
  const c = courseOf(s)
  record(s, 'boing', 1, 1)
  s.speed = Math.max(s.speed, T.canvas * slow(s))
  // From its near end the first throw only goes to its middle, and the second one over.
  const to = s.x < 59.6 ? 62 : 67.8
  const time = (to - s.x) / s.speed
  s.vy = (floor(c, to) - s.height) / time + (gravity(s) * time) / 2
  s.jumping = true
  s.boost = false
  s.launch = s.tick
  s.lean *= 0.5
  s.omega *= 0.3
}
function thrownUp(s: State) {
  record(s, 'up', 4, 1)
  begin(s, 'up')
}

function land(s: State, y: number, on: number) {
  const power = clamp(-s.vy / 12)
  s.height = y
  touch(s, on, power)
  if (on >= 0 && courseOf(s).things[on].kind === 'canvas') {
    if (s.tick - s.letGo <= T.touch * 60 && s.letGo > s.launch) return thrownUp(s)
    return boing(s)
  }
  if (s.air > 0.5) judge(s, false)
  s.on = on
  s.jumping = s.boost = false
  s.air = s.vy = 0
  s.landed = s.tick
  s.omega *= 0.3
  s.lean *= 0.68
  record(s, 'land', 1, power)
}

function fly(s: State, old: number, line: number) {
  const c = courseOf(s)
  s.air += dt
  s.vy -= gravity(s) * dt
  s.height += s.vy * dt
  if (s.vy > 0 && room(c, s.x, s.height) < 0) {
    s.vy = -1
    record(s, 'bonk', 2, 0.6)
  }
  // He helps himself a little towards the rail, and nobody notices.
  const rail = s.boost && c.things.find((t) => t.kind === 'rail' && s.x > t.x - 4 && s.x < t.x + 3)
  if (rail) s.z += (rail.z - s.z) * 2.6 * dt
  const gap = gapAt(c, s.x)
  if (gap && s.vy <= 0) {
    // Just short: the far edge catches him, a little further out after two misses.
    const help = s.misses[c.gaps.indexOf(gap)] >= 2 ? T.mercy : 0
    const under = floor(c, gap.to) - s.height
    if (gap.to - s.x < T.lip + help && under >= 0 && under < T.climb + help) {
      s.x = gap.to + 0.01
      return land(s, ground(c, s.x, s.z), -1)
    }
  }
  let at = standing(s, s.x, s.z, s.height)
  if (at === 'wall') {
    const before = c.gaps.find((g) => s.x > g.to && s.x < g.to + 0.6)
    if (before && s.height < floor(c, before.to)) return miss(s, before)
    // Beside a car he can lean on it, not into it.
    s.z = line
    at = standing(s, s.x, line, s.height)
  }
  if (at === 'wall') {
    s.x = old
    return bonk(s)
  }
  if (at && s.vy <= 0 && s.height <= at.y) return land(s, at.y, at.on)
  if (gap && s.height < floor(c, gap.from) - gap.deep) return miss(s, gap)
}

function roll(s: State, i: Input) {
  const c = courseOf(s)
  const { feel } = s
  let drive = clamp(i.drive ?? 0, -1, 1)
  if (feel.rolls) drive = drive < 0 && s.speed <= 0.05 ? 0 : drive < 0 ? -1 : 1
  const walking = has(s, 'mouseWalks')
  const run = runsDown(s)
  const railing = s.on >= 0 && c.things[s.on].kind === 'rail'
  const top = railing ? T.railSpeed * slow(s) : run ? feel.speed + (T.run - PACE) * slow(s) : feel.speed
  const want = drive * (drive < 0 ? T.reverse : top)
  const over = drive > 0 && s.speed > want
  // Thrown back, he lets it roll before he pushes again.
  const back = s.speed < 0 && s.tick - s.stopped < 90
  const rate = over ? (s.speed > (T.run + 0.1) * slow(s) ? T.settle : T.fade) : drive === 0 || back ? T.coast : s.speed * drive < 0 ? T.brake : T.push
  // In the air there is little to push against; but a hop from standing carries him on, over whatever stopped him.
  const hop = s.air > 0 && drive > 0 && s.speed < T.carry.to * slow(s)
  const change = hop ? T.carry.push * dt : rate * dt * (s.air ? 0.24 : 1) * (railing ? 2 : 1) / (over ? 1 : feel.weight)
  s.speed += clamp(want - s.speed, -change, change)
  if (run) s.speed = Math.min(Math.max(s.speed, top), s.speed - slope(c, s.x) * T.gravity * T.slide * dt)
  if (drive !== 0) s.turn = clamp(s.turn - Math.sign(drive) * dt * 4)
  s.still = !feel.rolls && !i.drive && !i.lean && !i.jump && !s.air ? s.still + dt : 0

  const [old, line] = [s.x, s.z]
  s.x = clamp(s.x + s.speed * dt, 0, c.long)
  if (s.x === 0 && s.speed < 0) s.speed = 0
  s.gait += (s.x - old) * 5.4
  const was = wrap(s.angle)
  s.angle = s.x + T.phase
  if (was * wrap(s.angle) <= 0 && Math.abs(was) < 0.2 && old !== s.x && !s.air && !walking) thunk(s)
  walk(s, walking)
  if (walking) s.lean = s.z = s.omega = 0
  else balance(s, awake(s, i.lean ?? 0))
  if (s.fall) return

  // Space crouches; letting go jumps, on the ground or a blink after it. In the air it is only held.
  if (i.jump) s.charge = clamp(s.charge + dt / feel.crouch)
  else if (s.charge > 0) {
    if (!s.jumping && s.air <= T.grace) letGo(s)
    else s.letGo = s.tick
    s.charge = 0
  }
  if (s.wait) {
    s.wait.left -= dt
    if (wrap(s.angle) >= 0 || s.wait.left <= 0) {
      s.charge = s.wait.charge
      leave(s, true)
    }
  }
  if (s.air || s.jumping) fly(s, old, line)
  else follow(s, old, line)
  if (s.fall) return
  // Late, but still in time: he has touched the canvas and lets go now.
  const canvas = c.things.findIndex((t) => t.kind === 'canvas')
  if (canvas >= 0 && s.letGo === s.tick && s.tick - s.things[canvas].hit <= T.touch * 60) return thrownUp(s)

  if (act(s)) return begin(s, 'slip', 'mattress')
  s.best = Math.max(s.best, s.height)
  if (s.x >= c.goal && !s.air) finish(s)
}

/** On the ground: up and down with what lies under the wheel. */
function follow(s: State, old: number, line: number) {
  let at = standing(s, s.x, s.z, s.height)
  if (blocked(s, s.x, s.z)) at = 'wall'
  if (at === 'wall') {
    // Leaning against its side, he slides along it.
    const beside = standing(s, s.x, line, s.height)
    if (beside && beside !== 'wall' && !blocked(s, s.x, line)) [at, s.z] = [beside, line]
  }
  if (at === 'wall') {
    s.x = old
    return bonk(s)
  }
  if (!at || at.y < s.height - T.bump) {
    s.air = dt
    s.vy = 0
    return
  }
  if (at.y > s.height + T.bump) {
    s.omega += (dice(s) - 0.5) * 2.2
    s.speed *= 0.86
    record(s, 'bonk', 1, 0.3)
  }
  if (at.on !== s.on) touch(s, at.on, 0.3)
  s.on = at.on
  s.height = at.y
}

/** The missing wedge comes round: a dip one sees, and it shakes him a little. */
function thunk(s: State) {
  s.thud = s.tick
  if (has(s, 'cubeWheel')) return
  s.omega += (dice(s) - 0.5) * Math.abs(s.speed) * T.shake
  record(s, 'thunk', 1, clamp(Math.abs(s.speed) / 4))
}

/** mouseWalks: he gets off, and the cheese rolls after him like a dog. */
function walk(s: State, walking: boolean) {
  s.walking = clamp(s.walking + (walking ? 1 : -1) * dt * 2)
  if (!walking) {
    s.loose = null
    return
  }
  s.peril = false
  const w = (s.loose ??= { x: s.x, z: s.z, height: s.height, angle: s.angle, speed: 0 })
  w.speed = (s.x - 2.6 - w.x) * 3
  w.x += w.speed * dt
  w.angle += w.speed * dt
  w.height = floor(courseOf(s), w.x)
}

function finish(s: State) {
  s.goal = true
  s.peril = false
  s.goalTick = s.tick
  if (s.course === 'full') s.pressed = s.tick
  s.speed = s.charge = 0
  record(s, 'goal', 5, 1)
}

/** Advances the supplied JSON state in place, one fixed tick. */
export function step(s: State, input: Input = {}) {
  if (s.menu) {
    s.menu.age++
    return s
  }
  s.tick++
  if (s.fall) {
    falling(s)
    act(s)
    if (!s.fall) s.stale = Math.sign(input.lean ?? 0) as State['stale']
  } else if (!s.goal) roll(s, input)
  else {
    s.lean *= 0.9
    s.turn *= 0.9
  }
  return s
}
