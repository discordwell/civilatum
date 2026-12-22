// What the work laptop shows and which action each key sends, as pure functions of the game state and the
// screen's own view state (which email is selected, which ping is in front). No React.
import { DAY_START_MIN, SIM_MIN_PER_SEC, WORK_END_MIN } from '../../sim/types'
import type { Action, Email, EmailAction, GameState, Meeting, Ping } from '../../sim/types'
import { hrWaits } from '../../sim/systems/job'
import { isWorkHours } from '../../sim/util'

// ---------- inbox ----------

/**
 * How the inbox is sorted. (user, 2026-11-30) "I should be able to organize my work": by when each is due (the
 * default), or newest first.
 */
export type InboxSort = 'due' | 'newest'

/**
 * The inbox sorted by deadline, soonest first, or newest first. The key is the absolute deadline (seconds played
 * today plus time left), which holds still while an email is open, or its arrival (deadline less its whole clock).
 * `memo` remembers each email's deadline while it is open, so a resolved email keeps its place while its result
 * stamp shows, instead of jumping by its linger timer.
 */
export function sortInbox(emails: readonly Email[], elapsedSec: number, memo: Map<string, number>, by: InboxSort = 'due'): Email[] {
  const due = (e: Email): number => {
    if (e.state === 'open') {
      const k = elapsedSec + e.timeLeft
      memo.set(e.id, k)
      return k
    }
    return memo.get(e.id) ?? elapsedSec + e.timeLeft
  }
  const key = by === 'due' ? due : (e: Email) => -(due(e) - e.timeTotal)
  const keyed = emails.map((e) => [key(e), e] as const)
  keyed.sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1))
  // Forget emails that have left the inbox.
  if (memo.size > emails.length * 2 + 16) for (const id of [...memo.keys()]) if (!emails.some((e) => e.id === id)) memo.delete(id)
  return keyed.map(([, e]) => e)
}

/** Keep the selection while that email is open; otherwise the most urgent open email, or null. */
export function pickSelection(sorted: readonly Email[], currentId: string | null): string | null {
  if (currentId && sorted.some((e) => e.id === currentId && e.state === 'open')) return currentId
  return sorted.find((e) => e.state === 'open')?.id ?? null
}

/**
 * What the keys act on, the selected email or Slacker's conversation in front, and when it came there by itself
 * (performance.now()): -Infinity when you put it there with an arrow or a click.
 */
export interface Shown {
  id: string | null
  at: number
}

/**
 * How long something that came to the front by itself waits before Backspace, Enter or a digit acts on it, as the home
 * laptop's answer keys wait for a card (ui/home/agents/juice ARM_MS). (Rules play-test, round 3) The email you had runs
 * out, the deputy or the auto-reply takes it, or you archive it, and the next comes up under the key you are pressing:
 * a second Backspace 250 ms after the first archived an ask nobody had opened, as a wrong call.
 */
export const SHOWN_ARM_MS = 600

/** Whether keys that act on what is in front unread may: it has been there SHOWN_ARM_MS, or you put it there. */
export const settled = (shown: Shown, now: number): boolean => now - shown.at >= SHOWN_ARM_MS

/**
 * The selection now (pickSelection): the same email keeps its time, another came up by itself, at `now`. Only while the
 * mail is in front: one that changed while Slacker was comes up when you Tab back.
 */
export function showSelection(sorted: readonly Email[], picked: Shown, now: number): Shown {
  const id = pickSelection(sorted, picked.id)
  return id === picked.id ? picked : { id, at: now }
}

/** The open email below (dir 1) or above (dir -1) the current one, as the arrows move it: it stops at either end. */
export function moveSelection(sorted: readonly Email[], currentId: string | null, dir: 1 | -1): string | null {
  const open = sorted.filter((e) => e.state === 'open')
  if (open.length === 0) return null
  const i = open.findIndex((e) => e.id === currentId)
  if (i < 0) return open[dir === 1 ? 0 : open.length - 1]!.id
  return open[Math.max(0, Math.min(open.length - 1, i + dir))]!.id
}

/**
 * A run of Shift+arrow moves: the way it went first, the email it left the selection on, and each email it passed
 * over, oldest first, with whether the run checked it (false when it was checked already). Null when no run is under
 * way: any other move, click or archive ends one.
 */
export interface CheckTrail {
  dir: 1 | -1
  at: string
  steps: readonly { id: string; added: boolean }[]
}

/** What a Shift+arrow leaves checked, and the run so far. */
export interface CheckRun {
  checked: ReadonlySet<string>
  trail: CheckTrail | null
}

