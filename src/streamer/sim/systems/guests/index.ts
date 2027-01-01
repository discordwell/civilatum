// The guest events (SPEC section 12). A meter fills while the stream is live, and fills faster the further the build
// is behind the pace that publishes by day 20 and the longer code has been off the stream. Full, it brings the next
// guest's email; accepting it starts the event at once (the inbox calls startVisit()). For 180 s that one guest is on
// call and in chat, code on stream is the best thing to show (the audience reads `guests`), a token credit arrives,
// Claude rushes (guestRush) and viewers rise a fifth; the guest's lines want answers in time, and each one left on read
// costs interest and cuts the call short. The guests take turns, one event at a time.
import { GUEST_EVENT_CHAT } from '../../../content/chat'
import { NEUTRAL_BYE } from '../../../content/after'
import { GUESTS, GUEST_PARTS, NEUTRAL, ROSTER } from '../../../content/mail'
import type { GuestId, GuestLine, GuestSaid } from '../../../content/mail'
import { TIERS } from '../../../builds/ladder'
import { afterwards } from '../../afterwards'
import type { GameState, System } from '../../types'
import { clamp, emit } from '../../util'
import { AUDIENCE, bump, fanBonusTonight, feedAudience, openMoment } from '../audience'
import { chatEcho, chatHears } from '../chat'
import { CLOCK } from '../clock'
import { giftCredit } from '../money'
import { stalledForMoney } from '../agents/stall'
import { hadToday } from '../happening/off'
import { handsFull, sayAloud } from '../senses'
import { soundKey } from '../senses/sound'
import type { Via } from '../senses/types'
import { GUESTS_TUNING } from './tuning'
import type { GuestReply, GuestsDay, GuestsState, OpenLine } from './types'

export { GUESTS_TUNING }

const T = GUESTS_TUNING

/** The last clock second at which a guest writes. */
const lastInvite = (): number => CLOCK.liveSec - T.inviteFits

/** At this pace the meter is full while a guest can still write today: the day is theirs, and nothing else of its kind comes. */
export function writesToday(s: GameState): boolean {
  const g = s.guests
  const left = lastInvite() - s.clock.sec
  return left >= 0 && (g.invite === 'due' || (g.invite === 'none' && g.meter + meterRate(s) * left >= T.nearlyFull))
}

const freshDay = (meter: number): GuestsDay => ({
  meterOpen: meter, guests: [], visitSec: 0, lines: 0, answered: 0, missed: 0,
})

const perGuest = (): Record<GuestId, number> =>
  Object.fromEntries(ROSTER.map((g) => [g.id, 0])) as Record<GuestId, number>

const LINE_BY_ID: Record<string, GuestLine> = Object.fromEntries(
  [...NEUTRAL, ...Object.values(GUEST_PARTS).flatMap((p) => [...p.hello, ...p.lines])].map((l) => [l.id, l]),
)

/**
 * Whose email the meter brings: the guest with the fewest events this run, then the fewest emails, then the first on
 * the roster. (user, 2026-12-15) one guest at a time, and they take turns before one comes twice.
 */
function nextGuest(g: GuestsState): GuestId {
  return ROSTER.map((r) => r.id).sort((a, b) => g.came[a] - g.came[b] || g.asked[a] - g.asked[b])[0]!
}

/**
 * How far the build is behind the pace that publishes by day T.paceDays: the share of the points due by now that are
 * missing, 0 on pace or ahead, 1 with nothing built. The pace runs through live time: points due by now are the whole
 * build's share of the stream time spent so far. Over the first T.behindWarmDays the share is of those days' points,
 * so the first minutes of a run, before anything could be built, do not read as a run thrown away.
 *
 * A share and not a count of days behind: a player who builds a little slower than the pace stays a little behind
 * all run, where their days behind would grow with the run until the meter treated them like one who never codes.
 */
