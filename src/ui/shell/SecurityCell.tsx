// Job security in the top bar: how it stands, where HR needs it, which of her goals are on track, and every change to it
// as it happens. (user, 2026-12-22) "The game can show you your score moving in real time, like if you screw something up
// or get it right." It is the one place that says how much: over the thing you did, the work laptop says how well
// (work/PopTag.tsx).
import { useEffect, useRef } from 'react'
import { GOALS } from '../../content/hr'
import { JOB_TUNING, PLAN_AT, awayTakesGoal, hrWaits, reviewAt } from '../../sim/systems/job'
import type { GameState, GoalKind, ImprovementPlan, PlanGoal } from '../../sim/types'
import { fmtClock, weekdayOf } from '../../sim/util'
import { goalNeed, goalNow, tooEarly } from '../call/script'
import { Meter, NumberPop, cx, signed } from '../kit'
import { onEvents } from '../store'
import { SHOW_MS, forget, hear, noChanges, sizeOf, wordsOf } from './changes'
import type { AwayRun, Change, Changes } from './changes'
import { JoltCell } from './JoltCell'
import { securityWord } from './model'
import './SecurityCell.css'

/** The changes to show now. The cell draws on every tick, so what is over goes by itself. */
function useChanges(): Changes {
  const changes = useRef(noChanges())
  useEffect(() => onEvents((ev) => hear(changes.current, ev, performance.now())), [])
  forget(changes.current, performance.now())
  return changes.current
}

export function SecurityCell({ s }: { s: GameState }) {
  const sec = s.job.security
  const { word, tone } = securityWord(sec)
  const { rows, away } = useChanges()
  const goals = hrWaits(s) ? [] : (s.job.plan?.goals ?? [])
  return (
    <JoltCell value={sec} min={1.5} upIs="good" className={cx('hud-meter-cell hud-security', `hud-sec-${tone}`)}>
      <span className="hud-label">
        <span>Job security</span>
        {goals.length > 0 ? <GoalLights s={s} goals={goals} /> : <b className={cx('hud-word', `hud-word-${tone}`)}>{word}</b>}
      </span>
      <Meter value={sec / 100} tone={sec >= 40 ? 'good' : sec >= 20 ? 'warn' : 'alarm'} label="Job security" marks={planMarks(s)} />
      <span className="hud-sub">
        <span className="hud-sub-num">
          <NumberPop value={Math.round(sec)} at="none" />
        </span>
        <Note s={s} away={away} />
      </span>
      <ChangeRows rows={rows} />
    </JoltCell>
  )
}

/** Hung from the bar's lower edge, over the frame of either laptop and the wall of a room: never over what you work on. */
function ChangeRows({ rows }: { rows: readonly Change[] }) {
  return (
    <span className="sec-changes" aria-hidden="true" style={{ ['--show' as string]: `${SHOW_MS}ms` }}>
      {rows.map((r, i) => (
        <span key={r.id} className={cx('sec-change', r.delta > 0 ? 'sec-good' : 'sec-bad', Math.abs(r.delta) >= BIG && 'sec-big')} style={{ ['--row' as string]: i }}>
          <b>{signed(r.delta, sizeOf)}</b> {wordsOf(r)}
        </span>
      ))}
    </span>
  )
}
/** A change that moves the bar where you can see it. */
const BIG = 5

const PASS_MARK = [{ at: JOB_TUNING.plan.pass / 100 }]
const PROBATION_MARK = [{ at: PLAN_AT / 100, tone: 'bad' as const }]
/** Where job security has to be with a file open: up to here at HR's second meeting, and above here every night of probation. */
const planMarks = (s: GameState) => (!s.job.plan ? undefined : s.job.plan.stage === 'probation' ? PROBATION_MARK : PASS_MARK)

/**
 * The line under the meter: what being Away has taken so far, while you are gone and for a moment after. Else, with HR's
 * file open, when she looks: her second meeting (where it has to be is the mark on the meter), or the end of probation.
 * Else the last review.
 */
