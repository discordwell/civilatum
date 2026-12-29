import type { Moment, State } from '../types'

/** Every moment is heard once, also one that was said after the last tick was heard: a key, a click, a menu. */
export function news() {
  let told = -1
  /** How many moments of that last tick have been heard. */
  let heard = 0
  return {
    /** Up to which tick it has heard. */
    told: () => told,
    /** What has been said since it was last asked. */
    take(s: State): Moment[] {
      let old = heard
      const out = s.moments.filter((m) => m.tick <= s.tick && (m.tick > told || (m.tick === told && old-- <= 0)))
      told = s.tick
      heard = s.moments.filter((m) => m.tick === told).length
      return out
    },
    /** From here on: what was before this tick is not made up for. */
    from(tick: number) {
      told = tick - 1
      heard = Infinity
    },
  }
}
