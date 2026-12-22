// The slides and the plan's sheet with nothing drawn: every word and number a look has to carry, for a look that has not
// drawn one yet (../look.ts). Nothing here is the design.
import { DECK, GOALS } from '../../content/hr'
import { PLAN_AT } from '../../sim/systems/job'
import type { PlanProps } from './look'
import { goalNeed, goalNow, looksOn, tooEarly } from './script'
import type { CallLine, CallScript } from './script'

const COLOR = { then: '#4b9b4b', now: '#c0392b', ask: '#e2b714', today: '#5b7bb0' }

export function BareSlide({ script, line }: { script: CallScript; line: CallLine }) {
  const { slide, at } = line
  if (!slide) return null
  return (
    <div style={{ background: '#fff', color: '#222', padding: 32, height: '100%', boxSizing: 'border-box', fontSize: 22 }}>
      <h2>{DECK.titles[slide]}</h2>
      {(slide === 'title' || slide === 'thanks') && <p>{DECK.employee}</p>}
      {slide === 'chart' && (
        <div style={{ display: 'flex', gap: 40, alignItems: 'flex-end', height: 380 }}>
          {script.bars.map((b, i) => (
            <div key={i} style={{ width: 170, textAlign: 'center', visibility: at === null || i <= at ? 'visible' : 'hidden' }}>
              {b.label}
              <div style={{ height: 280 * b.level, background: COLOR[b.tone] }} />
              {b.when}
            </div>
          ))}
        </div>
      )}
      {slide === 'pie' && script.slices.map((x, i) => <p key={x.label} style={{ opacity: at === null || at === i ? 1 : 0.4 }}>{'#'.repeat(Math.max(1, Math.round(x.share * 40)))} {x.label}</p>)}
      {(slide === 'goals' || slide === 'results') &&
        script.goals.map((g, i) => (
          <p key={g.kind} style={{ opacity: at === null || at === i ? 1 : 0.4 }}>
            {g.ask}. {DECK.you}: {g.you === null ? 'nothing on file' : `${g.you}%`}. {DECK.need}: {g.need}%{g.met === null ? '' : g.met ? ' (yes)' : ' (no)'}
          </p>
        ))}
      {slide === 'next' && script.review && <p>{script.review.day}, {script.review.time}</p>}
    </div>
  )
}

export function BarePlan({ s, plan }: PlanProps) {
  return (
    <div style={{ background: '#fff', color: '#111', padding: 12 }}>
      <b>{plan.stage === 'probation' ? 'Probation' : 'Performance improvement plan'}</b>
      <p>{plan.stage === 'called' ? 'HR is waiting on Conferral.' : plan.stage === 'on' ? `${Math.round(s.job.security)} now. HR looks ${looksOn(plan)}` : `Every day has to end above ${PLAN_AT}, through ${looksOn(plan)}`}</p>
      {plan.stage === 'on' && <ul>{plan.goals.map((g) => <li key={g.kind}>{GOALS[g.kind].short}: {tooEarly(g) ? 'too early to say' : `${goalNow(g)}% of ${goalNeed}%`}{g.onTrack ? ', on track' : ''}</li>)}</ul>}
    </div>
  )
}
