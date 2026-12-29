import { add, dirIn, mul, turned, unit, type Frame } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../../roll/math'
import { DT } from '../../ride/carbody'
import { angles, G } from '../../ride/cars'
import { say } from '../../ride/moments'
import type { Car, State, V3, World } from '../../types'
import { spare, throwCone } from './cones'
import { gap, pointAt, yawAt } from './course'
import { trackFor, type Track } from './cups'
import { KINDS, type Who } from './ducks'
import { fieldOf } from './field'
import type { Cork, Duck, Rally } from './state'

// The tip of the giant cone is too narrow for more than one. Whoever comes alone goes through with a small pop. Two and more
// stick in it like a cork, pressed against its walls, longer and thinner than they were. Then it lets go.

const TIP = {
  /** From here on it leads everybody, metres before its end. */
  long: 11,
  /** Ticks he is stuck at most, and at least; and how long a duck waits for company. */
  most: 54, packs: 100, least: 26, waits: 62, ever: 130,
  /** They hold for him, who comes behind them, for so long at most, if he is no further away than that, metres: his push is what sets them free. */
  holds: 1000, comes: 260, sees: 150,
  /** Out again: ticks from one to the next, m/s, and how much more for each that was in it. */
  apart: 5, fast: 22.5, more: 0.6, top: 25.5,
  /** What he has over them, so that he flies past them and they past the picture. */
  his: 1.2,
}

/** Where each is pressed to: round the axis from the floor, and metres before the end. He has the floor. */
const PLACES: readonly (readonly [angle: number, back: number])[] = [[1.05, 1.9], [-1.05, 2.2], [2.0, 2.6], [-2.05, 2.9], [-0.35, 5.6]]
/** Out of each of these they fly into a lane of their own, metres to the right, and some slower and higher: so nobody is hidden behind him. */
const FANS: readonly (readonly [lane: number, slower: number])[] = [[5.6, 0], [-5.6, 0.5], [5.2, 2.4], [-5.2, 1.8], [-1.5, 3]]
/** How high the axis of the cone lies over its floor there, and how far from it the wall is. */
const AXIS = 1.55, WALL = 3.75

const HIM = 'him'
type One = { who: Who | typeof HIM; car: Car; s: number; gone: number; duck: Duck | null }

function everybody(r: Rally, s: State): One[] {
  const out: One[] = fieldOf(s).ducks.map((d) => ({ who: d.who, car: d.car, s: d.s, gone: d.gone, duck: d }))
  if (s.ride.kind === 'car') out.push({ who: HIM, car: s.ride, s: r.s, gone: r.gone, duck: null })
  return out
}

export function stepTip(r: Rally, s: State, w: World): void {
  const t = trackFor(w), all = everybody(r, s)
  const c = r.cork

  for (const o of all) {
    const left = gap(t, o.s, t.tip)
    if (left < 0 || left > TIP.long || c?.in.some((i) => i.who === o.who) || (o.duck && !o.duck.near) || (!o.duck && (s.fall || s.held))) continue
    if (o.car.v < 4 || (r.out[o.who] ?? -999) > s.tick - 240) continue
    // Is there anybody to be stuck with?
    const comes = all.filter((q) => {
      const more = gap(t, q.s, t.tip) - left
      // A duck waits for him from further away than for another duck, and he for a duck but for the second lap.
      return q !== o && more > -0.5 && (q.duck ? q.car.v > 5 && more < Math.max(9, q.car.v * (o.duck || r.laps === 1 ? 1.35 : 1.9)) : more < TIP.sees)
    })
    if (!c || c.pops) {
      if (!comes.length || c) {
        if (left < 2) {
          r.out[o.who] = s.tick
          say(s, 'pop', 1, o.car.at, 0.3, 'plop')
        }
        continue
      }
      r.cork = { in: [], since: s.tick, until: s.tick + TIP.waits, pops: 0 }
    }
    enter(r.cork!, o, s, t)
  }
  if (!r.cork) return
  hold(r, r.cork, all, s, w, t)
}

