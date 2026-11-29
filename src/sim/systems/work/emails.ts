// The inbox. An email is open until you act on it or its clock runs out, then lingers briefly and drops.
//   open --right action--> done    (+0.3 to +0.9 security by the share of the clock left, handled)
//   open --wrong action--> wrong   (-security, fumbled)
//   open --delegate------> done    (limited per day, rewarded like a right action; the deputy clicks a phish: wrong)
//   open --time runs out-> missed  (-0.5 x urgency, compounding while Away), or done when the auto-reply catches it
// Acting on a phish with anything but `report` also raises phishClicked, which feeds the breach.
// The phish filter (mods.phishFilter) quarantines some phish before they reach the inbox.
import type { Email, EmailAction, GameState } from '../../types'
import type { EmailDef } from '../../../content/types'
import { EMAILS } from '../../../content/work'
import { DECOY_REPLIES } from '../../../content/work-decoys'
import { chance } from '../../rng'
import { emit, newId, toast } from '../../util'
import { typingFactor } from '../economy'
import { WORK } from './tuning'
import { REASON, fillText, nextGap, pickContent, settleAuto, settleMissed, settleRight, settleWrong, shareLeft, workArrives } from './shared'

const W = WORK.email

/** What each email action is called on its button. The wrong-call toast and stamp name the right one. */
export const ACTION_NAME: Record<EmailAction, string> = {
  reply: 'Reply',
  approve: 'Approve',
  deny: 'Deny',
  delegate: 'Delegate',
  report: 'Report phish',
  archive: 'Archive',
}

/** "It wanted Approve.": what a wrong call should have been, so the penalty teaches the rule. */
export function wantedLine(correct: Email['correct']): string {
  return `It wanted ${correct === 'reply' ? 'a reply' : ACTION_NAME[correct]}.`
}

/**
 * Mail that can arrive now: unlocked by day, incident mail only while the hackers are in, and press or Congress
 * mail (heatMin) only once the heat has reached that stage.
 */
function arrivable(s: GameState): EmailDef[] {
  return EMAILS.filter((d) => d.minDay <= s.clock.day && (s.incident.active || !d.tags.includes('incident')) && (d.heatMin ?? 0) <= s.job.heatStage)
}

function deliver(s: GameState): void {
  const def = pickContent(s, arrivable(s))
  if (!def) return
  if (def.kind === 'phish' && chance(s, s.mods.phishFilter)) {
    toast(s, `Phish filter quarantined "${fillText(s, def.subject)}"`, 'good', 'work')
    return
  }
  const time = W.secByUrgency[def.urgency] * s.mods.emailTimeMult
  const email: Email = {
    id: newId(s, 'email'),
    contentId: def.id,
    fromName: fillText(s, def.from.name),
    fromAddress: fillText(s, def.from.address),
    subject: fillText(s, def.subject),
    body: fillText(s, def.body),
    kind: def.kind,
    correct: def.correct,
    // Every email has a reply to mash into, its own or a decoy, so typing never tells you what kind it is.
    replyText: fillText(s, def.replyText ?? DECOY_REPLIES[def.id] ?? ''),
    replyTyped: 0,
    urgency: def.urgency,
    timeLeft: time,
    timeTotal: time,
    state: 'open',
  }
  s.work.emails.unshift(email)
  emit(s, { type: 'emailArrived', emailId: email.id, urgency: email.urgency })
}

function close(s: GameState, e: Email, state: Exclude<Email['state'], 'open'>): void {
  e.state = state
  e.timeLeft = W.lingerSec
  if (state === 'done') s.stats.emailsDone += 1
}

function phishClicked(s: GameState, e: Email, who: string): void {
  emit(s, { type: 'phishClicked', emailId: e.id })
  const tell = EMAILS.find((d) => d.id === e.contentId)?.tell
  toast(s, `${who} clicked the phish: "${e.subject}"${tell ? `. The tell: ${fillText(s, tell)}` : ''}`, 'bad', 'work')
}

