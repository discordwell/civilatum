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
  /** Metres he has come since the start, and where he was a tick ago. */
  gone: number
  was: number
  lost: number
  won: boolean
  /** Which place on the grid each duck drives to, and how far it had come at the start. */
  slots: number[]
  from: number[]
}
export const noRace = (): Race => ({ is: 'none', since: 0, stands: 0, gone: 0, was: 0, lost: 0, won: false, slots: [], from: [] })

/** His own square, and those the ducks take, the first one first. */
export const HIS = 4
const THEIRS = [0, 1, 2, 3, 5]
/** Ticks of the count at which the duck on the beam pushes each cone, and at which it hits the road. The third one is the start. */
export const PUSHED = [26, 86, 146] as const
export const FALLS = 54
/** A lap of the fastest duck, in seconds; more each time he has lost. */
const FIRST = 84, EASIER = 4, SLOWEST = 112

const ahead = (from: number, to: number): number => (((to - from) % LAP) + LAP) % LAP

export function stepRace(me: Racers, s: State, him: { s: number; side: number } | null): void {
  const r = me.race, t = s.tick - r.since
  const go = (is: Race['is']) => Object.assign(r, { is, since: s.tick })
  const [at, side] = GRID[HIS]
  const on = !!him && !s.fall && Math.abs(him.s - (LAP + at)) < 2.3 && Math.abs(him.side - side) < 2
  r.stands = on && Math.abs(s.ride.v) < 1.6 ? r.stands + 1 : 0
  if (r.is === 'none') {
    if (r.stands < 40) return
    // Whoever is nearest to the grid takes the first place, so nobody has to overtake there.
    const near = me.all.map((d, i) => ({ i, far: ahead(d.gone, LAP + GRID[0][0]) + (d.fly === null ? 0 : 5) })).sort((a, b) => a.far - b.far)
    r.slots = me.all.map((_, i) => THEIRS[near.findIndex((n) => n.i === i)])
    go('gather')
    say(s, 'quack', 2, GATE.o, 1)
  } else if (r.is === 'gather') {
    if (!on && t > 90 && (!him || Math.abs(him.s - (LAP + at)) > 9 || Math.abs(him.side) > 9)) return void go('none')
    if (me.all.every((d) => d.stops === 'grid' && d.v < 0.1) && on) go('count')
  } else if (r.is === 'count') {
    for (const p of PUSHED) if (t === p + FALLS) say(s, 'tonk', 2, GATE.o, 1)
    if (t < PUSHED[2] + FALLS) return
    Object.assign(r, { gone: 0, was: him?.s ?? s.ride.at[0], from: me.all.map((d) => d.gone) })
    for (const d of me.all) d.stops = ''
    go('on')
    say(s, 'race-go', 3, GATE.o, 1)
  } else if (r.is === 'on') {
    if (him) {
      const by = ahead(r.was - LAP / 2, him.s) - LAP / 2
      if (Math.abs(by) < 8) r.gone += by
      r.was = him.s
    }
    // Once over the line at the start, and once more.
    const his = r.gone >= LAP - at
    const duck = me.all.findIndex((d, i) => d.gone - r.from[i] >= LAP - GRID[r.slots[i]][0])
    if (!his && duck < 0 && t < 60 * 200) return
    r.won = his
    if (!his) r.lost++
    go('after')
    say(s, his ? 'race-won' : 'race-lost', his ? 5 : 3, s.ride.at, clamp(t / 6000))
  } else if (t > 420) go('none')
}

/** What the race wants of a duck: how fast it may be, and where it has to stand. Null when it is on its own round. */
export function orders(me: Racers, i: number, r: Racer, far: number): { want: number; stop: number | null } | null {
  const { race } = me
  if (race.is === 'gather' || race.is === 'count') return { want: far > 120 ? 62 : 21, stop: LAP + GRID[race.slots[i]][0] }
  if (race.is !== 'on') return null
  const T = Math.min(SLOWEST, FIRST + EASIER * race.lost)
  // The cone and the jump are quicker than that, so that the rest is a little slower. Each is a little slower than the one before.
  const mean = (LAP / T) * 0.93 * (1 - 0.012 * i)
  const off = r.gone - race.from[i] - race.gone - (GRID[HIS][0] - GRID[race.slots[i]][0])
  const left = LAP - race.gone
  const wait = left < 110 ? 1 : 1 - clamp((Math.abs(off) - 7) / 16) * 0.13 * Math.sign(off)
  return { want: mean * wait, stop: null }
}
