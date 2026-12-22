// A bare stand-in until this look is drawn: every word and every button the look has to carry (../look.ts).
import { dueDay, askOf, progressOf } from '../script'
import type { CallProps, PlanProps } from '../look'
import { useCall } from '../useCall'
import { NO_QUESTIONS } from '../../../content/hr'

export function HrCall({ script, onEnd }: CallProps) {
  const c = useCall(script, onEnd)
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 60, background: '#1b1d22', color: '#fff', padding: 60, fontSize: 24 }} onClick={c.next}>
      <p>{c.line.who}: {c.said}</p>
      {c.line.slide === 'causes' && <ul>{script.causes.map((r, i) => <li key={r.cause}>{c.line.at === i ? '> ' : ''}{r.label} -{r.points}</li>)}</ul>}
      {c.line.slide === 'plan' && <ol>{script.goals.map((g) => <li key={g.kind}>{g.ask} +{g.points}</li>)}<li>{script.now} to {script.pass} by 5 PM {script.due}</li></ol>}
      {c.stage === 'questions' && script.questions.map((q, i) => <button key={q.ask} onClick={(e) => (e.stopPropagation(), c.ask(i))}>{i + 1} {q.ask}</button>)}
      {c.stage === 'questions' && <button onClick={(e) => (e.stopPropagation(), c.leave())}>{NO_QUESTIONS}</button>}
      {c.skip && <button onClick={(e) => (e.stopPropagation(), c.skip!())}>Skip</button>}
    </div>
  )
}

export function PhoneCall({ script, onEnd }: CallProps) {
  const c = useCall(script, onEnd)
  return (
    <div style={{ position: 'absolute', right: 40, top: 120, width: 420, zIndex: 60, background: '#111', color: '#fff', padding: 30, fontSize: 22 }} onClick={c.next}>
      <p>{c.said}</p>
    </div>
  )
}

function Plan({ s, plan }: PlanProps) {
  return (
    <div style={{ background: '#fff', color: '#111', padding: 12 }}>
      <b>Performance improvement plan</b>
      <p>{plan.stage === 'called' ? 'HR is waiting on Conferral.' : `${Math.round(s.job.security)} now, 40 by 5 PM ${dueDay(plan)}`}</p>
      {plan.stage === 'on' && <ul>{plan.goals.map((g) => <li key={g.kind}>{g.met ? 'done' : `${progressOf(g.kind, g.done)} of ${progressOf(g.kind, g.need)}`} {askOf(g.kind, g.need)}</li>)}</ul>}
    </div>
  )
}
export const PlanSheet = Plan
export const PlanNote = Plan
