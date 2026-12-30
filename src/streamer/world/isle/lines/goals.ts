import type { Spot, State, World } from '../../types'
import { exitGoal, exitNames, exitStart } from '../../places/exit/line.hands'
import { trailGoal, trailNames, trailStart } from '../../places/trail/line.hands'
import type { Goal } from './hands'

/** For the check: how each line is ridden. */
export const GOALS: Record<string, { names: readonly string[]; start: Spot; goal: (s: State, w: World) => Goal | null }> = {
  exit: { names: exitNames, start: exitStart, goal: exitGoal },
  trail: { names: trailNames, start: trailStart, goal: trailGoal },
}
