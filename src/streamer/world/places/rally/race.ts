import { clamp } from '../../land/noise'
import { say } from '../../ride/moments'
import type { State } from '../../types'
import { GATE } from './gate'
import { LAP } from './line'
import { GRID } from './marks'
import type { Racer, Racers } from './racers'

// His old place on the grid is still free, with a 2 painted in it. Whoever stands on it has started something: the ducks come
// round, line up and look ahead, three cones fall off the beam, and it is one lap.

export interface Race {
  is: 'none' | 'gather' | 'count' | 'on' | 'after'
  since: number
  /** How long he has stood on the 2, in ticks. */
  stands: number
  /** Metres he has come from his square, and where he was a tick ago. */
  gone: number
  was: number
  lost: number
  won: boolean
  /** Which duck was the first, -1 for none. */
  first: number
  /** Which place on the grid each duck drives to, and how far it had come at the start. */
  slots: number[]
  from: number[]
}
export const noRace = (): Race => ({ is: 'none', since: 0, stands: 0, gone: 0, was: 0, lost: 0, won: false, first: -1, slots: [], from: [] })

/** His own square, and those the ducks take, the first one first. */
export const HIS = 4
const THEIRS = [0, 1, 2, 3, 5]
/** Ticks of the count at which the duck on the beam pushes each cone, and at which it hits the road. The third one is the start. */
export const PUSHED = [26, 86, 146] as const
export const FALLS = 54
/** A lap of the fastest duck, in seconds; more each time he has lost. */
const FIRST = 84, EASIER = 4, SLOWEST = 112

/** The first one is in its place after so many seconds, and then one after the other; but none faster than this, in m/s. */
const COMES = 2, NEXT = 1.7, TEARS = 70
/** With so many in their places it begins. Whoever is late by then tears along behind the others until he has caught up, from so far. */
const ENOUGH = 3, LATE = 40
/** Metres before him, or behind him, at which they like to drive, the foremost first: so he always has somebody to catch and one beside him, and
 * the others stay behind whoever looks after him (ride/eye.ts) and not in between. */
const LIKES = [10.5, 7, 4.2, -15.5, -19] as const
/** But nobody stays there: each drifts so far to and fro, at his own time, and now and then one passes another. */
const DRIFTS = 2.4
/** Ticks for which they cannot believe it. */
const STUNNED = 170
/** Metres before the line from which on each only drives as fast as it can. */
const SPRINT = 100

const ahead = (from: number, to: number): number => (((to - from) % LAP) + LAP) % LAP
/** The short way round, back or forth. */
const near = (from: number, to: number): number => ahead(from - LAP / 2, to) - LAP / 2

const stands = (d: Racer): boolean => d.stops === 'grid' && d.v < 0.1

export function stepRace(me: Racers, s: State, him: { s: number; side: number } | null): void {
  const r = me.race, t = s.tick - r.since
  const go = (is: Race['is']) => Object.assign(r, { is, since: s.tick })
  const [at, side] = GRID[HIS]
  const on = !!him && !s.fall && Math.abs(him.s - (LAP + at)) < 2.3 && Math.abs(him.side - side) < 2
  r.stands = on && Math.abs(s.ride.v) < 1.6 ? r.stands + 1 : 0
  if (r.is === 'none') {
    if (r.stands < 40) return
    // Whoever is nearest to the grid takes the first place, so nobody has to overtake there.
    const row = me.all.map((d, i) => ({ i, far: ahead(d.gone, LAP + GRID[0][0]) + (d.fly === null ? 0 : 5) })).sort((a, b) => a.far - b.far)
    r.slots = me.all.map((_, i) => THEIRS[row.findIndex((n) => n.i === i)])
    go('gather')
    say(s, 'quack', 2, GATE.o, 1)
  } else if (r.is === 'gather') {
    if (!on && t > 90 && (!him || Math.abs(him.s - (LAP + at)) > 9 || Math.abs(him.side) > 9)) return void go('none')
    if (on && me.all.filter(stands).length >= ENOUGH) go('count')
  } else if (r.is === 'count') {
    for (const p of PUSHED) if (t === p + FALLS) say(s, 'tonk', 2, GATE.o, 1)
    if (t < PUSHED[2] + FALLS) return
    // Everybody is measured from his own square, so that it is over where the line is.
    const off = him ? near(LAP + at, him.s) : Infinity
    if (Math.abs(off) > 40) return void go('none')
    Object.assign(r, { gone: off, was: him!.s, from: me.all.map((d, i) => d.gone - near(LAP + GRID[r.slots[i]][0], d.gone)) })
    for (const d of me.all) d.stops = ''
    go('on')
    say(s, 'race-go', 3, GATE.o, 1)
  } else if (r.is === 'on') {
    if (him) {
      // Over the jetty it is shorter, and through the gap onto the road below too: it counts, and they hurry after him.
      r.gone += near(r.was, him.s)
      r.was = him.s
    }
    // Once over the line at the start, and once more.
    const his = r.gone >= LAP - at
    const duck = me.all.findIndex((d, i) => d.gone - r.from[i] >= LAP - GRID[r.slots[i]][0])
    if (!his && duck < 0 && t < 60 * 200) return
    Object.assign(r, { won: his, first: his ? -1 : duck })
    if (!his) r.lost++
    go('after')
    say(s, his ? 'race-won' : 'race-lost', his ? 5 : 3, s.ride.at, clamp(t / 6000))
  } else if (t > 420) go('none')
}

/** What the race wants of a duck: how fast it may be, and where it has to stand. Null when it is on its own round. */
export function orders(me: Racers, i: number, r: Racer, s: State): { want: number; stop: number | null } | null {
  const { race } = me
  const slot = race.slots[i], place = THEIRS.indexOf(slot)
  if (race.is === 'gather' || race.is === 'count') {
    const left = race.is === 'gather' ? COMES + NEXT * place - (s.tick - race.since) / 60 : 0
    return { want: clamp(ahead(r.gone, LAP + GRID[slot][0]) / Math.max(0.1, left), 14, TEARS), stop: LAP + GRID[slot][0] }
  }
  // Over the line they take their feet off it: the picture is his, or the winner's.
  if (race.is === 'after' && s.tick - race.since < STUNNED) return { want: 4.5, stop: null }
  if (race.is !== 'on') return null
  const offs = me.all.map((d, k) => d.gone - race.from[k] + GRID[race.slots[k]][0] - race.gone - GRID[HIS][0])
  const off = offs[i], rank = offs.filter((o, k) => o > off || (o === off && k < i)).length
  const T = Math.min(SLOWEST, FIRST + EASIER * race.lost)
  // The cone and the jump are quicker than that, so that the rest is a little slower.
  const mean = (LAP / T) * 0.93
  if (off < -LATE) return { want: TEARS / 2, stop: null }
  if (LAP - race.gone < SPRINT) return { want: mean * (0.925 - 0.01 * rank), stop: null }
  const like = LIKES[rank] + DRIFTS * Math.sin(s.tick / 160 + i * 1.9)
  return { want: clamp(Math.abs(s.ride.v) + (like - off) * 0.5, mean * 0.62, mean * 1.6), stop: null }
}
