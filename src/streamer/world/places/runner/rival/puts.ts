import { say } from '../../../ride'
import type { State } from '../../../types'
import type { Duck } from '../duck'
import { LONG, on } from '../line'
import { placeOf } from './way'
import type { Other } from './state'

/** So far behind the cardboard it stands. */
const BEHIND = 1.75
/** Where somebody on cardboard rides nobody sees the duck: it is under the rug and pushes him. Where the rug is over it stands behind him, and one sees it when he bows, or falls. */
export function duckFor(o: Other | null, s: State): void {
  const duck = s.cast['runner.duck'] as Duck | undefined
  if (!duck) return
  if (!o) {
    if (duck.does === 'under') duck.does = 'waits'
    return
  }
  if (o.s < LONG) return void (duck.does = 'under')
  if (duck.does === 'under') Object.assign(duck, { does: 'done', since: s.tick, v: 0, quack: 0, look: 0, passed: 0 })
  duck.out = { at: placeOf({ s: o.s + BEHIND, u: o.u + o.aside + 0.15, h: 0 }), yaw: on(LONG).yaw + Math.PI + 0.2 }
  // Seen.
  if (o.falls < 0 && o.flat === 1 && s.tick - duck.since < 1e5) {
    say(s, 'quack', 3, duck.out.at, 1, 'runner')
    Object.assign(duck, { quack: 1, since: s.tick - 1e5 })
  }
}
