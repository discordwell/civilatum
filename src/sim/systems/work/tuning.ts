// Every number the work laptop runs on, in one table for the balance pass.
// Upgrades reach these rules through state.mods (emailTimeMult, workLoad, autoReplyChance, ...), never here.
import type { PingDef } from '../../../content/types'

type Urgency = 1 | 2 | 3
type Range = readonly [lo: number, hi: number]
/** Urgency glow of an open item: `base` when it lands, rising to `top` as its clock runs out. */
type Ramp = readonly [base: number, top: number]
/** A reward that scales with the share of an item's clock left when you answered: [at the buzzer, at once]. */
type Reward = readonly [late: number, prompt: number]

export const WORK = {
  loadGrowthPerDay: 0.15, // work arriving grows about 15% a day, compounding...
  maxLoadGrowth: 3, // ...up to this many times day 1's load: late days are frantic, but a full-time job stays doable
  afterHoursSlowdown: 4, // after 5 PM mail and pings arrive this many times more slowly

  email: {
    firstInSec: 6,
    gapSec: [19, 35] as Range, // a little rarer than before Respond (2026-11-30): an approval now takes typing too
    // (user, 2026-11-30) "Emails should have a longer timer and can be batched." Two to four in-game hours (was 70 to
    // 150 minutes), so mail can collect and be dealt with in a sitting; the reward still scales with the clock left.
    secByUrgency: { 1: 120, 2: 90, 3: 65 } as Record<Urgency, number>,
    right: [0.3, 0.9] as Reward,
    wrong: -1.5,
    // With long clocks few emails run out in a day away, so each one that does costs more (was -0.5): the user's rule
    // of 2026-11-27 (a work day away gets you fired) holds on fewer, dearer misses.
    missedPerUrgency: -1.25,
    lingerSec: 3, // a resolved email stays on the list this long
    deputyAtShare: 0.5, // your deputy answers on its own mail left open past this share of its clock
  },

  ping: {
    firstInSec: 16,
    // (user, 2026-11-30) "Office messages should be more noticeable. Maybe like a second tab, 'Slacker' ... that you
    // have to switch to." Each message now costs a switch there and back, so they come rarer (was 35-62 s) and weigh
    // more (missed below), and their clocks allow for the switch (+3 s each).
    gapSec: [42, 75] as Range,
    secByUrgency: { 1: 31, 2: 26, 3: 21 } as Record<Urgency, number>,
    urgencyOdds: { 1: 1, 2: 2, 3: 1.5 } as Record<Urgency, number>,
    awaySpeedup: 1.5, // pings come 50% faster while you show Away
    good: [0.25, 0.75] as Reward,
    leakHeat: 2, // a bad reply that gives away your agent habit
    bad: -1.5,
    missed: -2, // was -1.3, with pings a fifth rarer
    lingerSec: 3,
    // Relative odds of each kind of ping, among the kinds that fit the moment. `heat` is per heat stage.
    contextOdds: { any: 3, incident: 2, heat: 1, away: 4, meeting: 3 } as Record<PingDef['context'], number>,
  },

  presence: {
    awayDrainPerSec: 0.2,
    // (user, 2026-11-27) Showing Away locks the work laptop (presence.ts workLocked). (user, 2026-11-28) "I do like
    // the thing where it locks and you have to sit down and unlock it or at least it could be until you get a code."
    // Sitting down at it texts a code to your phone, which arrives this long after you sit; you type its digits.
    // An attentive player is back inside the grace and never meets the lock screen.
    codeSec: 1.0,
    codeDigits: 4,
  },

  meeting: {
    perDay: [2, 3] as Range,
    firstStartMin: 9 * 60 + 30,
    lastEndMin: 17 * 60,
    slotMin: 30, // meetings start on the half hour
    gapMin: 30, // at least this long between one meeting's end and the next one's start
    ringSec: 12,
    skipped: -2.5,
    calloutsByDuration: { 30: [1, 2], 60: [2, 3] } as Record<30 | 60, Range>,
    calloutSec: 7,
    calloutAnswered: [0.25, 0.75] as Reward,
    calloutMissed: -2,
    minCalloutGapSec: 1.5,
  },

  // How much each finished item weighs in today's grade (job.recordWork). A right answer's weight scales with
  // the share of its clock left, from promptWeight[0] at the buzzer to promptWeight[1] at once.
  gradeWeight: { email: 1, ping: 1, meetingSkipped: 2, callout: 1 },
  promptWeight: [0.5, 1] as Reward,

  // (user, 2026-11-27) Neglect compounds: each item missed in a row while you are Away costs this share more
  // than the last. Handling anything resets the streak. Away means off the work laptop past the grace, whether or
  // not the mouse jiggler keeps your status dot green (shared.isAway). 35% since the longer mail clocks of
  // 2026-11-30 (was 25%): a day away holds fewer misses, and still has to cost the job.
  awayMissGrowth: 0.35,

  urgency: {
    away: 0.3,
    ping: [0.35, 1] as Ramp,
    email: { 1: [0.05, 0.5], 2: [0.1, 0.7], 3: [0.2, 0.9] } as Record<Urgency, Ramp>,
  },
}

