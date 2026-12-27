// The call you are on, over the day: HR's video conference about the improvement plan, or your boss on the phone. The day
// stands still under it (sim job.call) until somebody hangs up.
// (user, 2026-12-22) "something that a few players will see at most! It's a little funny thing, not a core part of the gameplay!"
// (user, 2026-12-27) "I like the current pip scene!" It is finished: its size says nothing about how much it matters.
import { act, useGame } from '../store'
import { HrCall, PhoneCall, PlanNote as Note, PlanSheet as Sheet } from './drawn'
import { scriptOf } from './script'

export function CallScene() {
  const s = useGame()
  const script = scriptOf(s)
  if (!script) return null
  const end = () => act({ type: 'job/endCall' })
  return script.who === 'hr' ? <HrCall script={script} onEnd={end} /> : <PhoneCall script={script} onEnd={end} />
}

/** The plan's sheet for the morning brief, or null while there is no plan. */
export function PlanSheet() {
  const s = useGame()
  return s.job.plan ? <Sheet s={s} plan={s.job.plan} /> : null
}

/** The plan on the work laptop, or null while there is no plan. */
export function PlanNote() {
  const s = useGame()
  return s.job.plan ? <Note s={s} plan={s.job.plan} /> : null
}
