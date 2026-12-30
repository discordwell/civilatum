import type { Actor, State, V3, World } from '../../types'
import { arrow, DOWN } from './arrow'
import { ants, drawRim } from './rim'

export const CURSOR = 'cursor'
export interface Cursor { at: V3; over: number; press: number }

/** Whoever draws is not told in which world: whoever stepped was. */
const worlds = new WeakMap<State, World>()

export const cursor: Actor<Cursor> = {
  id: CURSOR, at: [0, 0, 0], wakes: 1e5, seen: 1e5,
  begin: () => ({ at: [0, -99, 0], over: DOWN, press: 0 }),
  step(_me, s, w) { worlds.set(s, w) },
  draw(me, sink, s, shot) {
    const w = worlds.get(s)
    if (!w) return
    for (const c of s.cuts ?? []) {
      if (c.gone) drawRim(sink, w, c, false)
      if (c.moved) drawRim(sink, w, c, true)
      if (c.blue > 0) ants(sink, w, c, s.tick / 60)
    }
    arrow(sink, me.at, shot, me)
  },
}