/**
 * Shift+Up and Shift+Down check like selecting text: from the email you leave to the one you land on. A move against
 * the run's way is a step back: it unchecks the email you leave if this run checked it, so Shift+Up undoes a
 * Shift+Down that went one too far, and landing back where the run began unchecks it all. A step back never checks
 * anything, so an email that arrived in the middle of the run is never checked by stepping onto it. Emails checked
 * before the run stay checked.
 */
export function shiftCheck(checked: ReadonlySet<string>, trail: CheckTrail | null, from: string, to: string, dir: 1 | -1): CheckRun {
  const out = new Set(checked)
  if (from === to) return { checked: out, trail }
  const run = trail?.at === from ? trail : null
  const steps = run ? [...run.steps] : []
  const undo = (step: { id: string; added: boolean }) => {
    if (step.added) out.delete(step.id)
  }
  if (run && dir !== run.dir) {
    if (steps.at(-1)?.id === from) undo(steps.pop()!)
    if (steps.length <= 1 && (steps.length === 0 || steps[0]!.id === to)) {
      steps.forEach(undo)
      return { checked: out, trail: null }
    }
    return { checked: out, trail: { ...run, at: to, steps } }
  }
  for (const id of [from, to]) {
    if (steps.at(-1)?.id === id) continue
    steps.push({ id, added: !out.has(id) })
    out.add(id)
  }
  return { checked: out, trail: { dir: run?.dir ?? dir, at: to, steps } }
}

/**
 * (user, 2026-11-30) "I should be able to organize my work." What Archive takes: every open email you checked, else
 * the one you have open. Several go in one action.
 */
export function archiveTargets(sorted: readonly Email[], checked: ReadonlySet<string>, selectedId: string | null): string[] {
  const marked = sorted.filter((e) => e.state === 'open' && checked.has(e.id)).map((e) => e.id)
  if (marked.length > 0) return marked
  return sorted.some((e) => e.id === selectedId && e.state === 'open') ? [selectedId!] : []
}

/**
 * Whether Backspace leaves `ids` alone because they include the email you are writing a reply to: the field looks like
 * a text box, where Backspace fixes a typo, so it never throws that reply away. Shift+Backspace and the Archive
 * buttons still archive it. Other checked emails go as usual. `keyed` is the email the typist last pressed a key on,
 * right or wrong, in type mode (typing/hands keyedOn): its reply counts as started from that first key, so a second
 * Backspace after clearing a typo on its first letter does not archive it.
 */
export function keepsReply(ids: readonly string[], sel: Email | null, keyed: string | null = null): boolean {
  return sel !== null && sel.state === 'open' && ids.includes(sel.id) && (replyView(sel).started || keyed === sel.id)
}

export interface ReplyView {
  text: string // the whole reply being written
  typed: string // the part of it written so far
  started: boolean // at least one character is in
  complete: boolean // Reply can send
  share: number // 0..1
}

/**
 * How far the reply to an email is written. The sim gives every email a reply of its own (a decoy on those that
 * want something else), so the field fills the same way on every email and mashing never tells you its kind.
 */
export function replyView(e: Email): ReplyView {
  const text = e.replyText
  const n = Math.min(text.length, Math.floor(e.replyTyped + 1e-6))
  return { text, typed: text.slice(0, n), started: n > 0, complete: !e.letter && e.replyTyped >= text.length, share: text.length > 0 ? n / text.length : 1 }
}

/**
 * (user, 2026-11-30) "Respond or archive." The two things you can do to an email, in toolbar order. Every email offers
 * both, so the set never hints.
 */
export const EMAIL_ACTIONS: readonly EmailAction[] = ['respond', 'archive']

/** Whether an action's button is live. Depends only on what you have done, never on what kind of email it is. */
export function actionEnabled(e: Email, action: EmailAction): boolean {
  if (e.state !== 'open') return false
  return action === 'archive' || replyView(e).complete
}

/** The in-game minute an open email is due: "due 2:40 PM" on its row, for a player planning a sitting. */
export function dueAt(nowMin: number, timeLeftSec: number): number {
  return nowMin + Math.max(0, timeLeftSec) * SIM_MIN_PER_SEC
}

/** In-game minute an item arrived, from its clock. */
export function arrivedAt(nowMin: number, timeLeft: number, timeTotal: number): number {
  return nowMin - Math.max(0, timeTotal - timeLeft) * SIM_MIN_PER_SEC
}

