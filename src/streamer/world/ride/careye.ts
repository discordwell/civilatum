import { add, atIn, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../roll/math'
import type { Car, CarModel, Eye, State, V3, World } from '../types'
import { DT } from './carbody'
import { CARS, frameOf, heart, HUGE, speedOf } from './cars'
import { fit } from './lent'
import { past, sightOf, type Sight } from './sight'

// The eye behind a car: low, close, and round to one side, so that one sees him at his wheel. It turns with where he goes and
// not with where his nose is, leans into a bend, opens up with speed, and looks where he will come down.
//
// Backing off it stays behind him: A is always the left of the picture. And between him and it there is never a wall. It looks half
// a second ahead, and where something will be in between it looks over it, or from another side, or comes nearer.

/** Metres back and up, for each car; how high above its foot it looks, and how far round to his right it stands, in radians. */
const FAR: Record<CarModel, readonly [back: number, up: number, over: number, side: number]> = {
  // He sits on the right of its box, and the canvas is rolled up on that side.
  wagon: [15, 7, 3.4, 1.02], card: [9.2, 3.5, 2.1, 0.36], racer: [9, 3.2, 1.9, 0.34], stunt: [9.8, 3.9, 2.4, 0.34], family: [11.6, 4.4, 2.6, 0.42],
}
/** Cars with something on them that hides him: so far round to the right of its tail it has to stand, however it slides; and farther yet as it turns left. */
const SEEN: Partial<Record<CarModel, readonly [least: number, left: number]>> = { wagon: [1.02, 0.42], family: [0.42, 0] }
/** He stands left of the middle by about so much. */
const LEFT = 0.15

/** Where it looks from when something is in the way, the best first: how far round from his tail to his right (null: where it always
 * stands) and how much steeper, in radians, how much nearer, and what that costs. Never from in front of him: there his left is the
 * right of the picture. The two straight from the side are for a tail against a wall. */
const VIEWS: readonly { round: number | null; high: number; back: number; cost: number }[] = [
  { round: null, high: 0, back: 1, cost: 0 },
  { round: null, high: 0.32, back: 1, cost: 0.08 },
  { round: -0.4, high: 0.04, back: 1, cost: 0.12 },
  { round: 0.85, high: 0.04, back: 1, cost: 0.12 },
  { round: null, high: 0.68, back: 0.95, cost: 0.2 },
  { round: null, high: -0.2, back: 0.75, cost: 0.2 },
  { round: -0.95, high: 0.15, back: 0.9, cost: 0.24 },
  { round: 1.3, high: 0.15, back: 0.9, cost: 0.24 },
  { round: null, high: 1.05, back: 0.95, cost: 0.3 },
  { round: 1.7, high: 0.2, back: 0.85, cost: 0.36 },
  { round: -1.7, high: 0.2, back: 0.85, cost: 0.36 },
]
const WALL = {
  /** Nearer than this much of its way back it would rather look from somewhere else; and nearer than that it never is. */
  near: 0.62, least: 0.4,
  /** It keeps so far from everything, metres, and looks so far ahead, seconds. */
  room: 0.7, soon: 0.5,
  /** It stays with a view for so many ticks; and goes back from one that is good only when it has thought so for so many times. It never goes round faster than this, radians a second. */
  stays: 24, thinks: 6, swings: 2.4,
}

interface CarCam {
  tick: number
  yaw: number
  turning: number
  /** What it follows, a moment later. */
  on: V3
  back: number
  wide: number
  roll: number
  lift: number
  side: number
  /** 1: he backs off, and it makes room for it. `stern`: he left the ground tail first. */
  behind: number
  stern: boolean
  /** Round to the side of a crash: 0 to 1. */
  aside: number
  shake: number
  /** Which of VIEWS, since which tick, when it last thought about it, and how often in a row it then thought of a better one; and how far round, how much steeper and how much nearer that has got it. */
  view: number
  since: number
  asked: number
  tempted: number
  round: number
  high: number
  close: number
  /** How much of the way back to where it wants to be it stands: less before a wall; and for how many ticks something has been in between. */
  free: number
  hid: number
  /** 1: near him it looks down on him; 0: there is a roof. */
  open: number
  /** How much higher the ground behind him has it. */
  hill: number
  /** hugeCar: so much higher than it would stand. */
  rise: number
  /** cameraStuck: where it has been left. */
  stuck: V3 | null
}
/** From one number to another at a rate, this once. */
type Ease = (a: number, b: number, rate: number) => number
const cams = new WeakMap<State, CarCam>()
const carCam = (): CarCam => ({ tick: -1, yaw: 0, turning: 0, on: [0, 0, 0], back: 0, wide: 0.9, roll: 0, lift: 0, side: 0, behind: 0, stern: false, aside: 0, shake: 0,
  view: 0, since: -99, asked: -99, tempted: 0, round: 0, high: 0, close: 1, free: 1, hid: 0, open: 1, hill: 0, rise: 0, stuck: null })

const dir = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]

