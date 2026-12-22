// Today's calendar, set at the morning brief.
//   scheduled --startMin--> ringing --join--> joined --endMin, no callout up--> over
//                           ringing --ringSec runs out--> skipped (WORK.meeting.skipped, compounding while Away)
// While joined your name comes up `calloutsLeft` more times, spread over what is left of the meeting.
// Each callout gives you calloutSec on the work laptop to click the bluff; between callouts you are free.
import type { GameState, Meeting } from '../../types'
import type { MeetingDef } from '../../../content/types'
import { MEETINGS } from '../../../content/work'
import { chance, pick, randInt, shuffled } from '../../rng'
import { SIM_MIN_PER_SEC } from '../../types'
import { emit, fmtClock, isLookingAt, newId, toast } from '../../util'
import { calendarReminds } from '../job'
import { WORK } from './tuning'
import { REASON, fillText, person, pickContent, settleAuto, settleMissed, settleRight, shareLeft, workArrives } from './shared'

const M = WORK.meeting

/** A start on the half hour that keeps `gapMin` clear of every meeting already booked, or null. */
function freeStart(s: GameState, durationMin: number, booked: readonly Meeting[]): number | null {
  const starts: number[] = []
  for (let t = M.firstStartMin; t + durationMin <= M.lastEndMin; t += M.slotMin) {
    const clear = booked.every((m) => t + durationMin + M.gapMin <= m.startMin || t >= m.endMin + M.gapMin)
    if (clear) starts.push(t)
  }
  return starts.length > 0 ? pick(s, starts) : null
}

function book(s: GameState, def: MeetingDef, startMin: number): Meeting {
  const [lo, hi] = M.calloutsByDuration[def.durationMin]
  const count = Math.min(def.callouts.length, randInt(s, lo, hi))
  const callouts = shuffled(s, def.callouts).slice(0, count)
  return {
    id: newId(s, 'meet'),
    contentId: def.id,
    title: fillText(s, def.title),
    organizer: person(def.organizer).name,
    startMin,
    endMin: startMin + def.durationMin,
    state: 'scheduled',
    ringLeft: 0,
    callout: null,
    calloutsLeft: callouts.length,
    pendingCallouts: callouts.map((c) => ({ question: fillText(s, c.question), bluff: fillText(s, c.bluff) })),
    nextCalloutIn: 0,
   
  }
}

/** Whether a meeting's context fits today: incident meetings need the hackers in, heat meetings a noticed CIO. */
function fitsToday(s: GameState, def: MeetingDef): boolean {
  if (def.context === 'incident') return s.incident.active
  if (def.context === 'heat') return s.job.heatStage >= 1
  return true
}

/** Two or three meetings inside work hours, none overlapping, earliest first. None at all at workLoad 0. */
export function planDay(s: GameState): Meeting[] {
  if (!workArrives(s)) return []
  const want = randInt(s, M.perDay[0], M.perDay[1])
  const booked: Meeting[] = []
  for (let i = 0; i < want; i++) {
    const def = pickContent(s, MEETINGS.filter((d) => d.minDay <= s.clock.day && fitsToday(s, d) && !booked.some((m) => m.contentId === d.id)))
    if (!def) break
    const start = freeStart(s, def.durationMin, booked)
    if (start !== null) booked.push(book(s, def, start))
  }
  return booked.sort((a, b) => a.startMin - b.startMin)
}

/** Seconds until the next callout: what is left of the meeting, shared out among the callouts still to come. */
function calloutGap(s: GameState, m: Meeting): number {
  const leftSec = Math.max(0, (m.endMin - s.clock.minute) / SIM_MIN_PER_SEC)
  return Math.max(M.minCalloutGapSec, leftSec / (m.calloutsLeft + 1))
}

