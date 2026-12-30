import type { Actor, Eye, Site, State } from '../../../types'
import { say } from '../../../ride'
import { heart } from '../../../ride/fall'
import { holdsOn } from '../../../ride/hang'
import { clamp, wrap } from '../../../ride/tuning'
import { ACTS, actAt, halfAt, type Referee, refereeOf, steersNot, straightens, lively, WAY_ID } from './acts'
import { type Catcher, catchersOf, gives } from './catchers'
import { beside, type Here, locate, ROUTE, yawOf } from './route'
import { begin, step, type Off } from './thrown'
import { onTrack } from '../ball'

// He who sees that somebody has gone over the edge, has him thrown back, and counts.

/** `up`: when he last faced up the road, or across it. */
type Me = Referee & { off: Off | null; up: number }
/** So far past the edge of the road he is over it: at once if he is falling that way, and else where the ground drops away. Whoever has caught himself out there rolls back on. */
const OVER = { tipping: 0.9, upright: 2.3, tips: 0.35 }
/** Who was not on it within so many ticks has not come from there; and past the last act nobody is over any edge, in metres. */
const ON = 200, LAST = ACTS.at(-1)!.to + 4
/** Whoever has faced down the road for so many ticks wants to go down; before that he has only spun round. */
const DOWN = 240
/** The bite in the terrace under the ramp: whoever rolls past its foot is down in there, between steep walls. By metres along and aside, and so deep. */
const BITE = { from: 268.5, to: 281, inner: -4.6, outer: 4, deep: 2 }
/** From the end of the last act to a little behind the ring the ramp still has no edge: whoever comes off it there was left on the terrace under it, and rolled round the mountain again. */
const RING = { from: ACTS.at(-1)!.to, to: 298 }
/** So far under the road he is down in a hole, and so far to either side of it that goes. */
const DEEP = 1.1, WIDE = 6.5
/** So long before an act begins he sits down again, or behind it. */
const BEFORE = 2.4, BEHIND = 1
/** Whoever does not steer at all is thrown over all that is left of an act when it has him for the third time, and sees what comes next. The storm throws such a one back to the canvases:
 * nobody gets up there with W alone. */
const LETS = 3, STORM = ACTS.findIndex((a) => a.id === 'cloud')