export function behindPace(s: GameState): number {
  const perDay = TIERS[TIERS.length - 1]!.points / T.paceDays
  const days = s.clock.day - 1 + s.clock.sec / CLOCK.liveSec
  const missing = days * perDay - s.build.points
  return clamp(missing / (Math.max(days, T.behindWarmDays) * perDay), 0, 1)
}

/** How long code has been off the stream, 0 just now, 1 at T.offFullSec of live time. */
export const offStream = (s: GameState): number => clamp(s.guests.offSec / T.offFullSec, 0, 1)

/** The meter's fill a live second, now. */
export function meterRate(s: GameState): number {
  if (afterwards(s)) return T.fillPerSec // there is nothing any more that he should be at
  const stalled = stalledForMoney(s) ? T.stalledPerSec : 0
  return T.fillPerSec + T.behindPerSec * behindPace(s) + T.offPerSec * offStream(s) + stalled
}

/** In how many days whoever is next calls in, at this pace: 0 today. A meter that is full too late for a visit brings them first thing on the next one. */
export function daysToNext(s: GameState): number {
  const full = s.clock.sec + (100 - s.guests.meter) / meterRate(s)
  const day = Math.floor(full / CLOCK.liveSec)
  return Math.max(hadToday(s) ? 1 : 0, full - day * CLOCK.liveSec > lastInvite() ? day + 1 : day)
}

/** The line a guest is waiting on an answer to, with its words. Chat draws it; the call tile shows it. */
export function openLine(s: GameState): (OpenLine & { def: GuestLine }) | null {
  const open = s.guests.visit?.open
  return open ? { ...open, def: LINE_BY_ID[open.line]! } : null
}

/** A guest is on call now. */
export const onCall = (s: GameState): boolean => s.guests.visit !== null

/** The call just ended: the guest's goodbye, for as long as the tile still shows it. Chat had it as guests/bye. */
export function farewell(s: GameState): GuestSaid | null {
  const b = s.guests.bye
  if (!b || s.clock.phase !== 'live' || s.clock.sec >= b.at + T.byeSec) return null
  return byeOf(s, b.guest)
}

const byeOf = (s: GameState, guest: GuestId): GuestSaid => {
  if (afterwards(s)) return { ...NEUTRAL_BYE, guest }
  const bye = GUEST_PARTS[guest].bye
  return bye[(Math.max(1, s.guests.came[guest]) - 1) % bye.length]!
}

/**
 * The guest's rush: while a guest is on call Claude works at Fast's speed in every terminal, and Fast costs no more than
 * Regular. (user, 2026-12-15) "everyone is very interested in vibe coding while that event is active."
 */
export const guestRush = (s: GameState): boolean => T.rush && s.guests.visit !== null

