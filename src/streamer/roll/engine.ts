import { courseOf, floor, gapAt, ground, sectionAt, slope, soft, tilt } from './course'
import { begin, falling } from './fall'
import { drift, faint, heel, lift, mischief, rammed, refuse, shrink, sprawl, squeak, weight } from './faults'
import { clamp, ease, wrap } from './math'
import { haunt, menuTick } from './menu'
import { create, dice, dt, gravity, has, record, slow, still, type Begin } from './state'
import { act, blocked, judge, room, runsDown, standing, touch, wind } from './things'
import { PACE, T } from './tuning'
import type { Gap, Input, State } from './types'

// A mouse on a wheel of cheese. Pure: a state of plain JSON, 60 ticks a second, its own dice; the same seed and hands give
// the same run. It knows the way only by x. What stands on it is in things.ts, how he falls in fall.ts.

export { create }
export type { State, Input }

/** How deep the missing wedge has the wheel sink, 0 to 1. */
export const dip = (angle: number) => ease(1 - Math.abs(wrap(angle)) / 0.62)
/** How far the wheel is past its thunk. A cube has four of them. */
const beat = (s: State) => has(s, 'cubeWheel') ? wrap(s.angle * 4) / 4 : wrap(s.angle)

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
  if (has(s, 'cannotFall')) return sprawl(s, steer)
  if (s.odd.moon) return drift(s)
  const c = courseOf(s)
  const v = Math.abs(s.speed) / s.feel.speed
  const moving = clamp(v)
  const held = soft(c, s.x), wild = held ? 0 : clamp((Math.abs(s.lean) - 0.29) * 3) * moving
  const steady = clamp((s.tick - s.landed) / 32)
  const leaning = s.on < 0 || c.things[s.on].kind === 'board' ? tilt(c, s.x) * (held ? T.sags : T.drift) * moving * steady : 0
  const push = (leaning + wind(s) * clamp(v * 2)) * slow(s) + clamp(steer, -1, 1) * s.feel.pull * (held === 'behind' ? T.eases : 1)
  const torque = push + s.lean * (T.runaway * wild - (held === 'behind' ? T.rights : T.centre) - 4 * (1 - moving))
  s.omega += (torque - T.damping * s.omega) * dt
  const going = s.omega * s.lean > 0 && Math.abs(s.lean) > T.danger
  s.lean += s.omega * dt * (going ? haste(s) : 1)
  if (held && Math.abs(s.lean) > T.hangs) [s.lean, s.omega] = [Math.sign(s.lean) * T.hangs, 0]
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

/** How often he has fallen into the gap he is over, or comes to within `near` metres, and that gap. */
function missed(s: State, near = 0) {
  const c = courseOf(s)
  const gap = c.gaps.find((g) => s.x > g.from - near && s.x < g.to)
  return { gap, times: gap ? s.misses[c.gaps.indexOf(gap)] : 0 }
}

function leave(s: State, thunk: boolean) {
  const c = courseOf(s)
  const feel = Math.sqrt(s.feel.jump / 2.2) * slow(s)
  s.boost = thunk
  s.vy = (T.hop + (T.full - T.hop) * s.charge + (thunk ? T.thunk : 0)) * feel
    + Math.max(0, slope(c, s.x) * s.speed * 0.5)
  lift(s)
  s.launch = s.tick
  s.jumping = true
  s.wait = null
  s.charge = 0
  // Thrown back by something and still pushing: the jump goes at it, whenever it comes.
  if (s.tick - s.stopped < 120 && s.still === 0) s.speed = Math.max(s.speed, T.carry.from)
  // On the thunk, or the third time at a gap, he jumps as high as it takes, however short he crouched: over it, and on the thunk
  // onto the rail where there is one. Nobody hears THUNK and falls short.
  const { gap, times } = missed(s, T.again)
  if (gap && (thunk || times >= 2)) {
    const rail = thunk && c.things.find((t) => t.kind === 'rail' && t.x > gap.from && t.x < gap.to)
    const [to, up] = rail ? [rail.x + 0.4, ground(c, rail.x) + rail.tops![0][1]] : [gap.to + 0.4, floor(c, gap.to)]
    const time = (to - s.x) / Math.max(s.speed, T.carry.from)
    s.vy = Math.max(s.vy, Math.min((up - s.height) / time + (weight(s) * time) / 2, (T.full + T.thunk) * slow(s)))
    // Higher than the best jump he cannot go: over a wide one the thunk takes him as fast as if he had come running. The river
    // is wider than that, and has a wagon.
    const flies = (s.vy + Math.sqrt(Math.max(0, s.vy ** 2 + 2 * weight(s) * (s.height - up)))) / weight(s)
    const takes = (to - s.x) / flies
    if (thunk && takes < T.run * slow(s)) s.speed = Math.max(s.speed, takes)
  }
  if (!thunk) return
  s.thunkJumps++
  record(s, 'thunk', 4, 1)
}

