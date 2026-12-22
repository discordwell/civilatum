// The morning brief: today's meetings on the government calendar, yesterday's grade, how bad things are, a tip on
// a post-it, and one big Clock in. The run autosaves here and at the night summary, the calm moments.
// (user, 2026-11-28) "Too many words. Having words at the beginning makes it hard." Outside the calendar the brief
// is numbers, bars and at most 45 words: a meter is its name, its status word, its number
// and its bar, and the one tip is at most nine words.
// (user, 2026-12-22) "It's a video conference and you have to call in": the morning HR waits, her call is on the calendar
// at 9:00 and the button is Call in, which starts the day on it.
// (user, 2026-12-06) "We want to grow the UI as the player encounters components; we don't need to show public heat
// and breach initially. Just job security & Civilatum." Public heat joins the meters once the internet has noticed
// you (heat stage 1), the breach once the hackers are in.
import { useEffect, useState } from 'react'
import { FINAL_TIER, TIERS } from '../../content/tiers'
import { ECONOMY } from '../../sim/systems/economy'
import { INCIDENT_TUNING } from '../../sim/systems/incident'
import { HR, HR_MEETING } from '../../content/hr'
import { JOB_TUNING, PLAN_AT, hrCall } from '../../sim/systems/job'
import { WORK } from '../../sim/systems/work'
import { DAY_START_MIN, WORK_END_MIN } from '../../sim/types'
import type { Meeting } from '../../sim/types'
import { fmtClock, fmtMoney } from '../../sim/util'
import { initAudio, sfx } from '../audio'
import { PlanSheet } from '../call/CallScene'
import { Button, GovWindow, Meter, SegmentedMeter, Stage, cx } from '../kit'
import { act, getState, useGame } from '../store'
import { calendarRange, layoutMeetings } from './calendar'
import { TIER_WEIGHTS, breachWord, gradeLetter, gradeTone, heatWord, morningTip, securityWord } from './copy'
import { KEY_GATES, useScreenKeys } from './hooks'
import { progressPct } from './ledger'
import { saveGame } from './save'
import { Stamp } from './Stamp'
import './screens.css'
import './BriefScreen.css'

const MEETING_STATE: Partial<Record<Meeting['state'], string>> = { ringing: 'Ringing', joined: 'Joined', skipped: 'Skipped', over: 'Over' }

/** HR's call as the calendar shows it: first thing, before anything else on it. */
const hrSlot = (about: keyof typeof HR_MEETING): Meeting => ({
  id: 'hr', contentId: 'hr', title: HR_MEETING[about], organizer: HR.name, startMin: DAY_START_MIN, endMin: DAY_START_MIN + 30,
  state: 'ringing', ringLeft: 0, callout: null, calloutsLeft: 0, pendingCallouts: [], nextCalloutIn: 0, silent: false,
})

export function BriefScreen() {
  const s = useGame()
  const [saved, setSaved] = useState<boolean | null>(null)

  // Autosave once per morning.
  useEffect(() => {
    setSaved(saveGame(getState()))
  }, [s.seed, s.clock.day])

  const waits = hrCall(s) // her first call for as long as she waits, or her second one at nine
  const clockIn = () => {
    initAudio()
    sfx('send', 'work')
    act({ type: waits ? 'job/joinCall' : 'clock/startDay' })
  }
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') {
      clockIn()
      return true
    }
  }, KEY_GATES.brief)

  return (
    <Stage>
      <div className={cx('sc-screen sc-brief', !ready && 'sc-keys-wait')} data-screen="brief">
        <div className="sc-brief-sky" aria-hidden="true" />

        <header className="sc-brief-head">
          <h1 className="sc-dayno">
            <span>Day</span>
            <b className="sc-num">{s.clock.day}</b>
          </h1>
          <p className="sc-bed" title={`Bedtime tonight. Work ends at ${fmtClock(WORK_END_MIN)}.`}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="M13.5 2.5a7.5 7.5 0 1 0 4 13.6A8.5 8.5 0 0 1 13.5 2.5z" fill="currentColor" />
            </svg>
            Bed <b className="sc-num">{fmtClock(s.clock.bedtime)}</b>
          </p>
          {saved !== null && (
            <span
              className={cx('sc-saved', !saved && 'sc-saved-fail')}
              role="status"
              title={saved ? `Continue day ${s.clock.day} from the title screen any time.` : 'This browser would not save. Finish the run in this tab.'}
            >
              {saved ? 'Saved' : 'Unsaved'}
            </span>
          )}
        </header>

        <MeetingCalendar meetings={waits ? [hrSlot(waits), ...s.work.meetings] : s.work.meetings} now={s.clock.minute} day={s.clock.day} />

        <section className="sc-brief-status" aria-label="Status">
          <StatusRows />
        </section>

        <aside className="sc-brief-side">
          <Review grade={s.job.lastGrade} />
          {/* On an improvement plan, the plan is the tip (user, 2026-12-22). */}
          {s.job.plan ? (
            <div className="sc-brief-plan">
              <PlanSheet />
            </div>
          ) : (
            <div className="sc-sticky sc-brief-tip">
              <b>Tip</b>
              {morningTip(s)}
            </div>
          )}
          <div className="sc-clockin">
            <Button world="game" variant="primary" size="lg" keyHint="Enter" onClick={clockIn} block>
              {waits ? 'Call in' : 'Clock in'}
            </Button>
          </div>
        </aside>
      </div>
    </Stage>
  )
}

