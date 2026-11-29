// What the work laptop shows and which action each key sends, as pure functions of the game state and the
// screen's own view state (which email is selected, which ping is in front). No React, so it is unit-tested.
import { DAY_START_MIN, SIM_MIN_PER_SEC, WORK_END_MIN } from '../../sim/types'
import type { Action, Email, EmailAction, GameState, Meeting, Ping } from '../../sim/types'

// ---------- inbox ----------

/**
 * The inbox sorted by deadline, soonest first. The key is the absolute deadline (seconds played today plus
 * time left), which holds still while an email is open. `memo` remembers each email's key while it is open, so
 * a resolved email keeps its place while its result stamp shows, instead of jumping by its linger timer.
 */
export function sortInbox(emails: readonly Email[], elapsedSec: number, memo: Map<string, number>): Email[] {
  const key = (e: Email): number => {
    if (e.state === 'open') {
      const k = elapsedSec + e.timeLeft
      memo.set(e.id, k)
      return k
    }
    return memo.get(e.id) ?? elapsedSec + e.timeLeft
  }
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

/** The next (dir 1) or previous (dir -1) open email after the current one, wrapping. */
export function cycleSelection(sorted: readonly Email[], currentId: string | null, dir: 1 | -1): string | null {
  const open = sorted.filter((e) => e.state === 'open')
  if (open.length === 0) return null
  const i = open.findIndex((e) => e.id === currentId)
  if (i < 0) return open[dir === 1 ? 0 : open.length - 1]!.id
  return open[(i + dir + open.length) % open.length]!.id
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
  return { text, typed: text.slice(0, n), started: n > 0, complete: e.replyTyped >= text.length, share: text.length > 0 ? n / text.length : 1 }
}

/** The six things you can do to an email, in toolbar order. Every email offers all six, so the set never hints. */
export const EMAIL_ACTIONS: readonly EmailAction[] = ['reply', 'approve', 'deny', 'delegate', 'report', 'archive']

/** Whether an action's button is live. Depends only on what you have done, never on what kind of email it is. */
export function actionEnabled(e: Email, action: EmailAction, delegationsLeft: number): boolean {
  if (e.state !== 'open') return false
  if (action === 'reply') return replyView(e).complete
  if (action === 'delegate') return delegationsLeft > 0
  return true
}

/** "Due in 42 min", "Due in 1 hr 15 min", "Overdue". Deadlines read in in-game minutes, like a real calendar. */
export function dueLabel(timeLeftSec: number): string {
  if (timeLeftSec <= 0) return 'Overdue'
  const min = Math.ceil(timeLeftSec * SIM_MIN_PER_SEC)
  if (min < 60) return `Due in ${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `Due in ${h} hr` : `Due in ${h} hr ${m} min`
}

/** In-game minute an item arrived, from its clock. */
export function arrivedAt(nowMin: number, timeLeft: number, timeTotal: number): number {
  return nowMin - Math.max(0, timeTotal - timeLeft) * SIM_MIN_PER_SEC
}

// ---------- pings ----------

/**
 * The ping in front: the one you brought forward while it is open, else the one that runs out first. A new ping
 * waits in the strip instead of pushing the one you are reading out of the way.
 */
export function frontPing(pings: readonly Ping[], focusedId: string | null): Ping | null {
  const open = pings.filter((p) => p.state === 'open')
  return open.find((p) => p.id === focusedId) ?? open.reduce<Ping | null>((a, p) => (a === null || p.timeLeft < a.timeLeft ? p : a), null)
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
}

export interface WorkFocus {
  selectedId: string | null
  frontPingId: string | null
}

/** What a key on the work laptop does. 'deny' is a key that means something here but has nothing to do now. */
export type WorkKeyResult = Action | { select: string | null } | { refuse: string } | 'eat' | 'deny' | null

/** What Enter says when there is no email to answer and no call to take. */
export const ENTER_NOTHING = 'Nothing to send. The inbox is empty and nobody is calling. Savor it.'
/** The same while you are called on in a meeting: someone is waiting, and Enter is not how you answer them. */
export const ENTER_CALLED_ON = 'Nothing to send. You were called on, though: Space unmutes.'

/**
 * What a key does on the work laptop:
 * - an Action to send,
 * - { select } to move the email selection (Tab / Shift+Tab),
 * - 'eat' to swallow the key without doing anything (held-down repeats, Space with nothing to type into),
 * - { refuse } for Enter with nothing to send or join: a line for the screen to show,
 * - 'deny' for a digit with no ping to answer,
 * - null when the key is not ours.
 * Space unmutes when you are called on and types otherwise. Letters type into the selected email. Enter sends
 * a finished reply, else joins a ringing call, else sends the selected email's unfinished reply anyway so the sim
 * says to finish it. Digits answer the ping in front.
 */
export function routeWorkKey(s: GameState, focus: WorkFocus, sorted: readonly Email[], k: WorkKey): WorkKeyResult {
  const live = liveMeeting(s.work.meetings)
  const sel = sorted.find((e) => e.id === focus.selectedId && e.state === 'open') ?? null

  if (k.key === 'Tab') return { select: cycleSelection(sorted, focus.selectedId, k.shift ? -1 : 1) }

  if (k.key === ' ' && live?.kind === 'callout') return k.repeat ? 'eat' : { type: 'work/answerCallout', meetingId: live.meeting.id }

  if (k.typing) {
    if (k.repeat) return 'eat' // holding a key down is not mashing
    if (sel) return { type: 'work/typeReply', emailId: sel.id, keys: 1 }
    return k.key === ' ' ? 'eat' : null
  }

  if (k.key === 'Enter') {
    if (k.repeat) return 'eat'
    if (enterTarget(s, sel) === 'join') return { type: 'work/joinMeeting', meetingId: live!.meeting.id }
    if (sel) return { type: 'work/email', emailId: sel.id, action: 'reply' } // finished, or the sim says to finish it
    return { refuse: live?.kind === 'callout' ? ENTER_CALLED_ON : ENTER_NOTHING }
  }

  if (k.digit > 0) {
    if (k.repeat) return 'eat'
    const ping = s.work.pings.find((p) => p.id === focus.frontPingId && p.state === 'open')
    if (ping && k.digit <= ping.replies.length) return { type: 'work/ping', pingId: ping.id, reply: k.digit - 1 }
    return k.digit <= 3 ? 'deny' : null
  }
  return null
}

/**
 * Which call to action Enter is bound to right now, for drawing the ↵ cap in the right place: a finished reply,
 * else a ringing call (an unfinished reply cannot be sent anyway), else nothing it can do.
 */
export function enterTarget(s: GameState, sel: Email | null): 'reply' | 'join' | null {
  if (sel && sel.state === 'open' && replyView(sel).complete) return 'reply'
  return liveMeeting(s.work.meetings)?.kind === 'ringing' ? 'join' : null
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