/** Space comes up: at once, on the thunk, or held back a blink because the thunk is about to come. */
function letGo(s: State) {
  s.letGo = s.tick
  if (has(s, 'jumpGone')) return refuse(s)
  const off = beat(s)
  const turns = s.speed / s.radius
  const round = !has(s, 'mouseWalks') && !s.odd.flat && s.speed > 1
  if (round && off < 0 && -off / turns < T.early) s.wait = { charge: s.charge, left: -off / turns + dt }
  else leave(s, round && Math.abs(off) < T.window * turns)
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
  // All the way down is a joke for once. From then on something is there under it that throws him back: 55 s and four tries for one gap, "from the second on it was spite" (a stranger, 2026-12-31).
  if (gap.fall === 'drop' && s.misses[i] > 1) return begin(s, 'slip', 'spring')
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
  const power = has(s, 'mouseGiant') ? 1 : clamp(-s.vy / 12)
  if (has(s, 'mouseGiant')) record(s, 'quake', 1, clamp(-s.vy / 8))
  s.height = y
  s.odd.twist = 0
  touch(s, on, power)
  if (on >= 0 && courseOf(s).things[on].kind === 'canvas') {
    if (s.tick - s.letGo <= T.touch * 60 && s.letGo > s.launch) return thrownUp(s)
    return boing(s)
  }
  s.on = on
  s.jumping = s.boost = s.odd.moon = false
  s.air = s.vy = 0
  s.landed = s.tick
  s.omega *= 0.3
  s.lean *= 0.68
  record(s, 'land', 1, power)
}

/** The jury has seen enough when he comes down and is going to make it: he still sees their marks before he is beside them. */
function judged(s: State) {
  if (s.vy > 0 || s.air < 0.28 || (s.jury && s.jury.tick >= s.launch)) return
  const c = courseOf(s)
  /** Seconds until he is as low as the way at x. */
  const till = (x: number) => (s.vy + Math.sqrt(s.vy * s.vy + 2 * weight(s) * Math.max(0, s.height - floor(c, x)))) / weight(s)
  // The gap he is over, or comes down in.
  const gap = gapAt(c, s.x) ?? gapAt(c, s.x + s.speed * till(s.x))
  const left = till(gap ? gap.to : s.x)
  if (left < 0.6 && (!gap || s.x + s.speed * left > gap.to)) judge(s, false)
}

function fly(s: State, old: number, line: number) {
  const c = courseOf(s)
  s.air += dt
  s.vy -= weight(s) * dt
  s.height += s.vy * dt
  if (s.vy > 0 && room(c, s.x, s.height) < 0) {
    s.vy = -1
    record(s, 'bonk', 2, 0.6)
  }
  // He helps himself a little towards the rail, and nobody notices.
  const rail = s.boost && c.things.find((t) => t.kind === 'rail' && s.x > t.x - 4 && s.x < t.x + 3)
  if (rail) s.z += (rail.z - s.z) * 2.6 * dt
  judged(s)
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
    bonk(s)
    // It stops him, and what is under him there still catches him.
    at = standing(s, old, s.z, s.height)
    if (at === 'wall') return
  }
  if (at && s.vy <= 0 && s.height <= at.y) return land(s, at.y, at.on)
  // Too deep; or what stands in the gap has stopped him, and it is too late to jump.
  const stuck = s.air > T.grace && s.tick - s.stopped < s.air * 60
  if (gap && (stuck || s.height < floor(c, gap.from) - gap.deep)) return miss(s, gap)
}