function callOn(s: GameState, m: Meeting): void {
  const next = m.pendingCallouts.shift()
  m.calloutsLeft = m.pendingCallouts.length
  if (!next) return
  m.nextCalloutIn = 0 // it is now; the gap to the next one is drawn when this one ends
  m.callout = { ...next, timeLeft: M.calloutSec, timeTotal: M.calloutSec }
  emit(s, { type: 'calledOn', meetingId: m.id })
}

function calloutTimedOut(s: GameState, m: Meeting): void {
  const bluff = m.callout?.bluff ?? ''
  m.callout = null
  m.nextCalloutIn = calloutGap(s, m)
  if (chance(s, s.mods.calloutAutoChance)) {
    settleAuto(s, WORK.gradeWeight.callout)
    emit(s, { type: 'calloutAnswered', meetingId: m.id, auto: true })
    toast(s, `Your AI notetaker answered for you: "${bluff}"`, 'good', 'work')
    return
  }
  settleMissed(s, M.calloutMissed, REASON.calloutMissed, 'meetings', WORK.gradeWeight.callout)
  emit(s, { type: 'calloutMissed', meetingId: m.id })
  toast(s, `Called on in "${m.title}". You said nothing.`, 'bad', 'work')
}

function tickJoined(s: GameState, m: Meeting, dt: number): void {
  if (m.callout) {
    m.callout.timeLeft -= dt
    if (m.callout.timeLeft <= 0) calloutTimedOut(s, m)
    return
  }
  if (s.clock.minute >= m.endMin) {
    m.state = 'over'
    m.calloutsLeft = 0
    m.pendingCallouts = []
    emit(s, { type: 'meetingOver', meetingId: m.id })
    return
  }
  if (m.calloutsLeft <= 0) return
  m.nextCalloutIn -= dt
  if (m.nextCalloutIn <= 0) callOn(s, m)
}

export function tickMeetings(s: GameState, dt: number): void {
  for (const m of s.work.meetings) {
    switch (m.state) {
      case 'scheduled':
        if (s.clock.minute >= m.startMin - M.remindMin && !isLookingAt(s, 'work')) calendarReminds(s, `Meeting at ${fmtClock(m.startMin)}, on the work laptop. ${m.title}`)
        if (s.clock.minute >= m.startMin) {
          m.state = 'ringing'
          m.ringLeft = M.ringSec
          emit(s, { type: 'meetingRinging', meetingId: m.id })
        }
        break
      case 'ringing':
        m.ringLeft -= dt
        if (m.ringLeft <= 0) {
          m.state = 'skipped'
          m.ringLeft = 0
          settleMissed(s, s.clock.day === 1 ? M.skippedFirstDay : M.skipped, REASON.meetingSkipped, 'meetings', WORK.gradeWeight.meetingSkipped)
          emit(s, { type: 'meetingSkipped', meetingId: m.id })
          toast(s, `You skipped "${m.title}". ${m.organizer} noticed.`, 'bad', 'work')
        }
        break
      case 'joined':
        tickJoined(s, m, dt)
        break
      case 'skipped':
      case 'over':
        break
    }
  }
}

export function joinMeeting(s: GameState, meetingId: string): void {
  const m = s.work.meetings.find((x) => x.id === meetingId && x.state === 'ringing')
  if (!m) return
  m.state = 'joined'
  m.ringLeft = 0
  m.nextCalloutIn = calloutGap(s, m)
  s.work.missStreak = 0 // you showed up: the streak of misses ends
  emit(s, { type: 'meetingJoined', meetingId: m.id })
}

export function answerCallout(s: GameState, meetingId: string): void {
  const m = s.work.meetings.find((x) => x.id === meetingId && x.state === 'joined' && x.callout)
  if (!m?.callout) return
  const share = shareLeft(m.callout.timeLeft, m.callout.timeTotal)
  m.callout = null
  m.nextCalloutIn = calloutGap(s, m)
  settleRight(s, M.calloutAnswered, share, REASON.calloutAnswered, 'meetings', WORK.gradeWeight.callout)
  emit(s, { type: 'calloutAnswered', meetingId: m.id, auto: false })
}