function enter(c: Cork, o: One, s: State, t: Track) {
  const place = o.who === HIM ? -1 : c.in.filter((i) => i.who !== HIM).length
  const left = Math.max(1, gap(t, o.s, t.tip))
  const takes = Math.round(clamp((2 * left) / Math.max(9, o.car.v), 0.14, 0.7) / DT)
  c.in.push({ who: o.who, place, tick: s.tick, from: { at: o.car.at, yaw: o.car.yaw }, takes, out: 0 })
  if (o.duck) o.duck.held = true
  else {
    s.held = 'rally.tip'
    c.until = Math.min(c.until, s.tick + TIP.most)
    if (c.in.length > 1) c.until = Math.max(c.until, s.tick + TIP.least)
  }
  if (c.in.length === 2) c.until = Math.max(c.until, Math.min(c.since + TIP.ever, s.tick + (o.who === HIM ? TIP.least : 44)))
  if (c.in.length === 2 || (o.who === HIM && c.in.length > 2)) {
    say(s, 'stuck', 3, pointAt(t, t.tip), c.in.length / 6, 'balloon')
  }
}

/** Where somebody is pressed to, and how he lies there. */
export function placeOf(t: Track, place: number, who: Who | typeof HIM): Frame {
  const yaw = yawAt(t, t.tip - 3)
  if (place < 0) return turned(pointAt(t, t.tip - 2.6), yaw)
  const [angle, back] = PLACES[place % PLACES.length], tall = who === HIM ? 1.5 : KINDS[who].half[1] * 2
  const foot = turned(pointAt(t, t.tip - back), yaw)
  // Its wheels on the wall, its head towards the middle.
  const round = turned([0, 0, 0], yaw, -angle)
  const far = Math.max(1.1, Math.min(WALL + 0.5, WALL + (tall - 2.4) * 0.1))
  const at = add(add(foot.o, [0, 1, 0], AXIS + 0.9), round.y, -far)
  return { ...round, o: at }
}

