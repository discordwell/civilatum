// The job on the work laptop: email, chat pings, presence and meetings (docs/DESIGN.md, "The job").
// Numbers live in ./tuning (WORK); text in content/work.ts. Every reward and penalty goes through
// job.adjustSecurity and job.recordWork (see ./shared settle).
import type { GameState, System, WorkApp } from '../../types'
import { canUse, clamp } from '../../util'
import { answerLetter, lettersOvernight, tickLetters } from './letter'
import { WORK } from './tuning'
import { archive, respond, tickEmails, typeReply, typeReplyText } from './emails'
import { replyToPing, scheduleNextPing, tickPings } from './pings'
import { tickPresence, tickSignIn, typeCodeDigit } from './presence'
import { answerCallout, joinMeeting, planDay, tickMeetings } from './meetings'

export { WORK } from './tuning'
export { REASON } from './shared'
export { deliverLetter, isLetter } from './letter'
export { isBossPing } from './pings'
export { ACTION_NAME, EMAIL_WANTS, replyPerKey, wantedLine } from './emails'
export { atLockScreen, sitDownAtWork, workLocked, workSilent } from './presence'

// An item with no time at all (emailTimeMult or pingTimeMult at 0) is already at the top.
const ramp = ([base, top]: readonly [number, number], left: number, total: number): number =>
  total > 0 ? base + (top - base) * clamp(1 - left / total, 0, 1) : top

/** 0..1: how badly the work laptop wants you (open pings, expiring emails, ringing meetings, callouts, Away). */
export function workUrgency(s: GameState): number {
  const w = s.work
  let u = w.presence === 'away' ? WORK.urgency.away : 0
  for (const p of w.pings) if (p.state === 'open') u = Math.max(u, ramp(WORK.urgency.ping, p.timeLeft, p.timeTotal))
  for (const e of w.emails) if (e.state === 'open') u = Math.max(u, ramp(WORK.urgency.email[e.urgency], e.timeLeft, e.timeTotal))
  for (const m of w.meetings) if (m.state === 'ringing' || m.callout) u = 1
  return clamp(u, 0, 1)
}

/**
 * (user, 2026-11-30) "Maybe like a second tab, 'Slacker' (slack reference) that you have to switch to." Your hands on
 * the work laptop with `app` in front: mail is worked only in the mail app, chat answered only in Slacker.
 */
export function canUseApp(s: GameState, app: WorkApp): boolean {
  return canUse(s, 'work') && s.work.app === app
}

export const workSystem: System = {
  id: 'work',
  init(s) {
    s.work = { emails: [], pings: [], meetings: [], presence: 'active', awaySec: 0, app: 'mail', deputyLeft: 0, nextEmailIn: 0, nextPingIn: 0, nextPingUrgency: 2, seenContent: [], missStreak: 0, signin: null }
  },
  onDayStart(s) {
    const w = s.work
    // Yesterday's leftovers go unanswered without penalty: the day that owned them has been graded. Congress still waits.
    w.emails = lettersOvernight(s)
    w.pings = []
    w.presence = 'active'
    w.awaySec = 0
    w.missStreak = 0
    w.signin = null
    w.app = 'mail'
    w.deputyLeft = s.mods.delegationsPerDay
    w.meetings = planDay(s) // before the first ping is promised, so yesterday's meeting is not "the moment"
    w.nextEmailIn = WORK.email.firstInSec
    scheduleNextPing(s, WORK.ping.firstInSec)
  },
  tick(s, dt) {
    tickSignIn(s, dt) // before presence: you show Away until the code is in
    tickPresence(s, dt)
    tickEmails(s, dt)
    tickLetters(s, dt)
    tickPings(s, dt)
    tickMeetings(s, dt)
  },
  handle(s, a) {
    switch (a.type) {
      case 'work/typeReply':
        if (canUseApp(s, 'mail')) typeReply(s, a.emailId, a.keys)
        return true
      case 'work/typeReplyText':
        if (canUseApp(s, 'mail')) typeReplyText(s, a.emailId, a.chars)
        return true
      case 'work/respond':
        if (canUseApp(s, 'mail')) respond(s, a.emailId)
        return true
      case 'work/archive':
        if (canUseApp(s, 'mail') && Array.isArray(a.emailIds)) archive(s, a.emailIds)
        return true
      case 'work/letter':
        if (canUseApp(s, 'mail')) answerLetter(s, a.emailId, a.choice)
        return true
      case 'work/app':
        if (canUse(s, 'work') && (a.app === 'mail' || a.app === 'chat')) s.work.app = a.app
        return true
      case 'work/ping':
        if (canUseApp(s, 'chat')) replyToPing(s, a.pingId, a.reply)
        return true
      case 'work/joinMeeting':
        if (canUse(s, 'work')) joinMeeting(s, a.meetingId)
        return true
      case 'work/answerCallout':
        if (canUse(s, 'work')) answerCallout(s, a.meetingId)
        return true
      case 'work/codeDigit':
        typeCodeDigit(s, a.digit) // only at the lock screen
        return true
      default:
        return false
    }
  },
  onDayEnd(s, summary) {
    s.work.signin = null // the lock screen goes with the day
    const meetings = s.work.meetings
    if (meetings.length === 0) return
    const skipped = meetings.filter((m) => m.state === 'skipped').length
    const attended = meetings.filter((m) => m.state === 'joined' || m.state === 'over').length
    summary.notes.push({ label: `Meetings attended: ${attended} of ${meetings.length}`, tone: skipped > 0 ? 'bad' : 'good' })
  },
}
