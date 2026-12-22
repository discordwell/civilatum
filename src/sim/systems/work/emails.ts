// The inbox. An email is open until someone acts on it or its clock runs out, then lingers briefly and drops.
// (user, 2026-11-30) "Approve/deny/reply/archive/phish = confusing. Respond or archive. Responding to something you
// should have archived costs little but time." Two actions; what an email wants follows from its kind (EMAIL_WANTS):
//   ask   --respond--> done    (WORK.email.right security by the share of the clock left, handled)
//   ask   --archive--> wrong   (-1.5, fumbled: it wanted a response)
//   fyi   --archive--> done    (rewarded like any right call)
//   fyi   --respond--> done    (no cost and no credit: only the time it took to type)
//   phish --archive--> done
//   phish --respond--> wrong   (-1.5, and phishClicked, which feeds the breach: you engaged with it)
//   open  --time runs out--> done when the auto-reply catches it; else your deputy answers it (deputyLeft a day, in
//                            work hours), right but for a phish, which it clicks: wrong; else missed (-1.25 x urgency,
//                            compounding while Away)
// The phish filter (mods.phishFilter) quarantines some phish before they reach the inbox.
import type { Email, EmailAction, EmailHand, EmailKind, GameState } from '../../types'
import { SIM_MIN_PER_SEC } from '../../types'
import type { EmailDef } from '../../../content/types'
import { EMAILS } from '../../../content/work'
import { DECOY_REPLIES } from '../../../content/work-decoys'
import { chance } from '../../rng'
import { emit, isWorkHours, newId, toast } from '../../util'
import { typingFactor } from '../economy'
import { isLetter } from './letter'
import { WORK } from './tuning'
import { REASON, fillText, nextGap, pileSpeed, pickContent, settleAuto, settleMissed, settleRight, settleWrong, shareLeft, workArrives } from './shared'

const W = WORK.email

/** The one action each kind of email wants. A response to mail that wanted Archive costs only the typing, unless it was a phish. */
export const EMAIL_WANTS: Record<EmailKind, EmailAction> = { ask: 'respond', fyi: 'archive', phish: 'archive' }

/** What each email action is called on its button. The wrong-call toast and stamp name the right one. */
export const ACTION_NAME: Record<EmailAction, string> = { respond: 'Respond', archive: 'Archive' }

/** "It wanted a response.": what a wrong call should have been, so the penalty teaches the rule. */
export function wantedLine(kind: EmailKind): string {
  return EMAIL_WANTS[kind] === 'respond' ? 'It wanted a response.' : 'It wanted Archive.'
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
    // Every email has a reply to mash into, its own or a decoy, so typing never tells you what kind it is.
    replyText: fillText(s, def.replyText ?? DECOY_REPLIES[def.id] ?? ''),
    replyTyped: 0,
    urgency: def.urgency,
    timeLeft: time,
    timeTotal: time,
    state: 'open',
    handled: null,
  }
  s.work.emails.unshift(email)
  emit(s, { type: 'emailArrived', emailId: email.id, urgency: email.urgency })
}

/** In-game minutes since it landed. */
const waitedMin = (e: Email): number => (e.timeTotal - Math.max(0, e.timeLeft)) * SIM_MIN_PER_SEC

function close(s: GameState, e: Email, state: Exclude<Email['state'], 'open'>, handled: Email['handled'] = null): void {
  e.state = state
  e.handled = handled
  e.timeLeft = W.lingerSec
  if (state === 'done') s.stats.emailsDone += 1
}

function phishClicked(s: GameState, e: Email, who: string): void {
  emit(s, { type: 'phishClicked', emailId: e.id })
  const tell = EMAILS.find((d) => d.id === e.contentId)?.tell
  toast(s, `${who} clicked the phish: "${e.subject}"${tell ? `. The tell: ${fillText(s, tell)}` : ''}`, 'bad', 'work')
}

/**
 * An email's clock ran out. The auto-reply may catch it; else your deputy answers it, mods.delegationsPerDay a day in
 * work hours, right except a phish, which it cannot spot: it clicks it, with every consequence of a phish. Mail you
 * deal with before its clock runs out never reaches the deputy, however long you let it collect (user, 2026-11-30:
 * "Emails should have a longer timer and can be batched").
 */
function expire(s: GameState, e: Email): void {
  const waited = waitedMin(e)
  if (chance(s, s.mods.autoReplyChance)) {
    const action = EMAIL_WANTS[e.kind]
    close(s, e, 'done', { by: 'auto', action })
    settleAuto(s, WORK.gradeWeight.email)
    emit(s, { type: 'emailHandled', emailId: e.id, action, by: 'auto', result: 'right', waited })
    toast(s, `Auto-reply handled "${e.subject}"`, 'good', 'work')
    return
  }
  if (s.work.deputyLeft > 0 && isWorkHours(s)) {
    s.work.deputyLeft -= 1
    settle(s, e, e.kind === 'phish' ? 'respond' : EMAIL_WANTS[e.kind], 'deputy')
    return
  }
  close(s, e, 'missed')
  settleMissed(s, W.missedPerUrgency * e.urgency, REASON.emailMissed, 'mail', WORK.gradeWeight.email)
  emit(s, { type: 'emailMissed', emailId: e.id, waited })
  toast(s, `Missed: "${e.subject}"`, 'bad', 'work')
}

