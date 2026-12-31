import { clamp } from '../../land/noise'
import { say } from '../../ride/moments'
import type { State } from '../../types'
import { FINISH, LINE } from './gate'
import { LAP, trackAt } from './line'
import { ZEBRA } from './marks'
import type { Racer, Racers } from './racers'

// Whoever rolls up to the line the right way round is in the race: the ducks come up from behind, the one on the beam pushes its three cones off, he goes through under it, and it is one lap.
// Nobody has to stop, stand anywhere or know of it (a stranger had gone round twice, 2026-12-31: "a race track without a race. No opponent, no start, no clock").

export interface Race {
  is: 'none' | 'count' | 'on' | 'after'
  since: number
  /** Metres he has come from the line, below 0 before it, and where he was a tick ago; and the tick at which he was on the road last. */
  gone: number
  was: number
  seen: number
  lost: number
  won: boolean
  /** Which duck was the first, -1 for none. */
  first: number
  /** Which place he is in, 1 the first. */
  place: number
  /** How far each duck had come when it was on the line, so that all are measured from there. */
  from: number[]
  /** In which order they went over the line. */
  row?: number[]
  /** Who is home, one after the other: the ducks by their number, and he is -1. And the tick at which he was. */
  home?: number[]
  came?: number
}
export const noRace = (): Race => ({ is: 'none', since: 0, gone: 0, was: 0, seen: 0, lost: 0, won: false, first: -1, place: 0, from: [] })

/** From behind the zebra to so many metres before the line whoever comes along starts it. */
const STARTS = [ZEBRA + 2.5, LINE - 5] as const
/** Ticks of the count at which the duck on the beam pushes each cone, and at which it hits the road. */
export const PUSHED = [18, 78, 138] as const
export const FALLS = 54
/** A lap of the fastest duck, in seconds; more each time he has lost. */
const FIRST = 84, EASIER = 4, SLOWEST = 112

/** A duck further off than this is set down so far behind him, and each other one so much further: nobody looks there, and it comes past him with a roar. */
const FAR = 60, BEHIND = 20, APART = 8
/** On either side of the road, or they would queue up behind him: nobody drives through him, and in the middle of it all five had come too late to be seen at the start. */
const LANES = [4.6, -4.6] as const
/** Whoever is late tears along behind the others until he has caught up, from so far. */
const TEARS = 34, LATE = 40
/** Metres before him, or behind him, at which they like to drive, the foremost first: so he always has somebody to catch and one beside him, and
 * the others stay behind whoever looks after him (ride/eye.ts) and not in between. */
const LIKES = [10.5, 7, 4.2, -15.5, -19] as const
/** And every so many ticks each takes the next place: the one just before him falls back, so that he overtakes it, and the last one comes past with a roar. They had kept their distances all the way round
 * (a stranger, 2026-12-31: "we are a train, not a race"). */
const SWAPS = 540
/** But nobody stays there: each drifts so far to and fro, at his own time, and now and then one passes another. */
const DRIFTS = 2.4
/** Ticks for which they cannot believe it. */
const STUNNED = 170
/** Metres before the line from which on each only drives as fast as it can. */
const SPRINT = 100
/** So long he may be off the road before they give him up. */
const GIVEN_UP = 60 * 12
/** Ticks for which it is over; and for which one waits for him where a duck has won. Until 2026-12-31 the cones for the next race fell before whoever was seven seconds late, and nobody told him what he had come in as. */
const OVER = 420, WAITED = 60 * 45
export const HE = -1

/** The short way round from one place on the track to another, back or forth. */
const near = (from: number, to: number): number => ((((to - from) % LAP) + LAP * 1.5) % LAP) - LAP / 2
/** How far before him a duck is; behind him, below 0. */
const offOf = (me: Racers, i: number): number => me.all[i]!.gone - me.race.from[i]! - me.race.gone

/** For each of them how many are before it. */
const rowOf = (me: Racers): number[] => { const offs = me.all.map((_, i) => offOf(me, i)); return offs.map((off, i) => offs.filter((o, k) => o > off || (o === off && k < i)).length) }

function begins(me: Racers, s: State, him: { s: number; side: number }): void {
  const r = me.race, off = near(LINE, him.s)
  Object.assign(r, { is: 'count', since: s.tick, gone: off, was: him.s, seen: s.tick, won: false, first: -1, home: [], came: 0 })
  const late = me.all.filter((d) => Math.abs(near(him.s, d.gone)) > FAR).sort((a, b) => near(him.s, b.gone) - near(him.s, a.gone))
  for (const [k, d] of late.entries()) Object.assign(d, { gone: d.gone + near(d.gone, him.s - BEHIND - APART * k), side: LANES[k % 2], v: 24, fly: null, y: 0, vy: 0, hit: 0, waits: 0 })
  for (const d of me.all) d.stops = ''
  r.from = me.all.map((d) => d.gone - off - near(him.s, d.gone))
  say(s, 'quack', 2, FINISH.o, 1)
}

