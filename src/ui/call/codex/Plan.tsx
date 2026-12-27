import { GOALS } from '../../../content/hr'
import { JOB_TUNING, PLAN_AT } from '../../../sim/systems/job'
import type { PlanGoal } from '../../../sim/types'
import { cx } from '../../kit'
import type { PlanProps } from '../look'
import { goalNeed, goalNow, looksOn, tooEarly } from '../script'
import './plan.css'

function Goal({ goal }: { goal: PlanGoal }) {
  const now = goalNow(goal)
  const early = tooEarly(goal)
  return (
    <div className={cx('cx-goal', early ? 'cx-early' : goal.onTrack ? 'cx-good' : 'cx-low')}>
      <div>{GOALS[goal.kind].ask}</div>
      <footer>
        <strong>{now === null ? '—' : `${now}%`} now</strong>
        <span>{goalNeed}% needed</span>
        <b>{early ? 'Too early' : goal.onTrack ? '✓ On track' : '✕ Off track'}</b>
      </footer>
    </div>
  )
}

function PlanCard({ s, plan, note = false }: PlanProps & { note?: boolean }) {
  const called = plan.stage === 'called'
  const probation = plan.stage === 'probation'
  const security = Math.round(s.job.security)
  const { count, pass } = JOB_TUNING.plan
  const clear = probation ? security > PLAN_AT : security >= pass
  const next = looksOn(plan)
  return (
    <section className={cx('cx-paper', note ? 'cx-note' : 'cx-sheet')} aria-label="Performance plan status">
      <header>
        {probation ? 'Probation' : called ? 'Conferral waiting' : 'Performance plan'}
        {plan.nth <= count && <span>Plan {plan.nth} of {count}</span>}
      </header>
      <div className="cx-security">
        Job security
        <b className={clear ? 'cx-good' : 'cx-low'}>{security}</b>
        {called ? 'now' : probation ? <>end above <strong>{PLAN_AT}</strong></> : <>need <strong>{pass}</strong></>}
      </div>
      {called ? (
        <div className="cx-notice">
          <b>Call in on Conferral</b>
          HR is waiting. Job security cannot fall until you call in.
        </div>
      ) : probation ? (
        <div className="cx-notice">
          <b>Each day through {next}</b>
          No goals. If job security is {PLAN_AT} or lower when the day ends, you lose your job.
        </div>
      ) : (
        <>
          <div className="cx-due">Review · {next}</div>
          {plan.goals.map(goal => <Goal key={goal.kind} goal={goal} />)}
        </>
      )}
    </section>
  )
}

export function PlanSheet(props: PlanProps) {
  return <PlanCard {...props} />
}

export function PlanNote(props: PlanProps) {
  return <PlanCard {...props} note />
}
