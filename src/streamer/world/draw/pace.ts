// How good a picture the machine can keep up with. It watches the time from one picture to the next. In the first two seconds it looks often and goes down as far as it
// has to; after that it does so only when it has been too long for a while, and back up again if that did not help, because then it is not the picture that is slow. What it
// found it remembers for some days, so that the next time begins with it.

import { wishes } from '../wishes'

/**
 * Samples for smooth edges, points of the picture for each of the canvas's, how much of what is fine there is: 2 all of it, 1 what is cheap, 0 none (lens.ts, shade.ts);
 * and how soon things are drawn plain, and how far off they are still seen (still.ts).
 */
const STEPS = [
  { samples: 4, scale: 1, fine: 2, much: { plain: 1, seen: 1 } },
  { samples: 2, scale: 1, fine: 1, much: { plain: 0.8, seen: 1 } },
  { samples: 2, scale: 0.8, fine: 1, much: { plain: 0.7, seen: 0.8 } },
  { samples: 0, scale: 0.66, fine: 0, much: { plain: 0.6, seen: 0.5 } },
] as const
const LAST = STEPS.length - 1
/** For whoever has the time (Look.fine). */
export const BEST = STEPS[0]
/** Milliseconds a picture may take, how many are looked at together, and how long it leaves things alone after a try. */
const SLOW = 19.5, MANY = 45, REST = 20000
/** The beginning: so many pictures are never looked at, so many together after that, and until so many milliseconds. */
const FIRST = { skip: 6, many: 12, until: 2400 }
/** Whoever takes longer than this for a picture has slept, or is far too slow: once it is sleep, so many times in a row it is not. The first pictures, while things still load, do not count. */
const LONG = { ms: 160, row: 2, skip: 4 }
/** Pictures that are not looked at after one in which a program has drawn for the first time (gpu.ts): the card stops for that, once, and it says nothing about how fast it is. Two of those in a
 * row, and the quality had gone down to the last, for which every program had to be made ready once more (2026-12-30). */
const NEW = 3
const KEPT = 'streamer/picture', DAYS = 5

/** What is held in a hand begins in the middle: found out from above it would stand still for its first two seconds. */
const first = (): number => (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches ? 2 : 0)

function remembered(): number {
  try {
    const { level, day } = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as { level?: number; day?: number }
    return level && day && Date.now() / 864e5 - day < DAYS ? Math.min(LAST, Math.max(0, level)) : first()
  } catch { return first() }
}
function remember(level: number) {
  try { localStorage.setItem(KEPT, JSON.stringify({ level, day: Date.now() / 864e5 })) } catch { /* A window that keeps nothing begins at the top each time. */ }
}

export function easing() {
  // &quality=0 to 3 holds it there, for whoever measures.
  const held = /[?&]quality=([0-3])/.exec(location.search)?.[1]
  let level = held ? Number(held) : remembered(), last = 0, rest = 0, before = 0, from = 0, seen = 0, began = 0, pictures = 0, row = 0, news = 0
  let gaps: number[] = []
  const middleOf = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1]!
  return {
    level: () => level,
    /** In this picture something was drawn for the first time. */
    news() { news = NEW },
    /** Called for each picture, with the time. */
    now(time: number) {
      if (wishes.picture !== 'auto') return STEPS[(level = wishes.picture === 'better' ? 0 : LAST)]!
      const gap = time - last
      last = time
      if (held) return STEPS[level]!
      // A page that is driven by a script is not looked at.
      if ('__play' in window) return STEPS[level]!
      if (news > 0) {
        news--
        row = 0
        return STEPS[level]!
      }
      if (gap > LONG.ms) {
        gaps = []
        if (++pictures > LONG.skip && ++row >= LONG.row && level < LAST && document.visibilityState === 'visible') {
          // No tab sleeps twice in a row. Down as far as it goes; if that does not help it comes back up like from any other step.
          before = gap
          from = level
          level = LAST
          row = 0
        }
        return STEPS[level]!
      }
      row = 0
      pictures++
      if (++seen > FIRST.skip) gaps.push(gap)
      began ||= time
      if (time - began < FIRST.until) {
        if (gaps.length >= FIRST.many) {
          const middle = middleOf(gaps)
          gaps = []
          if (before && middle > before * 0.93) {
            // It was not the picture: a slow screen, or a machine that has other things to do.
            level = from
            began = -Infinity
            rest = time + REST
            before = 0
          } else if (middle > SLOW && level < LAST) {
            before = middle
            from = level
            // Far too slow goes two steps at once.
            level = Math.min(LAST, level + (middle > 42 ? 2 : 1))
          } else before = 0
        }
      } else if (gaps.length >= MANY) {
        const middle = middleOf(gaps)
        gaps = []
        // What the first seconds have found has held.
        if (!before && middle <= SLOW) remember(level)
        if (before) {
          if (middle > before * 0.93) {
            level = from
            rest = time + REST
          }
          before = 0
          remember(level)
        } else if (middle > SLOW && level < LAST && time > rest) {
          before = middle
          from = level++
        }
      }
      return STEPS[level]!
    },
  }
}