function expire(s: GameState, e: Email): void {
  if (chance(s, s.mods.autoReplyChance)) {
    close(s, e, 'done')
    settleAuto(s, WORK.gradeWeight.email)
    emit(s, { type: 'emailHandled', emailId: e.id, correct: true, action: e.correct })
    toast(s, `Auto-reply handled "${e.subject}"`, 'good', 'work')
    return
  }
  close(s, e, 'missed')
  settleMissed(s, W.missedPerUrgency * e.urgency, REASON.emailMissed, WORK.gradeWeight.email)
  emit(s, { type: 'emailMissed', emailId: e.id })
  toast(s, `Missed: "${e.subject}"`, 'bad', 'work')
}

export function tickEmails(s: GameState, dt: number): void {
  const w = s.work
  for (const e of w.emails) {
    e.timeLeft -= dt
    if (e.state === 'open' && e.timeLeft <= 0) expire(s, e)
  }
  w.emails = w.emails.filter((e) => e.state === 'open' || e.timeLeft > 0)
  w.nextEmailIn -= dt
  if (w.nextEmailIn <= 0) {
    if (workArrives(s)) deliver(s)
    w.nextEmailIn = nextGap(s, W.gapSec)
  }
}

function openEmail(s: GameState, emailId: string): Email | undefined {
  return s.work.emails.find((e) => e.id === emailId && e.state === 'open')
}

/** Mash-typing a reply, into any email: each key fills replyCharsPerKey x typingMult x typingFactor characters. */
export function typeReply(s: GameState, emailId: string, keys: number): void {
  const e = openEmail(s, emailId)
  if (!e || !(keys > 0)) return // also turns away NaN, which would unlock Enter
  const perKey = s.mods.replyCharsPerKey * s.mods.typingMult * typingFactor(s)
  e.replyTyped = Math.min(e.replyText.length, e.replyTyped + keys * perKey)
}

function delegate(s: GameState, e: Email): void {
  if (s.work.delegationsLeft <= 0) {
    toast(s, 'No delegations left today. Your deputy has stopped answering.', 'info', 'work')
    return
  }
  s.work.delegationsLeft -= 1
  if (e.kind === 'phish') {
    // The deputy clicks it: a wrong call, with every consequence of a phish.
    close(s, e, 'wrong')
    settleWrong(s, W.wrong, REASON.deputyPhished, WORK.gradeWeight.email)
    emit(s, { type: 'emailHandled', emailId: e.id, correct: false, action: 'delegate' })
    phishClicked(s, e, 'Your deputy')
    return
  }
  const share = shareLeft(e.timeLeft, e.timeTotal) // before close() starts the linger clock
  close(s, e, 'done')
  settleRight(s, W.right, share, REASON.emailDelegated, WORK.gradeWeight.email)
  emit(s, { type: 'emailHandled', emailId: e.id, correct: true, action: 'delegate' })
  toast(s, `Delegated "${e.subject}"`, 'good', 'work')
}

export function actOnEmail(s: GameState, emailId: string, action: EmailAction): void {
  const e = openEmail(s, emailId)
  if (!e) return
  if (action === 'delegate') return delegate(s, e)
  if (action === 'reply' && e.replyTyped < e.replyText.length) {
    toast(s, 'Finish typing the reply first.', 'info', 'work')
    return
  }
  const right = action === e.correct
  const share = shareLeft(e.timeLeft, e.timeTotal)
  close(s, e, right ? 'done' : 'wrong')
  if (right) settleRight(s, W.right, share, REASON.emailRight, WORK.gradeWeight.email)
  else settleWrong(s, W.wrong, REASON.emailWrong, WORK.gradeWeight.email)
  emit(s, { type: 'emailHandled', emailId: e.id, correct: right, action })
  if (e.kind === 'phish' && action !== 'report') phishClicked(s, e, 'You')
  else if (!right) toast(s, `Wrong call on "${e.subject}". ${wantedLine(e.correct)}`, 'bad', 'work')
}
