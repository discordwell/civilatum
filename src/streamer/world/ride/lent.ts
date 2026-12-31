import { heightAt } from '../solid'
import type { Eye, Lens, State, V3, World } from '../types'
import { towerHigh } from './hats'
import { dives } from './show'
import { past, sightOf } from './sight'
import { DT, clamp, wrap } from './tuning'

// The eye a place lends (Site.lens), or a game (Game.eye). From one to the next it goes over softly, and keeps up with him while it does: what is
// eased is how far the two are apart, not where they are. A place draws up its eye for a window that is wider than high; for any other it is made to
// fit here, unless it asks for the shape itself. A game fits its own.

type On = Lens | 'game'
const GAME = 0.6
/** No place does it in less, and a long way takes longer: so many metres a second, on the whole. */
const SOFT = 0.5, PACE = 22
/** And so many seconds more, if it goes half round him on its way. */
const ROUND = 0.45
/** The straight way from one eye to the next comes so near to him, as a part of how far off the nearer one is: then it goes round him, and not over his head. */
const OVER_HIM = 0.6
/** A `clear` lens sees him now, and in so many seconds. */
const SOON = 0.5
/** From one change to the next at least so many seconds. */
const KEEPS = 1
/** So high over the ground his own eye is at least. */
const LEAST = 0.7
/** So many seconds a place may look away from him. */
const LOSES = 0.35
/** Farther than this, in metres, it does not go over softly. */
const CUT = 45
/** In a narrow window he is never farther from its middle than this (1 is its edge). */
const INSIDE = 0.56
/** And with an eye that knows the shape of the window no farther than this. */
const ROOM = 0.8
interface Lent { on: On | null; tick: number; since: number; blend: number; idle: number; last: Eye; off: Apart; /** For how many ticks one has not seen him with it, and which lens has lost him so for good, until he has left its box. */ gone: number; lost: Lens | null }
interface Apart { at: V3; aim: V3; up: V3; wide: number; /** How far round him, and how much farther from him, if it goes round. */ round?: { turn: number; far: number } | null }
const all = new WeakMap<State, Lent>()
/** Ticks that went by while a game held the world still. */
const stood = new WeakMap<State, number>()
/** A game says so in each of them (Game.holds): then an eye goes over in a pause too. */
export const standsStill = (s: State): void => void stood.set(s, (stood.get(s) ?? 0) + 1)

/** Whose eye it is now, by its name; none: his own. */
export const lentOf = (s: State): string => { const on = all.get(s)?.on; return !on ? '' : on === 'game' ? on : on.id }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

/** How much wider the angle of a lens has to be, so that a narrow window sees as much to the sides as a wide one. */
export const fit = (angle: number, shape: number): number => 2 * Math.atan(Math.tan(angle / 2) * clamp(1.5 / shape, 1, 1.6))

/** The eye of a place in a window of this shape: and where that is still too narrow for him, it turns to him. */
const fitted = (e: Eye, on: V3, shape: number): Eye => (shape >= 1.5 ? e : turned({ ...e, wide: fit(e.wide, shape) }, on, shape, INSIDE))
/** It turns to him just so far that he is no farther from the middle of the picture than `inside` (1 is its edge). */
function turned(e: Eye, on: V3, shape: number, inside: number): Eye {
  const [aim, him] = [sub(e.aim, e.at), sub(on, e.at)]
  const off = wrap(Math.atan2(him[2], him[0]) - Math.atan2(aim[2], aim[0]))
  // Whom one would not see in a wide window either is not what it is about.
  if (Math.abs(off) > Math.atan(Math.tan(e.wide / 2) * 1.78)) return e
  const most = Math.atan(Math.tan(e.wide / 2) * shape * inside)
  const by = off - clamp(off, -most, most)
  if (!by) return e
  const [c, n] = [Math.cos(by), Math.sin(by)]
  return { ...e, aim: add(e.at, [aim[0] * c - aim[2] * n, aim[1], aim[0] * n + aim[2] * c], 1) }
}

/** Some draw themselves up for the shape of the window; but he is in the picture with those too. */
const suits = (l: Lens, e: Eye, him: V3, shape: number): Eye => (l.eye.length > 1 ? turned(e, him, shape, ROOM) : fitted(e, him, shape))

