import type { Actor, Site, State, Wheel, World } from '../../../types'
import { say } from '../../../ride'
import { holdsOn } from '../../../ride/hang'
import { wrap } from '../../../ride/tuning'
import { edgeOf } from '../../../ride/wheel'
import { ACTS, actAt, goesDown, halfAt, JOY, type Referee, refereeOf, rights, steersNot, STORM, straightens, lively, WAY_ID } from './acts'
import { type Catcher, catchersOf, gives } from './catchers'
import { looksFrom, watched } from './eye'
import { type Here, locate, ROUTE, yawOf } from './route'
import { beforeAct, behindAct, goesOn, near, offIt, type Seat, spills } from './spots'
import { begin, onward, step, type Off } from './thrown'
import { onTrack } from '../ball'

// He who sees that somebody has gone over the edge, has him thrown back, and counts.

/** `fell`: he lies there. `keys`: for how many ticks he has held D, or A (less than 0); `faces`: and faced the valley. */
type Me = Referee & { off: Off | null; fell: boolean; keys: number; faces: number }
/** So far past the edge of the road he is over it: at once if he is falling that way, and else where the ground drops away. Whoever has caught himself out there rolls back on. */
const OVER = { tipping: 0.9, upright: 2.3, tips: 0.35 }
/** Who was not on it within so many ticks has not come from there; and past the last act nobody is over any edge, in metres. */
const ON = 200, LAST = ACTS.at(-1)!.to + 4
/** Whoever has faced down the road for so many ticks wants to go down, and may leave it where he likes; before that he has only spun round, or is at least set down again as he faced (acts.ts, `goesDown`). */
const DOWN = 240
/** Whoever points so far out over its edge, in radians, has held the key there for so many ticks, and does not let go of it while he falls, wants off: what has caught him throws him on down, and there
 * he rides on. "No way out but forward" (a stranger, 2026-12-31). A key held too long is no wish: whoever has only steered too far lets go of it as he falls. And so does whoever has turned to the valley, upright,
 * for so many ticks (`FACES`), and goes over with W and nothing else. But not off the last two acts: too much would be lost. */
const OUT = 0.4, HOLDS = 12, FACES = { out: 0.95, ticks: 22, lean: 0.35 }
/** On the first slope he leans to the brink and no farther, as a part of the lean at which it would go over. */
const LEANS = 0.86
/** The bite in the terrace under the ramp: whoever rolls past its foot is down in there, between steep walls. By metres along and aside, and so deep. */
const BITE = { from: 268.5, to: 281, inner: -4.6, outer: 4, deep: 2 }
/** From the end of the last act to a little behind the ring the ramp still has no edge: whoever comes off it there was left on the terrace under it, and rolled round the mountain again. */
const RING = { from: ACTS.at(-1)!.to, to: 298 }
/** So far under the road he is down in a hole, and so far to either side of it that goes. */
const DEEP = 1.1, WIDE = 6.5
/** Whoever does not steer at all is thrown over all that is left of an act when it has him for the third time, and sees what comes next. The storm and the ramp let nobody through with W alone:
 * there the arrow has him, and waits until he steers (spots.ts). */
const LETS = 3