export function stepRace(me: Racers, s: State, him: { s: number; side: number } | null): void {
  const r = me.race, t = s.tick - r.since
  const go = (is: Race['is']) => Object.assign(r, { is, since: s.tick })
  const late = r.is === 'after' && !r.came
  if (r.is === 'count' || r.is === 'on' || late) {
    if (him) {
      // Over the jetty it is shorter, and through the gap onto the road below too: it counts, and they hurry after him.
      r.gone += near(r.was, him.s)
      r.was = him.s
      r.seen = s.tick
    } else if (s.tick - r.seen > GIVEN_UP) return void go('none')
    r.place = 1 + me.all.filter((_, i) => offOf(me, i) > 0).length
    if (r.is !== 'count') arrive(me, s)
  }
  if (r.is === 'none') {
    if (!him || s.fall || s.ride.v < 2 || him.s < STARTS[0] || him.s > STARTS[1] || Math.abs(him.side) > 6.6 || Math.cos(s.ride.yaw - trackAt(him.s).yaw) < 0.6) return
    begins(me, s, him)
  } else if (r.is === 'count') {
    for (const p of PUSHED) if (t === p + FALLS) say(s, 'tonk', 2, FINISH.o, 1)
    if (r.gone < -LINE || t > 60 * 20) return void go('none')
    if (r.gone < 0) return
    r.row = rowOf(me)
    go('on')
    say(s, 'race-go', 3, FINISH.o, 1)
  } else if (r.is === 'on') {
    // Once round, over the line on which it began.
    const his = r.gone >= LAP, duck = me.all.findIndex((d, i) => d.gone - r.from[i]! >= LAP)
    if (!his && duck < 0 && t < 60 * 200) return
    Object.assign(r, { won: his, first: his ? -1 : duck })
    if (!his) r.lost++
    go('after')
    say(s, his ? 'race-won' : 'race-lost', his ? 5 : 3, s.ride.at, clamp(t / 6000))
  } else if (r.is !== 'after' || (r.came ? Math.min(t, s.tick - r.came) > OVER : t > WAITED)) go('none')
}
/** Whoever is over the line has his place, whatever he does after it. */
function arrive(me: Racers, s: State): void {
  const r = me.race, home = (r.home ??= [])
  if (!r.came && r.gone >= LAP) {
    home.push(HE)
    r.came = s.tick
    if (r.is === 'after') say(s, 'race-in', 3, s.ride.at, clamp(1 - home.length / 6))
  }
  me.all.forEach((d, i) => { if (!home.includes(i) && d.gone - r.from[i]! >= LAP) home.push(i) })
  if (r.came) r.place = home.indexOf(HE) + 1
}

/** What the race wants of a duck: how fast it may be. Null when it is on its own round. */
export function orders(me: Racers, i: number, _r: Racer, s: State): { want: number } | null {
  const { race } = me
  // Over the line they take their feet off it: the picture is his, or the winner's. Whoever is behind him brakes there and then, and whoever is before him rolls on: slowing down beside him each had gone through the lens, and filled it.
  if (race.is === 'after' && s.tick - race.since < STUNNED) return { want: offOf(me, i) > 1 ? 9.5 : 3 }
  if (race.is !== 'on' && race.is !== 'count') return null
  const off = offOf(me, i), rank = rowOf(me)[i]!
  const T = Math.min(SLOWEST, FIRST + EASIER * race.lost)
  // The cone and the jump are quicker than that, so that the rest is a little slower.
  const mean = (LAP / T) * 0.93, v = Math.abs(s.ride.v)
  if (off < -LATE) return { want: TEARS }
  if (LAP - race.gone < SPRINT) return { want: mean * (off > 8 ? 0.72 : 0.925 - 0.01 * rank) }
  const place = race.is === 'on' && race.row ? (race.row[i]! + Math.floor((s.tick - race.since) / SWAPS)) % LIKES.length : rank
  const like = LIKES[place]! + DRIFTS * Math.sin(s.tick / 160 + i * 1.9)
  if (race.is === 'count') return { want: clamp(v + (like - off) * 0.9, 3, 24) }
  // Whoever is far ahead looks round for him, and waits: he has fallen.
  return { want: clamp(v + (like - off) * 0.5, off > like + 10 ? 2.6 : mean * 0.55, Math.max(mean * 1.6, v + 6)) }
}