function MeetingCalendar({ meetings, now, day }: { meetings: Meeting[]; now: number; day: number }) {
  const { from, to } = calendarRange(meetings)
  const span = Math.max(60, to - from)
  const hours: number[] = []
  for (let m = from; m < to; m += 60) hours.push(m)
  const pct = (min: number) => `${((min - from) / span) * 100}%`
  const nowIn = now >= from && now <= to
  return (
    <GovWindow
      className="sc-cal"
      title={`Calendar: Day ${day} - Correspondence Web Access`}
      status={
        <>
          <span>{meetings.length === 1 ? '1 meeting' : `${meetings.length} meetings`}</span>
          <span>A meeting rings for {WORK.meeting.ringSec} seconds. Join it or it counts as skipped.</span>
        </>
      }
      bodyClassName="sc-cal-body"
    >
      <div className="sc-cal-dayhead">
        <b>Day {day}</b>
        <span>Office of the Chief Information Officer</span>
        <span className="sc-cal-tz">Eastern (Bureau Standard) Time</span>
      </div>
      <div className="sc-cal-grid">
        {hours.map((h) => (
          <div key={h} className="sc-cal-hour" style={{ top: pct(h), height: `${(60 / span) * 100}%` }}>
            <span>{fmtClock(h).replace(':00', '')}</span>
          </div>
        ))}
        <div className="sc-cal-lanes">
          {layoutMeetings(meetings).map(({ meeting: m, col, cols }) => {
            const tag = m.id === 'hr' ? 'Waiting' : MEETING_STATE[m.state]
            const short = m.endMin - m.startMin <= 30
            return (
              <div
                key={m.id}
                className={cx('sc-meet', `sc-meet-${m.state}`, short && 'sc-meet-short')}
                style={{ top: pct(m.startMin), height: `calc(${((Math.max(m.endMin, m.startMin + 15) - m.startMin) / span) * 100}% - 2px)`, left: `${(col / cols) * 100}%`, width: `calc(${100 / cols}% - 4px)` }}
                title={`${m.title}, ${fmtClock(m.startMin)} to ${fmtClock(m.endMin)}, ${m.organizer}`}
              >
                <b>{m.title}</b>
                <span>
                  {fmtClock(m.startMin)} - {fmtClock(m.endMin)}, {m.organizer}
                </span>
                {tag && <em>{tag}</em>}
              </div>
            )
          })}
        </div>
        {nowIn && (
          <div className="sc-cal-now" style={{ top: pct(now) }}>
            <span>now</span>
          </div>
        )}
        {meetings.length === 0 && (
          <p className="sc-cal-empty">
            No meetings today.
            <br />
            Nobody has explained why. Do not ask.
          </p>
        )}
      </div>
    </GovWindow>
  )
}

