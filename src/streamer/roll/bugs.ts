import { COURSES, courseOf, gapAt } from './course'
import { inside, rolled } from './glitcheye'
import { locked } from './menu'
import type { Bug, State } from './types'

/**
 * The bugs, a line each: `works` once it can be switched on, and then `seen` says whether the picture shows it now. The
 * project never gets a bug that does not work, and a report counts only for one that is seen (builds/bugs.ts, mouse.ts).
 * Whoever builds a bug changes its own line.
 */
export const BUGS: Record<Bug, { works: boolean; seen(s: State): boolean }> = {
  cubeWheel: { works: true, seen: () => true },
  // From here on it is no longer a wheel.
  cheeseShrinks: { works: true, seen: (s) => s.radius < 0.72 },
  mouseMissing: { works: true, seen: () => true },
  mouseWalks: { works: true, seen: (s) => s.walking > 0.3 },
  mouseGiant: { works: true, seen: () => true },
  // Further over than anybody ever was, or rolling on over nothing.
  cannotFall: { works: true, seen: (s) => Math.abs(s.lean) > 1.15 || (!s.air && !s.fall && s.on < 0 && gapAt(COURSES[s.course], s.x) !== undefined) },
  tipsAlone: { works: true, seen: (s) => s.odd.faint !== null && s.odd.faint > 0.35 },
  // The sign he jumped up, or one of those that stand by the planks.
  jumpGone: { works: true, seen: (s) => s.tick - s.odd.nope < 132 || courseOf(s).things.some((t) => t.kind === 'plank' && t.x > s.x - 3 && t.x < s.x + 10) },
  moonJump: { works: true, seen: (s) => s.odd.moon && s.height > s.odd.from + 2.8 },
  flamingos: { works: true, seen: () => true },
  carLoose: { works: true, seen: (s) => s.car !== null && s.car.x > s.x - 4 && s.car.x < s.x + 9 },
  controlsFlip: { works: true, seen: (s) => Math.cos(rolled(s)) < 0 },
  cameraInside: { works: true, seen: (s) => inside(s) > 0.6 },
  squeakLoop: { works: true, seen: (s) => !s.menu },
  oldBuildOpens: { works: true, seen: (s) => s.menu?.kind === 'oldBuild' },
  pauseSoftlock: { works: true, seen: locked },
}
export const WORKING = (Object.keys(BUGS) as Bug[]).filter((b) => BUGS[b].works)