function Note({ s, away }: { s: GameState; away: AwayRun | null }) {
  const plan = s.job.plan
  if (hrWaits(s)) return <span className="hud-neg">HR is waiting</span> // over Away, which costs nothing until you call in
  if (away && away.total < 0)
    return (
      <span key={String(away.back)} className={cx('sec-away', away.back !== null && 'sec-away-back')}>
        <b>{signed(away.total, (x) => x.toFixed(1))}</b> Away
      </span>
    )
  const gone = s.work.presence === 'away'
  if (!plan) return gone ? <span className="hud-neg">You show as Away</span> : <span>Last review {s.job.lastGrade}</span>
  return (
    <span className="sec-looks">
      {gone && <b className="hud-neg">Away, </b>}
      {looksShort(s, plan, gone)}
    </span>
  )
}

/** When she looks, in the room there is: "40 by Friday", on the day "40 by 2:05"; "Probation to Thu". */
function looksShort(s: GameState, plan: ImprovementPlan, gone: boolean): string {
  const at = reviewAt(plan)
  if (at) {
    const when = at.day === s.clock.day ? fmtClock(at.minute).split(' ')[0] : gone ? weekdayOf(at.day).slice(0, 3) : weekdayOf(at.day)
    return `${JOB_TUNING.plan.pass} by ${when}`
  }
  if (gone) return 'on probation'
  return plan.until === s.clock.day ? 'Probation, last day' : `Probation to ${weekdayOf(plan.until!).slice(0, 3)}`
}

/**
 * HR's goals as lights, up to her second meeting: lit is on track and counts, the outline alone is how it goes so far,
 * green or red, faint with nothing to go by. (user, 2026-12-22) "If you're on track to complete it, then you get the points and you immediately lose them again when you're
 * off track." They are lost at the home laptop, where only this bar tells you, so being available flickers for its last
 * hour before it goes. They have the place of the meter's word: how it stands is the mark on it.
 */
function GoalLights({ s, goals }: { s: GameState; goals: readonly PlanGoal[] }) {
  return (
    <span className="sec-goals" role="img" aria-label={`${goals.filter((g) => g.onTrack).length} of ${goals.length} goals on track`}>
      {goals.map((g) => (
        <i
          key={`${g.kind} ${g.onTrack}`}
          className={cx('sec-goal', g.onTrack ? 'sec-lit' : g.went.all > 0 && (g.went.ok >= JOB_TUNING.plan.need * g.went.all ? 'sec-so-far' : 'sec-off'), awayTakesGoal(s, g) && 'sec-going')}
          title={`${GOALS[g.kind].short}: ${goalNow(g) ?? 0}% of ${goalNeed}%, ${tooEarly(g) ? 'too early to say' : g.onTrack ? 'on track' : 'off track'}`}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d={GLYPH[g.kind]} />
          </svg>
        </i>
      ))}
    </span>
  )
}

const GLYPH: Record<GoalKind, string> = {
  away: 'M8 2.4a2.9 2.9 0 1 1 0 5.8 2.9 2.9 0 0 1 0-5.8ZM2.6 13.6c0-3 2.4-4.6 5.4-4.6s5.4 1.6 5.4 4.6Z', // somebody there
  mail: 'M2 4.1h12L8 8.7ZM2 5.7l6 4.6 6-4.6v6.4H2Z',
  chat: 'M2.2 3h11.6v7.6H8.4L4.8 13.8v-3.2H2.2Z',
  meetings: 'M1.8 4.4h8v7.2h-8ZM10.9 7l3.5-2.3v6.6L10.9 9Z', // a camera
  mistakes: 'M2.2 8.5 4 6.7l2.7 2.7L12 3.9l1.8 1.8-7.1 7.2Z', // a right one
  systems: 'M8 1.8l5.4 1.9v4c0 3.2-2.3 5.4-5.4 6.6-3.1-1.2-5.4-3.4-5.4-6.6v-4Z', // a shield
}
