import { clamp, G, TURN, wrap } from '../../../ride/tuning'
import { edgeOf } from '../../../ride/wheel'
import type { Input, State } from '../../../types'
import { onTrack } from '../ball'
import { beetleOf } from '../beetle'
import { ACTS, actAt, refereeOf } from './acts'
import { BOUNCE, bounceOf, centre, leansTo } from './bounce'
import { cold } from './cloud'
import { gustOf } from './gusts'
import { breezeOf } from './high'
import { type Here, locate, ROUTE, yawOf } from './route'
import { SHOWS } from './spots'
import { leansOn, tyresOf } from './tyres'

// What somebody sees who goes up here, and hands that do what is right: the autopilot has them, and the people of the check see with these eyes.

/** Metres to the right of the middle where he would like to be, and which way something is about to push him (1: to the right). `helps`: he pushes the beetle's ball. */
function wants(s: State, d: number, aside: number, knows: boolean, helps = false): { aside: number; pushed: number } {
  const to = through(s, d, aside, knows)
  const me = beetleOf(s)
  if (helps && me?.does === 'pushes' && me.ball > d + 1) return { ...to, aside: clamp(me.aside, -1.5, 1.5) }
  // Past the beetle on the mountain's side, where he leaves room.
  return me && !me.kick && me.v >= 0 && me.aside > -2 && me.at > d - 2 && me.at < d + 13 ? { ...to, aside: clamp(me.aside - 3.3, -2.6, to.aside) } : to
}
function through(s: State, d: number, aside: number, knows: boolean): { aside: number; pushed: number } {
  const act = ACTS.find((a) => d >= a.from - 6 && d <= a.to)?.id
  if (act === 'gusts') {
    const g = gustOf(s)
    return { aside: 0, pushed: g.blows > 0.2 || (knows && g.t > 0.55 && g.t < 1) ? g.side : 0 }
  }
  if (act !== 'tyres') return { aside: 0, pushed: 0 }
  // The next one: past it on the side on which there is more room, and that is not far.
  const next = tyresOf(s).filter((t) => !t.hit && t.off < 0.5 && t.d > d - 1 && t.d < d + 17).sort((a, b) => a.d - b.d)[0]
  if (!next || Math.abs(aside - next.aside) > 1.9) return { aside: clamp(aside, -1.4, 1.4), pushed: 0 }
  const [left, right] = [next.aside - 1.75, next.aside + 1.75]
  return { aside: Math.abs(aside - left) < Math.abs(aside - right) || right > 2.6 ? Math.max(left, -2.6) : right, pushed: 0 }
}

/** How far he wants to turn, in radians to the right: the road, its middle, and what comes; whoever does not know it yet sees it when it is there. Null: he is not on
 * the way up. `helps`: he stays behind the beetle's ball. */
export function sees(s: State, knows = true, helps = false): number | null {
  const r = s.ride
  const here = r.kind === 'wheel' ? locate(r.at, 8) : null
  if (!here || r.kind !== 'wheel' || here.d < 30 || Math.abs(here.aside) > 6) return null
  const to = wants(s, here.d, here.aside, knows, helps)
  if (to.pushed && here.aside * -to.pushed < 0.8) return -to.pushed * 0.6
  // In the air he looks at where he is coming down.
  const air = bounceOf(s)
  if (air?.flies) {
    const { at } = onTrack(ROUTE, centre(air.i + 1))
    return wrap(r.yaw - Math.atan2(r.at[2] - at[2], at[0] - r.at[0])) - r.lean * 1.2
  }
  const road = yawOf(onTrack(ROUTE, here.d + 1.5 + Math.abs(r.v) * 0.45).go)
  return wrap(r.yaw - road) - Math.atan2(here.aside - to.aside, ACTS[actAt(here.d)]?.id === 'ramp' ? 3.2 : 5.5)
}

