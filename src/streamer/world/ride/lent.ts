import type { Eye, Lens, State, V3, World } from '../types'
import { around, round, type Round } from './round'
import { alone } from './show'
import { past, sightOf } from './sight'
import { DT, clamp, wrap } from './tuning'
import { drowned } from './water'

// The eye a place lends (Site.lens), or a game (Game.eye). From one to the next it goes over softly, and keeps up with him while it does: what is
// eased is how far the two are apart, not where they are. A place draws up its eye for a window that is wider than high; for any other it is made to
// fit here, unless it asks for the shape itself. A game fits its own.

type On = Lens | 'game'
const GAME = 0.6
/** And so many seconds more, if it goes half round him on its way. */
const ROUND = 0.45
/** A `clear` lens sees him now, and in so many seconds. */
const SOON = 0.5
/** Farther than this, in metres, it does not go over softly. */
const CUT = 45
/** In a narrow window he is never farther from its middle than this (1 is its edge). */
const INSIDE = 0.56
interface Lent { on: On | null; tick: number; since: number; blend: number; idle: number; last: Eye; off: Apart }
interface Apart { at: V3; aim: V3; up: V3; wide: number; round?: Round | null }
const all = new WeakMap<State, Lent>()
/** What one saw a moment ago, whoever lent it. */
export const lastSeen = (s: State): Eye | undefined => { const l = all.get(s); return l && s.tick - l.tick < 9 ? l.last : undefined }
/** Ticks that went by while a game held the world still. */
const stood = new WeakMap<State, number>()
/** A game says so in each of them (Game.holds): then an eye goes over in a pause too. */
export const standsStill = (s: State): void => void stood.set(s, (stood.get(s) ?? 0) + 1)

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

/** How much wider the angle of a lens has to be, so that a narrow window sees as much to the sides as a wide one. */
export const fit = (angle: number, shape: number): number => 2 * Math.atan(Math.tan(angle / 2) * clamp(1.5 / shape, 1, 1.6))

/** The eye of a place in a window of this shape: and where that is still too narrow for him, it turns to him. */
function fitted(e: Eye, on: V3, shape: number): Eye {
  if (shape >= 1.5) return e
  const wide = fit(e.wide, shape)
  const [aim, him] = [sub(e.aim, e.at), sub(on, e.at)]
  const off = wrap(Math.atan2(him[2], him[0]) - Math.atan2(aim[2], aim[0]))
  // Whom one would not see in a wide window either is not what it is about.
  if (Math.abs(off) > Math.atan(Math.tan(e.wide / 2) * 1.78)) return { ...e, wide }
  const most = Math.atan(Math.tan(wide / 2) * shape * INSIDE)
  const by = off - clamp(off, -most, most)
  const [c, n] = [Math.cos(by), Math.sin(by)]
  return { ...e, wide, aim: add(e.at, [aim[0] * c - aim[2] * n, aim[1], aim[0] * n + aim[2] * c], 1) }
}

function lens(w: World, s: State, idle: number, shape: number, his: Eye): { lens: On; eye: Eye } | null {
  if (alone(s)) return null
  const p = s.fall ? s.fall.him.at : s.ride.at
  for (const l of w.lenses) {
    if (l.idle && idle < l.idle / DT) continue
    if (Math.abs(p[0] - l.at[0]) > l.half[0] || Math.abs(p[1] - l.at[1]) > l.half[1] || Math.abs(p[2] - l.at[2]) > l.half[2]) continue
    const own = l.eye(s, shape, his)
    const eye = own && (l.eye.length > 1 ? own : fitted(own, p, shape))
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
/** Whether one can go from one eye to the other without going through a wall. */
const open = (w: World, s: State, a: Eye, b: Eye): boolean => past(sightOf(w, s), a.at, b.at) === 1

const where = (s: State): V3 => (s.fall ? s.fall.him.at : s.ride.at)
/** `own` is what he would see without; `game` what the game lends, which goes before any place. */
export function lent(w: World, s: State, own: Eye, shape: number, calm: boolean, game?: Eye | null): Eye {
  if (!w.lenses.length && game === undefined) return own
  const was = all.get(s)
  const tick = s.tick + (stood.get(s) ?? 0)
  const gone = was ? tick - was.tick : Infinity
  const { drive, lean, jump, squeak } = s.input
  const idle = drive || lean || jump || squeak ? 0 : (was?.idle ?? 0) + (gone < 90 ? Math.max(0, gone) : 0)
  const now = game ? { lens: 'game' as const, eye: game } : lens(w, s, idle, shape, own)
  const to = now?.eye ?? own
  const fresh = !was || gone < 0 || gone > 90
  let { since, blend, off } = fresh ? { since: 0, blend: 0, off: null as unknown as Apart } : was
  if (!fresh && now?.lens !== (was.on ?? undefined)) {
    const by = (now?.lens ?? was.on)!
    // Somebody has set him down somewhere else, in the sky or in a room: a cut.
    const far = Math.hypot(was.last.at[0] - to.at[0], was.last.at[1] - to.at[1], was.last.at[2] - to.at[2])
    blend = calm || far > CUT || (by !== 'game' && by.clear && !open(w, s, was.last, to)) ? 0 : by === 'game' ? GAME : by.blend
    since = tick
    off = { at: sub(was.last.at, to.at), aim: sub(was.last.aim, to.aim), up: sub(was.last.up, to.up), wide: was.last.wide - to.wide, round: blend && (by === 'game' || was.on === 'game') ? round(w, s, where(s), was.last.at, to.at) : null }
    if (off.round) blend = Math.max(GAME, blend) + (ROUND * Math.min(Math.PI, Math.abs(off.round.turn))) / Math.PI
  }
  // And none goes softly through the skin of the water.
  if (!fresh && drowned(w, s, was.last.at) !== drowned(w, s, to.at)) blend = 0
  // To where he hangs show.ts goes by itself, from what one saw last.
  if (s.hang) blend = 0
  const u = blend ? clamp((tick - since) * DT / blend) : 1
  const k = 1 - u * u * (3 - 2 * u)
  const eye = k ? { ...to, at: off.round ? around(to.at, where(s), off.at[1], off.round, k) : add(to.at, off.at, k), aim: add(to.aim, off.aim, k), up: add(to.up, off.up, k), wide: to.wide + off.wide * k } : to
  all.set(s, { on: now?.lens ?? null, tick, since, blend, idle, last: eye, off })
  return eye
}