function StatusRows() {
  const s = useGame()
  const sec = s.job.security
  const secTone = sec >= 60 ? 'good' : sec >= 30 ? 'warn' : 'bad'
  const inc = s.incident
  const hunger = Math.round(s.economy.hunger)
  return (
    <>
      <div className="sc-stat">
        <div className="sc-stat-head">
          <span>Job security</span>
          <b className={`k-tone-${secTone}`}>{securityWord(sec)}</b>
          <em className="sc-num">{Math.round(sec)}</em>
        </div>
        <Meter world="game" value={sec / 100} tone={secTone} size="lg" label="Job security" marks={!s.job.plan ? undefined : s.job.plan.stage === 'probation' ? PROBATION_MARKS : PLAN_MARKS} />
      </div>

      {s.job.heatKnown && (
        <div className="sc-stat">
          <div className="sc-stat-head">
            <span>Public heat</span>
            <b className={`k-tone-${s.job.heatStage <= 0 ? 'good' : s.job.heatStage <= 2 ? 'warn' : 'bad'}`}>{heatWord(s.job.heatStage)}</b>
            <em className="sc-num">{Math.round(s.job.heat)}</em>
          </div>
          <Meter world="game" value={s.job.heat / JOB_TUNING.congressAt} tone="bad" size="lg" label="Public heat" marks={HEAT_MARKS} />
        </div>
      )}

      {inc.active && (
        <div className="sc-stat sc-stat-breach">
          <div className="sc-stat-head">
            <span>Breach</span>
            <b className="k-tone-alarm">{breachWord(inc)}</b>
            <em className="sc-num">{Math.round(inc.breach)}%</em>
          </div>
          <Meter world="game" value={inc.breach / 100} tone="alarm" size="lg" label="Breach" marks={BREACH_MARKS} />
          <div className="sc-soc-grid" role="img" aria-label={`${inc.nodes.length} systems`}>
            {inc.nodes.map((n) => (
              <i key={n.id} className={`sc-node sc-node-${n.state}`} title={`${n.name}: ${n.state}`} />
            ))}
          </div>
        </div>
      )}

      <CivRow />

      <div className="sc-wallet">
        <b className="sc-num">{fmtMoney(s.economy.money)}</b>
        <span>
          {/* "Fed", not "Hunger": "Hunger 80" read as nearly starving, when 100 is full (first-time play-test, round 3) */}
          Fed <b className={hunger < ECONOMY.hangryBelow ? 'k-tone-bad' : hunger < ECONOMY.hangryBelow + 20 ? 'k-tone-warn' : ''}>{hunger}%</b>
        </span>
      </div>
    </>
  )
}

function CivRow() {
  const s = useGame()
  const tier = Math.max(0, Math.min(FINAL_TIER, s.project.tier))
  const def = TIERS[tier]!
  const next = TIERS[tier + 1]
  const frac = def.need > 0 ? Math.min(1, s.project.progress / def.need) : 1
  return (
    <div className="sc-stat">
      <div className="sc-stat-head">
        <span>Civilatum</span>
        <b className="k-tone-hype">{def.era}</b>
        <em className="sc-num">{next ? `${progressPct(s.project.progress, def.need)}%` : 'Done'}</em>
      </div>
      <SegmentedMeter world="game" segments={TIER_WEIGHTS} filled={tier + (next ? frac : 0)} mode="stages" tone="hype" size="lg" label="Civilatum tier" />
    </div>
  )
}

const HEAT_MARKS = JOB_TUNING.stageAt.map((h, i, all) => ({
  at: h / JOB_TUNING.congressAt,
  ...(i === all.length - 1 ? { label: heatWord(i + 1), tone: 'alarm' as const } : {}),
}))
const PLAN_MARKS = [{ at: JOB_TUNING.plan.pass / 100, label: String(JOB_TUNING.plan.pass) }]
const PROBATION_MARKS = [{ at: PLAN_AT / 100, label: String(PLAN_AT), tone: 'bad' as const }]
const BREACH_MARKS = [{ at: (INCIDENT_TUNING.publicStage * INCIDENT_TUNING.breachPerStage) / 100, label: 'Public' }]

/** Yesterday's grade, stamped on an index card under a one-word label, as the tip's post-it has; before the first
 * review, an empty ring waits for the stamp. */
function Review({ grade }: { grade: string }) {
  const letter = gradeLetter(grade)
  return (
    <div className="sc-paper sc-review" title={letter ? "Yesterday's performance review" : 'No review yet'}>
      <b className="sc-review-label">Grade</b>
      {letter ? (
        <Stamp tone={gradeTone(grade) === 'neutral' ? 'neutral' : gradeTone(grade)} shape="ring" tilt={-10} className="sc-review-stamp">
          {grade.trim()}
        </Stamp>
      ) : (
        <span className="sc-review-none" aria-label="No review yet">
          ?
        </span>
      )}
    </div>
  )
}
