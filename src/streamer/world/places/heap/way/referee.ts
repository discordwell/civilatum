import type { Actor, Eye, Site, State, V3, World } from '../../../types'
import { heart } from '../../../ride/fall'
import { ACTS, actAt, type Referee, refereeOf, WAY_ID } from './acts'
import { catchersOf, drawCatchers, GIVES, seenIn } from './catchers'
import { beside, locate, routeOf, yawOf } from './route'
import { begin, step, type Off } from './thrown'
import { onTrack } from '../ball'

// He who sees that somebody has gone over the edge, has him thrown back, and counts.

type Me = Referee & { off: Off | null }
/** So far past the edge of the road he is over it. */
const OVER = 0.9
/** So long before an act begins he sits down again. */
const BEFORE = 2.6

const referee: Actor<Me> = {
  id: WAY_ID, at: [0, 25, 0], wakes: 135, seen: 160,
  begin: () => ({ act: -1, since: 0, falls: ACTS.map(() => 0), on: false, off: null }),
  step(me, s, w) {
    const t = routeOf(w)
    if (!t || s.ride.kind !== 'wheel') return
    seenIn(s, w)
    if (me.off) {
      if (!s.fall || !step(me.off, s)) return
      me.off = null
      s.held = null
      me.since = s.tick
      return
    }
    if (s.held || s.rail) return void (me.on = false)
    const p = s.fall ? s.fall.him.at : s.ride.at
    const here = locate(t, p)
    if (!here) return void (me.on = false)
    const k = actAt(here.d)
    const high = p[1] - (s.fall ? 0.6 : 0) - here.at[1]
    const half = k < 0 ? 4 : ACTS[k]!.half
    if (Math.abs(here.aside) < half && Math.abs(high) < 2.5) {
      me.on = true
      if (k >= 0 && k !== me.act) {
        // Through the last one: it forgets.
        if (k > me.act && me.act >= 0) me.falls[me.act] = 0
        Object.assign(me, { act: k, since: s.tick })
      }
      return
    }
    // He who rolls down the mountain may leave where he likes.
    const down = !s.fall && Math.cos(s.ride.yaw - here.yaw) < -0.2
    if (!me.on || down || here.aside < half + OVER || me.act < 0 || here.d < ACTS[0]!.from) return void (me.on &&= !down)
    me.on = false
    me.falls[me.act]++
    const act = ACTS[me.act]!
    const all = catchersOf(w, me.act)
    const ahead = here.d + (s.fall ? 0 : s.ride.v * 0.5)
    const i = all.reduce((best, c, j) => (Math.abs(c.d - ahead) < Math.abs(all[best]!.d - ahead) ? j : best), 0)
    const from = Math.max(2, act.from - BEFORE)
    const { go } = onTrack(t, from)
    me.off = begin(s, me.act, i, all[i]!.top, GIVES[act.id], beside(t, from), yawOf(go), [-here.go[2], 0, here.go[0]])
    s.held = WAY_ID
  },
  draw(me, sink, s) { drawCatchers(sink, s, me) },
}

/** From out there, as one sees the climb: the mountain behind him, the road and what lies under it one over the other. */
function eye(s: State, w: World): Eye | null {
  const me = refereeOf(s) as Me | undefined
  const t = routeOf(w)
  if (!me?.off || !t || !s.fall) return null
  const him = heart(s)
  const age = (s.tick - me.off.tick) / 60
  if (age > me.off.scoop) return null
  const here = locate(t, him, 40)
  if (!here) return null
  const mid = beside(t, here.d, 3)
  const at = beside(t, here.d + 1.5, 21, 4.5)
  return { at, aim: [(mid[0] + him[0]) / 2, mid[1] * 0.45 + him[1] * 0.55 + 0.4, (mid[2] + him[2]) / 2], up: [0, 1, 0], wide: 0.86 }
}

export function way(site: Site): void {
  site.actor(referee)
  let w: World | null = null
  site.actor({ id: 'heap.way.eye', at: [0, 25, 0], wakes: 1e9, seen: 0, begin: () => ({}), step: (_, __, world) => void (w = world), draw: () => {} })
  const half: V3 = [95, 40, 95]
  site.lens({ id: 'heap.way.eye', at: [0, 30, 0], half, blend: 0.32, eye: (s, _shape, _own) => (w ? eye(s, w) : null) })
}