/** Where one looks from now: `eyeOf` of eye.ts asks here when he sits in a car. It moves on by the ticks that have passed. */
export function carEye(w: World, s: State, shape = 1.78, calm = false): Eye {
  const c = s.ride as Car
  let m = cams.get(s)
  if (!m) cams.set(s, m = carCam())
  const dt = Math.min(20, Math.max(0, (s.tick - m.tick) * DT))
  // A new run, or somebody has set him down somewhere else.
  const him = s.fall ? s.fall.him.at : heart(c)
  const first = m.tick < 0 || s.tick < m.tick || dt > 1.5 || (dt < 0.15 && !s.fall && Math.hypot(...sub(him, m.on)) > 18)
  if (first) Object.assign(m, { ...carCam(), stuck: m.stuck })
  m.tick = s.tick
  const to: Ease = (a, b, rate) => (first ? b : a + (b - a) * (1 - Math.exp(-dt * rate)))
  const [far, up, over, side] = FAR[c.model]
  const size = s.bugs.includes('hugeCar') ? HUGE * 0.85 : 1
  const v = speedOf(c), fast = Math.hypot(v[0], v[2])
  // From the side until he sits in it again: first one sees him fly, then the car come bounding.
  const flies = s.fall && s.tick < s.fall.on - 14
  // Over a loop as well, and it stands still while he goes round.
  const loop = s.rail && w.rails.find((r) => r.id === s.rail!.id)?.kind === 'loop'

  // Where he goes; standing, where his nose points. The bug reverseOnly: there his boot is his nose, always.
  const boot = s.bugs.includes('reverseOnly') ? Math.PI : 0
  const ahead_ = boot ? -c.v : c.v
  if (!c.air) m.stern = ahead_ < -1
  const flown = c.air > 12 || !!c.bug.top
  const nose = wrap(c.yaw + boot)
  const goes = fast > 4 ? wrap(Math.atan2(-v[2], v[0]) + (m.stern ? Math.PI : 0)) : flown && !first ? m.yaw : nose
  // Its tail wags on ice, and the picture does not.
  const slips = clamp(c.slip ?? 0)
  // Spun round in the air he comes down backwards: it waits to see which way it will be.
  const want = flown ? goes : wrap(nose + wrap(goes - nose) * mix(0.6, 0.92, slips) * clamp((ahead_ - 1) / 4))
  if (first) m.yaw = want
  // It swings round and never whips.
  else if (!loop) for (let left = dt; left > 1e-6; left -= 0.05) {
    const t = Math.min(0.05, left)
    m.turning += (clamp(wrap(want - m.yaw) * (flown ? 2 : mix(5.5, 1.6, slips)), -3.2, 3.2) - m.turning) * (1 - Math.exp(-t * 18))
    m.yaw = wrap(m.yaw + m.turning * t)
  }
  m.behind = to(m.behind, ahead_ < -1.5 && !flown && !s.fall ? 1 : 0, 2.2)

  const apart = s.fall ? sub(heart(c), him) : null
  const gap = apart ? Math.hypot(...apart) : 0
  const comes = s.fall && s.tick >= s.fall.up
  const mid: V3 = comes ? add(him, apart!, Math.min(gap, 9) / (gap || 1) * 0.35) : him
  // It lets a hop go up before it follows. Shot up like a cork, he does not leave the picture for that.
  const soft = c.bug.hole ? 24 : c.air && !s.fall ? 7 + 8 * Math.max(0, Math.abs(mid[1] - m.on[1]) - 1.6) : 14
  m.on = first ? mid : [to(m.on[0], mid[0], 22), to(m.on[1], mid[1], soft), to(m.on[2], mid[2], 22)]
  m.aside = to(m.aside, flies || loop ? 1 : 0, flies ? 5 : loop ? 3.5 : 2.4)
  const high = c.air > 10 ? clamp((c.at[1] - (w.solid.under(c.at[0], c.at[1] + 1, c.at[2])?.y ?? c.at[1])) / 9) : 0
  m.lift = to(m.lift, high, 3)
  m.back = to(m.back, (far + fast * 0.05 + m.lift * 5 + m.behind * 2.6 - (c.push > 0 ? 0.8 : 0) - m.aside * 1.5 + (comes ? Math.min(gap, 16) * 0.3 : 0) + (loop ? 8 : 0)) * size, 4)
  m.wide = to(m.wide, 0.82 + 0.2 * ease(fast / 32) + (c.push > 0 ? 0.1 : 0), 4)
  m.roll = to(m.roll, calm ? 0 : clamp(-c.steer * fast * 0.0032 - Math.sign(c.drift) * 0.035, -0.11, 0.11), 5)
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i].tick > s.tick - 3; i--) {
    const { kind, power } = s.moments[i]
    if (kind === 'land' || kind === 'bump' || kind === 'thrown') m.shake = Math.max(m.shake, power * (kind === 'thrown' ? 0.8 : 0.5))
  }
  m.shake = calm ? 0 : m.shake * Math.exp(-dt * 8)
  // Behind his luggage or his canvas nobody would see him.
  const [least, more] = SEEN[c.model] ?? [0, 0]
  const seen = least ? least + more * clamp(-c.steer) - wrap(m.yaw - nose) : 0
  if (!flown) m.side = to(m.side, clamp(Math.max(side, seen), side, 1.6), 4)

  const base = (round: number) => mix(m.side, 1.15, ease(m.aside)) + round
  const ahead = dir(m.yaw)
  let at: V3
  // fallThrough: under the map there is nothing to keep out of. Beside hugeCar everything is low: it looks over it.
  const rise = (up - over * 0.4) * size * (1 + m.lift * 0.35) - m.aside * 0.8 + m.behind * 1.5
  if (size > 1 || c.bug.hole || loop) {
    at = add(add(m.on, dir(m.yaw + base(0)), -m.back), [0, 1, 0], rise)
    if (size > 1) at = above(w, m, at, to)
  } else {
    const see = sightOf(w, s, false)
    // His head, and under a low roof as much of it as there is room for.
    const head = s.fall ? 0.5 : CARS[c.model].seat[1] - CARS[c.model].heavy
    const top = add(m.on, [0, 1, 0], head * Math.min(1, see(m.on, add(m.on, [0, 1, 0], head + 0.3)) * 0.95))
    const long = Math.hypot(m.back, rise - head), steep = Math.atan2(rise - head, m.back)
    at = clear(w, s, m, { see, top, long, steep, yaw: (round) => m.yaw + base(round), side: base(0), hides: least > 0 && !s.fall, him: s.fall || flown ? null : atIn(frameOf(c), CARS[c.model].seat), v: s.fall ? s.fall.him.v : v }, to, first, dt)
  }
  const near = Math.hypot(...sub(at, m.on))
  // Round to a side of him it looks at him, and not past him.
  const past_ = Math.max(m.aside, clamp(Math.abs(m.round) - 0.3) * 0.8, clamp(m.high - 0.35))
  let aim = add(add(m.on, ahead, mix(3.4, 0.4, past_) * size), [0, 1, 0], (over * 0.45 - m.lift * 2) * size)
  const across = dir(m.yaw + m.round)
  aim = add(aim, [-across[2], 0, across[0]], near * LEFT * (1 - m.aside * 0.4))
  const t = s.tick * DT
  at = add(at, [Math.sin(t * 71) * 0.3, Math.sin(t * 83 + 1) * 0.4, 0], m.shake)
  if (s.bugs.includes('cameraStuck')) return left(w, s, m, at, mid)
  // Close to him it sees more to all sides.
  const angle = size > 1 ? m.wide : m.wide + 0.22 * clamp((1 - m.free * m.close) / 0.5)
  const wide = fit(angle, shape)
  return { at, aim, up: lean(at, aim, m.roll), wide }
}