export const guestsSystem: System = {
  id: 'guests',
  init(s) {
    const g: GuestsState = {
      meter: 0,
      told: 0,
      next: ROSTER[0].id,
      invite: 'none',
      visit: null,
      visits: 0,
      came: perGuest(),
      asked: perGuest(),
      said: perGuest(),
      offSec: 0,
      bye: null,
      today: freshDay(0),
      yesterday: null,
    }
    s.guests = g
  },
  onDayStart(s) {
    const g = s.guests
    if (s.clock.day > 1) g.yesterday = g.today
    g.today = freshDay(g.meter)
  },
  // A meter that filled too late yesterday sends its email as the stream starts.
  onGoLive(s) {
    const g = s.guests
    g.today = freshDay(g.meter)
    g.bye = null
    if (g.invite === 'due') invite(s)
  },
  tick(s, dt) {
    const g = s.guests
    const now = s.clock.sec
    g.offSec = s.audience.share.terminal >= T.codeShare ? 0 : g.offSec + dt
    if (!g.visit && g.invite === 'none') {
      fillMeter(s, meterRate(s) * dt)
      if (g.meter >= 100) g.invite = 'due'
    }
    if (g.invite === 'due' && now <= lastInvite() && !hadToday(s)) invite(s)
    if (g.visit) visitTick(s, dt)
  },
  handle(s, a) {
    if (a.type !== 'guests/answer') return false
    const open = s.guests.visit?.open
    if (s.clock.phase === 'live' && open && open.id === a.id) say(s, a.option)
    return true
  },
  onEvent(s, ev) {
    if (s.clock.phase !== 'live') return
    if (ev.type === 'stream/words') heard(s, ev.words, ev.final && ev.typed === true)
    // A Say line sent to them, which the box has said, or T while a game has the keys (senses: a call-out is the reply then).
    else if ((ev.type === 'stream/said' || ev.type === 'stream/calledOut') && ev.to !== undefined) {
      const open = s.guests.visit?.open
      if (!open || (ev.to !== `guest:${open.id}` && ev.to !== open.guest)) return
      if (ev.type === 'stream/said') answer(s, 'keys')
      else say(s, keyedReply(LINE_BY_ID[open.line]!))
    }
  },
  // Nothing runs overnight: a call still on at midnight ends with the stream.
  onDayEnd(s) {
    if (s.guests.visit) endVisit(s)
  },
}

/**
 * The next guest's email goes out: the inbox delivers it. (user, 2026-12-15) "So the email no longer waits for tier 3 or
 * for code on stream."
 */
function invite(s: GameState): void {
  const g = s.guests
  g.invite = 'sent'
  g.asked[g.next]++
  emit(s, { type: 'guests/invite', guest: g.next })
  chatEcho(s, named(GUEST_EVENT_CHAT.invite, g.next), 3)
}

function fillMeter(s: GameState, points: number): void {
  const g = s.guests
  g.meter = clamp(g.meter + points, 0, 100)
  const step = [...T.quarters].reverse().find((q) => g.meter >= q) ?? 0
  if (step > g.told) {
    g.told = step
    emit(s, { type: 'guests/meter', meter: g.meter, step, guest: g.next })
    if (step >= 50) chatEcho(s, named(GUEST_EVENT_CHAT.meter, g.next), 2)
  }
}

/** Chat's lines about a guest, their handle in place of {guest}, and in capitals in place of {GUEST}. */
const named = (lines: readonly string[], guest: GuestId): string[] =>
  lines.map((l) => l.replaceAll('{guest}', guest).replaceAll('{GUEST}', guest.toUpperCase()))

/**
 * Speech: the guest's name or a keyword of their line answers it, and so does a whole line that he typed. What was heard is spelled as speech matching does.
 */
function heard(s: GameState, words: readonly string[], line: boolean): void {
  const open = s.guests.visit?.open
  if (!open) return
  const keys = [open.guest, ...GUESTS[open.guest].hears, ...LINE_BY_ID[open.line]!.ask.keywords].map(soundKey)
  if ((line && words.length > 1) || words.some((w) => keys.includes(w))) answer(s, 'speech')
}

/** Which of a line's three replies the keys send (the Say box, and T in a game): the honest one. */
export const keyedReply = (def: GuestLine): 0 | 1 | 2 => (def.ask.misheard === 0 ? 1 : 0)

/** One of the three replies: he says it. */
function say(s: GameState, option: 0 | 1 | 2): void {
  const { replies, misheard, quote } = LINE_BY_ID[s.guests.visit!.open!.line]!.ask
  const text = replies[option]!
  sayAloud(s, text)
  answer(s, 'reply', { say: text, quote: option === misheard ? quote : null })
}

/** They have their answer, whichever it is. */
function answer(s: GameState, via: Via | 'reply', reply: GuestReply | null = null): void {
  const v = s.guests.visit!
  const open = v.open!
  v.open = null
  v.nextAt = Math.max(v.nextAt, s.clock.sec + T.lineGap)
  v.answered++
  s.guests.today.answered++
  bump(s, T.answerBump, 'guest')
  emit(s, { type: 'guests/answered', id: open.id, guest: open.guest, via, reply })
}

