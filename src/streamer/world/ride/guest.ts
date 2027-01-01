import type { LiftActor, LiftMe } from '../isle/lift'
import { tallUp } from '../isle/pose'
import type { Eye, State, V3, World } from '../types'
import { along, expects, topOfAll } from './frame'
import { lentOf } from './lent'
import { past, sightOf } from './sight'
import { DT, clamp, wrap } from './tuning'

// Somebody gets on: a duckling jumps, and in half a second it is all over. So whatever eye it is then stops turning a moment before the jump, comes close to his head and whoever comes down on it, and
// stays like that until he has looked up at them. It closes the lens and moves with him; it does not turn. Then it goes back to where it would be by now.

const T = {
  /** Seconds before the jump, as far as one can tell; the lens closes in so many, from the jump on; after so many from the jump on it lets go, and in so many it is back. */
  before: 0.25, closes: 0.7, holds: 0.95, back: 1.1,
  /** He may have turned right round meanwhile: it comes after him by no more than so many radians a second, and the last of it softly. */
  whirls: 1.4, softly: 3.2,
  /** While it lasts it turns by no more than this, in radians a second. */
  turns: 0.06,
  /** Of the height, his head and whoever sits on it, but the foot of his wheel stays in the picture; from here on up it is his head. */
  fills: 0.4, all: 1.12, chin: 2.4,
  /** No lens is narrower. */
  narrow: 0.34,
  /** So long whoever jumps is in the air, and a little; and so far before him, in metres. */
  lands: 0.6, comes: 1.8,
  /** Nearer than this, in metres, and slower than that they get on by themselves; whoever comes running jumps from here (isle/lift.ts). */
  near: 5.4, fast: 13, runs: 4.8,
} as const
interface Guest { tick: number; id: string; /** The tick of the jump; null as long as one only thinks that it comes. */ jumps: number | null; since: number; /** When it let go, and how far in it was then. */ left: number | null; turning: number; yaw: number; pitch: number; k: number; tall: number }
const guests = new WeakMap<State, Guest>()
const smooth = (u: number): number => { const v = clamp(u); return v * v * (3 - 2 * v) }
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

const lists = new WeakMap<World, readonly LiftActor[]>()
const liftsOf = (w: World): readonly LiftActor[] => { let all = lists.get(w); if (!all) lists.set(w, (all = w.actors.filter((a): a is LiftActor => 'lift' in a))); return all }

/** Who jumps up to him, or will in a moment. Whoever only climbs back up after a fall has been seen already. */
function comes(w: World, s: State): { id: string; jumps: number | null; tall: number } | null {
  const { at, yaw, v } = s.ride, next: V3 = [at[0] + Math.cos(yaw) * v * T.before, at[1], at[2] - Math.sin(yaw) * v * T.before]
  let soon: { id: string; jumps: null; tall: number } | null = null
  for (const { id, lift } of liftsOf(w)) {
    const me = s.cast[id] as LiftMe | undefined
    if (!me || Math.abs(me.at[0] - at[0]) > 12 || Math.abs(me.at[2] - at[2]) > 12) continue
    if (me.does === 'hops' && !me.falls.length && s.tick - me.since < T.holds / DT) return { id, jumps: me.since, tall: tallUp(lift) }
    const far = Math.hypot(me.at[0] - next[0], me.at[2] - next[2]), now = Math.hypot(me.at[0] - at[0], me.at[2] - at[2])
    if (Math.abs(me.at[1] - at[1]) > 5 || lift.boards || Math.abs(v) > T.fast) continue
    if ((me.does === 'waits' && far < T.near && now > T.near - 1.5) || (me.does === 'comes' && s.tick - me.since > 9 && far < T.runs)) soon = { id, jumps: null, tall: tallUp(lift) }
  }
  return soon
}

/** What sits on his hats and the eye makes no room for while he rides (Lift.clear): as long as this is about whoever has got on, it does. */
function untold(w: World, s: State): number {
  const up = liftsOf(w).filter(({ id }) => (s.cast[id] as LiftMe | undefined)?.does === 'rides')
  return Math.min(Math.max(0, ...up.map(({ lift }) => lift.clear ?? 0)), up.reduce((n, { lift }) => n + tallUp(lift), 0))
}