/**
 * One action on an open email, by you or your deputy, and everything it costs or earns. A response to mail that
 * wanted Archive costs nothing and earns nothing, unless it was a phish: that is engaging with it.
 */
function settle(s: GameState, e: Email, action: EmailAction, by: Exclude<EmailHand, 'auto'>): void {
  const wanted = EMAIL_WANTS[e.kind]
  const share = shareLeft(e.timeLeft, e.timeTotal) // before close() starts the linger clock
  const waited = waitedMin(e)
  const clicked = e.kind === 'phish' && action === 'respond'
  const result = action === wanted ? 'right' : clicked || action === 'archive' ? 'wrong' : 'unneeded'
  close(s, e, result === 'wrong' ? 'wrong' : 'done', { by, action })
  const yours = by === 'you'
  if (result === 'right') settleRight(s, W.right, share, yours ? REASON.emailRight : REASON.emailDelegated, 'mail', WORK.gradeWeight.email, yours)
  else if (result === 'wrong') settleWrong(s, W.wrong, yours ? REASON.emailWrong : REASON.deputyPhished, 'mistakes', WORK.gradeWeight.email, yours)
  else s.work.missStreak = 0 // you were there: a streak of misses ends, and nothing else moves
  emit(s, { type: 'emailHandled', emailId: e.id, action, by, result, waited })
  if (clicked) phishClicked(s, e, by === 'deputy' ? 'Your deputy' : 'You')
  else if (result === 'wrong') toast(s, `Wrong call on "${e.subject}". ${wantedLine(e.kind)}`, 'bad', 'work')
  else if (by === 'deputy') toast(s, `Your deputy answered "${e.subject}"`, 'good', 'work')
}

export function tickEmails(s: GameState, dt: number): void {
  const w = s.work
  for (const e of w.emails) {
    e.timeLeft -= dt
    if (e.state === 'open' && e.timeLeft <= 0 && !isLetter(e)) expire(s, e) // Congress waits, and tickLetters bills it
  }
  w.emails = w.emails.filter((e) => e.state === 'open' || e.timeLeft > 0)
  w.nextEmailIn -= dt * (w.presence === 'away' ? W.awaySpeedup : pileSpeed(s))
  if (w.nextEmailIn <= 0) {
    if (workArrives(s)) deliver(s)
    w.nextEmailIn = nextGap(s, W.gapSec)
  }
}

function openEmail(s: GameState, emailId: string): Email | undefined {
  return s.work.emails.find((e) => e.id === emailId && e.state === 'open')
}

/** Reply characters one mashed keystroke fills: replyCharsPerKey x typingMult x typingFactor. */
export function replyPerKey(s: GameState): number {
  return s.mods.replyCharsPerKey * s.mods.typingMult * typingFactor(s)
}

/** Mash-typing a reply, into any email: each key fills replyPerKey characters. */
export function typeReply(s: GameState, emailId: string, keys: number): void {
  const e = openEmail(s, emailId)
  if (!e || !(keys > 0)) return // also turns away NaN, which would unlock Enter
  e.replyTyped = Math.min(e.replyText.length, e.replyTyped + keys * replyPerKey(s))
}

/** (user, 2026-11-30: "type the words") Type mode: `chars` characters of the reply, typed one for one. */
export function typeReplyText(s: GameState, emailId: string, chars: number): void {
  const e = openEmail(s, emailId)
  if (!e || !(chars > 0)) return
  e.replyTyped = Math.min(e.replyText.length, e.replyTyped + Math.floor(chars))
}

/** Send the typed reply. Responding stays one email at a time, and the whole reply must be typed. */
export function respond(s: GameState, emailId: string): void {
  const e = openEmail(s, emailId)
  if (!e || isLetter(e)) return // it is answered question by question (letter.ts)
  if (e.replyTyped < e.replyText.length) {
    toast(s, 'Finish typing the reply first.', 'info', 'work')
    return
  }
  settle(s, e, 'respond', 'you')
}

/** Archive one email or several in one go (each settles on its own: an ask archived is a wrong call). */
export function archive(s: GameState, emailIds: readonly string[]): void {
  for (const id of new Set(emailIds)) {
    const e = openEmail(s, id)
    if (e && isLetter(e)) toast(s, 'You cannot archive Congress. It wants an answer.', 'info', 'work')
    else if (e) settle(s, e, 'archive', 'you')
  }
}
