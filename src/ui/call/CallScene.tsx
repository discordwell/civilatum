// The call you are on, over the day: HR's video conference for the improvement plan, or your boss on the phone. The
// day stands still under it (sim job.call) until somebody hangs up. Two looks are being tried (?look=opus, ?look=codex).
import { act, useGame } from '../store'
import type { CallLook } from './look'
import { scriptOf } from './script'
import * as codex from './codex'
import * as opus from './opus'

const LOOKS: Record<string, CallLook> = { opus, codex }
const DEFAULT_LOOK = 'opus'

/** The look the page asked for. */
export function callLook(q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)): CallLook {
  return LOOKS[q.get('look') ?? DEFAULT_LOOK] ?? LOOKS[DEFAULT_LOOK]!
}
const look = callLook()

export function CallScene() {
  const s = useGame()
  const script = scriptOf(s)
  if (!script) return null
  const end = () => act({ type: 'job/endCall' })
  return script.who === 'hr' ? <look.HrCall script={script} onEnd={end} /> : <look.PhoneCall script={script} onEnd={end} />
}

/** The plan's sheet for the morning brief, or null while there is no plan. */
export function PlanSheet() {
  const s = useGame()
  return s.job.plan ? <look.PlanSheet s={s} plan={s.job.plan} /> : null
}

/** The plan on the work laptop, or null while there is no plan. */
export function PlanNote() {
  const s = useGame()
  return s.job.plan ? <look.PlanNote s={s} plan={s.job.plan} /> : null
}