// ---------- pings ----------

/** The ping in front: the one you brought forward while it is open, else the one that runs out first. */
export function frontPing(pings: readonly Ping[], focusedId: string | null): Ping | null {
  const open = pings.filter((p) => p.state === 'open')
  return open.find((p) => p.id === focusedId) ?? open.reduce<Ping | null>((a, p) => (a === null || p.timeLeft < a.timeLeft ? p : a), null)
}

/**
 * Slacker's conversation in front while you look at Slacker: it stays until it is answered or runs out, so a new ping
 * waits in the list instead of pushing the one you are reading out of the way. (Rules play-test, round 3) With none
 * brought forward the pane showed whichever ping ran out first, every frame, and a new one with a shorter clock took
 * the pane and the digit meant for the one being read. One that comes up by itself does so at `now`. Only while
 * Slacker is in front, as showSelection.
 */
export function showPing(pings: readonly Ping[], focus: Shown, now: number): Shown {
  const id = frontPing(pings, focus.id)?.id ?? null
  return id === focus.id ? focus : { id, at: now }
}

// ---------- meetings ----------

export type LiveMeeting = { kind: 'callout'; meeting: Meeting & { callout: NonNullable<Meeting['callout']> } } | { kind: 'ringing'; meeting: Meeting } | { kind: 'joined'; meeting: Meeting }

/** The meeting that owns the call bar: a callout beats a ringing call beats a call you are sitting in. */
export function liveMeeting(meetings: readonly Meeting[]): LiveMeeting | null {
  for (const m of meetings) if (m.state === 'joined' && m.callout) return { kind: 'callout', meeting: m as Meeting & { callout: NonNullable<Meeting['callout']> } }
  for (const m of meetings) if (m.state === 'ringing') return { kind: 'ringing', meeting: m }
  for (const m of meetings) if (m.state === 'joined') return { kind: 'joined', meeting: m }
  return null
}

/** HR's call has the call bar: she waits for you to call in, and for a call that rings or asks you something. */
export function hrOnBar(s: GameState): boolean {
  const live = liveMeeting(s.work.meetings)
  return hrWaits(s) && isWorkHours(s) && (live === null || live.kind === 'joined')
}

/** The next meeting still to come today, or null. */
export function nextMeeting(meetings: readonly Meeting[]): Meeting | null {
  return meetings.filter((m) => m.state === 'scheduled').sort((a, b) => a.startMin - b.startMin)[0] ?? null
}

/** "in 2 hr 18 min" from in-game minutes. */
export function inMinutes(min: number): string {
  const m = Math.max(0, Math.ceil(min))
  if (m < 60) return `in ${m} min`
  const h = Math.floor(m / 60)
  return m % 60 === 0 ? `in ${h} hr` : `in ${h} hr ${m % 60} min`
}

/** Where the calendar strip starts and ends: work hours, stretched to fit any meeting outside them. */
export function calendarSpan(meetings: readonly Meeting[]): [number, number] {
  let lo = DAY_START_MIN
  let hi = WORK_END_MIN
  for (const m of meetings) {
    lo = Math.min(lo, Math.floor(m.startMin / 60) * 60)
    hi = Math.max(hi, Math.ceil(m.endMin / 60) * 60)
  }
  return [lo, hi]
}

// ---------- what hurts next ----------

/** Where a countdown lives on the screen: an email, a ping, a call (ringing or a callout) or a SOC system. */
export type HurtKey = `email:${string}` | `ping:${string}` | `call:${string}` | `node:${string}`

/**
 * The countdown that runs out first, of everything on the work laptop that costs you when it does: an open email,
 * an open ping, a ringing call, a callout, a probed system (not the one you are containing; it holds still).
 * Its seconds are the item's own clock as the sim keeps it.
 */
export function nextHurt(s: GameState): { key: HurtKey; left: number } | null {
  let best: { key: HurtKey; left: number } | null = null
  const consider = (key: HurtKey, left: number) => {
    if (left > 0 && (best === null || left < best.left)) best = { key, left }
  }
  for (const e of s.work.emails) if (e.state === 'open') consider(`email:${e.id}`, e.timeLeft)
  for (const p of s.work.pings) if (p.state === 'open') consider(`ping:${p.id}`, p.timeLeft)
  for (const m of s.work.meetings) {
    if (m.state === 'ringing') consider(`call:${m.id}`, m.ringLeft)
    else if (m.state === 'joined' && m.callout) consider(`call:${m.id}`, m.callout.timeLeft)
  }
  for (const n of s.incident.nodes) if (n.state === 'probed' && n.id !== s.incident.containing?.nodeId) consider(`node:${n.id}`, n.timer)
  return best
}