/** What it asks of its surroundings: a point over the middle of the car, as high as his head; he on his seat; how long and how steep its way
 * back is, how far round it always stands, and which way that is so much farther. `hides`: from the left one does not see him. */
interface Way { see: Sight; top: V3; him: V3 | null; long: number; steep: number; side: number; yaw(round: number): number; hides: boolean; v: V3 }

/** How much farther round than always a view is. */
const farther = (i: number, a: Way): number => (VIEWS[i].round === null ? 0 : VIEWS[i].round! - a.side)
/** So far back from his head, that way round, that steep. */
const back = (top: V3, yaw: number, steep: number, long: number): V3 => {
  const s = Math.min(steep, 1.36), f = dir(yaw)
  return [top[0] - f[0] * Math.cos(s) * long, top[1] + Math.sin(s) * long, top[2] - f[2] * Math.cos(s) * long]
}

/** In front of every wall, and never in the ground. */
function clear(w: World, s: State, m: CarCam, a: Way, to: Ease, first: boolean, dt: number): V3 {
  if (first || s.tick - m.asked >= 6) look(s, m, a, first)
  const { high, back: close } = VIEWS[m.view]
  const goes = to(m.round, farther(m.view, a), 4) - m.round
  m.round += first ? goes : clamp(goes, -WALL.swings * dt, WALL.swings * dt)
  m.high = to(m.high, high, 4)
  m.close = to(m.close, close, 4)
  const long = a.long * m.close, yaw = a.yaw(m.round), steep = a.steep + m.high
  // Now, and where he will be in a moment.
  const now = past(a.see, a.top, back(a.top, yaw, steep, long)) * long - WALL.room
  const then = add(a.top, a.v, WALL.soon * 0.6)
  const soon = a.see(a.top, then) < 1 ? now : past(a.see, then, back(then, yaw, steep, long)) * long - WALL.room
  const least = a.long * WALL.least
  const hidden = now < long * m.free - 0.05 - WALL.room
  m.hid = hidden ? m.hid + 1 : 0
  const free = now < long - WALL.room - 0.01 ? Math.max(least, now) / long : 1
  const next = soon < long - WALL.room - 0.01 ? Math.max(least, soon) / long : 1
  const goal = Math.min(free, next)
  m.free = to(m.free, goal, goal > m.free ? 2.5 : hidden ? 16 : 6)
  // Close to him it looks down on him, over his boot, if there is no roof.
  const over = (k: number) => back(a.top, yaw, steep + Math.max(0, WALL.near + 0.1 - m.free * m.close) * 1.6 * k, long * m.free)
  m.open = to(m.open, a.see(a.top, over(1)) < 1 && a.see(a.top, over(0)) === 1 ? 0 : 1, 9)
  const out = over(m.open)
  const g = w.solid.under(out[0], out[1] + (a.see(a.top, out) < 1 ? 3 : 0.4), out[2])
  const need = g ? Math.max(0, g.y + 1.1 - out[1]) : 0
  m.hill = to(m.hill, need, need > m.hill ? 14 : 4)
  let at = add(out, [0, 1, 0], Math.max(m.hill, need - 0.6))
  for (const hit of w.solid.touch(at, 0.45).slice(0, 2)) at = add(at, hit.n, hit.deep)
  return at
}

