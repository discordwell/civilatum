// A beginner with one pair of hands (sim/person.ts plays it; sim/bot.ts's `beginner` and `stuck` profiles): somebody on
// a first run who is not good at video games. The deadlines of a run are set by it (clock/tuning.ts). (user, 2026-12-21)
// "The deadlines Be generous enough that even when you're figuring it out the first time, and if you're not great at
// video games, you can do it. Note that a human who is bad is different from an agent playing that just keeps doing the
// same boneheaded thing over and over and over. The point is to make the human who is bad have to actually Kind of
// optimize."
//
// `LEARNER` starts badly and learns: its hands get a little quicker over the first days, it makes a given mistake once
// or twice and not every day, and each morning it does some of what the bench says. `STUCK` is the same person on its
// first day, every day. Every number here is a guess at such a person, not a measurement of one.
import { chance, randInt } from './rng'
import type { Dice } from './rng'
import { PERSON_PLAN } from './person'
import type { PersonPlan, Slips, Speeds } from './person'

/** How far along its learning a day is, 0 on day 1 to 1 from day 5. */
const learned = (day: number): number => Math.min(1, Math.max(0, (day - 1) / 4))

/** The first day's hands, and the hands four days later: slower than PERSON's throughout. */
const FIRST: Partial<Speeds> = {
  promptKeysPerSec: 2.5, // 30 words a minute, looking at the keys
  readPromptSec: 3,
  mashKeysPerSec: 6,
  switchSec: 1.2,
  pressSec: 0.25,
  clickSec: 1,
  noticeSec: 1.6,
  askReadSec: [3, 6],
  nameReadSec: 3,
  right: 0.65,
  allowReadSec: 3,
  lineReadSec: 3,
  mailReadSec: 5,
  spinGapSec: [0.8, 1.2],
  tenGapSec: [8, 12],
  calloutGapSec: [4, 8],
  sayGapSec: [9, 15],
  grinGapSec: 9,
  swingGapSec: 60,
  promptGapSec: [12, 30],
  // It types and playtests on a lukewarm stream too: it has no other.
  promptMinInterest: 12,
  playMinInterest: 25,
  mailBatch: 4,
  mailSoonSec: 60,
  nearlyGone: 15,
}
const LATER: Partial<Speeds> = {
  promptKeysPerSec: 3.5,
  readPromptSec: 2,
  mashKeysPerSec: 8,
  switchSec: 0.7,
  pressSec: 0.2,
  clickSec: 0.7,
  noticeSec: 0.9,
  askReadSec: [2.5, 5],
  nameReadSec: 2,
  right: 0.8,
  allowReadSec: 2,
  lineReadSec: 2,
  mailReadSec: 3.5,
  spinGapSec: [0.65, 0.9],
  tenGapSec: [6, 9],
  calloutGapSec: [2, 4],
  sayGapSec: [8, 11],
  grinGapSec: 6,
  swingGapSec: 30,
  promptGapSec: [5, 14],
  promptMinInterest: 20,
  playMinInterest: 35,
  mailBatch: 3,
  mailSoonSec: 90,
  nearlyGone: 25,
}

const mix = (a: number, b: number, k: number): number => a + (b - a) * k

function speeds(day: number): Partial<Speeds> {
  const k = learned(day)
  const out: Record<string, number | readonly [number, number]> = {}
  for (const key of Object.keys(FIRST) as (keyof typeof FIRST)[]) {
    const [a, b] = [FIRST[key]!, LATER[key]!]
    out[key] =
      typeof a === 'number' && typeof b === 'number'
        ? mix(a, b, k)
        : [mix((a as readonly number[])[0]!, (b as readonly number[])[0]!, k), mix((a as readonly number[])[1]!, (b as readonly number[])[1]!, k)]
  }
  return out as Partial<Speeds>
}

/**
 * The first day, a day of dead ends: the first seconds reading an empty stream, two more stretches lost to working
 * something out (once with the game taken off the stream), a while holding X on Gacha Gamblor, no mail opened and most of
 * the keys not found.
 */
const firstDay = (): Slips => ({
  lost: [[0, 20, false], [110, 25, true], [230, 25, false]],
  binge: [165, 25],
  noMail: true,
  wrongSleeve: false,
  noFace: false, // the line under the needle names = in its first minute
  noCallout: true,
  noTens: true,
  noShout: true,
})

/**
 * What the learner gets wrong on a day. Its night at the machine, a night's money, is day 2's or day 3's; its cards go in
 * the wrong sleeves on the first bench or two that has any; mail is forgotten on day 1 and half the time on day 2; and it
 * goes on losing half a minute here and there until day 4, and one day in five after.
 */
function learnerSlips(day: number, dice: Dice): Slips {
  if (day === 1) return firstDay()
  const early = day <= 3
  const lost: [number, number, boolean][] = early
    ? [[0, 5, false], [60 + 30 * randInt(dice, 0, 6), 40 - 8 * day, day === 2]]
    : chance(dice, 0.2)
      ? [[60 + 30 * randInt(dice, 0, 6), 15, false]]
      : []
  return {
    lost,
    binge: day === 2 && chance(dice, 0.5) ? [90, 75] : day === 3 && chance(dice, 0.5) ? [90, 75] : null,
    noMail: day === 2 && chance(dice, 0.5),
    wrongSleeve: early && chance(dice, 0.5),
    noFace: false,
    noCallout: false,
    noTens: day === 2,
    noShout: day === 2,
  }
}

export const LEARNER: PersonPlan = {
  ...PERSON_PLAN,
  terminals: [[1, 1]],
  speeds,
  slips: learnerSlips,
  // Some of what the bench says at first, most of it later.
  follows: (day) => (day < 2 ? 0 : Math.min(0.9, 0.5 + 0.15 * (day - 2))),
}

export const STUCK: PersonPlan = {
  ...PERSON_PLAN,
  terminals: [[1, 1]],
  speeds: () => speeds(1),
  slips: () => firstDay(),
  follows: () => 0,
}