function visitTick(s: GameState, dt: number): void {
  const g = s.guests
  const v = g.visit!
  const now = s.clock.sec
  g.today.visitSec += dt
  if (v.open && handsFull(s)) v.open.until += dt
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
  if (!v.open && now >= v.nextAt && now + T.lineWindow <= v.endsAt) {
    const def = nextLine(s)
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
    chatHears(s, def.chat)
  }
}

/** The guest's greeting first; then their lines, going on from where their last event stopped. */
function nextLine(s: GameState): GuestLine {
  const g = s.guests
  const v = g.visit!
  const part = GUEST_PARTS[v.guest]
  if (!v.hello) {
    v.hello = true
    return part.hello[(g.came[v.guest] - 1) % part.hello.length]!
  }
  if (afterwards(s)) {
    // Of all of them together: nobody asks what another one has just asked.
    const said = Object.values(g.said).reduce((a, b) => a + b, 0)
    g.said[v.guest]++
    return { ...NEUTRAL[said % NEUTRAL.length]!, guest: v.guest }
  }
  return part.lines[g.said[v.guest]++ % part.lines.length]!
}

/** The call ends: the guest says goodbye, and everything they brought goes. */
function endVisit(s: GameState): void {
  const g = s.guests
  const v = g.visit!
  g.visit = null
  g.bye = { at: s.clock.sec, guest: v.guest }
  feedAudience(s, { guests: false })
  const bye = byeOf(s, v.guest)
  emit(s, { type: 'guests/bye', guest: v.guest, line: bye.id, text: bye.text })
  chatHears(s, bye.chat)
  chatEcho(s, named(GUEST_EVENT_CHAT.leave, v.guest), 3)
  emit(s, { type: 'guests/leave', guest: v.guest, answered: v.answered, missed: v.missed })
}

// ---------- for other systems ----------

/**
 * A guest's email was accepted: their event starts now. It brings token credit, a jump in interest, the rush, a fifth
 * more viewers while it lasts and a tenth more fans tonight. A second event never starts over one.
 */
export function startVisit(
  s: GameState,
  o: { guest: GuestId; seconds: number; credit: number; interest: number },
): void {
  const g = s.guests
  if (s.clock.phase !== 'live' || g.visit) return
  const now = s.clock.sec
  g.visit = {
    guest: o.guest, startedAt: now, endsAt: Math.min(now + o.seconds, CLOCK.liveSec - T.outSec), hello: false, nextAt: now + T.firstLineSec, open: null,
    answered: 0, missed: 0,
  }
  g.visits++
  g.came[o.guest]++
  g.today.guests = [...g.today.guests, o.guest]
  g.invite = 'none'
  g.meter = 0
  g.told = 0
  g.next = nextGuest(g)
  // A smaller channel is brought less, by the root of its size: a stream nobody watches is no way to live off guests.
  const credit = Math.round((o.credit * Math.min(1, Math.sqrt(s.audience.fans / AUDIENCE.startFans))) / 500) * 500
  if (credit > 0) giftCredit(s, credit)
  bump(s, o.interest)
  feedAudience(s, { guests: true })
  fanBonusTonight(s, T.fanBonus)
  openMoment(s, { kind: 'guests', valence: 1, size: T.arriveSize })
  emit(s, { type: 'guests/arrive', guest: o.guest, seconds: o.seconds, credit })
}

/** The email was turned down or let lapse: the meter falls, and the next guest in turn writes when it refills. */
export function setMeter(s: GameState, meter: number): void {
  const g = s.guests
  g.meter = clamp(meter, 0, 100)
  g.told = [...T.quarters].reverse().find((q) => g.meter >= q) ?? 0
  if (g.invite === 'sent') g.invite = 'none'
  g.next = nextGuest(g)
}
