import { heightAt } from '../solid'
import type { Eye, State, V3, Wheel, World } from '../types'
import { carEye } from './careye'
import { heart } from './fall'
import { towerHigh } from './hats'
import { lent } from './lent'
import { lineOf, middleOf, railOf } from './rails'
import { DT, FEEL, clamp, wrap } from './tuning'

// The camera behind the cheese, and a good way round to its right: one sees the yellow face of it, his cheek, and where
// they are going. He rolls in the left half, because the streamer's face lies over the lower right corner.
//
// It lives beside the state, not in it: it moves on by the ticks that have passed, and begins afresh with a new run.

const VIEW = {
  /** Metres behind him: standing, at 8 m/s, at 18. The angle of the lens, from top to bottom, at the same speeds. */
  back: [11.2, 13.4, 16.5],
  wide: [0.8, 0.86, 1.02],
  /** Above his feet, the point it looks at and the eye itself. */
  heart: 1.95,
  up: 3.7,
  /** Round to his right, in radians; and where he is in the picture, from its middle (0) to its left edge (1). */
  aside: 0.5,
  left: 0.27,
  /** It looks past him by this much, and into a bend by so many seconds of it. */
  ahead: 3.5,
  lead: 0.3,
  /** How soon it swings round behind him. */
  swing: 3.4,
  /** It keeps this far from everything. */
  room: 0.6,
  /** And never comes nearer than this: the painter lets one see him through what is in between. */
  nearest: 5,
}
/** The sides it may look from, the best first. */
const SIDES = [VIEW.aside, 0.12, -0.42, 0.95, -0.95] as const

interface Cam {
  tick: number
  yaw: number
  turning: number
  /** What it looks at, eased, and how it is moving up and down. */
  at: [number, number, number]
  aside: number
  side: number
  back: number
  /** How far back it may go before something is in between. */
  free: number
  up: number
  lift: number
  drop: number
  wide: number
  roll: number
  shake: number
  sky: number
  /** How high his hats are, in metres: it makes room for them. */
  tall: number
  /** How far to the left of the middle he is: less in a fall. */
  left: number
  seen: number
}
const cams = new WeakMap<State, Cam>()

const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const by3 = (f: readonly number[], v: number): number => (v < 8 ? mix(f[0]!, f[1]!, v / 8) : mix(f[1]!, f[2]!, clamp((v - 8) / 10)))
const ahead = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]

function begin(s: State): Cam {
  const h = middle(s, towerHigh(s))
  return { tick: s.tick, yaw: s.ride.yaw + VIEW.aside, turning: 0, at: [...h], aside: VIEW.aside, side: 0, back: VIEW.back[0]!, free: 99,
    up: VIEW.up, lift: 0, drop: 0, wide: VIEW.wide[0]!, roll: 0, shake: 0, sky: 0, tall: towerHigh(s), left: VIEW.left, seen: s.tick }
}
/** What it follows: his feet and a bit, in a fall himself with an eye on the cheese, in a loop the loop. */
function middle(s: State, tall: number, loop: V3 | null = null): V3 {
  if (loop) return [0, 1, 2].map((k) => mix(s.ride.at[k]!, loop[k]!, 0.62)) as unknown as V3
  if (!s.fall) return [s.ride.at[0], s.ride.at[1] + VIEW.heart + tall * 0.44, s.ride.at[2]]
  const [a, b] = [heart(s), s.fall.thing.at]
  const k = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 14 ? 0.4 : 0
  return [mix(a[0], b[0], k), mix(a[1], b[1], k) + 0.7, mix(a[2], b[2], k)]
}

/**
 * Where one looks from now. `shape` is how much wider than high the picture is. A game that has an eye of its own (Game.eye)
 * is asked for it with `lend`: over to it and back goes softly, as with the eyes that places lend.
 */
export function eyeOf(w: World, s: State, shape = 1.78, calm = false, lend?: (own: Eye) => Eye | null): Eye {
  if (s.ride.kind === 'wheel') {
    const own = behind(w, s, shape, calm)
    return lent(w, s, own, calm, lend && lend(own))
  }
  // A car in a loop is seen from the side as well: behind it one would look at its floor.
  const own = carEye(w, s, shape, calm)
  const loop = s.rail && railOf(w, s.rail.id)?.kind === 'loop' ? behind(w, s, shape, calm) : undefined
  return lent(w, s, own, calm, lend?.(own) ?? loop ?? (lend && null))
}

function behind(w: World, s: State, shape: number, calm: boolean): Eye {
  let c = cams.get(s)
  const gone = c ? s.tick - c.tick : 0
  if (!c || gone < 0 || gone > 90) cams.set(s, (c = begin(s)))
  // In steps of a few ticks, so that it is the same however often one looks.
  for (let left = Math.min(gone, 90); left > 0; left -= 3) follow(c, w, s, Math.min(3, left) * DT)
  c.tick = s.tick
  return place(c, w, s, shape, calm)
}

