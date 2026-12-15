// The guests system: the buzz meter, the moment the guests' email is due, and the visit itself. Accepting the email starts
// the visit at once (SPEC 7): the inbox calls startVisit(). While Potoooooooo and trq212 are on call, code on stream is
// worth at least 1.7 and does not wear (the audience reads `guests`), viewers rise a fifth, and their lines want
// answers in time: each one left on read costs interest and cuts the call short.
import { GUESTS, GUEST_GOODBYES, GUEST_LINES } from '../../../content/mail'
import type { GuestLine } from '../../../content/mail'
import type { GameState, System } from '../../types'
import { clamp, emit } from '../../util'
import { bump, dropLift, fanBonusTonight, feedAudience, liftViewers, openMoment } from '../audience'
import { CLOCK } from '../clock'
import { giftCredit } from '../money'
import type { Via } from '../senses/types'
import { GUESTS_TUNING } from './tuning'
import type { GuestsDay, OpenLine } from './types'

export { GUESTS_TUNING }

const T = GUESTS_TUNING

const freshDay = (buzz: number): GuestsDay => ({
  buzzOpen: buzz, visitSec: 0, lines: 0, answered: 0, misread: 0, missed: 0,
})

const LINE_BY_ID: Record<string, GuestLine> = Object.fromEntries(GUEST_LINES.map((l) => [l.id, l]))

/** The line a guest is waiting on an answer to, with its words. Chat draws it; the call tiles show it. */
export function openLine(s: GameState): (OpenLine & { def: GuestLine }) | null {
  const open = s.guests.visit?.open
  return open ? { ...open, def: LINE_BY_ID[open.line]! } : null
}

/** The guests are on call now. */
export const onCall = (s: GameState): boolean => s.guests.visit !== null

/** The call just ended: their goodbyes, for as long as the tiles still show them. Chat had them as guests/bye. */
export function farewell(s: GameState): readonly GuestLine[] {
  const at = s.guests.bye
  return at !== null && s.clock.phase === 'live' && s.clock.sec < at + T.byeSec ? GUEST_GOODBYES : []
}

/** Extra agents allowed to work while they are on call (economy.md: the swarm cap +8). */
export const guestWorkers = (s: GameState): number => (s.guests.visit ? s.guests.workers : 0)

export const guestsSystem: System = {
  id: 'guests',
  init(s) {
    s.guests = {
      buzz: 0,
      told: 0,
      invite: 'none',
      asked: 0,
      visit: null,
      visits: 0,
      bye: null,
      workers: 0,
      agentMoments: [],
      tier: 0,
      today: freshDay(0),
      yesterday: null,
    }
  },
  onDayStart(s) {
    const g = s.guests
    if (s.clock.day > 1) g.yesterday = g.today
    g.today = freshDay(g.buzz)
  },
  onGoLive(s) {
    const g = s.guests
    g.today = freshDay(g.buzz)
    g.agentMoments = []
    g.bye = null
    g.tier = s.audience.inputs.tier
  },
  tick(s, dt) {
    const g = s.guests
    const a = s.audience
    const now = s.clock.sec
    if (g.visits === 0 && !g.visit) {
      if (a.interest >= T.buzzInterest) addBuzz(s, T.buzzPerSec * a.share.terminal * dt)
      if (a.inputs.tier > g.tier && a.share.terminal + a.share.roblox > 0) addBuzz(s, T.buzzTier)
    }
    g.tier = a.inputs.tier
    if (g.invite === 'none' && g.visits === 0 && !g.visit && g.buzz >= 100 && a.inputs.tier >= T.inviteTier)
      g.invite = 'due'
    if (g.invite === 'due' && now <= CLOCK.liveSec - T.inviteFits && now >= T.inviteNextStreamSec) {
      g.invite = 'sent'
      emit(s, { type: 'guests/invite', again: g.asked > 0 })
      g.asked++
    }
    if (g.visit) visitTick(s, dt)
  },
  handle(s, a) {
    if (a.type !== 'guests/answer') return false
    const open = s.guests.visit?.open
    if (s.clock.phase === 'live' && open && open.id === a.id) {
      const wrong = LINE_BY_ID[open.line]!.ask?.wrong
      answer(s, a.option !== wrong, 'reply')
    }
    return true
  },
  onEvent(s, ev) {
    if (s.clock.phase !== 'live') return
    const g = s.guests
    // A moment in a terminal is the agents' (or a mail's from them), opened only while the terminals hold the frame.
    if (ev.type === 'audience/moment' && ev.source === 'terminal') g.agentMoments = [...g.agentMoments.slice(-9), ev.id]
    else if (ev.type === 'audience/reacted' && g.agentMoments.includes(ev.id)) {
      g.agentMoments = g.agentMoments.filter((id) => id !== ev.id)
      if (g.visits === 0 && !g.visit) addBuzz(s, T.buzzReact)
    } else if (ev.type === 'stream/words') heard(s, ev.words)
    else if (ev.type === 'stream/said' && ev.to !== undefined) {
      const open = g.visit?.open
      if (open && (ev.to === `guest:${open.id}` || ev.to === open.guest)) answer(s, true, 'keys')
    }
  },
  // Nothing runs overnight: a call still on at midnight ends with the stream.
  onDayEnd(s) {
    if (s.guests.visit) endVisit(s)
  },
}