const referee: Actor<Me> = {
  id: WAY_ID, at: [0, 25, 0], wakes: 135, seen: 160,
  begin: () => ({ act: -1, since: 0, falls: ACTS.map(() => 0), alone: 0, on: -1e4, off: null, steered: -1e4, up: -1e4, spills: [], again: 0, rose: -1e4, best: 0, knows: 0, fell: false, keys: 0, faces: 0 }),
  step(me, s, w) {
    if (s.ride.kind !== 'wheel') return
    counts(me, s)
    // Somebody dropped him out of the sky meanwhile: he is not ours any more.
    if (me.off && s.held !== WAY_ID) me.off = null
    if (me.off) {
      wantsOff(me, me.off, s, w)
      if (!s.fall || !step(me.off, s)) return
      me.off = null
      s.held = null
      me.since = me.rose = s.tick
      me.fell = false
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
    const off = wrap(here.yaw - s.ride.yaw) * (Math.sign(here.aside) || 1)
    me.faces = !s.fall && !s.ride.air && off > FACES.out && off < Math.PI - 0.6 && Math.abs(s.ride.lean) < FACES.lean && s.input.drive > 0 ? me.faces + 1 : 0
    // He who rolls down the mountain may leave where he likes.
    const down = !s.fall && !faces && s.tick - me.up > DOWN
    const tips = s.fall || s.ride.lean * Math.sign(here.aside * Math.cos(s.ride.yaw - here.yaw) || 1) > OVER.tips
    const edge = half + (tips ? OVER.tipping : OVER.upright)
    const lost = me.lost ?? 0
    me.lost = 0
    if (!lost && here.aside > -half && here.aside < (ACTS[k]?.both ? half : edge) && Math.abs(high) < 2.5 && (high > -1 || !ACTS[k]?.both)) {
      me.on = s.tick
      if (faces) me.up = s.tick
      if (!s.fall) {
        me.best = ACTS.reduce((at, { from }) => (here.d >= from - 2.4 ? Math.max(at, from - 2.4) : at), me.best)
        me.knows = Math.max(me.knows, ACTS.filter(({ to }) => here.d > to).length)
        if (here.d > JOY.from && here.d < JOY.to) joys(s, s.ride, here)
        if (here.d > ONTO.from && here.d < ONTO.to && !s.input.lean && steersNot(s, me)) ontoIt(s.ride, here)
        if (!steersNot(s, me)) rights(s.ride, me.again)
      }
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
    if (inBite && !s.fall && !s.ride.air) return over(me, s, w, ACTS.length - 1, here)
    if (here.d > RING.from && here.d < RING.to && high < -DEEP && me.act === ACTS.length - 1 && s.tick - me.on < ON && !down) {
      me.falls[me.act]++
      return over(me, s, w, me.act, here)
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
    if (k < 0 && here.d > ACTS[me.act]!.to) return over(me, s, w, me.act, here, behindAct(me.act))
    // Off a plank and off the ramp there is an edge: sometimes he holds on by his paws.
    if (both && !lost && holdsOn(w, s)) return
    me.falls[me.act]++
    me.alone = (me.alone ?? 0) + 1
    if (me.act >= STORM && steersNot(s, me)) return over(me, s, w, me.act, here, beforeAct(me.act), lost)
    if (!steersNot(s, me) || me.falls[me.act]! < LETS) return over(me, s, w, me.act, here, undefined, lost)
    me.falls[me.act] = 0
    over(me, s, w, me.act, here, behindAct(me.act))
  },
  draw() {},
}

/** How often he falls, and where; since when he is up again; and which key he holds. */
function counts(me: Me, s: State): void {
  const lean = Math.sign(Math.round(s.input.lean * 2))
  me.keys = lean ? (lean * me.keys > 0 ? me.keys + lean : lean) : 0
  if (s.fall || s.held) me.up++
  // By his paws he comes up again the way the road goes up: the other way he had been over the edge once more, and that time was taken for somebody who wants down (one climb in eighty).
  if (s.hang && s.hang.tick === s.hang.since && s.hang.phase === 'over' && !goesDown(s)) {
    const here = locate(s.hang.edge, 8)
    if (here && Math.cos(s.hang.yaw - here.yaw) < 0) s.hang.yaw = wrap(s.hang.yaw + Math.PI)
  }
  // Rolled flat by a ball he lies there as well.
  const lies = !!s.fall || s.act?.kind === 'sticker'
  const d = lies && me.fell ? null : locate(s.ride.at, 9)?.d ?? null
  if (lies && !me.fell && d !== null) {
    spills(me, s, d)
    // He gets up with his face up the road, however the cheese spun as it went over: he had got up facing down, and W had taken him down through two acts.
    if (s.fall && !goesDown(s)) s.fall.from = { ...s.fall.from, yaw: yawOf(onTrack(ROUTE, d + 2).go) }
  }
  if (!lies && me.fell) me.rose = s.tick
  me.fell = lies
  if (!lies) me.again = d === null || !me.spills.length ? 0 : near(s, me, d).length
}
/** On the first slope nothing throws him: he learns what a lean is, and leans no farther than he can. */
function joys(s: State, r: Wheel, here: Here): void {
  // And not so fast at the boxes on the mountain's side that he would fly off them.
  if (here.aside < -2.6) r.v = Math.min(r.v, 6.8)
  const most = edgeOf(s, r) * LEANS
  if (Math.abs(r.lean) > most) Object.assign(r, { lean: Math.sign(r.lean) * most, leanV: Math.sign(r.lean) * Math.min(0, r.leanV * Math.sign(r.lean)) })
}

/** Whoever holds only W comes off the kerb at the edge of the road, and would go past the first plank without having been on it: he is brought onto it where the duck was
 * (shows.ts), and there it tips under him as well. In its very middle it would lie still. */
const ONTO = { from: 58, to: 73, ahead: 5, aside: 0.8 }
function ontoIt(r: Wheel, here: Here): void {
  const to = yawOf(onTrack(ROUTE, here.d + 2.5).go) + Math.atan2(here.aside - ONTO.aside, ONTO.ahead)
  r.yaw += Math.max(-1.1, Math.min(1.1, wrap(to - r.yaw) * 3)) / 60
}

/** He holds the key that led him over the edge until what has caught him lets go of him: then it goes on down with him. */
function wantsOff(me: Me, off: Off, s: State, w: World): void {
  if (s.ride.kind !== 'wheel') return
  if (off.holds && off.holds * me.keys <= 0) off.holds = 0
  if (off.goes && (off.goes * me.keys < 0 || s.input.drive <= 0)) off.goes = 0
  if ((!off.holds && !off.goes) || s.tick - off.tick < off.leaves * 60 - 1) return
  off.holds = off.goes = 0
  const here = locate(s.fall?.from.at ?? s.ride.at, 12)
  if (!here) return
  const { at, yaw } = offIt(w, here)
  onward(off, at, yaw, s.ride.radius)
  off.from = looksFrom(w, off)
  me.up = -1e4
}

/** Something of act `k` has him, on the side on which he is or to which he was thrown, and throws him back a little way, or `to` somewhere else. */
function over(me: Me, s: State, w: World, k: number, here: Here, to: Seat = goesOn(s, k, here.d), lost = 0): void {
  if (s.ride.kind !== 'wheel') return
  const inward = (lost || here.aside) < 0
  me.on = -1e4
  const all = catchersOf(k)
  const ahead = here.d + (s.fall ? 0 : s.ride.v * 0.5)
  const far = (c: Catcher): number => Math.abs(c.d - ahead) + (c.inner === inward ? 0 : 100)
  const i = all.reduce((best, c, j) => (far(c) < far(all[best]!) ? j : best), 0)
  const side = inward ? -1 : 1, points = side * wrap(here.yaw - s.ride.yaw) > OUT && side * me.keys > HOLDS && k < STORM
  // Whoever had turned round goes on down, from the lower end of what has thrown him.
  if (goesDown(s) && Math.cos(s.ride.yaw - here.yaw) < -0.3) to = { ...(ACTS[k]!.hole ? beforeAct(k) : to), yaw: wrap(to.yaw + Math.PI) }
  me.off = begin(s, k, i, all[i]!.top, gives(all[i]!), to.at, to.yaw, inward ? [here.go[2], 0, -here.go[0]] : [-here.go[2], 0, here.go[0]])
  me.off.holds = points ? side : 0
  me.off.goes = me.faces > FACES.ticks && k < STORM ? side : 0
  me.faces = 0
  me.off.from = looksFrom(w, me.off)
  s.held = WAY_ID
}

export function way(site: Site): void {
  site.actor(referee)
  watched(site)
}
