import { locked } from './menu'
import type { Bug, State } from './types'

/**
 * The bugs, a line each: `works` once it can be switched on, and then `seen` says whether the picture shows it now. The
 * project never gets a bug that does not work, and a report counts only for one that is seen (builds/bugs.ts, mouse.ts).
 * Whoever builds a bug changes its own line.
 */
export const BUGS: Record<Bug, { works: boolean; seen(s: State): boolean }> = {
  cubeWheel: { works: true, seen: () => true },
  cheeseShrinks: { works: false, seen: () => true },
  mouseMissing: { works: true, seen: () => true },
  mouseWalks: { works: true, seen: (s) => s.walking > 0.3 && !s.bugs.includes('mouseMissing') },
  mouseGiant: { works: false, seen: () => true },
  cannotFall: { works: false, seen: () => true },
  tipsAlone: { works: false, seen: () => true },
  jumpGone: { works: false, seen: () => true },
  moonJump: { works: false, seen: () => true },
  flamingos: { works: false, seen: () => true },
  carLoose: { works: false, seen: () => true },
  controlsFlip: { works: false, seen: () => true },
  cameraInside: { works: false, seen: () => true },
  squeakLoop: { works: true, seen: (s) => !s.menu },
  oldBuildOpens: { works: true, seen: (s) => s.menu?.kind === 'oldBuild' },
  pauseSoftlock: { works: true, seen: locked },
}
export const WORKING = (Object.keys(BUGS) as Bug[]).filter((b) => BUGS[b].works)
