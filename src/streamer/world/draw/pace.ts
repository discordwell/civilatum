// How good a picture the machine can keep up with. It watches the time from one picture to the next. In the first two seconds it looks often and goes down as far as it
// has to; after that it does so only when it has been too long for a while, and back up again if that did not help, because then it is not the picture that is slow. Whoever is not at the
// best one tries the next better one now and then: something else may have held the machine up, half of an island that arrives is enough for that. What it found it remembers for some days, so
// that the next time begins with it.

import { wishes } from '../wishes'

/**
 * Samples for smooth edges, points of the picture for each of the canvas's, how much of what is fine there is: 2 all of it, 1 what is cheap, 0 none (lens.ts, shade.ts);
 * and how soon things are drawn plain, and how far off they are still seen (still.ts).
 */
const STEPS: readonly Step[] = [
  { level: 0, samples: 4, scale: 1, fine: 2, much: { plain: 1, seen: 1 } },
  { level: 1, samples: 2, scale: 1, fine: 1, much: { plain: 0.8, seen: 1 } },
  { level: 2, samples: 2, scale: 0.8, fine: 1, much: { plain: 0.7, seen: 0.8 } },
  { level: 3, samples: 0, scale: 0.66, fine: 0, much: { plain: 0.6, seen: 0.5 } },
]
/**
 * The same on the alp, where the last pictures are mixed into each (steady.ts): one sample for each point, and so many points for each of the canvas's, which there is as wide as the screen. On a small canvas more of them: never
 * fewer than `least` million in all, or as many as it has. The last one does without any of that, in as few points as on the island: no more than `most` across.
 * (What a picture of the alp costs is its points, and not its triangles: so the two below the best ones have a fifth fewer of them than they had, and the grass round him for it, 2027-01-02.)
 * Nor does a good machine that has got hot, or has other things to do, lose what is fine at once: there are three of level 0, and from fewer points the same picture takes a quarter to a third less time (owner's Mac, 2027-01-01).
 */
const ALPS: readonly Step[] = [
  { level: 0, samples: 0, scale: 0.66, least: 1.5, mixes: true, fine: 2, much: { plain: 1, seen: 1 } },
  { level: 0, samples: 0, scale: 0.58, least: 1.15, mixes: true, fine: 2, much: { plain: 1, seen: 1 } },
  { level: 0, samples: 0, scale: 0.5, least: 0.9, mixes: true, fine: 2, much: { plain: 1, seen: 1 } },
  { level: 1, samples: 0, scale: 0.5, least: 0.9, mixes: true, fine: 1, much: { plain: 0.8, seen: 1 } },
  { level: 2, samples: 0, scale: 0.45, least: 0.58, mixes: true, fine: 1, much: { plain: 0.7, seen: 0.8 } },
  { level: 3, samples: 0, scale: 0.66, most: 1392, fine: 0, much: { plain: 0.6, seen: 0.5 } },
]
/** `level`: for whoever makes things easier for a weaker machine, 0 to 3. */
export interface Step { level: number; samples: number; scale: number; least?: number; most?: number; mixes?: boolean; fine: number; much: { plain: number; seen: number } }
/** `&share=0.66` in the address holds how much of the canvas each way is drawn on the alp, for whoever looks on a small one at what a large one shows. */
const SHARE = Number(new URLSearchParams(globalThis.location?.search).get('share') ?? 0)
/** How much of a canvas of w by h is drawn each way. */
export function shareOf({ scale, least = 0, most = Infinity, mixes }: Step, w: number, h: number): number {
  return mixes && SHARE ? SHARE : Math.min(1, Math.max(scale, Math.sqrt((least * 1e6) / (w * h))), most / w)
}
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
const TRY = { first: 15000, more: 3, most: 900000, next: 2000 }
/** Pictures that are not looked at after one in which a program has drawn for the first time (gpu.ts): the card stops for that, once, and it says nothing about how fast it is. Two of those in a
 * row, and the quality had gone down to the last, for which every program had to be made ready once more (2026-12-30). */
const NEW = 3
const KEPT = 'streamer/picture', DAYS = 5