/** The thing that hurts next, as each panel sees it: its key, and 0..1 how close it is to running out (hurry). */
export type Next = { key: HurtKey; hurry: number } | null

/**
 * Seconds before it runs out that the thing that hurts next is marked, and over which the mark gets louder, from
 * a thin outline to a fast red pulse. Further out than this, the next thing is not news yet.
 */
export const HURRY_SEC = 25

/** The next thing that hurts as the panels draw it, or null while it is more than HURRY_SEC away. */
export function nextMark(s: GameState): Next {
  const hurt = nextHurt(s)
  if (!hurt || hurt.left > HURRY_SEC) return null
  return { key: hurt.key, hurry: Math.max(0, Math.min(1, 1 - hurt.left / HURRY_SEC)) }
}

/** (user, 2026-11-27) Response time is the grade: the word on the pop, by the share of the clock you had left. */
export function speedWord(shareLeft: number): string {
  if (shareLeft >= 0.6) return 'Fast'
  if (shareLeft >= 0.3) return 'On time'
  return 'Just in time'
}

// ---------- keys ----------

/** The parts of a keydown the work laptop cares about. */
export interface WorkKey {
  key: string // KeyboardEvent.key
  shift: boolean
  repeat: boolean
  typing: boolean // a letter, space or punctuation with no modifier (shell/keys.ts isTypingKey)
  digit: number // 1..9, else 0
  armed: boolean // no letter typed for ARCHIVE_ARM_MS: Backspace may archive
  settled: boolean // what is in front did not come there by itself in the last SHOWN_ARM_MS (settled)
}

export interface WorkFocus {
  selectedId: string | null
  frontPingId: string | null
  checked: ReadonlySet<string> // emails checked for one Archive of the lot
  trail: CheckTrail | null // the Shift+arrow run under way
  keyed?: string | null // type mode: the email last typed on, right or wrong (keepsReply)
}

/**
 * What a key on the work laptop does. 'deny' is a key that means something here but has nothing to do now.
 * { select } moves the email selection, with `run` the checks a Shift+arrow leaves; { ping } brings a Slacker
 * conversation forward.
 */
export type WorkKeyResult = Action | { select: string | null; run?: CheckRun } | { ping: string } | { refuse: string } | 'eat' | 'deny' | null

/** What Enter says when there is no email to answer and no call to take. */
export const ENTER_NOTHING = 'Nothing to send. The inbox is empty and nobody is calling. Savor it.'
/** A letter from Congress takes no typing (Letter.tsx). */
export const LETTER_DIGITS = 'Congress wants a choice. Answer with 1, 2 or 3.'
/** The same while you are called on in a meeting: someone is waiting, and Enter is not how you answer them. */
export const ENTER_CALLED_ON = 'Nothing to send. You were called on, though: Space unmutes.'
/** (user, 2026-11-30) A digit in the mail app while chat waits: chat is answered in Slacker. */
export const CHAT_IN_SLACKER = 'Chat is in Slacker. Tab switches.'
/** Enter in Slacker with no call to join: its replies are on the digits. */
export const SLACKER_DIGITS = 'Slacker replies are on the number keys.'
/** Backspace in Slacker: archiving is the mail app's. */
export const SLACKER_BACKSPACE = 'Archiving is in mail. Tab switches.'
/**
 * Backspace on a reply you have started (keepsReply). It names a key, not a button: with emails checked there are two
 * Archive buttons, and the one by the reply archives only that email (checker, 2026-12-01).
 */
export const REPLY_STARTED = 'Backspace keeps a reply you started. Shift+Backspace archives.'

/**
 * How long after the last letter typed Backspace may archive (the home laptop's answer keys arm the same way,
 * ui/home/agents/juice ARM_MS): mashing a reply never archives the email by a stray Backspace.
 */
export const ARCHIVE_ARM_MS = 600

/** The Slacker conversations with a message waiting, the one that runs out first on top. */
export function chatQueue(pings: readonly Ping[]): Ping[] {
  return pings.filter((p) => p.state === 'open').sort((a, b) => a.timeLeft - b.timeLeft || (a.id < b.id ? -1 : 1))
}

