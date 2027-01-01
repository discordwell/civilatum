// What a run saved by an earlier version needs before this one can play it. (user, 2026-12-19) "you can pretty much
// always recover your run, at least for now".
import { BUGS, BUG_IDS, BUILDS, CAR_FEATURES, PIVOT, PLAYABLE_BUGS } from '../builds'
import type { BuildId } from '../builds'
import { RAINBOW_VIEWERS } from '../content/chat'
import { GUEST_PARTS, MAIL_BY_ID } from '../content/mail'
import { comesOf } from '../launch/timing'
import { createGame } from './core'
import { leaveGone } from './systems/agents'
import { bugsOf, buildTo, complete, gone, unfixedBugs } from './systems/build'
import type { BugStatus, FeatureState } from './systems/build/types'
import type { GameState } from './types'

/** The version of the saves this reads. */
export const OLD_LADDER = 2

/** The old ladder's builds by tier, by the name each has now: what chat has seen played. */
const OLD_BUILDS: readonly BuildId[] = ['baseplate', 'carGame', 'coneRally', 'flipLot', 'trailWest', 'lastExit', 'lastExit']

/**
 * Put an old run on the new ladder, in place, at the same points. Runs saved before the mouse (OLD_LADDER, to 2026-12-27)
 * were built on seven tiers and fifteen features, all of them cars. A playtest that was running starts over on the build
 * the points give.
 */
export function toNewLadder(s: GameState): void {
  const old = s.build
  const features = old.features as Record<string, FeatureState | undefined>
  const bugs = old.bugs as Record<string, BugStatus | undefined>
  const polish = Object.values(features).reduce((a, f) => a + (f?.polishSum ?? 0), 0) / Math.max(1, old.points)
  s.version = createGame(s.seed).version
  s.build = createGame(s.seed).build
  buildTo(s, old.points, polish)
  const b = s.build
  b.today = { ...old.today, tierFrom: b.tier, tierTo: b.tier, deleted: null }
  b.played = [...new Set(old.played.map((t) => BUILDS[OLD_BUILDS[t]!].tier))].filter((t) => t <= b.tier)
  // Before the mouse, the car games keep what the player found and stamped in them. After it, they are deleted.
  if (b.tier < PIVOT) {
    for (const f of CAR_FEATURES) b.features[f].stamped = complete(s, f) && features[f]?.stamped === true
    for (const bug of PLAYABLE_BUGS) if (b.features[BUGS[bug].feature].done > 0) b.bugs[bug] = bugs[bug] ?? 'absent'
    b.back = old.back.filter((x) => b.bugs[x] === 'hidden')
  }
  if (old.playtest) {
    const on = unfixedBugs(s)
    const known = on.filter((x) => bugsOf(s, BUGS[x].feature, 'known').includes(x))
    b.playtest = { ...old.playtest, tier: b.tier, bugs: on, known, sec: 0, showed: [], filed: [], kept: null, moments: 0, returned: [] }
  }
  // Nobody is told of the build as if it had just come out, and chat's look at it is fresh.
  s.inbox.tier = b.tier
  s.chat.tier = b.tier
  if (!b.played.includes(b.tier)) s.audience.tier = -1
}

/** A game that came out before it went to the shop (to 2026-12-31), in place: what the shop would have said that evening. */
export function toTheShop({ build: { launch } }: GameState): void {
  if (launch && launch.wishlists === undefined) Object.assign(launch, { ...comesOf(launch.viewers), playing: launch.playing, take: 0, release: 0 })
}

/**
 * A run saved before the receipt of the run was counted (to 2026-12-28), in place: it starts from what the save still shows, the
 * bugs of today's game that were found, the last test's fall and the day's best ball. What it cannot know the receipt leaves out.
 */
export function countBack(s: GameState): void {
  const { bugs, run, lastTest } = s.build
  run.bugs = BUG_IDS.filter((b) => (bugs[b] === 'known' || bugs[b] === 'fixed') && !gone(s, BUGS[b].feature)).length
  run.fall = lastTest?.longestFall ?? 0
  s.gacha.most = s.gacha.best?.amount ?? 0
}

/**
 * A save names some of what is going on by its id in content/, and those words are rewritten from version to version:
 * what this one no longer has is let go, in place, before anything looks it up. Without it a run saved over a wrong turn
 * since deleted was refused, or stopped the game when the turn's time came.
 */
export function letGo(s: GameState): void {
  leaveGone(s)
  const { inbox, chat } = s
  inbox.mail = inbox.mail.filter((m) => MAIL_BY_ID[m.def])
  inbox.deals = inbox.deals.filter((d) => MAIL_BY_ID[d.def])
  if (!inbox.mail.some((m) => m.id === inbox.open)) inbox.open = null
  if (!RAINBOW_VIEWERS.some((v) => v.id === chat.rainbow?.viewer)) chat.rainbow = null
  const visit = s.guests.visit
  const says = Object.values(GUEST_PARTS).flatMap((p) => [...p.hello, ...p.lines])
  if (visit && !says.some((l) => l.id === visit.open?.line)) visit.open = null
}