/** More often than that, in milliseconds, no picture of the alp has to come. */
const ENOUGH = 1000 / 60
/** `&beat=0` in the address: as many pictures as the machine can do, for whoever measures. */
const FREE = new URLSearchParams(globalThis.location?.search).get('beat') === '0'
/**
 * On a screen that shows more than sixty pictures a second every second or third of its beats gets one, and always the same. The alp is at one for two thirds of a sixtieth of a second and more on a very good card; on a screen of 120
 * it came now after one beat and now after two, and one sees that in every turn. Every browser that tests it has sixty, so nobody had noticed (2027-01-01). And the machine stays cooler. It is told of each beat, and says how many
 * milliseconds have to have gone by since the last picture.
 */
export function beats(free = FREE): (time: number) => number {
  let was = 0, short = 0, gaps: number[] = []
  return (time) => {
    const gap = time - was
    was = time
    if (gap > 1 && gap < 34) gaps.push(gap)
    if (gaps.length >= 24) {
      // What a fifth of them stay below: the shortest of all is a slip of the clock, and many are longer because a picture was not done in time.
      short = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 5)]!
      gaps = []
    }
    const every = short && !free ? Math.floor(ENOUGH / short + 0.2) : 1
    return every > 1 ? (every - 0.5) * short : 0
  }
}

/** What is held in a hand begins in the middle: found out from above it would stand still for its first two seconds. And it never tries the very best: it would only get warm. */
const inHand = (): boolean => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
const first = (): number => (inHand() ? 2 : 0)

/** What an earlier visit has found: on the island a level, on the alp how far down that list. */
function remembered(key: string): number | null {
  try {
    const { level, day } = JSON.parse(localStorage.getItem(key) ?? '{}') as { level?: number; day?: number }
    return level && day && Date.now() / 864e5 - day < DAYS ? Math.max(0, level) : null
  } catch { return null }
}
function remember(key: string, level: number) {
  try { localStorage.setItem(key, JSON.stringify({ level, day: Date.now() / 864e5 })) } catch { /* A window that keeps nothing begins at the top each time. */ }
}

