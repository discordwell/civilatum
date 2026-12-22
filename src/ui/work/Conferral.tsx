// Conferral: today's calendar strip with a now-marker, and the call bar on top of it. A ringing call is a loud
// Join bar; a call you sit in is a slim bar over the strip; being called on is the loudest thing on the screen.
import type { CSSProperties } from 'react'
import { HR, HR_MEETING } from '../../content/hr'
import { hrCall, hrWaits } from '../../sim/systems/job'
import { WORK } from '../../sim/systems/work'
import type { GameState, Meeting } from '../../sim/types'
import { fmtClock, weekdayOf } from '../../sim/util'
import { hrMeeting } from '../call/hrMeeting'
import { Button, Kbd, cx, fmtTimer } from '../kit'
import { CALL_APP } from './copy'
import { latestPop } from './memory'
import type { Pop } from './memory'
import type { LiveMeeting, Next } from './model'
import { calendarSpan, hashOf, hrOnBar, inMinutes, nextMeeting } from './model'
import { PopTag } from './PopTag'
import './Conferral.css'

interface ConferralProps {
  s: GameState
  live: LiveMeeting | null
  enterTo: 'respond' | 'join' | 'callIn' | null
  jolt: number
  next: Next
  pops: ReadonlyMap<string, Pop>
  onJoin: (meetingId: string) => void
  onAnswer: (meetingId: string) => void
  onCallIn: () => void
}

export function Conferral({ s, live, enterTo, jolt, next, pops, onJoin, onAnswer, onCallIn }: ConferralProps) {
  const hurry = live && next?.key === `call:${live.meeting.id}` ? next.hurry : 0
  const joined = live?.kind === 'joined' ? live.meeting : null
  return (
    <>
      <Calendar s={s} joined={joined} pop={latestPop(pops, 'call:')} />
      {live?.kind === 'ringing' && <RingingBar s={s} m={live.meeting} enter={enterTo === 'join'} hurry={hurry} onJoin={onJoin} />}
      {live?.kind === 'callout' && <CalloutBar key={jolt} s={s} m={live.meeting} callout={live.meeting.callout} hurry={hurry} onAnswer={onAnswer} />}
      {hrOnBar(s) && <HrBar about={hrCall(s) ?? 'plan'} enter={enterTo === 'callIn'} onCallIn={onCallIn} />}
    </>
  )
}

const people = (m: Meeting) => 9 + (hashOf(m.id + m.title) % 70)

function Calendar({ s, joined, pop }: { s: GameState; joined: Meeting | null; pop: Pop | undefined }) {
  const hers = hrWaits(s) ? null : hrMeeting(s) // while she waits she has the bar instead
  const meetings = hers ? [...s.work.meetings, hers] : s.work.meetings
  const [lo, hi] = calendarSpan(meetings)
  const span = hi - lo
  const x = (min: number) => `${((Math.max(lo, Math.min(hi, min)) - lo) / span) * 100}%`
  const next = nextMeeting(meetings)
  const now = s.clock.minute
  const hours: number[] = []
  for (let h = lo; h <= hi; h += 60) hours.push(h)
  return (
    <section className={cx('wc-cal', joined && 'wc-in-call')} aria-label="Today's calendar">
      {pop && <PopTag key={pop.at} pop={pop} now={s.clock.elapsedSec} className="wc-pop" />}
      {joined ? (
        <JoinedBar s={s} m={joined} />
      ) : (
        <header className="wc-cal-head">
          <span className="wc-cal-ico" aria-hidden="true" />
          <b>{CALL_APP} Calendar</b>
          <span className="wc-cal-day">{weekdayOf(s.clock.day)}</span>
          <span className="wc-cal-next">
            {next ? (
              <>
                Next: <b>{next.title}</b>, {fmtClock(next.startMin)} ({inMinutes(next.startMin - now)})
              </>
            ) : meetings.length === 0 ? (
              'No meetings today. Suspicious.'
            ) : (
              'No more meetings today'
            )}
          </span>
        </header>
      )}
      <div className="wc-track">
        {hours.map((h) => (
          <span key={h} className="wc-hr" style={{ left: x(h) }}>
            <small>{fmtClock(h).replace(':00', '').replace(' ', '').toLowerCase()}</small>
          </span>
        ))}
        {meetings.map((m) => (
          <div
            key={m.id}
            className={cx('wc-mtg', `wc-m-${m.state}`)}
            style={{ left: x(m.startMin), width: `calc(${x(m.endMin)} - ${x(m.startMin)} - 2px)` }}
            title={`${m.title}\n${fmtClock(m.startMin)} to ${fmtClock(m.endMin)}, ${m.organizer}`}
          >
            <b>{m.state === 'skipped' ? 'Skipped' : m.state === 'over' ? `✓ ${m.title}` : m.title}</b>
          </div>
        ))}
        {now >= lo && now <= hi + 60 && <i className={cx('wc-now', now > hi && 'wc-now-late')} style={{ left: x(now) }} title={`Now: ${fmtClock(now)}`} />}
      </div>
    </section>
  )
}

