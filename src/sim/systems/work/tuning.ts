// Every number the work laptop runs on, in one table for the balance pass.
// Upgrades reach these rules through state.mods (emailTimeMult, workLoad, autoReplyChance, ...), never here.
import type { PingDef } from '../../../content/types'

type Urgency = 1 | 2 | 3
type Range = readonly [lo: number, hi: number]
/** Urgency glow of an open item: `base` when it lands, rising to `top` as its clock runs out. */
type Ramp = readonly [base: number, top: number]
/** A reward that scales with the share of an item's clock left when you answered: [at the buzzer, at once]. */
type Reward = readonly [late: number, prompt: number]

// (user, 2026-12-22) "it needs to be at a pace where you *can* get away with sneaking off to vibecode or for lunch. so, like,
// when you come back to your desk it *absolutely* should feel like everything is on fire but that's because it's been
// building up for a long time. with normal play if you're sitting at your work desk the whole day it shouldn't be *that*
// hard to get to 100 work performance." So: little enough comes in that the desk leaves half a slow reader's day free,
// clocks long enough that what you leave piles up in front of you instead of running out while you are at lunch, and a
// right answer worth a day's climb. scripts/balance/pace.ts measures exactly those four things.
export const WORK = {
  loadGrowthPerDay: 0.05, // work arriving grows about 5% a day, compounding...
  maxLoadGrowth: 1.5, // ...up to this many times day 1's load
  // (user, 2026-12-22) "if you're checking in hourly then you *should* be coming back to some backlog. If you check in less
  // frequently you get more backlog! So when you go online it should feel a bit frenetic; you do have to deal with things that
  // have come up during your time away." Nobody needs you while you are there: mail and chat come this much slower at the desk,
  // and this much faster the moment you leave it. Once you show as Away, faster still (awaySpeedup, below).
  pile: { here: 0.4, gone: 1.8 },
  afterHoursSlowdown: 4, // after 5 PM mail and pings arrive this many times more slowly

  email: {
    firstInSec: 6,
    gapSec: [28, 46] as Range,
    // (user, 2026-11-30) "Emails should have a longer timer and can be batched." Four to nearly seven in-game hours, so
    // mail collects and can be dealt with in a sitting; the reward still scales with the clock left.
    secByUrgency: { 1: 200, 2: 160, 3: 120 } as Record<Urgency, number>,
    awaySpeedup: 2.5, // while you show Away it comes this much faster: whoever got no answer writes again, and copies others
    right: [1, 3] as Reward,
    wrong: -1.5,
    // With long clocks few emails run out in a day away, so each one that does costs more (was -0.5): the user's rule
    // of 2026-11-27 (a work day away gets you fired) holds on fewer, dearer misses.
    missedPerUrgency: -1.25,
    lingerSec: 3, // a resolved email stays on the list this long
  },

  // The letter from Congress, the boss of emails (letter.ts). (user, 2026-12-22) "the letter should cost you a *lot* if you fail
  // to respond properly ... You are allowed to be late ... but it'll penalize you until you do."
  letter: {
    questions: 4,
    sec: 150, // five in-game hours to answer it in...
    morningSec: 60, // ...two of them at least when it stayed the night
    wrong: -8, // a slip. Somebody who guesses makes about four
    latePerSec: -0.15, // in work hours, once it is late: 36 a day
    done: 4,
    flawless: 10,
    heat: -25, // the Subcommittee has moved on
    weight: 2, // in the day's grade
    armSec: 0.35, // between two answers
    lingerSec: 5,
  },

  ping: {
    firstInSec: 45, // the day's first mail is read before anybody writes in Slacker
    // (user, 2026-11-30) "Office messages should be more noticeable. Maybe like a second tab, 'Slacker' ... that you
    // have to switch to." Each message costs a switch there and back, so they come rarer than mail and weigh more.
    gapSec: [58, 96] as Range,
    secByUrgency: { 1: 100, 2: 80, 3: 60 } as Record<Urgency, number>, // two hours or more: over a lunch, not over a day
    urgencyOdds: { 1: 1, 2: 2, 3: 1.5 } as Record<Urgency, number>,
    awaySpeedup: 3, // while you show Away they come three times as fast: people have started to look for you
    right: [1, 2.5] as Reward,
    fine: [0, 0] as Reward, // reasonable, or only funny
    leakHeat: 2, // a wrong reply that gives away your agent habit
    // (user, 2026-12-22) "there are currently ones that are obviously wrong and you should absolutely take a big hit for just
    // slopping out a response". Was -1.5, when two answers in three were wrong and some of those were reasonable.
    wrong: -6,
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
    firstStartMin: 10 * 60 + 30, // the first hour and a half is for the inbox
    lastEndMin: 17 * 60,
    slotMin: 30, // meetings start on the half hour
    gapMin: 30, // at least this long between one meeting's end and the next one's start
    ringSec: 20,
    // (user, 2026-12-22) "I trust that 'being in office for meetings' is still a thing?" At -2.5 and -2 somebody who never
    // joined one sat at 99, so it was not. They are in the calendar from nine, and your phone says so ten minutes before.
    skipped: -8,
    skippedFirstDay: -2.5, // nobody has told you yet what that ringing is
    remindMin: 10,
    calloutsByDuration: { 30: [1, 1], 60: [1, 2] } as Record<30 | 60, Range>,
    calloutSec: 12,
    calloutAnswered: [1, 2.5] as Reward,
    calloutMissed: -4,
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