/**
 * What a key does on the work laptop, by the app in front (user, 2026-11-30: "Respond or archive", "Slacker ... that
 * you have to switch to"):
 * - an Action to send,
 * - { select } to move the email selection (Up / Down; with Shift, checking like a text selection: shiftCheck),
 * - { ping } to bring a Slacker conversation forward (Up / Down),
 * - 'eat' to swallow the key without doing anything (held-down repeats, Space with nothing to type into, Backspace,
 *   Enter or a digit on what came to the front by itself less than SHOWN_ARM_MS ago),
 * - { refuse } for a key with nothing to do here: a line for the screen to show,
 * - 'deny' for a key that means something here but has nothing to do now,
 * - null when the key is not ours.
 * Both apps: Tab switches between mail and Slacker; Space unmutes when you are called on; Enter joins a ringing call
 * when there is no finished reply to send, and calls in to HR when she waits and no reply is started.
 * Mail: letters type into the selected email; Enter sends a finished reply, else the unfinished one so the sim says
 * to finish it; Backspace or Delete archives the checked emails, else the selected one, but leaves them all when they
 * include a reply you have started (keepsReply), where Shift+Backspace archives anyway.
 * Slacker: digits answer the conversation in front; a letter says so, and so does Backspace.
 */
export function routeWorkKey(s: GameState, focus: WorkFocus, sorted: readonly Email[], k: WorkKey): WorkKeyResult {
  const live = liveMeeting(s.work.meetings)
  const mail = s.work.app === 'mail'
  const sel = sorted.find((e) => e.id === focus.selectedId && e.state === 'open') ?? null

  if (k.key === 'Tab') return k.repeat ? 'eat' : { type: 'work/app', app: mail ? 'chat' : 'mail' }

  if (k.key === ' ' && live?.kind === 'callout') return k.repeat ? 'eat' : { type: 'work/answerCallout', meetingId: live.meeting.id }

  if (k.key === 'ArrowUp' || k.key === 'ArrowDown') {
    const dir = k.key === 'ArrowUp' ? -1 : 1
    if (!mail) {
      const queue = chatQueue(s.work.pings)
      if (queue.length === 0) return k.repeat ? 'eat' : 'deny'
      const i = queue.findIndex((p) => p.id === focus.frontPingId)
      return { ping: queue[Math.max(0, Math.min(queue.length - 1, (i < 0 ? 0 : i + dir)))]!.id }
    }
    const next = moveSelection(sorted, focus.selectedId, dir)
    if (next === null) return k.repeat ? 'eat' : 'deny'
    return k.shift ? { select: next, run: shiftCheck(focus.checked, focus.trail, sel?.id ?? next, next, dir) } : { select: next }
  }

  if (k.typing) {
    if (k.repeat) return 'eat' // holding a key down is not mashing
    if (!mail) return frontPingOpen(s, focus) ? { refuse: SLACKER_DIGITS } : 'deny'
    if (sel?.letter) return { refuse: LETTER_DIGITS }
    if (sel) return { type: 'work/typeReply', emailId: sel.id, keys: 1 }
    return k.key === ' ' ? 'eat' : null
  }

  if (k.key === 'Enter') {
    if (k.repeat) return 'eat'
    const target = enterTarget(s, sel)
    if (target === 'join') return { type: 'work/joinMeeting', meetingId: live!.meeting.id }
    if (target === 'callIn') return k.settled ? { type: 'job/joinCall' } : 'eat' // not the second Enter of a reply just sent
    if (mail && sel?.letter) return { refuse: LETTER_DIGITS }
    if (mail && sel) return k.settled ? { type: 'work/respond', emailId: sel.id } : 'eat' // finished, or the sim says to finish it
    if (live?.kind === 'callout') return { refuse: ENTER_CALLED_ON }
    return { refuse: mail ? ENTER_NOTHING : SLACKER_DIGITS }
  }

  if (k.key === 'Backspace' || k.key === 'Delete') {
    if (k.repeat) return 'eat'
    if (!mail) return { refuse: SLACKER_BACKSPACE }
    if (!k.armed || !k.settled) return 'eat'
    const ids = archiveTargets(sorted, focus.checked, focus.selectedId)
    if (ids.length === 0) return 'deny'
    if (!k.shift && keepsReply(ids, sel, focus.keyed ?? null)) return { refuse: REPLY_STARTED }
    return { type: 'work/archive', emailIds: ids }
  }

  if (k.digit > 0) {
    if (k.repeat) return 'eat'
    if (mail && sel?.letter && k.digit <= 3) return k.settled ? { type: 'work/letter', emailId: sel.id, choice: k.digit - 1 } : 'eat'
    if (mail) return s.work.pings.some((p) => p.state === 'open') && k.digit <= 3 ? { refuse: CHAT_IN_SLACKER } : k.digit <= 3 ? 'deny' : null
    const ping = frontPingOpen(s, focus)
    if (ping && k.digit <= ping.replies.length) return k.settled ? { type: 'work/ping', pingId: ping.id, reply: k.digit - 1 } : 'eat'
    return k.digit <= 3 ? 'deny' : null
  }
  return null
}