/** On a slope the land behind him is higher than he is: the eye stands on it and not in it. But not if he is under it himself. */
function over(w: World, e: Eye, him: V3): Eye {
  const y = heightAt(w.land, e.at[0], e.at[2]) + LEAST
  return y > e.at[1] && him[1] > heightAt(w.land, him[0], him[2]) - 1 ? { ...e, at: [e.at[0], y, e.at[2]] } : e
}
/** All of him, from the foot of the cheese to the top of his hats: an eye that comes near him, or one that a place makes out of his own and lifts, looks down just far enough for that. */
function whole(w: World, own: Eye, s: State): Eye {
  const e = own.near ? over(w, own, where(s)) : own
  if (!e.near || s.fall || s.hang || s.held || s.rail || s.ride.kind !== 'wheel') return e
  const { at, lean } = s.ride, [x, y, z] = sub(e.aim, e.at), flat = Math.hypot(x, z), far = Math.hypot(at[0] - e.at[0], at[2] - e.at[2])
  if (far < 1 || flat < 0.1) return e
  const half = (e.wide / 2) * 0.95, looks = Math.atan2(y, flat), foot = Math.atan2(at[1] - e.at[1], far), top = Math.atan2(at[1] + 3.7 * Math.cos(lean) + towerHigh(s) - e.at[1], far)
  const by = Math.min(looks - half - foot, looks + half - top)
  return by > 0 ? { ...e, aim: [e.aim[0], e.at[1] + Math.tan(looks - by) * flat, e.aim[2]] } : e
}

