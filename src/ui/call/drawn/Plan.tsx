// The improvement plan where you live with it: a printout of HR's slides on the morning brief, and a window in the corner
// of the work laptop. How many are on track, which are not and by how much, and when she looks. Until you call in, it is
// Patrice, on camera, waiting. On probation there are no goals any more, only the line to stay above: (user, 2026-12-22)
// "The three goals end once the pip is over." These are the game's own: they may say 40 and 20, as she never does.
import { GOALS, HR } from '../../../content/hr'
import { JOB_TUNING, PLAN_AT, hrCall } from '../../../sim/systems/job'
import type { GameState, ImprovementPlan, PlanGoal } from '../../../sim/types'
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
  const probation = plan.stage === 'probation'
  return (
    <section className={cx('pl pl-sheet', probation && 'pl-calm')} aria-label="Performance improvement plan">
      <header>
        <svg viewBox="0 0 320 76" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0 H320 V52 C230 84 120 44 0 72 Z" className="pl-band" />
          <path d="M0 72 C120 44 230 84 320 52 V58 C230 92 120 50 0 78 Z" className="pl-swoosh" />
        </svg>
        <h2>{probation ? 'Probation' : 'Improvement plan'}</h2>
      </header>
      {probation ? (
        <Line s={s} />
      ) : (
        <>
          <OnTrack plan={plan} />
          <ul>
            {plan.goals.map((g) => (
              <Goal key={g.kind} g={g} text={GOALS[g.kind].ask} />
            ))}
          </ul>
        </>
      )}
      <footer className={cx(now && 'pl-now')}>
        <b>{probation ? `Until ${looksOn(plan)}` : now ? `${HR.first} is waiting` : looksOn(plan)}</b>
        <span>{probation ? daysLeft(s, plan) : `Job security ${pass}`}</span>
      </footer>
    </section>
  )
}

export function PlanNote({ s, plan }: PlanProps) {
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
          {probation ? (
            <Line s={s} />
          ) : (
            <ul>
              {plan.goals.map((g) => (
                <Goal key={g.kind} g={g} text={GOALS[g.kind].short} title={GOALS[g.kind].ask} />
              ))}
            </ul>
          )}
          <footer>
            {probation ? 'Until ' : ''}
            <b>{looksOn(plan)}</b>, {probation ? daysLeft(s, plan) : `${pass} needed`}
          </footer>
        </>
      )}
    </GovWindow>
  )
}

/** How many more days she looks at the end of, today's the first. */
function daysLeft(s: GameState, plan: ImprovementPlan): string {
  const n = Math.max(1, (plan.until ?? s.clock.day) - s.clock.day + 1)
  return n === 1 ? 'last day' : `${n} days left`
}

/** Probation: job security, and the line it may not be at when the day ends. */
function Line({ s }: { s: GameState }) {
  const now = Math.round(s.job.security)
  const low = now <= PLAN_AT
  return (
    <div className={cx('pl-line', low ? 'pl-short' : 'pl-met')}>
      <span>Job security</span>
      <b>{now}</b>
      <i className="pl-bar" style={{ ['--v' as string]: `${now}%`, ['--need' as string]: `${PLAN_AT}%` }} />
      <p>{low ? `Get above ${PLAN_AT} before the day ends` : `Stay above ${PLAN_AT} when the day ends`}</p>
    </div>
  )
}

function OnTrack({ plan }: { plan: ImprovementPlan }) {
  if (plan.goals.every(tooEarly)) return <p className="pl-sum pl-early">Too early to say</p>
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

/** One goal: the share so far, on a bar with a mark where it has to be. In gray until she has had her first look. */
function Goal({ g, text, title }: { g: PlanGoal; text: string; title?: string }) {
  const early = tooEarly(g)
  const now = goalNow(g) // null: none of it yet
  const state = early ? 'pl-early' : g.onTrack ? 'pl-met' : 'pl-short'
  return (
    <li className={state} title={title}>
      <Badge g={g} early={early} />
      <span className="pl-ask">{text}</span>
      <b className="pl-count">{now === null ? '-' : `${now}%`}</b>
      <i className="pl-bar" style={{ ['--v' as string]: `${now ?? 0}%`, ['--need' as string]: `${goalNeed}%` }} />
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
