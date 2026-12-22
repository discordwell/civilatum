// What the calls and the plan's papers are drawn from (drawn/).
import type { GameState, ImprovementPlan } from '../../sim/types'
import type { CallScript } from './script'

export interface CallProps {
  script: CallScript
  onEnd: () => void // the call is over: the day goes on
}
export interface PlanProps {
  s: GameState
  plan: ImprovementPlan
}
