import type { Actor, Shot, Sink, State, World } from '../../types'
import { stepBoxes } from './boxes'
import { drawCursor } from './draw'
import { stepHand } from './hand'
import { stepPlay } from './plays'
import { stepRings } from './rings'
import { begins, CURSOR, type Cursor } from './state'
import { stepThings, thingBody } from './things'

// A white arrow as big as a house tidies up on this island, and he is what is left lying about.
//
//   state.ts    what it remembers                    rings.ts   a click, and the wave it sends through the ground
//   hand.ts     how it moves                         boxes.ts   what is marked, cut out, carried and put back; and whoever falls through
//   plays.ts    what it does, by the clock           things.ts  what it takes and lets fall
//   arrow.ts rim.ts draw.ts                          how all of that looks; the boxes themselves are the painter's (draw/cuts.ts)

export { cursorEye } from './eye'
export { CURSOR, cursorOf, type Cursor } from './state'

/** Whoever draws is not told in which world: whoever stepped was. */
const worlds = new WeakMap<object, World>()

export const cursor: Actor<Cursor> = {
  id: CURSOR, at: [0, 0, 0], wakes: 1e5, seen: 1e5,
  begin: begins,
  step(me, s, w) {
    if (!me.on) return
    worlds.set(me, w)
    stepHand(me, s)
    stepPlay(me, s, w)
    stepRings(me, s, w)
    stepThings(me, s, w)
    stepBoxes(me, s, w)
  },
  draw(me, sink: Sink, s: State, shot: Shot) {
    const w = worlds.get(me)
    if (me.on && w) drawCursor(me, sink, s, w, shot)
  },
  body: (me) => (me.on ? me.things.flatMap((d) => thingBody(d) ?? []) : []),
}