function JoinedBar({ s, m }: { s: GameState; m: Meeting }) {
  const inFor = Math.max(0, s.clock.minute - m.startMin)
  return (
    <header className="wc-slim">
      <span className="wc-live">
        <i />
        Live
      </span>
      <b className="wc-slim-title">{m.title}</b>
      <span>{people(m)} people</span>
      <span>{Math.floor(inFor)} min in</span>
      <span className="wc-muted">
        <MicOff /> Muted, camera off
      </span>
      <span className="wc-slim-warn">{m.calloutsLeft > 0 ? `Your name may come up (${m.calloutsLeft})` : 'You are safe. Probably.'}</span>
    </header>
  )
}

function RingingBar({ s, m, enter, hurry, onJoin }: { s: GameState; m: Meeting; enter: boolean; hurry: number; onJoin: (meetingId: string) => void }) {
  const left = Math.max(0, Math.min(1, m.ringLeft / WORK.meeting.ringSec))
  return (
    <section className="wc-bar wc-ringing" role="alertdialog" aria-label={`Incoming call: ${m.title}`} style={{ ['--hurry' as string]: hurry } as CSSProperties}>
      <span className="wc-phone" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="currentColor">
          <path d="M5.6 2.2 7.9 5c.4.5.4 1.2 0 1.7L6.7 8.1a10.4 10.4 0 0 0 5.2 5.2l1.4-1.2c.5-.4 1.2-.4 1.7 0l2.8 2.3c.5.4.6 1.2.1 1.7l-1.2 1.3c-.8.9-2.1 1.2-3.2.8A16.3 16.3 0 0 1 2.8 7.4c-.4-1.1-.1-2.4.8-3.2L4 3.9z" />
        </svg>
      </span>
      <div className="wc-meta">
        <span>Incoming call, {CALL_APP}</span>
        <b>{m.title}</b>
        <span>
          {m.organizer} and {people(m) - 1} others, {fmtClock(m.startMin)} to {fmtClock(m.endMin)}
        </span>
      </div>
      <div className="wc-ring">
        <span>
          Ringing <b>{fmtTimer(m.ringLeft)}</b>
        </span>
        <i style={{ ['--v' as string]: left }} />
        <small>Skipping it gets noticed</small>
      </div>
      <Button className="wc-join" variant="primary" size="lg" keyHint={enter ? 'Enter' : undefined} onClick={() => onJoin(m.id)}>
        Join
      </Button>
    </section>
  )
}

/**
 * (user, 2026-12-22) "It's a video conference and you have to call in": HR's call waits here for as long as you leave it.
 * It has no clock and does not flash: nothing counts against you until you call in.
 */
function HrBar({ about, enter, onCallIn }: { about: keyof typeof HR_MEETING; enter: boolean; onCallIn: () => void }) {
  return (
    <section className="wc-bar wc-held" role="alertdialog" aria-label={`HR is waiting: ${HR.name}`}>
      <span className="wc-face" aria-hidden="true">
        {HR.initials}
      </span>
      <div className="wc-meta">
        <span>HR is waiting, {CALL_APP}</span>
        <b>{HR_MEETING[about]}</b>
        <span>
          {HR.name}, {HR.title}
        </span>
      </div>
      <span className="wc-held-note">Your record is on hold until you call in</span>
      <Button className="wc-join" variant="primary" size="lg" keyHint={enter ? 'Enter' : undefined} onClick={onCallIn}>
        Call in
      </Button>
    </section>
  )
}

interface CalloutBarProps {
  s: GameState
  m: Meeting
  callout: NonNullable<Meeting['callout']>
  hurry: number
  onAnswer: (meetingId: string) => void
}

function CalloutBar({ s, m, callout, hurry, onAnswer }: CalloutBarProps) {
  const left = callout.timeTotal > 0 ? callout.timeLeft / callout.timeTotal : 0
  const speaker = m.organizer.split(' ')[0]
  const inFor = Math.max(0, Math.floor(s.clock.minute - m.startMin))
  return (
    <section className="wc-bar wc-callout" role="alertdialog" aria-label="You were called on" style={{ ['--hurry' as string]: hurry } as CSSProperties}>
      <div className="wc-meta wc-meta-dark">
        <span>
          <i className="wc-rec" />
          {CALL_APP}, recording
        </span>
        <b>{m.title}</b>
        <span>
          {people(m)} people, {inFor} min in
        </span>
      </div>
      <div className="wc-called">
        <b>You were called on</b>
        <span className="wc-q">
          {speaker}: “{callout.question}”
        </span>
        <span className="wc-bluff">Your line: “{callout.bluff}”</span>
      </div>
      <button type="button" className="wc-unmute" style={{ ['--v' as string]: left }} onMouseDown={(e) => e.preventDefault()} onClick={() => onAnswer(m.id)}>
        <Mic />
        <span className="wc-unmute-label">Unmute</span>
        <span className="wc-t">{fmtTimer(callout.timeLeft)}</span>
        <Kbd k=" " />
        <span className="wc-fuse" />
      </button>
    </section>
  )
}

function Mic() {
  return (
    <svg className="wc-mic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" />
      <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2.5" />
    </svg>
  )
}
function MicOff() {
  return (
    <svg className="wc-mic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" />
      <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2.5M2 2l12 12" />
    </svg>
  )
}
