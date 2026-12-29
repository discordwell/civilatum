import type { Eye, Lens, State, V3, World } from '../types'
import { past, sightOf } from './sight'
import { DT, clamp } from './tuning'

// The eye a place lends (Site.lens), or a game (Game.eye). From one to the next it goes over softly, and keeps up with him while it does: what is
// eased is how far the two are apart, not where they are.

type On = Lens | 'game'
const GAME = 0.6
/** A `clear` lens sees him now, and in so many seconds. */
const SOON = 0.5
/** Farther than this, in metres, it does not go over softly. */
const CUT = 45
interface Lent { on: On | null; tick: number; since: number; blend: number; idle: number; last: Eye; off: Apart }
interface Apart { at: V3; aim: V3; up: V3; wide: number }
const all = new WeakMap<State, Lent>()

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

function lens(w: World, s: State, idle: number, shape: number): { lens: On; eye: Eye } | null {
  const p = s.fall ? s.fall.him.at : s.ride.at
  for (const l of w.lenses) {
    if (l.idle && idle < l.idle / DT) continue
    if (Math.abs(p[0] - l.at[0]) > l.half[0] || Math.abs(p[1] - l.at[1]) > l.half[1] || Math.abs(p[2] - l.at[2]) > l.half[2]) continue
    const eye = l.eye(s, shape)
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

/** `own` is what he would see without; `game` what the game lends, which goes before any place. */
export function lent(w: World, s: State, own: Eye, shape: number, calm: boolean, game?: Eye | null): Eye {
  if (!w.lenses.length && game === undefined) return own
  const was = all.get(s)
  const tick = s.tick + (s.stood ?? 0)
  const gone = was ? tick - was.tick : Infinity
  const { drive, lean, jump, squeak } = s.input
  const idle = drive || lean || jump || squeak ? 0 : (was?.idle ?? 0) + (gone < 90 ? Math.max(0, gone) : 0)
  const now = game ? { lens: 'game' as const, eye: game } : lens(w, s, idle, shape)
  const to = now?.eye ?? own
  const fresh = !was || gone < 0 || gone > 90
  let { since, blend, off } = fresh ? { since: 0, blend: 0, off: null as unknown as Apart } : was
  if (!fresh && now?.lens !== (was.on ?? undefined)) {
    const by = (now?.lens ?? was.on)!
    // Somebody has set him down somewhere else, in the sky or in a room: a cut.
    const far = Math.hypot(was.last.at[0] - to.at[0], was.last.at[1] - to.at[1], was.last.at[2] - to.at[2])
    blend = calm || far > CUT || (by !== 'game' && by.clear && !open(w, s, was.last, to)) ? 0 : by === 'game' ? GAME : by.blend
    since = tick
    off = { at: sub(was.last.at, to.at), aim: sub(was.last.aim, to.aim), up: sub(was.last.up, to.up), wide: was.last.wide - to.wide }
  }
  const u = blend ? clamp((tick - since) * DT / blend) : 1
  const k = 1 - u * u * (3 - 2 * u)
  const eye = k ? { ...to, at: add(to.at, off.at, k), aim: add(to.aim, off.aim, k), up: add(to.up, off.up, k), wide: to.wide + off.wide * k } : to
  all.set(s, { on: now?.lens ?? null, tick, since, blend, idle, last: eye, off })
  return eye
}