/** Which way it can see him, now and in half a second. It stays with what it has as long as that will do. */
function look(s: State, m: CarCam, a: Way, first: boolean) {
  m.asked = s.tick
  // From the side one does not see where he goes: the faster he is the less it stays there.
  const fast = s.fall ? 0 : Math.hypot(a.v[0], a.v[2]), hurry = clamp((fast - 3) / 6)
  const then = add(a.top, a.v, WALL.soon), tops = a.see(a.top, then) < 1 ? [a.top] : [a.top, then]
  const worth = (i: number): number => {
    const { high, back: close, cost } = VIEWS[i], round = farther(i, a)
    const from = (top: V3) => back(top, a.yaw(round), a.steep + high, a.long * close)
    let free = 1
    for (const top of tops) free = Math.min(free, past(a.see, top, from(top)) * close)
    const good = free > 0.99 * close ? 1 : free > WALL.near ? 0.35 + (0.5 * (free - WALL.near)) / (1 - WALL.near) : (0.35 * free) / WALL.near
    return good - cost - clamp((Math.abs(round) - 0.6) / 0.6) * hurry * 0.4 - (a.hides && round < -0.3 ? 0.3 : 0) - (a.him && past(a.see, a.him, from(a.top)) < 1 ? 0.3 : 0)
  }
  const now = worth(m.view)
  if (!first && (now > 0.99 || (s.tick - m.since < WALL.stays && m.hid < 4))) return
  let [best, most] = [m.view, now + (first ? 0 : 0.1)]
  for (let i = 0; i < VIEWS.length; i++) {
    if (i === m.view) continue
    const k = worth(i)
    if (k > most) [best, most] = [i, k]
  }
  m.tempted = best === m.view ? 0 : m.tempted + 1
  if (best === m.view || (!first && now + VIEWS[m.view].cost > 0.99 && m.tempted < mix(WALL.thinks, 1, hurry))) return
  Object.assign(m, { view: best, since: s.tick, tempted: 0 })
}

