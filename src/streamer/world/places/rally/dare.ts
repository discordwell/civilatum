import type { GiftKind, State } from '../../types'
import { shove } from '../../isle/pocket/rules'
import { say } from '../../ride/moments'
import { frameOf, type Racer, type Racers } from './racers'

// A duck in a racing car overtakes him, and he wants to race it (a stranger, 2026-12-31). So it lets him: it looks round, keeps just before him and is a little slower than he is. Whoever has caught it up gets
// what it had on board, right into the gap of his cheese; and it is off.

export interface Dare { i: number; since: number; /** The tick from which on each may be raced again. */ rests: number[] }
/** Ticks for which it plays along, and for which it has had enough after that; metres before him at which it waits for him, and at which he has it; how fast it is for each m/s of his; and ticks for which it first gets away. */
const LONG = 60 * 15, RESTS = 60 * 30, WAITS = 8, HAS = 2.4, SLOWER = 0.84, PULLS = 130
/** What each has on board. */
const CARGO: Readonly<Record<Racer['who'], GiftKind>> = { one: 'firework', tub: 'duck', shoe: 'spring', trolley: 'balloon', cabinet: 'pen' }

/** It has just gone past him. */
export function dares(me: Racers, i: number, s: State): void {
  const d = (me.dare ??= { i: -1, since: 0, rests: [] })
  if (d.i >= 0 || me.race.is !== 'none' || s.tick < (d.rests[i] ?? 0) || s.ride.v < 4 || me.all[i]!.v < s.ride.v) return
  Object.assign(d, { i, since: s.tick })
  say(s, 'quack', 2, frameOf(me.all[i]!).o, 1, me.all[i]!.who)
}
/** How fast it goes while it does; null when it does not. `ahead`: how far before him it is, `aside`: how far beside him. */
export function dared(me: Racers, i: number, s: State, ahead: number, aside: number, long: number): number | null {
  const d = me.dare, r = me.all[i]!
  if (!d || d.i !== i) return null
  const over = (): null => { d.rests[i] = s.tick + RESTS; d.i = -1; return null }
  if (me.race.is !== 'none' || s.tick - d.since > LONG || ahead < -12 || ahead > 45) return over()
  if (s.tick - d.since > PULLS && ahead - long < HAS && Math.abs(aside) < 4.6 && !s.fall && !s.held) {
    const { o, x } = frameOf(r)
    shove(s, { kind: CARGO[r.who], home: `rally.${r.who}`, n: 0, tick: s.tick }, [o[0] - x[0] * long, o[1] + 0.8, o[2] - x[2] * long])
    say(s, 'dropped', 3, o, 1, r.who)
    r.v = Math.max(r.v, 15)
    return over()
  }
  // First it gets past him, for all to see.
  if (s.tick - d.since < PULLS && ahead < WAITS - 2 + long) return Math.max(12, s.ride.v + 4.5)
  return ahead > WAITS + long ? 5 : Math.max(4.5, Math.min(9.6, s.ride.v * SLOWER))
}