function roll(s: State, i: Input) {
  const c = courseOf(s)
  const { feel } = s
  let drive = clamp(i.drive ?? 0, -1, 1)
  if (feel.rolls) drive = drive < 0 && s.speed <= 0.05 ? 0 : drive < 0 ? -1 : 1
  const walking = has(s, 'mouseWalks')
  const run = runsDown(s)
  const railing = s.on >= 0 && c.things[s.on].kind === 'rail'
  const top = (railing ? T.railSpeed * slow(s) : run ? feel.speed + (T.run - PACE) * slow(s) : feel.speed) * (walking ? T.odd.walk : 1)
  const want = drive * (drive < 0 ? T.reverse : top)
  const over = drive > 0 && s.speed > want
  // Thrown back, he lets it roll before he pushes again.
  const back = s.speed < 0 && s.tick - s.stopped < 90
  const rate = over ? (s.speed > (T.run + 0.1) * slow(s) ? T.settle : T.fade) : drive === 0 || back ? T.coast : s.speed * drive < 0 ? T.brake : T.push
  // In the air there is little to push against; but a hop from standing carries him on, over whatever stopped him.
  const hop = s.air > 0 && drive > 0 && s.speed < T.carry.to * slow(s)
  const heavy = feel.weight * (has(s, 'mouseGiant') ? T.odd.giant.weight : 1)
  const change = hop ? T.carry.push * dt : rate * dt * (s.air ? 0.24 : 1) * (railing ? 2 : 1) / (over ? 1 : heavy)
  s.speed += clamp(want - s.speed, -change, change)
  if (run) s.speed = Math.min(Math.max(s.speed, top), s.speed - slope(c, s.x) * T.gravity * T.slide * dt)
  if (drive !== 0) s.turn = clamp(s.turn - Math.sign(drive) * dt * 4)
  s.still = !feel.rolls && !i.drive && !i.lean && !i.jump && !s.air ? s.still + dt : 0
  if (faint(s)) return void act(s)

  const [old, line] = [s.x, s.z]
  s.x = clamp(s.x + s.speed * dt, 0, c.long)
  if (s.x === 0 && s.speed < 0) s.speed = 0
  // The smaller the cheese, the faster it turns, and his feet with it.
  s.gait += ((s.x - old) * 5.4) / Math.sqrt(s.radius)
  const was = beat(s)
  s.angle = has(s, 'cheeseShrinks') ? s.angle + (s.x - old) / s.radius : s.x + s.odd.twist + T.phase
  shrink(s, s.x - old)
  if (was * beat(s) <= 0 && Math.abs(was) < 0.5 && old !== s.x && !s.air && !walking && !s.odd.flat) thunk(s)
  heel(s, walking)
  // On foot he keeps his feet; it is the cheese behind him that may lie flat.
  if (!walking || has(s, 'cannotFall')) balance(s, walking ? 0 : awake(s, i.lean ?? 0))
  else s.lean = s.omega = 0
  if (walking) s.z = 0
  if (s.fall) return

  // Space crouches; letting go jumps, on the ground or a blink after it. In the air it is only held. Over a gap he has fallen
  // into before, it lets go by itself while there is still time.
  const last = s.charge > 0 && !s.jumping && s.air > T.grace - dt && s.air <= T.grace && missed(s).times > 0
  if (i.jump && !last) {
    const was = s.charge
    s.charge = clamp(was + dt / feel.crouch)
    // No deeper than this: one hears it, and it glints on his helmet.
    if (was < 1 && s.charge >= 1 && !s.air) record(s, 'cocked', 1)
  }
  else if (s.charge > 0) {
    if (!s.jumping && s.air <= T.grace) letGo(s)
    else s.letGo = s.tick
    s.charge = 0
  }
  if (s.wait) {
    s.wait.left -= dt
    if (beat(s) >= 0 || s.wait.left <= 0) {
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

  rammed(s)
  squeak(s)
  if (act(s) && !has(s, 'cannotFall')) return begin(s, 'slip', 'mattress')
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

/** The missing wedge comes round: a dip one sees, and it shakes him a little. A cube comes down on its next side. */
function thunk(s: State) {
  s.thud = s.tick
  s.omega += (dice(s) - 0.5) * Math.abs(s.speed) * T.shake * s.radius
  if (has(s, 'cubeWheel')) s.speed *= 0.93
  record(s, 'thunk', 1, clamp(Math.abs(s.speed) / 4) * s.radius)
}

function finish(s: State) {
  s.goal = true
  s.peril = false
  s.goalTick = s.tick
  if (s.course === 'full') s.pressed = s.tick
  s.speed = s.charge = 0
  record(s, 'goal', 5, 1)
  // The green cube faints.
  if (s.course === 'test') record(s, 'flop', 1, 1)
}

/** Advances the supplied JSON state in place, one fixed tick. */
export function step(s: State, input: Input = {}) {
  if (s.menu) return menuTick(s)
  s.tick++
  // Switched on in the middle of a run, a bug may bring things of its own.
  while (s.things.length < courseOf(s).things.length) s.things.push(still())
  if (s.bugs.length) mischief(s)
  if (s.fall) {
    falling(s)
    act(s)
    if (!s.fall) s.stale = Math.sign(input.lean ?? 0) as State['stale']
  } else if (!s.goal) roll(s, input)
  else {
    s.lean *= 0.9
    s.turn *= 0.9
  }
  haunt(s)
  return s
}