function addBuzz(s: GameState, points: number): void {
  const g = s.guests
  g.buzz = clamp(g.buzz + points, 0, 100)
  const step = [...T.quarters].reverse().find((q) => g.buzz >= q) ?? 0
  if (step > g.told) {
    g.told = step
    emit(s, { type: 'guests/buzz', buzz: g.buzz, step })
  }
}

/** Speech: a guest's name or a keyword of their line answers it. */
function heard(s: GameState, words: readonly string[]): void {
  const open = s.guests.visit?.open
  if (!open) return
  const def = LINE_BY_ID[open.line]!
  const keys = [...GUESTS[open.guest].hears, ...(def.ask?.keywords ?? [])]
  if (words.some((w) => keys.includes(w.toLowerCase()))) answer(s, true, 'speech')
}

function answer(s: GameState, right: boolean, via: Via | 'reply'): void {
  const v = s.guests.visit!
  const open = v.open!
  const now = s.clock.sec
  v.open = null
  v.nextAt = Math.max(v.nextAt, now + T.lineGap)
  if (right) v.answered++
  else v.misread++
  if (right) s.guests.today.answered++
  else s.guests.today.misread++
  bump(s, right ? T.answerBump : T.misreadBump)
  emit(s, { type: 'guests/answered', id: open.id, guest: open.guest, right, via })
}

function visitTick(s: GameState, dt: number): void {
  const g = s.guests
  const v = g.visit!
  const now = s.clock.sec
  g.today.visitSec += dt
  if (v.open && now > v.open.until) {
    const { id, guest } = v.open
    v.open = null
    v.missed++
    g.today.missed++
    v.endsAt -= T.missCutSec
    v.nextAt = Math.max(v.nextAt, now + T.lineGap)
    bump(s, T.missBump)
    emit(s, { type: 'guests/missed', id, guest })
  }
  if (now >= v.endsAt) return endVisit(s)
  // A line opens only when it can run its whole window before the call ends.
  if (!v.open && now >= v.nextAt && v.next < GUEST_LINES.length && now + T.lineWindow <= v.endsAt) {
    const def = GUEST_LINES[v.next++]!
    const id = s.nextId++
    v.open = { id, line: def.id, guest: def.guest, at: now, until: now + T.lineWindow }
    v.nextAt = now + T.lineEvery
    g.today.lines++
    emit(s, {
      type: 'guests/line',
      id,
      line: def.id,
      guest: def.guest,
      text: def.text,
      ...(def.setup ? { setup: def.setup } : {}),
      until: now + T.lineWindow,
    })
  }
}

/** The call ends: each guest says goodbye (content/mail.ts GUEST_GOODBYES), and everything they brought goes. */
function endVisit(s: GameState): void {
  const g = s.guests
  const v = g.visit!
  g.visit = null
  g.workers = 0
  g.bye = s.clock.sec
  feedAudience(s, { guests: false })
  dropLift(s, 'guests')
  for (const l of GUEST_GOODBYES) emit(s, { type: 'guests/bye', guest: l.guest, line: l.id, text: l.text })
  emit(s, { type: 'guests/leave', answered: v.answered, missed: v.missed })
}

// ---------- for other systems ----------

/**
 * The guests' email was accepted: the visit starts now (SPEC 7). It brings token credit, a jump in interest, more agents
 * allowed, a fifth more viewers while it lasts and a tenth more fans tonight.
 */
export function startVisit(
  s: GameState,
  o: { seconds: number; credit: number; interest: number; workers: number },
): void {
  const g = s.guests
  if (s.clock.phase !== 'live' || g.visit) return
  const now = s.clock.sec
  g.visit = {
    startedAt: now, endsAt: now + o.seconds, next: 0, nextAt: now + T.firstLineSec, open: null,
    answered: 0, misread: 0, missed: 0,
  }
  g.visits++
  g.invite = 'none'
  g.buzz = 0
  g.told = 0
  g.workers = o.workers
  giftCredit(s, o.credit)
  bump(s, o.interest)
  feedAudience(s, { guests: true })
  liftViewers(s, 'guests', T.viewerLift)
  fanBonusTonight(s, T.fanBonus)
  openMoment(s, { kind: 'guests', valence: 1, size: T.arriveSize })
  emit(s, { type: 'guests/arrive', seconds: o.seconds })
}

/** The invite was turned down or let lapse: buzz falls and they ask again when it refills. */
export function setBuzz(s: GameState, buzz: number): void {
  const g = s.guests
  g.buzz = clamp(buzz, 0, 100)
  g.told = [...T.quarters].reverse().find((q) => g.buzz >= q) ?? 0
  if (g.invite === 'sent') g.invite = 'none'
}