function follow(c: Cam, w: World, s: State, dt: number): void {
  const r = s.ride as Wheel
  const lean = s.ride.kind === 'wheel' ? s.ride.lean : 0
  const ease = (a: number, b: number, k: number): number => a + (b - a) * (1 - Math.exp(-dt * k))
  const v = Math.abs(r.v)
  const line = s.rail && railOf(w, s.rail.id)
  const loop = line?.kind === 'loop' ? middleOf(lineOf(line)) : null
  c.tall = ease(c.tall, s.fall ? 0 : towerHigh(s), 1.6)
  const m = middle(s, c.tall, loop)
  const [falls, rail] = [!!s.fall, s.rail !== null]
  // Along with him; up and down later than he goes, so that one sees how high he jumps. A long way down it keeps up.
  const flat = falls ? 7 : loop ? 5 : 18
  const off = m[1] - c.at[1]
  const rise = rail || falls ? 9 : r.air ? 2.6 + 1.6 * Math.abs(off) : 8
  c.at = [ease(c.at[0], m[0], flat), ease(c.at[1], m[1], rise), ease(c.at[2], m[2], flat)]

  if (s.tick % 9 < dt * 60) look(c, w, s)
  c.aside = ease(c.aside, loop ? 1.3 : SIDES[c.side]!, loop ? 5 : 2.2)
  const facing = falls ? s.fall!.from.yaw : r.yaw
  // Into the bend. Rolling backwards it waits where it is.
  const lead = falls || rail ? 0 : -lean * VIEW.lead * clamp(v / 5)
  const to = wrap(facing + c.aside + lead - c.yaw)
  const swing = falls ? 1.2 : r.v < -0.5 ? 0.4 : (loop ? 6 : VIEW.swing) * mix(0.55, 1, clamp(v / 4))
  c.turning = ease(c.turning, clamp(to * swing, -2.6, 2.6), 10)
  c.yaw = wrap(c.yaw + c.turning * dt)

  const apart = falls ? Math.min(6, Math.hypot(...[0, 1, 2].map((k) => heart(s)[k]! - s.fall!.thing.at[k]!))) : 0
  const far = (falls ? 9.5 + apart * 0.55 : loop ? 19 : by3(VIEW.back, v) + c.drop * 3.5 + c.tall * 0.9 - r.crouch * 0.5 + (rail ? 2.5 : 0)) * (s.feel ?? FEEL).camera
  c.back = ease(c.back, far, falls || loop ? 3.5 : 2)
  // High up in the air it looks down past him, at where he is going to land.
  const high = falls && s.fall!.shot || r.soft ? clamp((m[1] - (w.solid.under(m[0], m[1], m[2])?.y ?? 0) - 8) / 20) : 0
  c.up = ease(c.up, VIEW.up + c.drop * 2.6 + high * 6 + c.tall * 0.2 + (falls ? -0.4 : 0), 2.4)
  c.sky = ease(c.sky, high, 3)
  c.wide = ease(c.wide, by3(VIEW.wide, v), 2.5)
  c.left = ease(c.left, falls || loop ? 0.1 : VIEW.left, 2.5)
  c.roll = ease(c.roll, falls ? 0 : clamp(-lean * 0.07, -0.05, 0.05), 5)
  c.drop = ease(c.drop, falls || rail ? 0 : deep(w, r), 1.8)
  for (const e of s.moments) if (e.tick > c.seen) {
    const k = e.kind === 'land' && e.what === undefined ? 0.5 : e.kind === 'bump' ? 0.5 : e.kind === 'land' ? 0.7 : 0
    c.shake = Math.max(c.shake, k * e.power)
  }
  c.seen = s.tick
  c.shake *= Math.exp(-dt * 8)
}

/** How far it goes down in front of him: 1 is six metres or more. */
function deep(w: World, r: Wheel): number {
  if (r.air > 20) return 0.5
  const f = ahead(r.yaw)
  let most = 0
  for (const d of [4, 8 + Math.abs(r.v) * 0.4]) {
    const y = w.solid.under(r.at[0] + f[0] * d, r.at[1] + 2, r.at[2] + f[2] * d)?.y ?? r.at[1] - 9
    most = Math.max(most, clamp((r.at[1] - y - d * 0.3 - 1.4) / 5))
  }
  return most
}

/** Which side it can see him from: it stays where it is as long as it can. */
function look(c: Cam, w: World, s: State): void {
  const facing = s.fall ? s.fall.from.yaw : s.ride.yaw
  const open = (side: number): number => {
    const a = facing + SIDES[side]!
    return free(w, headOf(c), [c.at[0] - Math.cos(a) * c.back, c.at[1] + c.up, c.at[2] + Math.sin(a) * c.back])
  }
  const now = open(c.side)
  if (c.side === 0 ? now > 0.75 : now > 0.75 && open(0) < 0.95) return
  let [best, most] = [0, -1]
  SIDES.forEach((_, i) => {
    const k = Math.min(0.95, open(i)) - i * 0.04
    if (k > most) [best, most] = [i, k]
  })
  c.side = best
}

