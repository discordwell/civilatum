import { THROWN } from '../../hero/knitted'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import { along, whereOn } from '../../places/ring/road'
import type { State, V3, World } from '../../types'
import type { Lift, LiftMe } from '../lift'
import { byHim, flat, isFree } from './feet'
import { metresTo } from '../route'
import { firstOf, had, turnOf, waitsFor } from './state'
import { clearAhead } from './toys'

// Grandma does not wait at one stop until somebody happens to come by: the first time she comes to where he is. Down out of the sky she sails, under her parasol, a little ahead of him
// and beside his road, and there she stands and waves.

/** Seconds she sails, from so high up; and so many metres ahead of where he will be by then. */
const SAILS = 2.9, HIGH = 26, AHEAD = 15
/** Metres along the road to her beach from which on she thinks of it, and seconds after he has brought the first one home at which she comes wherever he is. */
const NEARBY = 450, LATE = 24
/** Out of the way until then. */
const AWAY: V3 = [2400, 40, 2400]
/** How often she tries. */
const TRIES = 3

interface Sail { tick: number; to: V3; n: number }
const sailOf = (me: LiftMe): Sail | undefined => (me.own as { sail?: Sail } | undefined)?.sail

/** Where she comes down: beside the road he is on, in sight, on level ground. */
function lands(s: State, w: World): V3 | null {
  const r = s.ride, on = whereOn(r.at[0], r.at[2]), v = Math.max(3, r.v)
  for (const [more, side] of [[0, 2.9], [0, -2.9], [6, 2.9], [-5, -2.9], [12, 3.4]] as const) {
    const far = AHEAD + more + v * SAILS
    let p: V3
    if (Math.abs(on.side) < 6) {
      const way = Math.cos(along(on.s).yaw - r.yaw) > 0 ? 1 : -1, q = along(on.s + far * way, side * way)
      p = [q.x, r.at[1], q.z]
    } else p = byHim(s, far, side)
    const g = w.solid.under(p[0], r.at[1] + 7, p[2])
    if (g && g.y > 0.8 && g.n[1] > 0.9 && Math.abs(g.y - r.at[1]) < 7 && !w.solid.ray([r.at[0], r.at[1] + 3, r.at[2]], [p[0], g.y + 2.4, p[2]])) return [p[0], g.y, p[2]]
  }
  return null
}
export const sails: NonNullable<Lift['step']> = (me: LiftMe, s: State, w: World): void => {
  if (!waitsFor(s, 'waves')) {
    if (me.does === 'waits' && me.at[0] === AWAY[0]) me.at = [0, -1e3, 0]
    return
  }
  if (me.does === 'hops' || me.does === 'rides') return had(s, 'waves')
  if (me.does !== 'waits') return
  const sail = sailOf(me)
  if (sail) {
    const u = (s.tick - sail.tick) / 60 / SAILS
    if (u < 1) {
      const k = 1 - u, swing = Math.sin(u * 9) * k
      me.at = [sail.to[0] + swing * 1.6, sail.to[1] + HIGH * k * k, sail.to[2] + Math.cos(u * 7) * k * 1.6]
      me.lost = 1
      return
    }
    if (u < 1 + 1 / 60 / SAILS) {
      me.at = sail.to
      me.squash = 1
      say(s, 'lift-calls', 2, me.at, 1, 'grandma')
    }
    // He has gone past her, or somewhere else.
    if (flat(me.at, s.ride.at) < 34 || !isFree(s)) return
    if (sail.n >= TRIES) return had(s, 'waves')
  } else if (me.at[0] !== AWAY[0]) {
    // Until now she has stood at her stop. Nobody sees her go.
    if (flat(me.at, s.ride.at) < 45) return
    me.at = AWAY
  }
  // Her beach is a long way off, and the first errand was a short one: she comes when she has half of it behind her already, or when nobody has wanted anything of him for long enough.
  if (turnOf(s, 'waves') && s.tick - (firstOf(s)?.had.brought ?? 0) < LATE * 60 && metresTo(w, s.ride.at, w.spots['coast.grandma']!.at) > NEARBY) return
  if (s.tick % 6 || !turnOf(s, 'waves') || !isFree(s) || s.ride.air || !clearAhead(s, SAILS + 2)) return
  const to = lands(s, w)
  if (!to) return
  me.own = { sail: { tick: s.tick, to, n: (sail?.n ?? 0) + 1 } }
  me.at = [to[0], to[1] + HIGH, to[2]]
  say(s, 'whee', 2, me.at, 0.7)
}
/** Ticks for which he does. */
const SHOWS = 100
/** She throws him what she has been knitting (hero/knitted.ts); and as soon as it is on he shows everybody. */
export function warms(me: LiftMe, s: State): void {
  if (me.got === undefined) return
  const t = s.tick - me.since, on = Math.round(THROWN.on * 60)
  if (t === Math.round(THROWN.goes * 60)) say(s, 'toss', 2, me.at, 0.6, 'grandma')
  if (t === on + SHOWS && s.act?.kind === 'tada' && s.act.tick === s.tick - SHOWS) s.act = null
  if (t !== on) return
  say(s, 'warm', 3, s.ride.at, 1, 'grandma')
  if (!s.fall && !s.held && !s.auto) s.act = { kind: 'tada', tick: s.tick }
}
/** How far her parasol is open: 1 in the air, and then it shuts. */
export const parasolOf = (own: unknown, tick: number): number => {
  const sail = (own as { sail?: Sail } | undefined)?.sail
  return sail ? clamp((SAILS + 0.5 - (tick - sail.tick) / 60) * 3) : 0
}