function hold(r: Rally, c: Cork, all: readonly One[], s: State, w: World, t: Track) {
  const him = c.in.find((i) => i.who === HIM)
  // Somebody else is nearly there: they wait for him, and he for nobody.
  if (!c.pops && !him && s.ride.kind === 'car') {
    // Two of them stick until he runs into them, however slow he is: nobody flies without him.
    const left = gap(t, r.s, t.tip)
    if (left > 0 && left < TIP.comes) c.until = Math.min(c.since + TIP.holds, Math.max(c.until, s.tick + 8))
  }
  // And once he is in it, for whoever is about to run into his back: the more the better it flies.
  if (!c.pops && him && r.laps !== 1 && s.tick < him.tick + TIP.packs) {
    const comes = all.some((o) => {
      const left = gap(t, o.s, t.tip)
      return o.duck && !c.in.some((i) => i.who === o.who) && left > 0 && left < 50 && left / Math.max(10, o.car.v) < 0.9
    })
    if (comes) c.until = Math.max(c.until, s.tick + 14)
  }
  const honks = !!him && s.input.squeak && s.tick - him.tick > 10
  if (!c.pops && (s.tick >= c.until || honks)) {
    c.pops = s.tick
    // Whoever honks is out first; else he comes after them and flies past them.
    c.in.sort((a, b) => (a.who === HIM ? (honks ? -1 : 1) : b.who === HIM ? (honks ? 1 : -1) : a.tick - b.tick))
    say(s, 'popped', c.in.length > 2 ? 5 : 3, pointAt(t, t.tip), Math.min(1, c.in.length / 6 + 0.3), 'cork')
  }
  const ahead = turned([0, 0, 0], yawAt(t, t.tip - 3)).x
  const n = c.in.length, hard = c.pops ? 1 : ease((s.tick - c.since) / Math.max(20, c.until - c.since))
  for (const [i, one] of c.in.entries()) {
    if (one.out) continue
    const o = all.find((q) => q.who === one.who)!
    if (c.pops && s.tick >= c.pops + i * TIP.apart) {
      shoot(r, c, one, o, s, w, t, n)
      continue
    }
    const u = clamp((s.tick - one.tick) / one.takes), near = u * (2 - u)
    const to = placeOf(t, one.place, one.who)
    const shake = (n > 1 ? hard : 0) * 0.05
    // They push, and it does not give; it gives a little.
    const push = n > 1 ? 0.5 * hard : 0
    // First to its wall and then along it: else whoever comes last stands between him and the eye.
    const on = ahead[0] * (to.o[0] - one.from.at[0]) + ahead[2] * (to.o[2] - one.from.at[2]), round = 1 - (1 - u) ** 4
    const at = [0, 1, 2].map((k) => mix(one.from.at[k], to.o[k], round) + ahead[k] * on * (near - round) + to.x[k] * push + shake * Math.sin(s.tick * (2.1 + k) + i * 2)) as unknown as V3
    const v = u < 1 ? (Math.hypot(...[0, 1, 2].map((k) => to.o[k] - one.from.at[k])) * 2 * (1 - u)) / (one.takes * DT) : 0
    const from = turned([0, 0, 0], one.from.yaw)
    const f: Frame = { o: at, x: unit(add(mul(from.x, 1 - near), to.x, near)), y: unit(add(mul([0, 1, 0], 1.001 - round), to.y, round)), z: to.z }
    const a = angles(turnedTo(f), o.car)
    Object.assign(o.car, { at, ...a, v, side: 0, vy: 0, spin: [0, 0, 0], air: 0, drift: 0, push: 0, crouch: 0, steer: Math.sin(s.tick * 0.5 + i) * 0.4 * hard })
    const q = n > 1 ? near * (0.35 + 0.65 * hard) : 0
    // He is squeezed by land/stage.ts, a duck by whoever draws it.
    if (o.duck) o.duck.squeeze = q * (1 + 0.12 * Math.sin(s.tick * 0.9 + i))
    else o.car.squash = [1 + 0.2 * q, 1 + 0.1 * q * Math.sin(s.tick * 0.9 + i), 1 - 0.25 * q]
    for (const wheel of o.car.wheels) wheel.turn = (wheel.turn + (n > 1 ? 30 * DT : v * DT * 2)) % (Math.PI * 2)
    if (o.duck) Object.assign(o.duck, { s: t.tip - 2, off: 0 })
  }
  if (c.in.every((i) => i.out && s.tick > i.out + 50)) r.cork = null
}

/** An upright pair of axes made square again. */
function turnedTo(f: Frame): Frame {
  const x = f.x, d = x[0] * f.y[0] + x[1] * f.y[1] + x[2] * f.y[2]
  const y = unit(add(f.y, x, -d))
  return { o: f.o, x, y, z: [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]] }
}

