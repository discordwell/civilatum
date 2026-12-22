import type { PlanId } from '../../types'

/** Every number the balance pass may tune. Durations are real seconds. */
export const NEIGHBOR_TUNING = {
  // the one number
  friendshipMin: -3,
  friendshipMax: 6,
  agreeBase: 3, // at friendship >= agreeBase + difficulty they open an account at once; a visit that reaches it earns the favour ask
  shutAt: -2, // at or below this their door stays shut (no visit starts)
  refuseAt: -3, // a visit that falls to this ends in a no (as rapport -3 did when every visit started at 0)
  errandDone: 4, // an errand done
  errandBroken: -2, // a Sure not done by bedtime
  askIgnored: -2, // a drop-in's knock nobody answered (world.md says -1; -2 so that the knocks a player ignores are shut doors by the time accounts run short)
  // a visit at their door
  offerSize: 3, // pitches on offer at once
  pitchesPerVisit: 4, // most pitches one visit allows
  shutDays: 1, // mornings a door stays shut after a visit that did not end in a yes
  lostDays: 3, // mornings before a neighbour who pulled their account will talk to you again
  plan: 'pro' as PlanId, // the account a recruited neighbour opens for you (you pay for it)
  // knocks at your door
  knockSec: 30, // a knock rings this long; ignored, a demand loses the account and an ask costs friendship
  dropInsPerDay: 3, // drop-ins a day (times mods.dropInRate), one in each equal stretch of the day (world.md says about two; at two, a player who ignores every knock still has doors nobody has knocked from when its accounts run out, and loses nothing by it)
  dropInQuietSec: 60, // never in the first minute of a day...
  dropInLastSec: 45, // ...nor this close to bedtime
  recruitedTurnsAhead: 1, // who drops in takes turns; someone with an account open for you counts as this many turns ahead
  notesKept: 6, // notes under your door; the oldest goes
  // demands, from those who opened an account for you
  firstDemandSec: 120, // seconds with someone recruited before the first demand
  demandEverySec: 250, // then each recruit demands about once in this long per point of friendship (at least one): a close friend asks rarely
  demandJitter: 0.25, // each gap between demands is up to this share shorter or longer
  demandMoney: 40, // a 'money' answer; the dollar figures in content/neighbors.ts match it
  demandTimeSec: 18, // a 'time' answer keeps you busy this long
  demandFriendshipCost: 2, // a 'friendship' answer costs this much friendship...
  pullAtFriendship: 0, // ...and at or below this the neighbour pulls the account
  // (user, 2026-12-06) The regulars share: once a day each, at this friendship or more, walking up to or past their spot
  // gets you their food (content RegularDef.shares), when it fits under 100.
  sharesAt: 2,
}
