import type { Spot, State, World } from '../../types'
import { exitBack, exitGoal, exitNames, exitStart } from '../../places/exit/line.hands'
import { trailBack, trailGoal, trailNames, trailStart } from '../../places/trail/line.hands'
import type { Goal } from './hands'

/** For the check: how each line is ridden. */
export const GOALS: Record<string, { names: readonly string[]; start: Spot; /** Where the way back up begins, for whoever has had so many bars. */ back: (got: number) => Spot; goal: (s: State, w: World) => Goal | null }> = {
  exit: { names: exitNames, start: exitStart, back: exitBack, goal: exitGoal },
  trail: { names: trailNames, start: trailStart, back: trailBack, goal: trailGoal },
}
