// How good a picture the machine can keep up with. It watches the time from one picture to the next. In the first two seconds it looks often and goes down as far as it
// has to; after that it does so only when it has been too long for a while, and back up again if that did not help, because then it is not the picture that is slow. Whoever is not at the
// best one tries the next better one now and then: something else may have held the machine up, half of an island that arrives is enough for that. What it found it remembers for some days, so
// that the next time begins with it.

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
/**
 * The same on the alp, where the last pictures are mixed into each (steady.ts): one sample for each point, and so many points for each of the canvas's, which there is as wide as the screen. On a small canvas more of them: never
 * fewer than `least` million in all, or as many as it has. The last one does without any of that, in as few points as on the island: no more than `most` across.
 */
const ALPS: readonly Step[] = [
  { samples: 0, scale: 0.66, least: 1.5, mixes: true, fine: 2, much: { plain: 1, seen: 1 } },
  { samples: 0, scale: 0.58, least: 1.1, mixes: true, fine: 1, much: { plain: 0.8, seen: 1 } },
  { samples: 0, scale: 0.5, least: 0.7, mixes: true, fine: 1, much: { plain: 0.7, seen: 0.8 } },
  { samples: 0, scale: 0.66, most: 1392, fine: 0, much: { plain: 0.6, seen: 0.5 } },
]
export interface Step { samples: number; scale: number; least?: number; most?: number; mixes?: boolean; fine: number; much: { plain: number; seen: number } }
/** `&share=0.66` in the address holds how much of the canvas each way is drawn on the alp, for whoever looks on a small one at what a large one shows. */
const SHARE = Number(new URLSearchParams(globalThis.location?.search).get('share') ?? 0)
/** How much of a canvas of w by h is drawn each way. */
export function shareOf({ scale, least = 0, most = Infinity, mixes }: Step, w: number, h: number): number {
  return mixes && SHARE ? SHARE : Math.min(1, Math.max(scale, Math.sqrt((least * 1e6) / (w * h))), most / w)
}
const LAST = STEPS.length - 1
/** For whoever has the time (Look.fine). */
export const BEST: Step = STEPS[0], BEST_ALP: Step = { ...ALPS[0]!, scale: 1 }
/** Milliseconds a picture may take, how many are looked at together, and how long it leaves things alone after a try. */
const SLOW = 19.5, MANY = 45, REST = 20000
/** The beginning: so many pictures are never looked at, so many together after that, and until so many milliseconds. */
const FIRST = { skip: 6, many: 12, until: 2400 }
/** Whoever takes longer than this for a picture has slept, or is far too slow: a few times it is sleep, or something that has just been loaded; so many times in a row it is not. The first
 * pictures, while things still load, do not count. */
const LONG = { ms: 160, row: 6, skip: 4 }
/** Milliseconds until a better one is tried, how many times as long after each time it was too much, and at the most; and how soon the next one after it, when it was not. */
const TRY = { first: 15000, more: 3, most: 900000, next: 4000 }
/** Pictures that are not looked at after one in which a program has drawn for the first time (gpu.ts): the card stops for that, once, and it says nothing about how fast it is. Two of those in a
 * row, and the quality had gone down to the last, for which every program had to be made ready once more (2026-12-30). */
const NEW = 3
const KEPT = 'streamer/picture', DAYS = 5

/** What is held in a hand begins in the middle: found out from above it would stand still for its first two seconds. And it never tries the very best: it would only get warm. */
const inHand = (): boolean => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
const first = (): number => (inHand() ? 2 : 0)

function remembered(): number {
  try {
    const { level, day } = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as { level?: number; day?: number }
    return level && day && Date.now() / 864e5 - day < DAYS ? Math.min(LAST, Math.max(0, level)) : first()
  } catch { return first() }
}
function remember(level: number) {
  try { localStorage.setItem(KEPT, JSON.stringify({ level, day: Date.now() / 864e5 })) } catch { /* A window that keeps nothing begins at the top each time. */ }
}

/**
 * `firm`: on this card every program has to be made ready once more for another number of samples, all together for as long as the first time: whoever was too slow for the best picture stood still for four seconds
 * right after the first one, and was not faster for it (2027-01-01). There the page keeps the number it begins with, and what is too much is taken from the points instead. The next visit begins with what this one has found.
 */
export function easing(firm = false) {
  // &quality=0 to 3 holds it there, for whoever measures; and who wants another one on the same page writes it into the address (scripts/lean.mjs).
  const held = (): string | undefined => /[?&]quality=([0-3])/.exec(location.search)?.[1]
  let level = Number(held() ?? remembered()), last = 0, rest = 0, before = 0, from = 0, seen = 0, began = 0, pictures = 0, row = 0, news = 0
  let gaps: number[] = []
  /** When a better one is tried, how long it waits for that, and whether it is being tried now. */
  let up = Infinity, wait = TRY.first, tries = false
  const best = inHand() ? 1 : 0
  const begins = STEPS[level]!.samples, steps: readonly Step[] = firm ? STEPS.map((x) => ({ ...x, samples: begins })) : STEPS
  const middleOf = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1]!
  return {
    level: () => level,
    /** What it would draw now. */
    step: (alp = false): Step => (alp ? ALPS : steps)[wishes.picture === 'auto' ? level : wishes.picture === 'better' ? 0 : LAST]!,
    /** In this picture something was drawn for the first time. */
    news() { news = NEW },
    /** Called for each picture, with the time. `alp`: it is one of the alp. */
    now(time: number, alp = false): Step {
      const of: readonly Step[] = alp ? ALPS : steps
      // He has asked for it, and waits.
      if (wishes.picture !== 'auto') return of[(level = wishes.picture === 'better' ? 0 : LAST)]!
      const gap = time - last, asked = held()
      last = time
      if (asked) return of[(level = Number(asked))]!
      // A page that is driven by a script is not looked at.
      if ('__play' in window) return of[level]!
      if (news > 0) {
        news--
        row = 0
        return of[level]!
      }
      if (gap > LONG.ms) {
        gaps = []
        if (++pictures > LONG.skip && ++row >= LONG.row && level < LAST && document.visibilityState === 'visible') {
          // No tab sleeps twice in a row. Down as far as it goes; if that does not help it comes back up like from any other step.
          before = gap
          from = level
          level = LAST
          row = 0
          tries = false
          up = time + wait
        }
        return of[level]!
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
        if (tries) {
          tries = false
          if (middle > SLOW) {
            // It is too much for it: back again, and longer until the next time.
            level = Math.min(LAST, level + 1)
            wait = Math.min(TRY.most, wait * TRY.more)
            up = time + wait
          } else {
            remember(level)
            up = time + TRY.next
          }
          return of[level]!
        }
        // What the first seconds have found has held.
        if (!before && middle <= SLOW) {
          remember(level)
          if (level > best) {
            if (up === Infinity) up = time + wait
            if (time > up) {
              level--
              tries = true
              return of[level]!
            }
          }
        }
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
          up = time + wait
        }
      }
      return of[level]!
    },
  }
}
