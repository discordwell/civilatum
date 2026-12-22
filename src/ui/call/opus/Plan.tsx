// The improvement plan where you live with it: HR's form on the morning brief, and a window of it in the corner of the
// work laptop. Until you call in, it is Patrice, on camera, waiting.
import { GOALS, HR } from '../../../content/hr'
import type { PlanGoal } from '../../../sim/types'
import { GovWindow, cx } from '../../kit'
import type { PlanProps } from '../look'
import { goalNeed, goalNow, looksOn, tooEarly } from '../script'
import type { Acting } from './acting'
import { PatriceVideo } from './PatriceRoom'
import './HrCall.css'
import './Plan.css'

const WAITING: Acting = { gaze: 'over', mood: 'flat', hands: 'folded' }

export function PlanSheet({ plan }: PlanProps) {
  if (plan.stage === 'called')
    return (
      <section className="pl pl-sheet pl-called" aria-label="Performance improvement plan">
        <Waiting nth={plan.nth} />
        <h2>{HR.first} is waiting</h2>
        <p>HR is on Conferral. Nothing goes on your record until you call in.</p>
      </section>
    )
  return (
    <section className="pl pl-sheet" aria-label="Performance improvement plan">
      <header>
        <h2>{plan.stage === 'probation' ? 'Probation' : 'Improvement plan'}</h2>
        <span>{looksOn(plan)}</span>
      </header>
      <ul>
        {plan.goals.map((g) => (
          <li key={g.kind} className={cx(g.onTrack && 'pl-met')}>
            <Box met={g.onTrack} />
            <span className="pl-ask">{GOALS[g.kind].ask}</span>
            <Progress g={g} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PlanNote({ plan }: PlanProps) {
  const called = plan.stage === 'called'
  return (
    <GovWindow className="pl pl-note" title={plan.stage === 'probation' ? 'HR: Probation' : 'HR: Improvement plan'} controls={false} ring={called ? 'warn' : undefined}>
      {called ? (
        <div className="pl-called">
          <Waiting nth={plan.nth} />
          <h2>{HR.first} is waiting</h2>
        </div>
      ) : (
        <ul>
          {plan.goals.map((g) => (
            <li key={g.kind} className={cx(g.onTrack && 'pl-met')} title={GOALS[g.kind].ask}>
              <Box met={g.onTrack} />
              <span className="pl-ask">{GOALS[g.kind].short}</span>
              <Progress g={g} />
            </li>
          ))}
        </ul>
      )}
    </GovWindow>
  )
}

function Waiting({ nth }: { nth: number }) {
  return (
    <div className="pl-camera">
      <PatriceVideo acting={WAITING} viseme="rest" nth={nth} />
      <i>Live</i>
    </div>
  )
}

function Progress({ g }: { g: PlanGoal }) {
  const now = goalNow(g) ?? 0
  return (
    <>
      <em className="pl-count">
        {tooEarly(g) ? '...' : `${now}%`}
        <small> of {goalNeed}%</small>
      </em>
      <i className="pl-bar" style={{ ['--v' as string]: now / 100 }} />
    </>
  )
}

function Box({ met }: { met: boolean }) {
  return (
    <svg className="pl-box" viewBox="0 0 24 24" aria-label={met ? 'On track' : 'Not on track'}>
      <rect x="2" y="4" width="18" height="18" fill={met ? '#d9ecd9' : '#fff'} stroke="currentColor" strokeWidth="2.4" />
      {met && <path d="M5.5 12.5 L10 17.5 L21.5 2.5" fill="none" stroke="#2e7d32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}