/** The Slacker conversation in front, while it waits for an answer. */
function frontPingOpen(s: GameState, focus: WorkFocus): Ping | null {
  return s.work.pings.find((p) => p.id === focus.frontPingId && p.state === 'open') ?? null
}

/**
 * Which call to action Enter is bound to right now, for drawing the ↵ cap in the right place: a finished reply in the
 * mail app, else a ringing call (an unfinished reply cannot be sent anyway), else HR's call while you are in the middle of
 * no reply, else nothing it can do.
 */
export function enterTarget(s: GameState, sel: Email | null): 'respond' | 'join' | 'callIn' | null {
  const reply = s.work.app === 'mail' && sel && sel.state === 'open' ? replyView(sel) : null
  if (reply?.complete) return 'respond'
  if (liveMeeting(s.work.meetings)?.kind === 'ringing') return 'join'
  return hrOnBar(s) && !reply?.started ? 'callIn' : null
}

// ---------- while you were out ----------

/** What came up while you were away from the desk and still wants you, for the pink slip (WhileOut.tsx). */
export interface Slip {
  at: number // clock.elapsedSec you sat down
  minutes: number // in-game, that you were gone
  emailed: number
  messaged: number
  hacked: number
  met: number // meetings held without you
  landing: string[] // the emails, in the order they land: the most pressing first
}
/** Gone less than this many in-game minutes, it was a glance. */
export const SLIP_AFTER_MIN = 40

/** `left`: when you last got up from the desktop. Not today, and you have been gone since nine. */
export function slipOf(s: GameState, left: { day: number; minute: number } | null): Slip | null {
  const since = left?.day === s.clock.day ? left.minute : DAY_START_MIN
  const minutes = s.clock.minute - since
  if (minutes < SLIP_AFTER_MIN) return null
  const gone = minutes / SIM_MIN_PER_SEC
  const came = (x: { state: string; timeLeft: number; timeTotal: number }): boolean => x.state === 'open' && x.timeTotal - x.timeLeft < gone
  const emails = s.work.emails.filter(came)
  const pings = s.work.pings.filter(came)
  const hacked = s.incident.nodes.filter((n) => n.state === 'probed' || n.state === 'compromised').length
  const met = s.work.meetings.filter((m) => m.state === 'skipped' && m.startMin >= since).length
  if (emails.length + pings.length + hacked + met === 0) return null
  return { at: s.clock.elapsedSec, minutes, emailed: emails.length, messaged: pings.length, hacked, met, landing: emails.sort((a, b) => a.timeLeft - b.timeLeft).map((e) => e.id) }
}

// ---------- toasts ----------

/**
 * How many of the oldest toasts in a stack fold down to their title bar so the whole stack fits `room` px: oldest
 * first, never the newest. `heights` are each toast's height open, oldest first; `bar` a folded toast's height.
 */
export function foldCount(heights: readonly number[], room: number, bar: number, gap: number): number {
  let total = heights.reduce((a, h) => a + h, 0) + gap * Math.max(0, heights.length - 1)
  let n = 0
  while (total > room && n < heights.length - 1) total -= heights[n++]! - bar
  return n
}

// ---------- small things ----------

/** A stable small number from a string, for picking flavor text that does not flicker between renders. */
export function hashOf(text: string): number {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function pickBy<T>(list: readonly T[], seed: string): T {
  return list[hashOf(seed) % list.length]!
}

/** "MO" from "Marguerite Okafor-Lindqvist", "IT" from "IT Service Desk". */
export function initials(name: string): string {
  const words = name.replace(/[^A-Za-z\s-]/g, ' ').split(/[\s-]+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase()
  return (words[0]![0]! + words[words.length - 1]![0]!).toUpperCase()
}

/** How long you have shown Away, in in-game time like every other clock on this laptop: "50 min", "1 hr 10 min". */
export function awayLabel(awaySec: number): string {
  const min = Math.max(1, Math.floor(awaySec * SIM_MIN_PER_SEC))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  return min % 60 === 0 ? `${h} hr` : `${h} hr ${min % 60} min`
}
