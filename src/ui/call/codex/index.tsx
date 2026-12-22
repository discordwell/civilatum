// A bare stand-in until this look is merged: every word and every button the look has to carry (../look.ts).
import { BarePlan, BareSlide } from '../bare'
import type { CallProps } from '../look'
import { useCall } from '../useCall'
import { NO_QUESTIONS } from '../../../content/hr'

export function HrCall({ script, onEnd }: CallProps) {
  const c = useCall(script, onEnd)
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 60, background: '#1b1d22', color: '#fff', padding: 60, fontSize: 24 }} onClick={c.next}>
      <p>{c.line.who}: {c.said}</p>
      {c.stage !== 'joining' && <BareSlide script={script} line={c.line} />}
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

export const PlanSheet = BarePlan
export const PlanNote = BarePlan
