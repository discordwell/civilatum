// Runs saved before the mouse (SAVE_VERSION 2, to 2026-12-27) were built on another ladder: seven tiers and fifteen
// features, all of them cars. They go on in the new order, at the same points. (user, 2026-12-19) "you can pretty much
// always recover your run, at least for now".
import { BUGS, BUILDS, CAR_FEATURES, PIVOT, PLAYABLE_BUGS } from '../builds'
import type { BuildId } from '../builds'
import { createGame } from './core'
import { leaveGone } from './systems/agents'
import { bugsOf, buildTo, complete, unfixedBugs } from './systems/build'
import type { BugStatus, FeatureState } from './systems/build/types'
import type { GameState } from './types'

/** The version of the saves this reads. */
export const OLD_LADDER = 2

/** The old ladder's builds by tier, by the name each has now: what chat has seen played. */
const OLD_BUILDS: readonly BuildId[] = ['baseplate', 'carGame', 'coneRally', 'flipLot', 'trailWest', 'lastExit', 'lastExit']

/** Put an old run on the new ladder, in place. A playtest that was running starts over on the build the points give. */
export function toNewLadder(s: GameState): void {
  const old = s.build
  const features = old.features as Record<string, FeatureState | undefined>
  const bugs = old.bugs as Record<string, BugStatus | undefined>
  const polish = Object.values(features).reduce((a, f) => a + (f?.polishSum ?? 0), 0) / Math.max(1, old.points)
  s.version = createGame(s.seed).version
  s.build = createGame(s.seed).build
  buildTo(s, old.points, polish)
  const b = s.build
  b.published = old.published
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
  leaveGone(s)
  // Nobody is told of the build as if it had just come out, and chat's look at it is fresh.
  s.inbox.tier = b.tier
  s.chat.tier = b.tier
  if (!b.played.includes(b.tier)) s.audience.tier = -1
}