/** Farther than this from the eye nothing is in its way, metres. */
export const ROOM = 20
/**
 * What is between the eye and him, or so near to the lens that it would fill the picture, makes itself small: 1, and 0 right in front
 * of it. Whoever draws loose things asks.
 */
export function room(eye: V3, s: State, at: V3, half: V3): number {
  const a = sub(at, eye), near = Math.hypot(...a)
  if (near > ROOM) return 1
  const him = s.fall?.him.at ?? s.ride.at
  const d = sub([him[0], him[1] + 1.4, him[2]], eye)
  const long = Math.hypot(...d) || 1
  const along = clamp((a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / long, 0, long * 0.5) / long
  const aside = (Math.hypot(a[0] - d[0] * along, a[1] - d[1] * along, a[2] - d[2] * along) - half[1] * 0.6 - 0.5) / 0.9
  // What is as high as a house may be near.
  return Math.min(ease(aside), ease(near / Math.min(2, Math.hypot(...half)) / 1.2 - 0.9))
}

/** As high as it takes to see him past the hill behind him. */
function above(w: World, m: CarCam, at: V3, to: Ease): V3 {
  const from: V3 = [m.on[0], m.on[1] + 6, m.on[2]]
  let need = 0
  while (need < 60 && w.solid.ray(from, [at[0], at[1] + need, at[2]])) need += 4
  m.rise = to(m.rise, need, 5)
  const y = at[1] + m.rise
  return [at[0], Math.max(y, (w.solid.under(at[0], y + 40, at[2])?.y ?? -99) + 6), at[2]]
}

/** cameraStuck: it stands where it was left, and turns its head after him while he gets smaller, and squints. */
function left(w: World, s: State, m: CarCam, at: V3, mid: V3): Eye {
  const far = m.stuck ? Math.hypot(...sub(m.stuck, mid)) : 0
  const lost = m.stuck && (far > 170 || (far > 25 && s.tick % 90 === 0 && !!w.solid.ray(m.stuck, add(mid, [0, 1.5, 0]))))
  if (!m.stuck || lost) m.stuck = add(at, [0, 2.4, 0])
  const wide = 0.95 * Math.min(1, 14 / Math.max(1, far)) ** 0.5
  return { at: m.stuck, aim: add(mid, [0, 0.6, 0]), up: [0, 1, 0], wide }
}

function lean(at: V3, aim: V3, roll: number): V3 {
  if (!roll) return [0, 1, 0]
  const f = unit(sub(aim, at)), r = unit([-f[2], 0, f[0]])
  return add(mul([0, 1, 0], Math.cos(roll)), r, Math.sin(roll))
}
