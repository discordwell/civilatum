import type { Actor, Eye, Site, State } from '../../../types'
import { say } from '../../../ride'
import { heart } from '../../../ride/fall'
import { clamp, wrap } from '../../../ride/tuning'
import { ACTS, actAt, halfAt, type Referee, refereeOf, straightens, lively, WAY_ID } from './acts'
import { type Catcher, catchersOf, gives } from './catchers'
import { beside, type Here, locate, ROUTE, yawOf } from './route'
import { begin, step, type Off } from './thrown'
import { onTrack } from '../ball'

// He who sees that somebody has gone over the edge, has him thrown back, and counts.

/** `up`: when he last faced up the road, or across it. */
type Me = Referee & { off: Off | null; up: number }
/** So far past the edge of the road he is over it. */
const OVER = 0.9
/** Who was not on it within so many ticks has not come from there; and past the last act nobody is over any edge, in metres. */
const ON = 200, LAST = ACTS.at(-1)!.to + 4
/** Whoever has faced down the road for so many ticks wants to go down; before that he has only spun round. */
const DOWN = 240
/** The bite in the terrace under the ramp: whoever rolls past its foot is down in there, between steep walls. By metres along and aside, and so deep. */
const BITE = { from: 268.5, to: 281, inner: -4.6, outer: 4, deep: 2 }
/** So long before an act begins he sits down again. */
const BEFORE = 2.4

const referee: Actor<Me> = {
  id: WAY_ID, at: [0, 25, 0], wakes: 135, seen: 160,
  begin: () => ({ act: -1, since: 0, falls: ACTS.map(() => 0), on: -1e4, off: null, steered: -1e4, up: -1e4 }),
  step(me, s) {
    if (s.ride.kind !== 'wheel') return
    // Somebody dropped him out of the sky meanwhile: he is not ours any more.
    if (me.off && s.held !== WAY_ID) me.off = null
    if (me.off) {
      if (!s.fall || !step(me.off, s)) return
      me.off = null
      s.held = null
      me.since = s.tick
      return
    }
    if (s.input.lean) me.steered = s.tick
    if (s.held || s.rail) return
    const p = s.fall ? s.fall.him.at : s.ride.at
    const here = locate(p)
    if (!here) return
    const k = actAt(here.d)
    const high = p[1] - (s.fall ? 0.6 : 0) - here.at[1]
    const half = halfAt(k, here.d)
    const faces = Math.cos(s.ride.yaw - here.yaw) > -0.2
    // He who rolls down the mountain may leave where he likes.
    const down = !s.fall && !faces && s.tick - me.up > DOWN
    if (Math.abs(here.aside) < half && Math.abs(high) < 2.5 && (high > -1 || !ACTS[k]?.both)) {
      me.on = s.tick
      if (faces) me.up = s.tick
      if (here.d > ACTS[0]!.from - 4 && here.d < ACTS[2]!.to && !s.fall) lively(s, s.ride)
      if (here.d > ACTS[0]!.from && !s.fall) straightens(s, s.ride, k, yawOf(onTrack(ROUTE, here.d + 2.5).go), here.aside)
      if (k >= 0 && k !== me.act) {
        // Through the last one: it forgets.
        if (k > me.act && me.act >= 0) me.falls[me.act] = 0
        Object.assign(me, { act: k, since: s.tick })
        say(s, 'act', 2, s.ride.at, 1, ACTS[k]!.id)
      }
      return
    }
    const inBite = here.d > BITE.from && here.d < BITE.to && here.aside > BITE.inner && here.aside < BITE.outer && high < -BITE.deep
    if (inBite && !s.fall && !s.ride.air) return over(me, s, ACTS.length - 1, here, false)
    // Up the mountain beside the road there is nothing, until the terrace: it turns him round again.
    if (here.d > ACTS[0]!.from && here.d < ACTS.at(-2)!.to && !s.fall && here.aside < -half - 0.6 && Math.abs(high) < 7 && !ACTS[k]?.both && !down) s.ride.yaw += (wrap(here.yaw - 0.55 - s.ride.yaw) * 2.6) / 60
    const inward = here.aside < 0
    const both = !!ACTS[me.act]?.both && k === me.act
    // Down in the hole he is past it as well.
    const deep = both && high < -1.1
    // Still high in the air he may yet come down on something.
    const flies = both && !s.fall && s.ride.air > 0 && high > 0.25
    if (s.tick - me.on > ON || here.d > LAST || down || flies || (inward && !both) || (!deep && Math.abs(here.aside) < half + (both ? 0.4 : OVER)) || me.act < 0 || here.d < ACTS[0]!.from) return void (down && (me.on = -1e4))
    // Behind an act he is through it: he goes on from there.
    const through = k < 0 && here.d > ACTS[me.act]!.to
    if (!through) me.falls[me.act]++
    over(me, s, me.act, here, through)
  },
  draw() {},
}

/** Something has him, and throws him back to where act `k` begins, or behind it if he is `through`. */
function over(me: Me, s: State, k: number, here: Here, through: boolean): void {
  if (s.ride.kind !== 'wheel') return
  const inward = here.aside < 0
  const act = ACTS[k]!
  me.on = -1e4
  const all = catchersOf(k)
  const ahead = here.d + (s.fall ? 0 : s.ride.v * 0.5)
  const far = (c: Catcher): number => Math.abs(c.d - ahead) + (c.inner === inward ? 0 : 100)
  const i = all.reduce((best, c, j) => (far(c) < far(all[best]!) ? j : best), 0)
  const from = through ? act.to + 1 : act.from - BEFORE
  const { go } = onTrack(ROUTE, from + 3)
  me.off = begin(s, k, i, all[i]!.top, gives(all[i]!), beside(from), yawOf(go), inward ? [here.go[2], 0, -here.go[0]] : [-here.go[2], 0, here.go[0]])
  s.held = WAY_ID
}

/** From out there, as one sees the climb: the mountain behind him, the road and what lies under it one over the other. */
function eye(s: State): Eye | null {
  const off = refereeOf(s)?.off as Off | null | undefined
  if (!off || !s.fall || (s.tick - off.tick) / 60 > off.scoop) return null
  const him = heart(s)
  const here = locate(him, 40)
  if (!here) return null
  // Until he is in it one sees what he is falling into.
  const t = (s.tick - off.tick) / 60
  const falls = clamp((off.leaves - t) / 0.35)
  const mid = beside(here.d, 2.5 + 1.5 * falls)
  return { at: beside(here.d + 1.2, 18.5, 3.9), aim: [(mid[0] + him[0]) / 2, mid[1] * 0.42 + him[1] * 0.58 + 0.3 - 1.7 * falls, (mid[2] + him[2]) / 2], up: [0, 1, 0], wide: 0.82 }
}

export function way(site: Site): void {
  site.actor(referee)
  site.lens({ id: 'heap.way.eye', at: [0, 30, 0], half: [95, 40, 95], blend: 0.32, eye: (s) => eye(s) })
}
