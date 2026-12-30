import { inPicture } from './camera'
import { COURSES, courseOf, floor, gapAt } from './course'
import { holds } from './faults'
import { inside, rolled } from './glitcheye'
import { lens } from './lens'
import { locked } from './menu'
import type { Bug, Shot, State } from './types'

/** The last picture. A bot looks at none: it gets what the whole stream would show. */
const picture = (s: State, shot?: Shot) => shot ?? lens()(s, 1054, 593)
/** The loose car is in it, from its bumper on: it comes down from above. */
function carShows(s: State, shot?: Shot) {
  const { car } = s
  if (!car) return false
  const c = courseOf(s)
  const now = picture(s, shot)
  return [-1.9, 1.9].some((d) => inPicture(now, c, car.x + d, floor(c, car.x) + car.y + 0.1))
}
/** So is one of the signs that stand by the planks (litter.ts), from its lower edge on, and near enough to be read. */
function signShows(s: State, shot?: Shot) {
  const c = courseOf(s)
  const now = picture(s, shot)
  return now.size < 20 && c.things.some((t) => t.kind === 'plank' && inPicture(now, c, t.x - 0.6, floor(c, t.x) + 1.3))
}

/**
 * The bugs, a line each: `works` once it can be switched on, and then `seen` says whether the picture shows it now. The
 * project never gets a bug that does not work, and a report counts only for one that is seen (builds/bugs.ts, mouse.ts).
 * What stands at a place of its own is seen when that place is in the picture `shot`. Whoever builds a bug changes its own line.
 */
export const BUGS: Record<Bug, { works: boolean; seen(s: State, shot?: Shot): boolean }> = {
  cubeWheel: { works: true, seen: () => true },
  // From here on it is no longer a wheel.
  cheeseShrinks: { works: true, seen: (s) => s.radius < 0.72 },
  mouseMissing: { works: true, seen: () => true },
  mouseWalks: { works: true, seen: (s) => s.walking > 0.3 },
  mouseGiant: { works: true, seen: () => true },
  // Further over than anybody ever was, or rolling on over nothing.
  cannotFall: { works: true, seen: (s) => Math.abs(s.lean) > 1.15 || (!s.air && !s.fall && s.on < 0 && gapAt(COURSES[s.course], s.x) !== undefined) },
  tipsAlone: { works: true, seen: (s) => s.odd.faint !== null && s.odd.faint > 0.35 },
  // The sign he holds up, or one of those that stand by the planks.
  jumpGone: { works: true, seen: (s, shot) => holds(s) > 0.5 || signShows(s, shot) },
  moonJump: { works: true, seen: (s) => s.odd.moon && s.height > s.odd.from + 2.8 },
  flamingos: { works: true, seen: () => true },
  carLoose: { works: true, seen: carShows },
  controlsFlip: { works: true, seen: (s) => Math.cos(rolled(s)) < 0 },
  cameraInside: { works: true, seen: (s) => inside(s) > 0.6 },
  squeakLoop: { works: true, seen: (s) => !s.menu },
  oldBuildOpens: { works: true, seen: (s) => s.menu?.kind === 'oldBuild' },
  pauseSoftlock: { works: true, seen: locked },
}
export const WORKING = (Object.keys(BUGS) as Bug[]).filter((b) => BUGS[b].works)
