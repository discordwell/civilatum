import { step } from '../ride/engine'
import type { Input, State } from '../types'
import { DICE, DRIVE, HANDS, LEAN, X, Y, Z, type Tape } from './memory'

/** Told again from a tick on, one tick at a time. */
export interface Replay {
  s: State
  /** The next tick: false when there is none. */
  next(): boolean
  /** It goes as it went. */
  true: boolean
}

export function replay(tape: Tape, from: number): Replay {
  const { w, game } = tape
  const first = tape.taken.filter((t) => t.tick <= from).at(-1) ?? tape.taken[0]!
  const later = new Map(tape.taken.map((t) => [t.tick, t.s]))
  const me: Replay = {
    s: structuredClone(first.s),
    true: true,
    next() {
      const tick = me.s.tick + 1
      if (tick > tape.to) return false
      // Where it was copied something may have happened that no rule knows of: from there on it is the copy.
      const copy = later.get(tick)
      const { s } = me
      if (copy) {
        // It stays the same object: the eyes and some of the cast know him by it.
        for (const k of Object.keys(s)) if (!(k in copy)) delete (s as unknown as Record<string, unknown>)[k]
        Object.assign(s, structuredClone(copy))
        return (me.true = true)
      }
      const r = tape.at(tick)
      Object.assign(s, structuredClone(tape.outside.get(tick)))
      const keys: Input = { drive: r[DRIVE], lean: r[LEAN], jump: (r[HANDS]! & 1) > 0, squeak: (r[HANDS]! & 2) > 0 }
      const input = game?.input?.(s.game, s, w, keys) ?? keys
      if (!game?.holds?.(s.game, s)) step(w, s, input)
      else s.tick = tick
      game?.step(s.game, s, w, input)
      me.true &&= s.ride.at[0] === r[X] && s.ride.at[1] === r[Y] && s.ride.at[2] === r[Z] && s.dice === r[DICE]
      return true
    },
  }
  while (me.s.tick < from && me.next());
  return me
}