function lens(w: World, s: State, idle: number, shape: number, his: Eye, lost: Lens | null): { lens: On; eye: Eye } | null {
  // While he hangs by his paws, or falls far, there is only one place to look from.
  if (s.hang || dives(s)) return null
  const p = s.fall ? s.fall.him.at : s.ride.at
  for (const l of w.lenses) {
    if (l === lost || (l.idle && idle < l.idle / DT)) continue
    if (!inBox(l, p)) continue
    const own = l.eye(s, shape, his)
    const eye = own && suits(l, own, p, shape)
    if (eye && (!l.clear || sees(w, s, eye))) return { lens: l, eye }
  }
  return null
}
function sees(w: World, s: State, { at }: Eye): boolean {
  const { yaw, v } = s.ride
  const see = sightOf(w, s)
  const him: V3 = s.fall ? s.fall.him.at : [s.ride.at[0], s.ride.at[1] + 2.3, s.ride.at[2]]
  const by: V3 = s.fall ? s.fall.him.v : [Math.cos(yaw) * v, 0, -Math.sin(yaw) * v]
  return [0, SOON].every((t) => past(see, add(him, by, t), add(at, by, t)) === 1)
}
const inBox = ({ at, half }: Lens, p: V3): boolean => Math.abs(p[0] - at[0]) <= half[0] && Math.abs(p[1] - at[1]) <= half[1] && Math.abs(p[2] - at[2]) <= half[2]
/** He is in its picture, and not just at the edge of it. */
function shows({ at, aim, wide }: Eye, him: V3, shape: number): boolean {
  const [f, d] = [sub(aim, at), sub(him, at)], flat = Math.hypot(f[0], f[2]) || 1, long = Math.hypot(...f) || 1
  const far = (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / long, across = (d[2] * f[0] - d[0] * f[2]) / flat
  const over = (d[1] * flat - (f[1] * (d[0] * f[0] + d[2] * f[2])) / flat) / long, half = far * Math.tan(wide / 2) * 0.88
  return far > 0 && Math.abs(across) < half * shape && Math.abs(over) < half
}
/** Whether one can go from one eye to the other without going through a wall. */
const open = (w: World, s: State, a: Eye, b: Eye): boolean => past(sightOf(w, s), a.at, b.at) === 1

const where = (s: State): V3 => (s.fall ? s.fall.him.at : s.ride.at)
/** From an eye before him to one behind him, or the other way: by the side on which one sees him. Null: straight on. */
export function round(w: World, s: State, a: V3, b: V3): Apart['round'] {
  const him = where(s), [p, q, d] = [sub(a, him), sub(b, him), sub(b, a)], [m, n] = [Math.hypot(p[0], p[2]), Math.hypot(q[0], q[2])]
  const u = clamp(-(p[0] * d[0] + p[2] * d[2]) / (d[0] * d[0] + d[2] * d[2] || 1))
  if (Math.hypot(p[0] + d[0] * u, p[2] + d[2] * u) > OVER_HIM * Math.min(m, n)) return null
  const to = Math.atan2(q[2], q[0]), near = wrap(Math.atan2(p[2], p[0]) - to), other = near - (near > 0 ? 2 : -2) * Math.PI
  const seen = (turn: number): number => past(sightOf(w, s), add(him, [0, 1, 0], 2.3), [him[0] + Math.cos(to + turn / 2) * (m + n) / 2, (a[1] + b[1]) / 2, him[2] + Math.sin(to + turn / 2) * (m + n) / 2])
  return { turn: seen(near) >= seen(other) - 0.1 ? near : other, far: m - n }
}

export const around = (to: V3, him: V3, up: number, { turn, far }: { turn: number; far: number }, k: number): V3 => {
  const [x, z] = [to[0] - him[0], to[2] - him[2]], a = Math.atan2(z, x) + turn * k, r = Math.hypot(x, z) + far * k
  return [him[0] + Math.cos(a) * r, to[1] + up * k, him[2] + Math.sin(a) * r]
}

/** `own` is what he would see without; `game` what the game lends, which goes before any place. */
export function lent(w: World, s: State, own: Eye, shape: number, calm: boolean, game?: Eye | null): Eye {
  if (!w.lenses.length && game === undefined) return whole(w, own, s)
  const was = all.get(s)
  const tick = s.tick + (stood.get(s) ?? 0)
  const gone = was ? tick - was.tick : Infinity
  const { drive, lean, jump, squeak } = s.input
  const idle = drive || lean || jump || squeak ? 0 : (was?.idle ?? 0) + (gone < 90 ? Math.max(0, gone) : 0)
  // A place that shows something else for longer than a moment while he rolls on has to give him back.
  let [out, lost] = was && gone >= 0 && gone < 90 ? [was.gone, was.lost] : [0, null]
  if (lost && !inBox(lost, where(s))) lost = null
  let now = game ? { lens: 'game' as const, eye: game } : lens(w, s, idle, shape, own, lost)
  // Whoever has only just got an eye, or his own back, keeps it for a second, unless it was only lent for as long as he touches nothing: at the edge of a box it had come and gone three times while he steered.
  if (was && !game && gone >= 0 && gone < 9 && was.on !== 'game' && !was.on?.idle && now?.lens !== (was.on ?? undefined) && (tick - was.since) * DT < KEEPS && !s.hang && !dives(s)) {
    const own_ = was.on?.eye(s, shape, own), eye = own_ && was.on && suits(was.on, own_, where(s), shape)
    if (!was.on) now = null
    else if (eye && shows(eye, add(where(s), [0, 1, 0], s.fall ? 0 : 1.9), shape)) now = { lens: was.on, eye }
  }
  const heart = add(where(s), [0, 1, 0], s.fall ? 0 : 1.9), see = sightOf(w, s)
  if (now && now.lens !== 'game' && !s.held && !s.rail && (!shows(now.eye, heart, shape) || (past(see, heart, now.eye.at) < 1 && past(see, heart, own.at) === 1))) {
    if ((out += Math.min(9, gone)) > LOSES / DT) [lost, now, out] = [now.lens, null, 0]
  } else out = 0
  const to = whole(w, now?.eye ?? own, s)
  const fresh = !was || gone < 0 || gone > 90
  let { since, blend, off } = fresh ? { since: 0, blend: 0, off: null as unknown as Apart } : was
  if (!fresh && now?.lens !== (was.on ?? undefined)) {
    const by = (now?.lens ?? was.on)!
    // Somebody has set him down somewhere else, in the sky or in a room: a cut.
    const far = Math.hypot(was.last.at[0] - to.at[0], was.last.at[1] - to.at[1], was.last.at[2] - to.at[2])
    blend = calm || far > CUT || (by !== 'game' && by.clear && !open(w, s, was.last, to)) ? 0 : by === 'game' ? GAME : by.blend && Math.max(SOFT, by.blend, far / PACE)
    since = tick
    off = { at: sub(was.last.at, to.at), aim: sub(was.last.aim, to.aim), up: sub(was.last.up, to.up), wide: was.last.wide - to.wide, round: blend ? round(w, s, was.last.at, to.at) : null }
    if (off.round) blend = Math.max(GAME, blend) + (ROUND * Math.min(Math.PI, Math.abs(off.round.turn))) / Math.PI
  }
  const u = blend ? clamp((tick - since) * DT / blend) : 1
  const k = 1 - u * u * (3 - 2 * u)
  const eye = k ? { ...to, at: off.round ? around(to.at, where(s), off.at[1], off.round, k) : add(to.at, off.at, k), aim: add(to.aim, off.aim, k), up: add(to.up, off.up, k), wide: to.wide + off.wide * k } : to
  all.set(s, { on: now?.lens ?? null, tick, since, blend, idle, last: eye, off, gone: out, lost })
  return eye
}