const referee: Actor<Me> = {
  id: WAY_ID, at: [0, 25, 0], wakes: 135, seen: 160,
  begin: () => ({ act: -1, since: 0, falls: ACTS.map(() => 0), alone: 0, on: -1e4, off: null, steered: -1e4, up: -1e4 }),
  step(me, s, w) {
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
    if (s.input.lean) Object.assign(me, { steered: s.tick, alone: 0 })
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
    const tips = s.fall || s.ride.lean * Math.sign(here.aside * Math.cos(s.ride.yaw - here.yaw) || 1) > OVER.tips
    const edge = half + (tips ? OVER.tipping : OVER.upright)
    const lost = me.lost ?? 0
    me.lost = 0
    if (!lost && here.aside > -half && here.aside < (ACTS[k]?.both ? half : edge) && Math.abs(high) < 2.5 && (high > -1 || !ACTS[k]?.both)) {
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
    if (inBite && !s.fall && !s.ride.air) return over(me, s, ACTS.length - 1, here)
    if (here.d > RING.from && here.d < RING.to && high < -DEEP && me.act === ACTS.length - 1 && s.tick - me.on < ON && !down) {
      me.falls[me.act]++
      return over(me, s, me.act, here)
    }
    // Up the mountain beside the road there is nothing, until the terrace: it turns him round again.
    if (here.d > ACTS[0]!.from && here.d < ACTS.at(-2)!.to && !s.fall && here.aside < -half - 0.6 && Math.abs(high) < 7 && !ACTS[k]?.both && !down) s.ride.yaw += (wrap(here.yaw - 0.55 - s.ride.yaw) * 2.6) / 60
    // Nobody is left down in a hole, however he got into it: past the side of the first board he had not been on the planks at all.
    // A canvas that hangs crooked has let him down as deep, and is just throwing him up again.
    const up = !s.fall && s.ride.air > 0 && s.ride.vy > 2
    const hole = !!ACTS[k]?.hole && !up && high < -DEEP && Math.abs(here.aside) < WIDE
    if (hole && me.act !== k) Object.assign(me, { act: k, since: s.tick })
    const inward = here.aside < 0
    const both = !!ACTS[me.act]?.both && k === me.act
    // Down in the hole he is past it as well.
    const deep = both && !up && high < -DEEP
    // Still high in the air he may yet come down on something.
    const flies = both && !s.fall && s.ride.air > 0 && (up || high > 0.25)
    if (!lost && !hole && (s.tick - me.on > ON || here.d > LAST || down || flies || (inward && !both) || (!deep && Math.abs(here.aside) < (both ? half + 0.4 : edge)) || me.act < 0 || here.d < ACTS[0]!.from)) return void (down && (me.on = -1e4))
    // Behind an act he is through it: he goes on from there.
    if (k < 0 && here.d > ACTS[me.act]!.to) return over(me, s, me.act, here, ACTS[me.act]!.to + BEHIND)
    // Off a plank and off the ramp there is an edge: sometimes he holds on by his paws.
    if (both && !lost && holdsOn(w, s)) return
    me.falls[me.act]++
    me.alone = (me.alone ?? 0) + 1
    if (me.act > STORM || !steersNot(s, me) || me.falls[me.act]! < LETS) return over(me, s, me.act, here, undefined, lost)
    me.falls[me.act] = 0
    over(me, s, me.act, here, me.act < STORM ? ACTS[me.act]!.to + BEHIND : ACTS[me.act - 1]!.from - BEFORE)
  },
  draw() {},
}

/** Something of act `k` has him, on the side on which he is or to which he was thrown, and throws him to where that begins, or `to` so many metres along the way. */
function over(me: Me, s: State, k: number, here: Here, to = ACTS[k]!.from - BEFORE, lost = 0): void {
  if (s.ride.kind !== 'wheel') return
  const inward = (lost || here.aside) < 0
  me.on = -1e4
  const all = catchersOf(k)
  const ahead = here.d + (s.fall ? 0 : s.ride.v * 0.5)
  const far = (c: Catcher): number => Math.abs(c.d - ahead) + (c.inner === inward ? 0 : 100)
  const i = all.reduce((best, c, j) => (far(c) < far(all[best]!) ? j : best), 0)
  const { go } = onTrack(ROUTE, to + 3)
  me.off = begin(s, k, i, all[i]!.top, gives(all[i]!), beside(to), yawOf(go), inward ? [here.go[2], 0, -here.go[0]] : [-here.go[2], 0, here.go[0]])
  s.held = WAY_ID
}

/** The band of the tape measure hangs over the road here, by metres along: the eye keeps so far from it, or there is nothing else in the picture. */
const TAPE = { at: 107.5, room: 8 }
/** So far out and so high the eye stands; over the canvases higher and nearer: from out there the roof of the case hid the lower ones, and the crooked ones those on the mountain's side. */
const EYE = { out: 18.5, up: 3.9 }, ABOVE = { out: 11, up: 11.5 }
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
  const from = here.d + 1.2
  const clear = ACTS[off.act]!.from > TAPE.at ? Math.max(from, TAPE.at + TAPE.room) : Math.min(from, TAPE.at - TAPE.room)
  const { out, up } = ACTS[off.act]!.id === 'bounce' ? ABOVE : EYE
  return { at: beside(clear, out, up), aim: [(mid[0] + him[0]) / 2, mid[1] * 0.42 + him[1] * 0.58 + 0.3 - 1.7 * falls, (mid[2] + him[2]) / 2], up: [0, 1, 0], wide: 0.82 }
}

export function way(site: Site): void {
  site.actor(referee)
  site.lens({ id: 'heap.way.eye', at: [0, 30, 0], half: [95, 40, 95], blend: 0.32, eye: (s) => eye(s) })
}
