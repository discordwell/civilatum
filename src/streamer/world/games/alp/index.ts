import { lightAt } from '../../alp/hours'
import { alp } from '../../alp/map'
import { pilot } from '../../land/pilot'
import type { Game, State } from '../../types'

// The finished game (.drafts/streamer/FINISHED.md): the alp. So far one can only ride about in it.

export interface Rules { /** The bells that have rung, by their names. */ bells: string[]; /** The hour, 0 to 1 (alp/hours.ts). */ hour: number }
/** The autopilot's own memory of the way: beside the state, for it is nobody's business. */
const hands = new WeakMap<State, ReturnType<typeof pilot>>()
export const game: Game<Rules> = {
  id: 'alp', title: 'Big Cheese', map: alp, ride: 'wheel', style: 'alp',
  begin: (_s, _w, _level, kept) => ({ bells: [...((kept as Rules | undefined)?.bells ?? [])], hour: (kept as Rules | undefined)?.hour ?? 0 }),
  keep: (r) => ({ bells: r.bells, hour: r.hour }),
  step(r, s) { s.night = lightAt(r.hour).night },
  look: (r) => ({ style: 'alp', hour: lightAt(r.hour) }),
  // With every bell one more plays (noise/alp/band.ts).
  hear: (r) => ({ band: 'alp', bells: r.bells.length }),
  bot(_r, s, w) {
    let own = hands.get(s)
    if (!own) hands.set(s, (own = pilot()))
    return own(w, s)
  },
  goal: (r) => ({ have: r.bells.length, need: 12, done: false, unit: 'bells' }),
  showing: () => [],
}
