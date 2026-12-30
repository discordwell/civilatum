import type { Actor, Lens } from '../../../types'
import { RIVAL, type Me } from './state'

// Against the clock, and against somebody who has sent his ride (README of the world, "A ride one can send"). Whoever opens the page needs none of it before the first picture: it is
// fetched with that, and as long as it is not there nothing of it is there.
//
//   way.ts    what a ride is                      link.ts   as the end of an address; bits.ts writes few letters
//   clock.ts  writes down his own                 other.ts  the cardboard rides
//   photo.ts  takes his picture (skinned.ts)      card.ts   what it is glued on; lump.ts who pushes it
//   wash.ts   the line with the times             words.ts  what stands before the address

type All = typeof import('./all')
let all: All | null = null, asked: Promise<All | null> | null = null
/** Where the line is bad it is asked for again; where it never comes one rides without it. */
export const fetchRivals = (): Promise<All | null> => (asked ??= (async () => {
  for (let wait = 1000; wait < 40000; wait *= 2) {
    try {
      return (all = await import('./all'))
    } catch {
      await new Promise((then) => setTimeout(then, wait))
    }
  }
  return null
})())

export const rival: Actor<Me> = {
  id: RIVAL, at: [-120, 15, 200], wakes: 130, seen: 200, sudden: true,
  // Filled in by whoever is fetched.
  begin: () => ({}) as Me,
  step: (me, s, w) => all?.step(me, s, w),
  draw(me, sink, s, shot, w) {
    // Where there is a picture. In Node nobody waits for it: whoever wants it there fetches it.
    if (!all && 'document' in globalThis) void fetchRivals()
    all?.draw(me, sink, s, shot, w)
  },
}
/** At both ends of it: where two stand beside each other at the top, and where the washing hangs. */
export const both: Lens = { id: RIVAL, at: [-118, 20, 190], half: [75, 25, 70], blend: 0.75, eye: (s, shape, own) => all?.eye(s, shape, own) ?? null }
