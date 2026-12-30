// How good a picture the machine can keep up with. It watches the time from one picture to the next: when that is too long
// for a while it goes a step down, and back up again if that did not help, because then it is not the picture that is slow.

import { wishes } from '../wishes'

/** Samples for smooth edges, and points of the picture for each of the canvas's. */
const STEPS = [{ samples: 4, scale: 1 }, { samples: 2, scale: 1 }, { samples: 2, scale: 0.8 }, { samples: 0, scale: 0.66 }] as const
/** Milliseconds a picture may take, how many are looked at together, and how long it leaves things alone after a try. */
const SLOW = 19.5, MANY = 45, REST = 20000

export function easing() {
  let level = 0, last = 0, rest = 0, before = 0
  let gaps: number[] = []
  return {
    level: () => level,
    /** Called for each picture, with the time. */
    now(time: number) {
      if (wishes.picture !== 'auto') return STEPS[(level = wishes.picture === 'better' ? 0 : STEPS.length - 1)]!
      const gap = time - last
      last = time
      // A tab that slept, a page that is driven by a script.
      if (gap > 85 || '__play' in window) gaps = []
      else gaps.push(gap)
      if (gaps.length >= MANY) {
        const middle = gaps.sort((a, b) => a - b)[MANY >> 1]!
        gaps = []
        if (before) {
          if (middle > before * 0.93) {
            level--
            rest = time + REST
          }
          before = 0
        } else if (middle > SLOW && level < STEPS.length - 1 && time > rest) {
          before = middle
          level++
        }
      }
      return STEPS[level]!
    },
  }
}