/** Out of the tip: high enough for the other side of the gap, each in the direction in which it was pressed. */
function shoot(r: Rally, c: Cork, one: Cork['in'][number], o: One, s: State, w: World, t: Track, n: number) {
  one.out = s.tick
  r.out[one.who] = s.tick
  const his = one.who === HIM
  const car = o.car, [lane, slower] = his ? [0, 0] : FANS[one.place % FANS.length]
  const v = Math.min(TIP.top, TIP.fast + TIP.more * n) + (his && one !== c.in[0] ? TIP.his : 0) - slower
  // It comes down some way behind the edge, in a lane of its own: that takes as long as it takes, and so it has to go up so much.
  // The other way round they fly along the inside of the cone.
  const goal = t.way > 0 ? pointAt(t, t.land + 15 + (one.place < 0 ? 0 : (one.place % 3) * 3), lane) : pointAt(t, t.tip + 26 + one.place * 2, lane * 0.5)
  const far = Math.hypot(goal[0] - car.at[0], goal[2] - car.at[2]), secs = far / v
  const up = his ? 0 : (goal[1] - car.at[1]) / secs + (G * secs) / 2
  const dx = goal[0] - car.at[0], dz = goal[2] - car.at[2]
  const side = his ? 0 : (dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw)) / secs
  Object.assign(car, { v, vy: up, side, squash: undefined, air: his ? 0 : 1,
    // What he holds down now is for the road and not for a somersault.
    held: [Math.sign(s.input.drive) * 999, Math.sign(s.input.lean) * 999] })
  car.push = his ? 0.7 : 0
  if (o.duck) Object.assign(o.duck, { held: false, flew: s.tick, lands: s.tick + Math.round(secs / DT), squeeze: 0 })
  else {
    s.held = null
    r.flew = s.tick
    s.act = { kind: 'look', tick: s.tick }
    if (r.coned > 0) lift(r, s, w)
  }
}

/** The cone on his head stays behind in the air. */
function lift(r: Rally, s: State, w: World) {
  const [x, y, z] = s.ride.at, c = s.ride as Car
  throwCone(s, spare(w, r.spares++), [x, y + 4, z], [c.v * Math.cos(c.yaw) * 0.55, 7, -c.v * Math.sin(c.yaw) * 0.55], [3, 5, 4])
  r.coned = -s.tick
}

/** The other way round one flies into the tip: from the lip on he is drawn to its middle, and down before it, or he would hit its rim. */
export function draw(car: Car, at: number, off: number, t: Track) {
  if (t.way > 0 || !car.air || at < t.lip - 1 || at > t.tip) return
  const door = t.mouth - 2.5, secs = (door - at) / Math.max(8, car.v)
  // As fast as he has to go up now to come down there.
  if (secs > 0.05) car.vy -= clamp(car.vy - (pointAt(t, door)[1] + 0.3 - car.at[1]) / secs - (G * secs) / 2, 0, 26 * DT)
  // To his right, as the road goes; he may fly askew.
  const yaw = yawAt(t, at), want = clamp(-off * 2.2, -5, 5), [rx, rz] = [Math.sin(yaw), Math.cos(yaw)]
  const [vx, vz] = [car.v * Math.cos(car.yaw) + car.side * Math.sin(car.yaw), car.side * Math.cos(car.yaw) - car.v * Math.sin(car.yaw)]
  const more = clamp(want - (vx * rx + vz * rz), -30 * DT, 30 * DT), [nx, nz] = [vx + rx * more, vz + rz * more]
  car.v = nx * Math.cos(car.yaw) - nz * Math.sin(car.yaw)
  car.side = nx * Math.sin(car.yaw) + nz * Math.cos(car.yaw)
}

/** The giant cone leads whoever drives in it to its other end: so far beside that his nose may point, in radians; how fast it turns back, a
 * second; and the least he goes, m/s. */
const LEADS = { aside: 0.5, turns: 8, least: 14, pull: 30 } as const
/** He may go up its wall and along it, but not nose first into it, for there he would hang. */
export function lead(car: Car, at: number, t: Track) {
  const to = pointAt(t, at + 13)
  const off = wrap(car.yaw - Math.atan2(car.at[2] - to[2], to[0] - car.at[0]))
  // His speed turns with him.
  car.yaw = wrap(car.yaw - (off - clamp(off, -LEADS.aside, LEADS.aside)) * LEADS.turns * DT)
  if (car.v < LEADS.least) car.v = Math.min(LEADS.least, car.v + LEADS.pull * DT)
}

/** On the kicker everybody gets as fast as it takes: nobody falls short who does not brake. */
export function kick(car: Car, at: number, t: Track) {
  if (at > t.foot - 3 && at < t.lip && !car.air && car.v > 6 && car.v < 23) car.v = Math.min(23, car.v + 34 * DT)
}
