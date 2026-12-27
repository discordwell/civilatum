// The call you are on, over the day: HR's video conference about the improvement plan, or your boss on the phone. The day
// stands still under it (sim job.call) until somebody hangs up.
// (user, 2026-12-22) "something that a few players will see at most! It's a little funny thing, not a core part of the gameplay!"
// Two looks of it are finished: drawn/, and codex/ on ?look=codex. When the owner has picked one the other is deleted. It is no
// place to start new work, and its size says nothing about how much it matters.
import { act, useGame } from '../store'
import * as codex from './codex'
import * as drawn from './drawn'
import { scriptOf } from './script'

const LOOK = new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('look') === 'codex' ? codex : drawn

export function CallScene() {
  const s = useGame()
  const script = scriptOf(s)
  if (!script) return null
  const end = () => act({ type: 'job/endCall' })
  return script.who === 'hr' ? <LOOK.HrCall script={script} onEnd={end} /> : <LOOK.PhoneCall script={script} onEnd={end} />
}

/** The plan's sheet for the morning brief, or null while there is no plan. */
export function PlanSheet() {
  const s = useGame()
  return s.job.plan ? <LOOK.PlanSheet s={s} plan={s.job.plan} /> : null
}

/** The plan on the work laptop, or null while there is no plan. */
export function PlanNote() {
  const s = useGame()
  return s.job.plan ? <LOOK.PlanNote s={s} plan={s.job.plan} /> : null
}