/** One act in so many he does not see it coming: the autopilot is not a machine. */
const NAPS = 0.13
/** From here on he does not want onto the ramp: past the bite in the terrace, so far inside, until the terrace is whole again. */
const ROUND = { from: 249, there: 263, to: 285, aside: -7.4 }
function round(s: State, here: Here): Input | null {
  const r = s.ride
  if (here.d > ROUND.to || Math.abs(here.aside) > 12 || Math.abs(r.at[1] - here.at[1]) > 6) return null
  // He stands on the ramp, or before it: back down first.
  if (here.aside > -4.6 && (here.d > ROUND.there || r.v < -0.3)) return { drive: -1 }
  const to = ROUND.aside * clamp((here.d + 4 - ROUND.from) / (ROUND.there - ROUND.from))
  const off = wrap(r.yaw - yawOf(onTrack(ROUTE, here.d + 1.5).go)) - Math.atan2(here.aside - to, 3)
  return { drive: r.v > 4.2 ? 0 : 1, lean: Math.abs(off) > 0.06 ? Math.sign(off) : 0 }
}
/** The autopilot's keys as long as it is on the wide way and wants to go up. */
export function goesUp(s: State): Input | null {
  const { ride: r } = s
  const here = r.kind === 'wheel' && !s.fall && !s.held ? locate(r.at, 8) : null
  if (!here || here.d < 34 || Math.cos(r.yaw - here.yaw) < 0) return null
  if (here.d > ROUND.from) return round(s, here)
  if (Math.abs(here.aside) > 7) return null
  const me = refereeOf(s)
  const x = Math.sin((s.seed * 13 + (me?.since ?? 0)) * 12.9898) * 43758.5453
  return me && me.act === actAt(here.d) && x - Math.floor(x) < NAPS ? { drive: 1 } : { ...climbs(s), ...(here.d > 240 && r.v > 5.5 ? { drive: 0 } : null) }
}
/** The keys of somebody who can do it, or who `helps` the beetle. Null: he is not on the way up. */
export function climbs(s: State, helps = false): Input | null {
  const r = s.ride
  if (r.kind !== 'wheel') return null
  const off = sees(s, true, helps)
  if (off === null) return null
  const here = locate(r.at, 8)!
  if (Math.cos(r.yaw - here.yaw) < 0.2) return { drive: r.v > 3 ? 0 : 1, lean: Math.sign(off) }
  if (bounceOf(s)?.flies) return { drive: 1, lean: Math.abs(off) > 0.05 ? Math.sign(off) : 0 }
  const { pushed } = wants(s, here.d, here.aside, true, helps)
  // As long as he does not run off the other side with it.
  if (pushed && here.aside * -pushed < 0.8) return { drive: 1, lean: -pushed }
  // The lean that turns him so fast, and the key that gets him there.
  const lean = clamp(Math.atan((off * 2.2 * Math.hypot(r.v, TURN.slow)) / (G * TURN.gain)), -0.4, 0.4)
  const more = lean - r.lean - r.leanV * 0.16
  return { drive: 1, lean: Math.abs(more) > 0.05 ? Math.sign(more) : 0 }
}

/** From here on whoever comes up for the first time sees his keys, before anything has pushed him; until he is over the planks. */
const FIRST = { from: 60, to: ACTS[1]!.to + 1 }
/** So far over, as a part of the lean at which he goes over by himself, the key that brings him upright goes before any other. */
const OVER = 0.55
/** To which side what is here will push him in a moment, or is pushing him: 1 to the right, -1 to the left, 0 nothing, or one cannot say. */
function comes(s: State, d: number): number {
  const id = ACTS[actAt(d)]?.id
  if (id === 'tyres') return leansOn(s)
  if (id === 'gusts') return gustOf(s).lean > 0.25 ? gustOf(s).side : 0
  if (id === 'ramp') return breezeOf(s).scraps > 0.3 ? breezeOf(s).side : 0
  if (id === 'cloud') return cold(s).ah > 0.4 || cold(s).since < 0.5 ? 1 : 0
  return id === 'bounce' ? leansTo(s) : 0
}
/** Which key would save him now, -1 A and 1 D, 0 neither; null: he needs none. They are there before the first thing that pushes him ("I UNDERSTAND. Why only now!", a stranger after eight minutes, 2026-12-31),
 * then in each act he has not been through yet, when it is about to push him or he is about to go over; from his third fall at one spot on, for whoever does not steer at all, and while the arrow waits for
 * one of them. */
export function needs(s: State): number | null {
  const me = refereeOf(s), r = s.ride
  if (!me || s.auto || r.kind !== 'wheel') return null
  // It holds him and waits: one, and the other.
  if (holdsHim(s)) return s.tick % 80 < 40 ? -1 : 1
  if (me.off || s.fall || (s.held && s.held !== BOUNCE)) return null
  const here = locate(r.at, 8), d = here?.d ?? 0, k = actAt(d), first = me.knows < 2 && d > FIRST.from && d < FIRST.to
  const push = k >= me.knows ? comes(s, d) : 0
  const now = first || push || (k >= me.knows && k > 0 && r.trouble > 0) || (d > 0 && me.again >= SHOWS) || (me.act >= 0 && me.alone && s.tick - me.steered >= 60 * 60)
  if (!now || !here) return null
  // About to go over there is only one right key, wherever the road goes: he hung far to the left, and A had been lit ("I did what the yellow key told me", a stranger, 2026-12-31).
  if (Math.abs(r.lean) > OVER * edgeOf(s, r)) return -Math.sign(r.lean)
  if (push) return -push * (Math.cos(r.yaw - here.yaw) < 0 ? -1 : 1)
  const off = sees(s)
  return off === null ? null : Math.abs(off) < 0.1 ? 0 : Math.sign(off)
}
/** The arrow has him by the scruff and does not go on until he steers (isle/first/comers/scruff.ts). */
const holdsHim = (s: State): boolean => s.held === 'scruff' && (s.cast.first as { comer?: { does: string } | null } | undefined)?.comer?.does === 'holds'
