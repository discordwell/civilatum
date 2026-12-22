// The improvement plan where you live with it: a printout of HR's slides on the morning brief, and a window of it in the
// corner of the work laptop. How many are on track, which are not and by how much, and when she looks. Until you call
// in, it is Patrice, on camera, waiting. These are the game's own: they may say 40 and 20, as she never does.
import { GOALS, HR } from '../../../content/hr'
import { JOB_TUNING, PLAN_AT, hrCall } from '../../../sim/systems/job'
import type { ImprovementPlan, PlanGoal } from '../../../sim/types'
import { GovWindow, cx } from '../../kit'
import type { PlanProps } from '../look'
import { goalNeed, goalNow, looksOn, tooEarly } from '../script'
import type { Acting } from './acting'
import { PatriceVideo } from './PatriceRoom'
import './HrCall.css'
import './Plan.css'

const WAITING: Acting = { gaze: 'over', mood: 'flat', hands: 'folded' }
const { pass } = JOB_TUNING.plan

export function PlanSheet({ s, plan }: PlanProps) {
  if (plan.stage === 'called')
    return (
      <section className="pl pl-sheet pl-called" aria-label="Performance improvement plan">
        <Waiting nth={plan.nth} />
        <h2>{HR.first} is waiting</h2>
        <p>HR is on Conferral. Nothing goes on your record until you call in.</p>
      </section>
    )
  const now = hrCall(s) === 'review'
  return (
    <section className={cx('pl pl-sheet', plan.stage === 'probation' && 'pl-calm')} aria-label="Performance improvement plan">
      <header>
        <svg viewBox="0 0 320 76" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0 H320 V52 C230 84 120 44 0 72 Z" className="pl-band" />
          <path d="M0 72 C120 44 230 84 320 52 V58 C230 92 120 50 0 78 Z" className="pl-swoosh" />
        </svg>
        <h2>{plan.stage === 'probation' ? 'Probation' : 'Improvement plan'}</h2>
      </header>
      <OnTrack plan={plan} />
      <ul>
        {plan.goals.map((g) => (
          <Goal key={g.kind} g={g} text={GOALS[g.kind].ask} />
        ))}
      </ul>
      <footer className={cx(now && 'pl-now')}>
        <b>{plan.stage === 'probation' ? `Until ${looksOn(plan)}` : now ? `${HR.first} is waiting` : looksOn(plan)}</b>
        <span>{plan.stage === 'probation' ? `Stay above ${PLAN_AT}` : `Job security ${pass}`}</span>
      </footer>
    </section>
  )
}

export function PlanNote({ plan }: PlanProps) {
  const called = plan.stage === 'called'
  const probation = plan.stage === 'probation'
  return (
    <GovWindow className={cx('pl pl-note', probation && 'pl-calm')} title={probation ? 'HR: Probation' : 'HR: Improvement plan'} controls={false} ring={called ? 'warn' : undefined}>
      {called ? (
        <div className="pl-called">
          <Waiting nth={plan.nth} />
          <h2>{HR.first} is waiting</h2>
        </div>
      ) : (
        <>
          <ul>
            {plan.goals.map((g) => (
              <Goal key={g.kind} g={g} text={GOALS[g.kind].short} title={GOALS[g.kind].ask} />
            ))}
          </ul>
          <footer>
            {probation ? 'Until ' : ''}
            <b>{looksOn(plan)}</b>
            {probation ? `, above ${PLAN_AT}` : `, ${pass} needed`}
          </footer>
        </>
      )}
    </GovWindow>
  )
}

function OnTrack({ plan }: { plan: ImprovementPlan }) {
  const on = plan.goals.filter((g) => g.onTrack).length
  return (
    <p className="pl-sum">
      <b>
        {on} of {plan.goals.length}
      </b>{' '}
      on track
    </p>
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

/** One goal: the share so far, on a bar with a mark where it has to be. */
function Goal({ g, text, title }: { g: PlanGoal; text: string; title?: string }) {
  const early = tooEarly(g)
  const now = goalNow(g) ?? 0
  const state = early ? 'pl-early' : g.onTrack ? 'pl-met' : 'pl-short'
  return (
    <li className={state} title={title}>
      <Badge g={g} early={early} />
      <span className="pl-ask">{text}</span>
      <b className="pl-count">{early ? '' : `${now}%`}</b>
      <i className="pl-bar" style={{ ['--v' as string]: `${early ? 0 : now}%`, ['--need' as string]: `${goalNeed}%` }} />
      <em>{early ? 'Too early to say' : g.onTrack ? 'On track' : `Needs ${goalNeed}%`}</em>
    </li>
  )
}

function Badge({ g, early }: { g: PlanGoal; early: boolean }) {
  return (
    <svg className="pl-badge" viewBox="0 0 24 24" role="img" aria-label={early ? 'Too early to say' : g.onTrack ? 'On track' : 'Not on track'}>
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <path d={early ? 'M6.5 12 h0.1 M12 12 h0.1 M17.5 12 h0.1' : g.onTrack ? 'M6 12.6 L10.4 17 L18 7.6' : 'M7.6 7.6 L16.4 16.4 M16.4 7.6 L7.6 16.4'} fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
