import { mul, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import type { Shot, State, World } from '../../types'
import { KINDS } from '../pocket/all'
import { giftsOf, GONE, near, shove } from '../pocket/rules'
import { byHim, flat, floorAt, isFree, runs } from './feet'
import { clearAhead } from './toys'
import { lying, turnOf, waitsFor, type First } from './state'

// The first gift: a rubber duck overtakes him, quacking, and hops along before him until he has bitten it. Then the ducklings hear it.

/** The one behind the first gate (pocket/home.ts): until its turn has come it does not lie there. */
export const HOME = 'gift-duck-0-181'
const FROM = 13, LARGE = 1.3
/** Ticks after which it gives up, and tries again from behind. */
const TRIES = 60 * 14

export function hides(s: State): void { giftsOf(s).away[HOME] = GONE }

export function stepDuck(me: First, s: State, w: World): void {
  if (!waitsFor(s, 'gift') || !turnOf(s, 'gift')) return void (me.duck = null)
  const r = s.ride
  if (!me.duck) {
    if (s.tick % 6 || !isFree(s) || r.air || !clearAhead(s, 5)) return
    const p = byHim(s, -FROM, -2.4), y = floorAt(w, p, 5)
    if (y === null) return
    me.duck = { ...lying([p[0], y, p[2]], r.yaw), does: 'runs', v: r.v + 5, since: s.tick }
    return say(s, 'quack', 2, me.duck.at, 1, 'rubber')
  }
  const d = me.duck, t = s.tick - d.since
  if (!isFree(s)) return void (d.v *= 0.85)
  const far = flat(d.at, r.at)
  if (far > 48 || t > TRIES) return void (me.duck = null)
  const { at, yaw } = r, ahead = (d.at[0] - at[0]) * Math.cos(yaw) - (d.at[2] - at[2]) * Math.sin(yaw)
  // Past him on his left; then into his way, a little slower than he is.
  if (d.does === 'runs' && ahead > 8.5) {
    d.does = 'lies'
    say(s, 'quack', 2, d.at, 1, 'rubber')
  }
  if (d.does === 'runs') runs(d, byHim(s, 13, -2.4), Math.max(5, r.v + 6.5), w, 0.4)
  else {
    // The longer he looks at it the nearer it lets him come.
    // And before whoever stands still it waits, just out of reach.
    const lead = r.v < 1 ? 4 : Math.max(0.6, 8 - (t - 80) / 40)
    runs(d, byHim(s, lead + 1, 0), Math.max(ahead < lead ? r.v + 1.5 : r.v * 0.8, r.v < 1 && ahead > lead + 1.2 ? 2.5 : 0), w, 0.4)
    if (t % 95 === 0) say(s, 'quack', 1, d.at, 0.8, 'rubber')
  }
  if (r.kind === 'wheel' && near(s, r, d.at)) {
    shove(s, { kind: 'duck', home: HOME, n: 0, tick: s.tick }, d.at)
    me.duck = null
  }
}
export function drawDuck(me: First, sink: Sink, s: State, shot: Shot): void {
  const d = me.duck
  if (!d) return
  const up = Math.abs(Math.sin(d.hop * 5)) * 0.5 + (d.v < 1 ? Math.abs(Math.sin(s.tick / 9)) * 0.35 : 0)
  const f = turned([d.at[0], d.at[1] + 0.02 + up - KINDS.duck.foot * LARGE, d.at[2]], d.yaw, 0, 0.14 * Math.sin(d.hop * 5))
  KINDS.duck.draw(sink, { o: f.o, x: mul(f.x, LARGE), y: mul(f.y, LARGE), z: mul(f.z, LARGE) }, { t: s.tick / 60, s, g: { kind: 'duck', home: HOME, n: 0, tick: -1e6 }, stuck: null, glad: 1, shot })
}
