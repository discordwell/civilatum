// The improvement plan where you live with it: HR's form on the morning brief, and a window of it in the corner of the
// work laptop. The same order in both: how far you are from 40 and by when, which boxes are ticked, how far the others
// are. Until you call in, it is Patrice, on camera, waiting.
import { HR } from '../../../content/hr'
import { JOB_TUNING } from '../../../sim/systems/job'
import type { GoalKind, PlanGoal } from '../../../sim/types'
import { GovWindow, cx } from '../../kit'
import type { PlanProps } from '../look'
import { askOf, dueDay, progressOf } from '../script'
import type { Acting } from './acting'
import { PatriceVideo } from './PatriceRoom'
import './HrCall.css'
import './Plan.css'

const WAITING: Acting = { gaze: 'over', mood: 'flat', hands: 'folded' }
const pass = JOB_TUNING.boss.offPip

export function PlanSheet({ s, plan }: PlanProps) {
  const now = Math.round(s.job.security)
  if (plan.stage === 'called')
    return (
      <section className="pl pl-sheet pl-called" aria-label="Performance improvement plan">
        <Waiting nth={plan.nth} />
        <h2>{HR.first} is waiting</h2>
        <p>
          HR is on Conferral. Your job security is held at <b>{now}</b> until you call in.
        </p>
      </section>
    )
  return (
    <section className="pl pl-sheet" aria-label="Performance improvement plan">
      <header>
        <h2>Improvement plan</h2>
        <span>HC-207</span>
      </header>
      <Target now={now} due={dueDay(plan)} />
      <ul>
        {plan.goals.map((g) => (
          <li key={g.kind} className={cx(g.met && 'pl-met')}>
            <Box met={g.met} />
            <span className="pl-ask">{askOf(g.kind, g.need)}</span>
            {g.met ? <b>+{JOB_TUNING.plan.boost}</b> : <Progress g={g} />}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PlanNote({ s, plan }: PlanProps) {
  const now = Math.round(s.job.security)
  const called = plan.stage === 'called'
  return (
    <GovWindow className="pl pl-note" title="HR: Improvement plan" controls={false} ring={called ? 'warn' : undefined}>
      {called ? (
        <div className="pl-called">
          <Waiting nth={plan.nth} />
          <h2>{HR.first} is waiting</h2>
          <p>
            Held at <b>{now}</b> until you call in
          </p>
        </div>
      ) : (
        <>
          <Target now={now} due={dueDay(plan)} />
          <ul>
            {plan.goals.map((g) => (
              <li key={g.kind} className={cx(g.met && 'pl-met')} title={askOf(g.kind, g.need)}>
                <Box met={g.met} />
                <span className="pl-ask">{SHORT[g.kind]}</span>
                {g.met ? <b>+{JOB_TUNING.plan.boost}</b> : <Progress g={g} />}
              </li>
            ))}
          </ul>
        </>
      )}
    </GovWindow>
  )
}

/** The changes at a glance: the whole of each is on the brief and in the row's title. */
const SHORT: Record<GoalKind, string> = {
  away: 'Not Away',
  mail: 'Emails on time',
  chat: 'Chats answered',
  meetings: 'Meetings attended',
  mistakes: 'Right calls in a row',
  systems: 'Break-ins stopped',
}

function Waiting({ nth }: { nth: number }) {
  return (
    <div className="pl-camera">
      <PatriceVideo acting={WAITING} viseme="rest" nth={nth} />
      <i>Live</i>
    </div>
  )
}

function Target({ now, due }: { now: number; due: string }) {
  return (
    <div className="pl-target">
      <p>
        <b>{now}</b>
        <span>
          needs <em>{pass}</em>
          <br />
          by 5 PM {due}
        </span>
      </p>
      <i style={{ ['--now' as string]: now / 100, ['--pass' as string]: pass / 100 }} />
    </div>
  )
}

function Progress({ g }: { g: PlanGoal }) {
  return (
    <>
      <em className="pl-count">
        {progressOf(g.kind, g.done)}
        <small> of {progressOf(g.kind, g.need)}</small>
      </em>
      <i className="pl-bar" style={{ ['--v' as string]: Math.min(1, g.done / g.need) }} />
    </>
  )
}

function Box({ met }: { met: boolean }) {
  return (
    <svg className="pl-box" viewBox="0 0 24 24" aria-label={met ? 'Made' : 'Not yet'}>
      <rect x="2" y="4" width="18" height="18" fill={met ? '#d9ecd9' : '#fff'} stroke="currentColor" strokeWidth="2.4" />
      {met && <path d="M5.5 12.5 L10 17.5 L21.5 2.5" fill="none" stroke="#2e7d32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}