/** One list of steps, and where on it this machine is. `key`: under which the browser keeps that; `begins`: where it begins when nothing is kept; `able`: see easing. */
function ladder(steps: readonly Step[], key: string, begins: () => number, able: boolean) {
  const last_ = steps.length - 1, at = (level: number): number => Math.max(0, steps.findIndex((x) => x.level >= level))
  // &quality=0 to 3 holds it there, for whoever measures; and who wants another one on the same page writes it into the address (scripts/lean.mjs).
  const held = (): string | undefined => /[?&]quality=([0-3])/.exec(location.search)?.[1]
  let on = held() ? at(Number(held())) : Math.min(last_, remembered(key) ?? at(begins())), last = 0, rest = 0, before = 0, from = 0, seen = 0, began = 0, pictures = 0, row = 0, news = 0
  let gaps: number[] = []
  /** When a better one is tried, how long it waits for that, and whether it is being tried now. */
  let up = Infinity, wait = TRY.first, tries = false, spent = 0
  const best = at(inHand() ? 1 : 0)
  const middleOf = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1]!
  /** One down; far too slow goes two whole levels at once. */
  const lower = (middle: number): number => (middle > 42 ? at(Math.min(steps[last_]!.level, steps[on]!.level + 2)) : on + 1)
  /** A whole level has gone since it was too slow. Before that one cannot say that it was no help: behind a screen that shows sixty a second a little less is nothing at all. */
  const less = (): boolean => steps[on]!.level > steps[from]!.level
  return {
    step: (): Step => steps[wishes.picture === 'auto' ? on : wishes.picture === 'better' ? 0 : last_]!,
    news() { news = NEW },
    busy(ms: number) {
      if (ms === Infinity) news = NEW
      else spent += ms
    },
    now(time: number): Step {
      // He has asked for it, and waits.
      if (wishes.picture !== 'auto') return steps[(on = wishes.picture === 'better' ? 0 : last_)]!
      const gap = time - last - spent, asked = held()
      last = time
      spent = 0
      if (asked) return steps[(on = at(Number(asked)))]!
      // A page that is driven by a script is not looked at.
      if ('__play' in window) return steps[on]!
      if (news > 0) {
        news--
        row = 0
        return steps[on]!
      }
      if (gap > LONG.ms) {
        gaps = []
        if (++pictures > LONG.skip && ++row >= LONG.row && on < last_ && document.visibilityState === 'visible') {
          // No tab sleeps twice in a row. Down as far as it goes; if that does not help it comes back up like from any other step.
          before = gap
          from = on
          on = able && on < at(1) ? at(1) : last_
          row = 0
          tries = false
          up = time + wait
        }
        return steps[on]!
      }
      row = 0
      pictures++
      if (++seen > FIRST.skip) gaps.push(gap)
      began ||= time
      if (time - began < FIRST.until) {
        if (gaps.length >= FIRST.many) {
          const middle = middleOf(gaps)
          gaps = []
          if (before && less() && middle > before * 0.93) {
            // It was not the picture: a slow screen, or a machine that has other things to do.
            on = from
            began = -Infinity
            rest = time + REST
            before = 0
          } else if (middle > SLOW && on < last_) {
            if (!before || less()) [before, from] = [middle, on]
            on = lower(middle)
          } else before = 0
        }
      } else if (gaps.length >= MANY) {
        const middle = middleOf(gaps)
        gaps = []
        if (tries) {
          tries = false
          if (middle > SLOW) {
            // It is too much for it: back again, and longer until the next time.
            on = Math.min(last_, on + 1)
            wait = Math.min(TRY.most, wait * TRY.more)
            up = time + wait
          } else {
            remember(key, on)
            up = time + TRY.next
          }
          return steps[on]!
        }
        // What the first seconds have found has held.
        if (!before && middle <= SLOW) {
          remember(key, on)
          if (on > best) {
            if (up === Infinity) up = time + wait
            if (time > up) {
              on--
              tries = true
              return steps[on]!
            }
          }
        }
        if (before) {
          if (middle > before * 0.93 && !less() && on < last_) {
            on++
            return steps[on]!
          }
          if (middle > before * 0.93) {
            on = from
            rest = time + REST
          }
          before = 0
          remember(key, on)
        } else if (middle > SLOW && on < last_ && time > rest) {
          before = middle
          from = on++
          up = time + wait
        }
      }
      return steps[on]!
    },
  }
}

/**
 * `firm`: on this card every program has to be made ready once more for another number of samples, all together for as long as the first time: whoever was too slow for the best picture stood still for four seconds
 * right after the first one, and was not faster for it (2027-01-01). There the page keeps the number it begins with, and what is too much is taken from the points instead. The next visit begins with what this one has found.
 */
/** `able`: on this card level 1 has never been too much. If six pictures in a row stand still there, somebody else draws on it as well: on the owner's Mac that is the test of another game, several times an hour, and each time his own had gone to the
 * plainest picture at once, and came back from it only after half a minute (2027-01-01). So it goes to level 1, and further only if that does not help either. */
export function easing(firm = false, able = false) {
  const now = remembered(KEPT) ?? first(), begins = STEPS[Math.min(STEPS.length - 1, Number(/[?&]quality=([0-3])/.exec(location.search)?.[1] ?? now))]!.samples
  // Each world has a list of its own: what the alp takes says little about the island. Whoever comes from there to the alp for the first time begins with what was good enough on it.
  const isle = ladder(firm ? STEPS.map((x) => ({ ...x, samples: begins })) : STEPS, KEPT, first, able), high = ladder(ALPS, `${KEPT}/alp`, () => now, able)
  let there = false
  const of = (alp: boolean) => (alp ? high : isle)
  return {
    /** How weak the machine is, 0 to 3, as far as one knows by now; in the world of the last picture, if nobody says in which. */
    level: (alp = there) => of(alp).step().level,
    /** What it would draw now. */
    step: (alp = false): Step => of(alp).step(),
    /** In this picture something was drawn for the first time. */
    news() { of(there).news() },
    /** So many milliseconds since then went into something else. */
    busy(ms: number) { of(there).busy(ms) },
    /** Called for each picture, with the time. `alp`: it is one of the alp. */
    now: (time: number, alp = false): Step => of((there = alp)).now(time),
  }
}