/** From where it has to see him: over his head, so that a low wall beside him is no wall. */
const headOf = (c: Cam): V3 => [c.at[0], c.at[1] + 1.3, c.at[2]]

/** How much of the way from what it looks at to the eye is free, 0 to 1. */
function free(w: World, from: V3, to: V3): number {
  const [dx, dz] = [to[0] - from[0], to[2] - from[2]]
  const l = Math.hypot(dx, dz) || 1
  const [sx, sz] = [(-dz / l) * 0.5, (dx / l) * 0.5]
  let least = 1
  for (const k of [-1, 0, 1]) {
    const hit = w.solid.ray([from[0], from[1], from[2]], [to[0] + sx * k, to[1], to[2] + sz * k])
    if (hit) least = Math.min(least, Math.hypot(hit.at[0] - from[0], hit.at[1] - from[1], hit.at[2] - from[2]) / Math.hypot(dx, to[1] - from[1], dz))
  }
  return least
}

function place(c: Cam, w: World, s: State, shape: number, calm: boolean): Eye {
  const f = ahead(c.yaw)
  const right: V3 = [-f[2], 0, f[0]]
  // A narrow window has to see as much to the sides as a wide one.
  const wide = 2 * Math.atan(Math.tan(c.wide / 2) * clamp(1.5 / shape, 1, 1.6))
  const want = (back: number, up: number): V3 => [c.at[0] - f[0] * back, c.at[1] + up, c.at[2] - f[2] * back]
  // Nearer when something is in between, and then higher, to look over his head.
  const room = free(w, headOf(c), want(c.back, c.up))
  const back = room < 1 ? Math.max(VIEW.nearest, c.back * room - VIEW.room) : c.back
  // Pulled in it comes fast, but it does not leap: the painter lets one see him through whatever is in between.
  c.free = back < c.free ? Math.max(mix(Math.min(c.free, c.back), back, 0.3), Math.min(c.free, c.back) - 0.8) : Math.min(c.back, mix(c.free, back, 0.05))
  const near = Math.min(c.back, c.free)
  let at = want(near, c.up + (1 - near / c.back) * 1.6)
  // Where he is under a roof it stays under it, and only the floor counts: there is a floor below, and something above.
  // Over a low wall the line begins inside it, and what it meets is no roof but the wall's own top.
  const high = Math.max(at[1] + VIEW.room + 0.2, c.at[1] + c.up + 3)
  const over = w.solid.under(at[0], c.at[1] + 0.2, at[2]) && w.solid.ray([at[0], c.at[1], at[2]], [at[0], high, at[2]])
  const lid = over && (w.solid.under(at[0], over.at[1] + 0.02, at[2])?.y ?? -Infinity) < over.at[1] - 0.02 ? over : null
  if (lid) at = [at[0], Math.max(c.at[1], Math.min(at[1], lid.at[1] - VIEW.room - 0.2)), at[2]]
  const ground = w.solid.under(at[0], lid ? at[1] + 0.4 : high, at[2])
  // A hill behind him may be higher than that; only below the land itself there is no hill.
  const hill = heightAt(w.land, at[0], at[2])
  const above = !(c.at[1] < heightAt(w.land, c.at[0], c.at[2]) - 2) && hill === hill ? hill : -Infinity
  const floor = Math.max(ground?.y ?? -Infinity, above)
  const need = Math.max(0, floor + 1.1 - at[1])
  c.lift = need > c.lift ? mix(c.lift, need, 0.5) : mix(c.lift, need, 0.08)
  at = [at[0], Math.max(at[1] + c.lift, floor + 0.7), at[2]]
  for (const hit of w.solid.touch(at, 0.45).slice(0, 2)) at = [at[0] + hit.n[0] * hit.deep, at[1] + hit.n[1] * hit.deep, at[2] + hit.n[2] * hit.deep]
  const t = s.tick * DT
  const shake = calm ? 0 : c.shake
  at = [at[0], at[1] + Math.sin(t * 71) * shake * 0.16, at[2]]
  // He belongs a good way to the left: it looks past him on his right.
  const half = Math.hypot(near, c.up) * Math.tan(wide / 2) * shape
  const past = c.left * half * clamp((shape - 0.8) / 0.7)
  const on = s.fall ? 0.5 : VIEW.ahead * clamp(near / c.back)
  const aim: V3 = [c.at[0] + right[0] * past + f[0] * on, c.at[1] + 0.35 - c.drop * 1.5 - c.sky * 2.4 + Math.sin(t * 83 + 1) * shake * 0.1, c.at[2] + right[2] * past + f[2] * on]
  const roll = calm ? 0 : c.roll
  return { at, aim, up: [right[0] * roll, 1, right[2] * roll], wide, on: s.fall ? heart(s) : [s.ride.at[0], s.ride.at[1] + VIEW.heart, s.ride.at[2]] }
}