/** The same eye, with its mind on whoever is just getting on. */
export function greets(w: World, s: State, e: Eye, shape: number, calm: boolean): Eye {
  let me = guests.get(s)
  const gone = me ? s.tick - me.tick : 0
  if (me && (gone < 0 || gone > 90)) guests.delete(s), (me = undefined)
  const r = s.ride
  if (calm || r.kind !== 'wheel' || e.still || (!me && (s.fall || s.held || s.rail || s.hang))) return e
  // Nor when the game has something to show just then (isle/cursor): that eye is where it is for a reason.
  const free = !s.fall && !s.held && !s.rail && !s.hang && !r.trouble && !e.both && lentOf(s) !== 'game', who = free ? comes(w, s) : null
  const [ax, ay, az] = sub(e.aim, e.at), yaw = Math.atan2(-az, ax), pitch = Math.atan2(ay, Math.hypot(ax, az))
  if (!me) {
    if (!who) return e
    guests.set(s, (me = { tick: s.tick, id: who.id, jumps: who.jumps, since: s.tick, left: null, turning: 0, yaw, pitch, k: 0, tall: who.tall }))
  }
  me.tick = s.tick
  if (who && who.id === me.id && me.left === null) me.jumps ??= who.jumps
  // The next one jumps before it is back: it stays.
  else if (who?.jumps && (me.left !== null || who.id !== me.id)) Object.assign(me, { id: who.id, jumps: who.jumps, left: null, tall: who.tall })
  // It opens before he jumps, or he would come down from over the edge of the picture.
  const does = (s.cast[me.id] as LiftMe | undefined)?.does
  expects(s, me.jumps === null ? (who && me.left === null ? me.tall : 0) : does === 'hops' ? me.tall : does === 'rides' && me.left === null ? untold(w, s) : 0)
  const t = me.jumps === null ? -1 : (s.tick - me.jumps) * DT
  if (me.left === null && (!free || (me.jumps === null ? !who : t > T.holds))) me.left = s.tick
  const lets = me.left === null ? 0 : smooth(((s.tick - me.left) * DT) / (free ? T.back : T.back / 3))
  me.k = me.left === null ? Math.max(me.k, smooth(t / T.closes)) : me.k
  const k = me.k * (1 - lets), dt = gone * DT
  // It stops where it was, and goes on by a few degrees at the most.
  const [dy, dp] = [wrap(yaw - me.yaw), pitch - me.pitch], far = Math.hypot(dy, dp)
  // Whoever falls or is carried off meanwhile has another eye at once.
  if (lets >= 1 && (!free || far < 0.012)) return guests.delete(s), e
  // And then after him: faster and faster, and slower again before it is there.
  me.turning = me.left === null ? T.turns : Math.min(me.turning + 7 * dt, T.whirls * (1 + lets * (s.tick - me.left) * DT * 0.4), far * T.softly + 0.02)
  const by = Math.min(1, Math.max((me.turning * dt) / (far || 1), free ? 0 : lets))
  me.yaw = wrap(me.yaw + dy * by)
  me.pitch += dp * by
  const [y, p] = [me.yaw, me.pitch]
  const axes = (ahead: V3): [V3, V3, V3] => { const right = unit(cross(ahead, e.up)); return [ahead, right, cross(right, ahead)] }
  const head = along(s, 2.7), d = sub(head, e.at), [f0, r0, u0] = axes(unit([ax, ay, az])), deep = dot(d, f0)
  if (deep < 1) return e
  const half = Math.tan(e.wide / 2), foot = along(s, 0), high = Math.max(1, topOfAll(s)[1] - foot[1])
  // So many metres of it one sees, from top to bottom, where he is.
  // Where the horizon stays it stays as far off as it is: he is large enough there, and what comes to sit on him comes into the picture (level.ts).
  const window = Math.max((high - T.chin) / T.fills, high * T.all), near = w.map.level ? half : clamp(window / 2 / deep, Math.tan(T.narrow / 2), half), t1 = mix(half, near, k)
  const low = Math.max(-0.95, -high / (2 * deep * near) - 0.03), [u, v] = [dot(d, r0) / deep / half / shape, dot(d, u0) / deep / half]
  const x = u * mix(1, 0.7, k), h = w.map.level ? v : mix(v, low + (head[1] - foot[1]) / deep / near, k)
  const [f1, r1, u1] = axes([Math.cos(p) * Math.cos(y), Math.sin(p), -Math.cos(p) * Math.sin(y)])
  const at = [0, 1, 2].map((i) => head[i]! - deep * (f1[i]! + r1[i]! * x * t1 * shape + u1[i]! * h * t1)) as unknown as V3
  // With a wall in between it is not worth it.
  if (past(sightOf(w, s), head, at) < 1 && me.left === null) me.left = s.tick
  const l = Math.hypot(ax, ay, az)
  // Whoever jumps up to him comes past between him and the eye, and what does that the painter leaves out (draw/way.ts): she was gone in the middle of her jump. What has to stay in sight begins a little before him then.
  const on = e.on && me.jumps !== null && t < T.lands ? sub(e.on, [f1[0] * T.comes, f1[1] * T.comes, f1[2] * T.comes]) : e.on
  return { ...e, on, at, aim: [at[0] + f1[0] * l, at[1] + f1[1] * l, at[2] + f1[2] * l], wide: 2 * Math.atan(t1) }
}
