// What one look of the calls and the plan has to draw. Two are being tried side by side (opus/, codex/); CallScene
// picks one (?look=opus, ?look=codex).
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
export interface CallLook {
  /** The video conference with HR: the whole 1440x900 board, over everything. */
  HrCall: (p: CallProps) => JSX.Element
  /** Your boss on the phone: over the day, wherever you are. */
  PhoneCall: (p: CallProps) => JSX.Element
  /** HR is waiting, or the plan is on: the sheet on the morning brief, in the tip's place (BriefScreen's side column). */
  PlanSheet: (p: PlanProps) => JSX.Element
  /** The same on the work laptop during the day, where a player sees at a glance how far each change has come. */
  PlanNote: (p: PlanProps) => JSX.Element
}
