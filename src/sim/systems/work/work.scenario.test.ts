// Whole stretches of play on the work laptop, driven only through createGame, dispatch and step, with scripted
// players: a perfect clerk, a player who never looks back, a juggler, and a random monkey for many days.
// Assertions are what the player sees and what the other units read: the inbox, chat, calendar, presence,
// job security by reason, today's tally, the day summary, the urgency glow and the next ping's promised urgency.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { DAY_START_MIN, SIM_MIN_PER_SEC, TICK_SEC, WORK_END_MIN } from '../../types'
import type { Action, GameEvent, GameState, Mods, Realism, View, WorkApp } from '../../types'
import { canUse, endGame, isLookingAt, isWorkHours } from '../../util'
import { EMAILS, MEETINGS, PINGS } from '../../../content/work'
import { EMAIL_WANTS, REASON, WORK, workUrgency } from '.'
import { MAX_TOASTS, settled, sleepNow, startDay, typeTheCode } from '../../testkit'
import { JOB_TUNING } from '../job'
import { isMoving } from '../../player'

type Ev<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>
type Player = (s: GameState) => void

const of = <T extends GameEvent['type']>(events: GameEvent[], type: T): Ev<T>[] => events.filter((e): e is Ev<T> => e.type === type)
const WORK_REASONS = new Set<string>(Object.values(REASON))
/** Job security moved by the job on the work laptop, optionally for one reason. */
const workSecurity = (events: GameEvent[], reason?: string): number =>
  of(events, 'security')
    .filter((e) => (reason === undefined ? WORK_REASONS.has(e.reason) : e.reason === reason))
    .reduce((sum, e) => sum + e.delta, 0)
const PROBLEMS = ['emailMissed', 'pingMissed', 'meetingSkipped', 'calloutMissed', 'phishClicked'] as const
const pingUrgency = (contentId: string) => PINGS.find((d) => d.id === contentId)!.urgency

function startedGame(seed: number, realism: Realism = 'standard'): GameState {
  const s = createGame(seed, realism)
  dispatch(s, { type: 'clock/startDay' })
  drainOutbox(s)
  return s
}

/** The player acts, then the world moves one tick. Returns everything that happened. */
function tick(s: GameState, player?: Player): GameEvent[] {
  player?.(s)
  const acted = drainOutbox(s)
  step(s, TICK_SEC)
  return [...acted, ...drainOutbox(s)]
}

function playWhile(s: GameState, going: () => boolean, player?: Player, after?: (ev: GameEvent[]) => void): GameEvent[] {
  const all: GameEvent[] = []
  for (let n = 0; going() && s.clock.phase === 'day' && n < 30000; n++) {
    const ev = tick(s, player)
    after?.(ev)
    all.push(...ev)
  }
  return all
}

function act(s: GameState, a: Action): GameEvent[] {
  dispatch(s, a)
  return drainOutbox(s)
}

function look(s: GameState, view: View): void {
  if (s.player.view !== view && !s.player.busy && !isMoving(s)) dispatch(s, { type: 'player/look', view })
}

/**
 * Keeps the run alive so a day's whole bill can be read from its events (the job unit would fire you). Security
 * sits at 50 so rewards show too; one compounded miss bigger than that still fires you within its tick.
 */
const employed: Player = (s) => {
  s.job.security = 50
}

/** One action a tick at the work laptop, most urgent first, always the right call. Typing is one key a tick. */
function clerkAct(s: GameState): void {
  if (typeTheCode(s) || !canUse(s, 'work')) return
  const w = s.work
  const called = w.meetings.find((m) => m.callout)
  if (called) return dispatch(s, { type: 'work/answerCallout', meetingId: called.id })
  const ringing = w.meetings.find((m) => m.state === 'ringing')
  if (ringing) return dispatch(s, { type: 'work/joinMeeting', meetingId: ringing.id })
  // (user, 2026-11-30) Chat in Slacker, mail in the mail app: a switch is one action.
  const ping = w.pings.filter((p) => p.state === 'open').sort((a, b) => a.timeLeft - b.timeLeft)[0]
  if (ping) return dispatch(s, w.app === 'chat' ? { type: 'work/ping', pingId: ping.id, reply: ping.replies.findIndex((r) => r.good) } : { type: 'work/app', app: 'chat' })
  const email = w.emails.filter((e) => e.state === 'open').sort((a, b) => a.timeLeft - b.timeLeft)[0]
  if (!email) return
  if (w.app !== 'mail') return dispatch(s, { type: 'work/app', app: 'mail' })
  if (EMAIL_WANTS[email.kind] === 'archive') return dispatch(s, { type: 'work/archive', emailIds: [email.id] })
  if (email.replyTyped < email.replyText.length) return dispatch(s, { type: 'work/typeReply', emailId: email.id, keys: 1 })
  dispatch(s, { type: 'work/respond', emailId: email.id })
}
const clerk: Player = (s) => {
  look(s, 'work')
  clerkAct(s)
}

/** Fifteen seconds on the work laptop doing it right, fifteen on the home laptop. */
const juggler: Player = (s) => {
  employed(s)
  const atWork = Math.floor(s.clock.elapsedSec / 15) % 2 === 0
  look(s, atWork ? 'work' : 'home')
  if (atWork) clerkAct(s)
}

// ---------- invariants a run must keep on every tick ----------

function fail(s: GameState, what: string): never {
  throw new Error(`day ${s.clock.day} ${s.clock.minute.toFixed(1)}: ${what}`)
}

/** The key of the first number under `v` that is NaN or infinite, or null. */
function badNumber(v: unknown, key = ''): string | null {
  if (typeof v === 'number') return Number.isFinite(v) ? null : `${key} is ${v}`
  if (v === null || typeof v !== 'object') return null
  for (const [k, x] of Object.entries(v)) {
    const bad = badNumber(x, k)
    if (bad) return bad
  }
  return null
}

function checkWork(s: GameState, bound = { emails: 40, pings: 15 }): void {
  const w = s.work
  const M = WORK.meeting
  const { seenContent: _ids, ...numeric } = w
  const bad = badNumber(numeric)
  if (bad) fail(s, `work: ${bad}`)
  if (!Number.isFinite(s.job.security) || s.job.security < 0 || s.job.security > 100) fail(s, `security ${s.job.security}`)
  const u = workUrgency(s)
  if (!(u >= 0 && u <= 1)) fail(s, `workUrgency ${u}`)
  if (!Number.isInteger(w.missStreak) || w.missStreak < 0) fail(s, `missStreak ${w.missStreak}`)

  if (w.emails.length > bound.emails) fail(s, `${w.emails.length} emails`)
  if (w.pings.length > bound.pings) fail(s, `${w.pings.length} pings`)
  if (new Set(w.emails.map((e) => e.id)).size !== w.emails.length) fail(s, 'duplicate email ids')
  if (new Set(w.pings.map((p) => p.id)).size !== w.pings.length) fail(s, 'duplicate ping ids')
  for (const e of w.emails) {
    const limit = e.state === 'open' ? e.timeTotal : WORK.email.lingerSec
    if (e.timeLeft < 0 || e.timeLeft > limit) fail(s, `email ${e.state} timeLeft ${e.timeLeft} of ${limit}`)
    if (e.replyTyped < 0 || e.replyTyped > e.replyText.length) fail(s, `replyTyped ${e.replyTyped} of ${e.replyText.length}`)
  }
  for (const p of w.pings) {
    const limit = p.state === 'open' ? p.timeTotal : WORK.ping.lingerSec
    if (p.timeLeft < 0 || p.timeLeft > limit) fail(s, `ping ${p.state} timeLeft ${p.timeLeft} of ${limit}`)
    if (p.replies.length !== 3) fail(s, `ping with ${p.replies.length} replies`)
  }
  if (w.meetings.length > M.perDay[1]) fail(s, `${w.meetings.length} meetings`)
  w.meetings.forEach((m, i) => {
    if (m.calloutsLeft !== m.pendingCallouts.length) fail(s, `calloutsLeft ${m.calloutsLeft} vs ${m.pendingCallouts.length} pending`)
    if (m.ringLeft < 0 || m.ringLeft > M.ringSec) fail(s, `ringLeft ${m.ringLeft}`)
    if (m.nextCalloutIn < 0) fail(s, `nextCalloutIn ${m.nextCalloutIn}`)
    if (m.callout && (m.state !== 'joined' || m.callout.timeLeft <= 0 || m.callout.timeLeft > M.calloutSec)) fail(s, `callout ${m.state} ${m.callout.timeLeft}`)
    if (m.startMin < M.firstStartMin || m.endMin > M.lastEndMin) fail(s, `meeting ${m.startMin}-${m.endMin}`)
    if (i > 0 && m.startMin < w.meetings[i - 1]!.endMin) fail(s, 'meetings overlap or are out of order')
  })
  if (w.deputyLeft < 0 || w.deputyLeft > Math.max(0, s.mods.delegationsPerDay)) fail(s, `deputyLeft ${w.deputyLeft}`)
  if (w.app !== 'mail' && w.app !== 'chat') fail(s, `app ${w.app}`)
  for (const e of w.emails) if ((e.state === 'open' || e.state === 'missed') !== (e.handled === null)) fail(s, `email ${e.state} handled ${JSON.stringify(e.handled)}`)
  if (s.clock.phase === 'day' && !(w.nextEmailIn > 0 && w.nextPingIn > 0)) fail(s, `arrival timers ${w.nextEmailIn} ${w.nextPingIn}`)
  if (w.presence === 'away' && (!isWorkHours(s) || s.mods.autoPresence || isLookingAt(s, 'work') || w.awaySec < s.mods.awayGraceSec)) fail(s, 'Away when you should not be')
  if (new Set(w.seenContent).size !== w.seenContent.length) fail(s, 'seenContent repeats')
  if (w.seenContent.length > EMAILS.length + PINGS.length + MEETINGS.length) fail(s, 'seenContent outgrew the content')
  if (s.toasts.length > MAX_TOASTS) fail(s, `${s.toasts.length} toasts`)
}

/** Event-level rules: one outcome per item, callouts only inside their meeting, replies sent only when typed. */
function resolutionLedger() {
  const done = new Set<string>()
  const once = (s: GameState, id: string) => {
    if (done.has(id)) fail(s, `${id} resolved twice`)
    done.add(id)
  }
  return (s: GameState, events: GameEvent[]) => {
    for (const ev of events) {
      switch (ev.type) {
        case 'emailHandled': {
          once(s, ev.emailId)
          const e = s.work.emails.find((x) => x.id === ev.emailId)
          // (the auto-reply answers without typing)
          if (ev.action === 'respond' && ev.by === 'you' && e && e.replyTyped < e.replyText.length) fail(s, 'reply sent half-typed')
          if (ev.by === 'deputy' && e && e.timeLeft > 0 && e.state === 'open') fail(s, 'the deputy left it open')
          break
        }
        case 'emailMissed':
          once(s, ev.emailId)
          break
        case 'pingHandled':
        case 'pingMissed':
          once(s, ev.pingId)
          break
        case 'meetingJoined':
        case 'meetingSkipped':
          once(s, ev.meetingId)
          break
        case 'calledOn': {
          const m = s.work.meetings.find((x) => x.id === ev.meetingId)!
          if (m.state !== 'joined' || s.clock.minute >= m.endMin) fail(s, `called on in a ${m.state} meeting at ${s.clock.minute} (ends ${m.endMin})`)
          break
        }
      }
    }
  }
}

// ---------- whole days ----------

describe('a whole day at the work laptop', () => {
  it.each(['vibes', 'standard', 'staff'] as Realism[])('a clerk who never leaves clears the %s day without a miss', (realism) => {
    const s = startedGame(101, realism)
    const calendar = s.work.meetings.map((m) => ({ id: m.id, callouts: m.calloutsLeft }))
    const ledger = resolutionLedger()
    const ev = playWhile(s, () => s.clock.minute < s.clock.bedtime - 1, clerk, (e) => {
      ledger(s, e)
      checkWork(s)
    })

    for (const t of PROBLEMS) expect(of(ev, t)).toEqual([])
    expect(of(ev, 'presence')).toEqual([])
    const emails = of(ev, 'emailHandled')
    const pings = of(ev, 'pingHandled')
    const callouts = of(ev, 'calloutAnswered')
    expect(emails.length).toBeGreaterThan(8)
    expect(emails.every((e) => e.result === 'right' && e.by === 'you')).toBe(true)
    expect(emails.length).toBe(of(ev, 'emailArrived').length - s.work.emails.filter((e) => e.state === 'open').length)
    expect(pings.length).toBeGreaterThan(3)
    expect(pings.every((p) => p.good)).toBe(true)
    expect(callouts.every((c) => !c.auto)).toBe(true)
    for (const m of calendar) expect(of(ev, 'calledOn').filter((c) => c.meetingId === m.id)).toHaveLength(m.callouts)
    expect(s.work.meetings.every((m) => m.state === 'over')).toBe(true)

    // (user, 2026-11-27) Response time is the grade. A clerk who answers at once earns close to the top of each
    // reward and counts close to a whole item each; an answer at the buzzer would earn the bottom and count half.
    const items = emails.length + pings.length + callouts.length
    expect(s.job.today).toMatchObject({ fumbled: 0, missed: 0 })
    expect(s.job.today.handled).toBeLessThanOrEqual(items + 1e-9)
    expect(s.job.today.handled).toBeGreaterThan(0.9 * items)
    const top = emails.length * WORK.email.right[1] + pings.length * WORK.ping.good[1] + callouts.length * WORK.meeting.calloutAnswered[1]
    expect(workSecurity(ev)).toBeLessThanOrEqual(top + 1e-9)
    expect(workSecurity(ev)).toBeGreaterThan(0.9 * top)
    expect(s.job.security).toBeGreaterThan(70)

    playWhile(s, () => true, clerk)
    expect(s.clock.phase).toBe('summary')
    expect(s.summary!.notes).toContainEqual({ label: `Meetings attended: ${calendar.length} of ${calendar.length}`, tone: 'good' })
  })

  it('a player who turns to the home laptop at 9:00 and never looks back pays for every item, and on day 2 is fired before 5 PM', () => {
    const s = startedGame(202)
    const meetings = s.work.meetings
    look(s, 'home')
    const at: { minute: number; ev: GameEvent }[] = []
    playWhile(s, () => s.clock.minute < s.clock.bedtime - 1, employed, (ev) => {
      for (const e of ev) at.push({ minute: s.clock.minute, ev: e })
      checkWork(s)
    })
    const ev = at.map((x) => x.ev)

    // (user, 2026-11-27) Away for a whole day while work is coming in: fired. Played from the starting security
    // (the run above holds security at 50 so every miss can be checked); compounding does it before 5 PM.
    // (user, 2026-11-29) From day 2: on day 1 the same day stops at the floor.
    const first = startedGame(202)
    look(first, 'home')
    playWhile(first, () => first.clock.minute < first.clock.bedtime - 1)
    expect(first.ending).toBeNull()
    expect(first.job.security).toBe(JOB_TUNING.firstDayFloor)
    const fresh = createGame(202)
    startDay(fresh, 2)
    look(fresh, 'home')
    playWhile(fresh, () => fresh.clock.minute < fresh.clock.bedtime - 1)
    expect(fresh.ending?.kind).toBe('fired')
    expect(fresh.clock.minute).toBeLessThan(WORK_END_MIN)
    for (const t of ['pingHandled', 'meetingJoined', 'calledOn'] as const) expect(of(ev, t)).toEqual([])
    // Only your deputy answered anything: mail whose clock ran out, mods.delegationsPerDay of it.
    const deputy = of(ev, 'emailHandled')
    expect(deputy.every((e) => e.by === 'deputy')).toBe(true)
    expect(deputy.length).toBeLessThanOrEqual(s.mods.delegationsPerDay)
    // Away 25 s in, and drained every second from then on.
    const presence = at.filter((x) => x.ev.type === 'presence' && x.minute < WORK_END_MIN)
    expect(presence.map((x) => x.ev)).toEqual([{ type: 'presence', presence: 'away' }])
    expect(presence[0]!.minute - DAY_START_MIN).toBeCloseTo(s.mods.awayGraceSec * 2, 0)
    const workSec = Math.min(s.clock.elapsedSec, (WORK_END_MIN - DAY_START_MIN) / SIM_MIN_PER_SEC) // no drain after 5 PM
    const expectedDrain = -WORK.presence.awayDrainPerSec * Math.floor(workSec - s.mods.awayGraceSec)
    expect(Math.abs(workSecurity(ev, REASON.away) - expectedDrain)).toBeLessThan(0.1)

    // Every email and ping whose clock ran out was missed, and every meeting rang out.
    const urgencyOf = new Map(of(ev, 'emailArrived').map((e) => [e.emailId, e.urgency]))
    const missed = of(ev, 'emailMissed')
    expect(missed.length).toBe(urgencyOf.size - s.work.emails.filter((e) => e.state === 'open').length - deputy.length)
    const pingsMissed = of(ev, 'pingMissed').length
    expect(pingsMissed).toBe(of(ev, 'pingArrived').length - s.work.pings.filter((p) => p.state === 'open').length)
    expect(of(ev, 'meetingSkipped')).toHaveLength(meetings.filter((m) => m.state === 'skipped').length)
    expect(meetings.every((m) => m.state === 'skipped' || m.state === 'scheduled' || m.state === 'ringing')).toBe(true)
    // (user, 2026-11-27) Neglect compounds: each item missed in a row while Away costs awayMissGrowth more than the last.
    // Each miss's security event comes just before it (the firing, if it fired you, in between); `employed` sets
    // security to 50 every tick, so the cost a single miss can show is capped there.
    let away = false
    let streak = 0
    let compounded = 0
    at.forEach((x, i) => {
      if (x.ev.type === 'presence') away = x.ev.presence === 'away'
      const base =
        x.ev.type === 'emailMissed' ? WORK.email.missedPerUrgency * urgencyOf.get(x.ev.emailId)! : x.ev.type === 'pingMissed' ? WORK.ping.missed : x.ev.type === 'meetingSkipped' ? WORK.meeting.skipped : null
      if (base === null) return
      const paid = at.slice(0, i).reverse().find((y) => y.ev.type === 'security')!.ev
      const cost = base * (away ? Math.pow(1 + WORK.awayMissGrowth, streak) : 1)
      // (user, 2026-11-29) and day 1 stops at its floor, so one miss can take no more than the way down to it.
      expect(paid.type === 'security' ? paid.delta : NaN).toBeCloseTo(Math.max(cost, JOB_TUNING.firstDayFloor - 50), 0)
      if (away) {
        streak++
        if (streak > 1) compounded++
      }
    })
    expect(compounded).toBeGreaterThan(5)
    expect(s.job.today).toMatchObject({
      fumbled: deputy.filter((e) => e.result === 'wrong').length,
      missed: missed.length + pingsMissed + of(ev, 'meetingSkipped').length * WORK.gradeWeight.meetingSkipped,
    })
    expect(s.job.today.handled).toBeLessThanOrEqual(deputy.filter((e) => e.result === 'right').length)
  })

  it('a meeting joined in its last moment of ringing still runs, its callouts squeezed into what is left', () => {
    let seed = 300
    let s = startedGame(seed)
    while (!s.work.meetings.some((m) => m.endMin - m.startMin === 30 && m.calloutsLeft >= 2)) s = startedGame(++seed)
    const m = s.work.meetings.find((x) => x.endMin - x.startMin === 30 && x.calloutsLeft >= 2)!
    const ledger = resolutionLedger()
    playWhile(s, () => m.state !== 'ringing', employed)
    playWhile(s, () => m.ringLeft > TICK_SEC * 1.5, employed)
    expect(m.state).toBe('ringing')
    act(s, { type: 'work/joinMeeting', meetingId: m.id })
    expect(m.state).toBe('joined')
    const ev = playWhile(s, () => m.state === 'joined', (x) => {
      employed(x)
      if (m.callout) act(x, { type: 'work/answerCallout', meetingId: m.id })
    }, (e) => {
      ledger(s, e)
      checkWork(s)
    })
    expect(m.state).toBe('over')
    expect(of(ev, 'calledOn').length).toBeGreaterThanOrEqual(1)
    expect(of(ev, 'calloutMissed')).toEqual([])
    expect(of(ev, 'meetingSkipped')).toEqual([])
  })
})

// ---------- where your hands are ----------

describe('your hands must be on the work laptop', () => {
  /** Open mail (one of them a reply), an open ping and a ringing meeting, all at once. */
  function busyMorning(): GameState {
    for (let seed = 400; seed < 460; seed++) {
      const s = startedGame(seed)
      s.mods.workLoad = 8
      const lasting = (x: { state: string; timeLeft: number }) => x.state === 'open' && x.timeLeft > 8
      playWhile(s, () => !(s.work.meetings[0]!.state === 'ringing' && s.work.pings.some(lasting) && s.work.emails.some((e) => lasting(e) && e.kind === 'ask') && s.work.emails.some((e) => lasting(e) && e.kind !== 'ask')), employed)
      if (s.work.meetings[0]!.state === 'ringing' && s.work.meetings[0]!.ringLeft > 10) return s
    }
    throw new Error('no seed gave a busy morning')
  }
  function attempts(s: GameState): Action[] {
    const reply = s.work.emails.find((e) => e.state === 'open' && e.kind === 'ask')!
    const other = s.work.emails.find((e) => e.state === 'open' && e.kind !== 'ask')!
    const ping = s.work.pings.find((p) => p.state === 'open')!
    return [
      { type: 'work/typeReply', emailId: reply.id, keys: 5 },
      { type: 'work/archive', emailIds: [other.id] },
      { type: 'work/app', app: 'chat' },
      { type: 'work/ping', pingId: ping.id, reply: 0 },
      { type: 'work/joinMeeting', meetingId: s.work.meetings[0]!.id },
    ]
  }
  const decisions = (s: GameState) =>
    JSON.stringify({
      emails: s.work.emails.map((e) => [e.id, e.state, e.replyTyped]),
      pings: s.work.pings.map((p) => [p.id, p.state]),
      meetings: s.work.meetings.map((m) => [m.id, m.state]),
      app: s.work.app,
      deputyLeft: s.work.deputyLeft,
      today: s.job.today,
      security: s.job.security,
    })
  const WORK_EVENTS = new Set(['emailHandled', 'phishClicked', 'pingHandled', 'meetingJoined', 'calloutAnswered', 'security'])

  function expectIgnored(s: GameState, where: string): void {
    const before = decisions(s)
    const ev = attempts(s).flatMap((a) => act(s, a))
    expect(ev.filter((e) => WORK_EVENTS.has(e.type)), where).toEqual([])
    expect(decisions(s), where).toBe(before)
  }

  it('lands every action from the work laptop', () => {
    const s = busyMorning()
    const ev = attempts(s).flatMap((a) => act(s, a))
    expect(of(ev, 'emailHandled')).toHaveLength(1)
    expect(s.work.emails.find((e) => e.kind === 'ask' && e.replyTyped > 0)).toBeDefined()
    expect(of(ev, 'pingHandled')).toHaveLength(1)
    expect(of(ev, 'meetingJoined')).toHaveLength(1)
  })

  it('ignores them from the home laptop, mid-walk, the room, paused, walking out and in the hallway', () => {
    const s = busyMorning()
    const arrive = () => playWhile(s, () => !settled(s), employed)
    look(s, 'home')
    tick(s)
    expectIgnored(s, 'walking to the home laptop')
    arrive()
    expectIgnored(s, 'home laptop')
    look(s, 'work')
    expect(isMoving(s)).toBe(true)
    expectIgnored(s, 'walking back to work')
    arrive()
    look(s, 'room')
    arrive()
    expectIgnored(s, 'room')
    look(s, 'work')
    arrive()
    expect(canUse(s, 'work')).toBe(true)
    act(s, { type: 'clock/pause', paused: true })
    expectIgnored(s, 'paused')
    act(s, { type: 'clock/pause', paused: false })
    look(s, 'hallway')
    expect(isMoving(s)).toBe(true)
    expectIgnored(s, 'walking to the hallway')
    playWhile(s, () => !settled(s), employed)
    expect(s.player.view).toBe('hallway')
    expectIgnored(s, 'hallway')
    expect(s.work.meetings[0]!.state).toBe('ringing')
  })

  it('ignores them once you are fired, and nothing on the work laptop moves after', () => {
    const s = busyMorning()
    endGame(s, 'fired', 'Fired', 'test')
    drainOutbox(s)
    expectIgnored(s, 'fired')
    const frozen = JSON.stringify(s.work)
    for (let i = 0; i < 100; i++) step(s, TICK_SEC)
    expect(JSON.stringify(s.work)).toBe(frozen)
  })
})

// ---------- clicking twice, bogus input ----------

describe('each item counts once', () => {
  it('scores a double-click once and ignores clicks on lingering, unknown or out-of-range items', () => {
    const s = startedGame(500)
    s.mods.workLoad = 10
    playWhile(s, () => !(s.work.emails.some((e) => e.state === 'open' && e.kind === 'ask') && s.work.emails.some((e) => e.state === 'open' && e.kind !== 'ask') && s.work.pings.filter((p) => p.state === 'open').length >= 1), employed)
    const e = s.work.emails.find((x) => x.state === 'open' && x.kind !== 'ask')!
    const first = act(s, { type: 'work/archive', emailIds: [e.id] })
    const again = [
      ...act(s, { type: 'work/archive', emailIds: [e.id, e.id] }),
      ...act(s, { type: 'work/respond', emailId: e.id }),
      ...act(s, { type: 'work/archive', emailIds: ['email-none'] }),
      ...act(s, { type: 'work/archive', emailIds: [] }),
      ...act(s, { type: 'work/archive', emailIds: 'nonsense' as unknown as string[] }),
      ...act(s, { type: 'work/app', app: 'files' as unknown as 'mail' }),
    ]
    expect(of(first, 'emailHandled')).toHaveLength(1)
    expect(again).toEqual([])
    expect(s.work.app).toBe('mail')

    act(s, { type: 'work/app', app: 'chat' })
    const p = s.work.pings.find((x) => x.state === 'open')!
    for (const reply of [-1, 3, 1.5, Number.NaN]) expect(act(s, { type: 'work/ping', pingId: p.id, reply })).toEqual([])
    expect(p.state).toBe('open')
    const good = p.replies.findIndex((r) => r.good)
    const bad = p.replies.findIndex((r) => !r.good)
    expect(of(act(s, { type: 'work/ping', pingId: p.id, reply: good }), 'pingHandled')).toHaveLength(1)
    expect(act(s, { type: 'work/ping', pingId: p.id, reply: bad })).toEqual([])
    expect(p.state).toBe('done')

    act(s, { type: 'work/app', app: 'mail' })
    const r = s.work.emails.find((x) => x.state === 'open' && x.kind === 'ask')!
    for (const keys of [0, -4, Number.NaN]) act(s, { type: 'work/typeReply', emailId: r.id, keys })
    expect(r.replyTyped).toBe(0)
    expect(act(s, { type: 'work/respond', emailId: r.id }).filter((x) => x.type === 'emailHandled')).toEqual([])
    act(s, { type: 'work/typeReply', emailId: r.id, keys: Number.POSITIVE_INFINITY })
    expect(r.replyTyped).toBe(r.replyText.length)
    expect(of(act(s, { type: 'work/respond', emailId: r.id }), 'emailHandled')).toHaveLength(1)
  })

  it('joins once and answers each callout once', () => {
    let seed = 520
    let s = startedGame(seed)
    while (!s.work.meetings.some((m) => m.calloutsLeft >= 2)) s = startedGame(++seed)
    const m = s.work.meetings.find((x) => x.calloutsLeft >= 2)!
    playWhile(s, () => m.state !== 'ringing', employed)
    expect(of(act(s, { type: 'work/joinMeeting', meetingId: m.id }), 'meetingJoined')).toHaveLength(1)
    expect(act(s, { type: 'work/joinMeeting', meetingId: m.id })).toEqual([])
    expect(act(s, { type: 'work/answerCallout', meetingId: m.id })).toEqual([]) // nobody has asked yet
    playWhile(s, () => m.callout === null, employed)
    const answered = [...act(s, { type: 'work/answerCallout', meetingId: m.id }), ...act(s, { type: 'work/answerCallout', meetingId: m.id })]
    expect(of(answered, 'calloutAnswered')).toHaveLength(1)
    // Answered the tick it came up: the top of the reward.
    expect(workSecurity(answered)).toBeCloseTo(WORK.meeting.calloutAnswered[1], 1)
  })
})

// ---------- time ----------

describe('time', () => {
  it('freezes every work clock while paused, then carries on', () => {
    const s = startedGame(600)
    s.mods.workLoad = 6
    look(s, 'home')
    playWhile(s, () => !(s.work.meetings[0]!.state === 'ringing' && s.work.emails.some((e) => e.state === 'open') && s.work.pings.some((p) => p.state === 'open')), employed)
    act(s, { type: 'clock/pause', paused: true })
    const frozen = JSON.stringify(s.work)
    const ev: GameEvent[] = []
    for (let i = 0; i < 300; i++) ev.push(...tick(s))
    expect(JSON.stringify(s.work)).toBe(frozen)
    expect(ev).toEqual([])
    const ring = s.work.meetings[0]!.ringLeft
    act(s, { type: 'clock/pause', paused: false })
    tick(s)
    expect(s.work.meetings[0]!.ringLeft).toBeCloseTo(ring - TICK_SEC)
  })

  it('starts each morning clean and never bills you overnight for what yesterday left open', () => {
    let seed = 700
    let s = startedGame(seed)
    while (!s.work.meetings.some((m) => m.calloutsLeft >= 1 && m.startMin <= 15 * 60)) s = startedGame(++seed)
    s.mods.workLoad = 4
    const m = s.work.meetings.find((x) => x.calloutsLeft >= 1)!
    // Day 1: let the deputy answer one email, switch to Slacker, join a meeting, and go to bed early with the callout
    // hanging and the inbox full.
    playWhile(s, () => s.work.deputyLeft === s.mods.delegationsPerDay && m.state === 'scheduled', employed)
    act(s, { type: 'work/app', app: 'chat' })
    playWhile(s, () => m.state !== 'ringing', employed)
    act(s, { type: 'work/joinMeeting', meetingId: m.id })
    playWhile(s, () => m.callout === null, employed)
    expect(s.work.emails.some((e) => e.state === 'open')).toBe(true)
    const yesterday = s.work.meetings.map((x) => x.contentId)
    const seen = [...s.work.seenContent]

    const night = [...(sleepNow(s), drainOutbox(s)), ...act(s, { type: 'clock/nextDay' })]
    for (const t of PROBLEMS) expect(of(night, t)).toEqual([])
    expect(workSecurity(night)).toBe(0)
    expect(s.clock).toMatchObject({ day: 2, phase: 'brief' })
    expect(s.work).toMatchObject({ emails: [], pings: [], presence: 'active', awaySec: 0, app: 'mail', deputyLeft: s.mods.delegationsPerDay })
    expect(s.work.meetings.length).toBeGreaterThanOrEqual(2)
    expect(s.work.meetings.every((x) => x.state === 'scheduled' && x.callout === null && x.calloutsLeft >= 1)).toBe(true)
    expect(s.work.meetings.some((x) => yesterday.includes(x.contentId))).toBe(false)
    expect(s.work.seenContent).toEqual(expect.arrayContaining(seen))

    // Day 2 opens on the usual beat: the first email at 6 s, the first ping at 16 s.
    dispatch(s, { type: 'clock/startDay' })
    drainOutbox(s)
    const firsts: Record<string, number> = {}
    playWhile(s, () => s.clock.elapsedSec < 20, employed, (ev) => {
      for (const e of ev) if ((e.type === 'emailArrived' || e.type === 'pingArrived') && !(e.type in firsts)) firsts[e.type] = s.clock.elapsedSec
    })
    expect(firsts.emailArrived).toBeCloseTo(WORK.email.firstInSec, 0)
    expect(firsts.pingArrived).toBeCloseTo(WORK.ping.firstInSec, 0)
  })

  it('keeps its promise: every ping arrives at the urgency nextPingUrgency named for it', () => {
    let promised = 0
    // At the work laptop the whole day but never in a meeting, so the kinds of ping that fit stay put.
    const stay: Player = (x) => {
      employed(x)
      x.work.app = 'chat'
      const p = x.work.pings.find((q) => q.state === 'open')
      if (p) dispatch(x, { type: 'work/ping', pingId: p.id, reply: p.replies.findIndex((r) => r.good) })
    }
    for (let seed = 800; seed < 806; seed++) {
      let s = createGame(seed)
      for (let day = 1; day <= 6; day++) {
        if (s.ending) s = createGame(seed * 100 + day) // the breach can end a run nobody defends; start another
        dispatch(s, { type: 'clock/startDay' })
        if (s.clock.day >= 2) s.incident.active = true
        drainOutbox(s)
        while (s.clock.phase === 'day') {
          const named = s.work.nextPingUrgency
          for (const ev of of(tick(s, stay), 'pingArrived')) {
            const urgency = pingUrgency(s.work.pings.find((p) => p.id === ev.pingId)!.contentId)
            expect(urgency).toBe(named)
            if (urgency === 3) promised++
          }
        }
        dispatch(s, { type: 'clock/nextDay' })
      }
    }
    expect(promised).toBeGreaterThan(20)
  })
})

// ---------- mods at their extremes ----------

describe('mods at their extremes', () => {
  /** A whole day under `mods`, checking the invariants on every tick. */
  function dayWith(seed: number, mods: Partial<Mods>, player: Player, bound?: { emails: number; pings: number }) {
    const s = startedGame(seed)
    Object.assign(s.mods, mods)
    s.work.deputyLeft = s.mods.delegationsPerDay // the allowance this morning would have handed out
    const ledger = resolutionLedger()
    const ev = playWhile(s, () => true, player, (e) => {
      ledger(s, e)
      checkWork(s, bound)
    })
    expect(s.clock.phase).toBe('summary')
    return { s, ev }
  }
  const neglect: Player = (s) => {
    employed(s)
    look(s, 'home')
  }
  /** Sits at the work laptop and touches nothing: every item expires, and no miss compounds (you are not away). */
  const stare: Player = (s) => {
    employed(s)
    look(s, 'work')
  }

  it('no time to answer: everything expires at once, and the glow stays a number', () => {
    const { s, ev } = dayWith(900, { emailTimeMult: 0, pingTimeMult: 0 }, stare)
    // Only an item that lands on the very last tick of the day is still open. Your deputy answers one as it runs out.
    const byDeputy = of(ev, 'emailHandled').filter((e) => e.by === 'deputy').length
    expect(byDeputy).toBe(s.mods.delegationsPerDay)
    expect(of(ev, 'emailMissed').length).toBe(of(ev, 'emailArrived').length - byDeputy - s.work.emails.filter((e) => e.state === 'open').length)
    expect(of(ev, 'pingMissed').length).toBe(of(ev, 'pingArrived').length - s.work.pings.filter((p) => p.state === 'open').length)
    expect(of(ev, 'emailMissed').length).toBeGreaterThan(8)
  })

  it('endless time to answer: nothing is missed all day', () => {
    const { ev } = dayWith(901, { emailTimeMult: 50, pingTimeMult: 50 }, juggler)
    expect(of(ev, 'emailMissed')).toEqual([])
    expect(of(ev, 'pingMissed')).toEqual([])
  })

  it('a flood of work keeps the inbox bounded by its clocks', () => {
    const load = 40
    const lifetime = WORK.email.secByUrgency[1] + WORK.email.lingerSec
    const bound = { emails: Math.ceil(lifetime / (WORK.email.gapSec[0] / load)) + 1, pings: 60 }
    const { ev } = dayWith(902, { workLoad: load }, juggler, bound)
    expect(of(ev, 'emailArrived').length).toBeGreaterThan(300)
  })

  it.each([0, -3])('work load %d: no mail or pings arrive at all, and tomorrow has no meetings', (workLoad) => {
    const { s, ev } = dayWith(903, { workLoad }, juggler)
    expect(of(ev, 'emailArrived')).toHaveLength(0)
    expect(of(ev, 'pingArrived')).toHaveLength(0)
    dispatch(s, { type: 'clock/nextDay' })
    expect(s.work.meetings).toEqual([])
  })

  it('no grace: Away the moment you look away, Active the moment you look back', () => {
    const { ev } = dayWith(904, { awayGraceSec: 0 }, juggler)
    const presence = of(ev, 'presence').map((e) => e.presence)
    expect(presence.length).toBeGreaterThanOrEqual(10)
    presence.forEach((p, i) => expect(p).toBe(i % 2 === 0 ? 'away' : 'active'))
  })

  it('the mouse jiggler: never Away, never drained', () => {
    const { ev } = dayWith(905, { autoPresence: true }, neglect)
    expect(of(ev, 'presence')).toEqual([])
    expect(workSecurity(ev, REASON.away)).toBe(0)
  })

  it('auto-reply and notetaker at 100%: join the meetings and wander off, and nothing is missed', () => {
    const joinAndWander: Player = (s) => {
      employed(s)
      const ringing = s.work.meetings.find((m) => m.state === 'ringing')
      look(s, ringing ? 'work' : 'home')
      if (ringing && !typeTheCode(s) && canUse(s, 'work')) dispatch(s, { type: 'work/joinMeeting', meetingId: ringing.id })
    }
    const { s, ev } = dayWith(906, { autoReplyChance: 1, calloutAutoChance: 1, delegationsPerDay: 0 }, joinAndWander)
    for (const t of PROBLEMS) expect(of(ev, t)).toEqual([])
    expect(of(ev, 'calloutAnswered').length).toBeGreaterThan(0)
    expect(of(ev, 'calloutAnswered').every((c) => c.auto)).toBe(true)
    expect(of(ev, 'emailHandled').every((e) => e.result === 'right')).toBe(true)
    const moved = of(ev, 'security').filter((e) => WORK_REASONS.has(e.reason))
    expect(new Set(moved.map((e) => e.reason))).toEqual(new Set([REASON.away]))
    expect(s.summary!.notes).toContainEqual({ label: `Meetings attended: ${s.work.meetings.length} of ${s.work.meetings.length}`, tone: 'good' })
  })

  it('no typing speed: a reply can never be sent', () => {
    const { s, ev } = dayWith(907, { replyCharsPerKey: 0 }, juggler)
    expect(of(ev, 'emailHandled').filter((e) => e.action === 'respond' && e.by === 'you')).toEqual([])
    expect(s.work.emails.every((e) => e.replyTyped === 0)).toBe(true)
  })

  it('a million characters a key: one key finishes any reply, and never more than the reply', () => {
    const { ev } = dayWith(908, { replyCharsPerKey: 1e6 }, juggler)
    expect(of(ev, 'emailHandled').filter((e) => e.action === 'respond' && e.by === 'you').length).toBeGreaterThan(0)
  })

  it.each([0, 1000])('%d deputy answers a day: the deputy takes that many of the mail that runs out, at most', (perDay) => {
    const away: Player = (s) => {
      employed(s)
      look(s, 'home') // nobody at the work laptop: the deputy has the inbox to itself
    }
    const { s, ev } = dayWith(909, { delegationsPerDay: perDay, phishFilter: 1 }, away)
    const byDeputy = of(ev, 'emailHandled').filter((e) => e.by === 'deputy')
    if (perDay === 0) expect(byDeputy).toEqual([])
    else expect(byDeputy.length).toBeGreaterThan(2) // all the mail that ran out in work hours
    expect(s.work.deputyLeft).toBe(perDay - byDeputy.length)
    // Every one right (the filter took the phish), each as its clock ran out: the reward at the buzzer.
    expect(byDeputy.every((e) => e.result === 'right')).toBe(true)
    expect(workSecurity(ev, REASON.emailDelegated)).toBeCloseTo(WORK.email.right[0] * byDeputy.length, 0)
  })
})

// ---------- a long run ----------

describe('a long run', () => {
  /** A deterministic stream for the monkey, separate from the game's own RNG. */
  function monkeyRng(seed: number): () => number {
    let t = seed >>> 0
    return () => {
      t = (t + 0x6d2b79f5) >>> 0
      let x = Math.imul(t ^ (t >>> 15), t | 1)
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296
    }
  }

  it('survives a random monkey for many days: no throw, no NaN, no negative clocks, nothing unbounded', () => {
    const APPS: WorkApp[] = ['mail', 'chat']
    const VIEWS: View[] = ['work', 'work', 'work', 'home', 'home', 'room', 'hallway']
    let days = 0
    let games = 0
    for (const seed of [11, 12, 13]) {
      const r = monkeyRng(seed)
      const any = <T,>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!
      let s = createGame(seed * 1000, any(['vibes', 'standard', 'staff'] as const))
      games++
      let ledger = resolutionLedger()
      const monkey: Player = (x) => {
        const w = x.work
        if (r() < 0.03) look(x, any(VIEWS))
        if (r() < 0.003) act(x, { type: 'clock/pause', paused: !x.clock.paused })
        if (x.clock.paused && r() < 0.2) act(x, { type: 'clock/pause', paused: false })
        if (r() < 0.0001) return void dispatch(x, { type: 'clock/sleep' })
        if (r() > 0.35) return
        const emailId = any([...w.emails.map((e) => e.id), 'email-0'])
        const pingId = any([...w.pings.map((p) => p.id), 'ping-0'])
        const meetingId = any([...w.meetings.map((m) => m.id), 'meet-0'])
        const actions: Action[] = [
          { type: 'work/typeReply', emailId, keys: any([1, 1, 1, 2, 3, 0, -2, Number.NaN, 1e9]) },
          { type: 'work/respond', emailId },
          { type: 'work/archive', emailIds: any([[emailId], [emailId, any(w.emails.map((e) => e.id))], []]) },
          { type: 'work/app', app: any(APPS) },
          { type: 'work/ping', pingId, reply: any([0, 1, 2, 0, 1, 2, -1, 3, 1.5, Number.NaN]) },
          { type: 'work/joinMeeting', meetingId },
          { type: 'work/answerCallout', meetingId },
        ]
        dispatch(x, any(actions))
      }
      while (days < 20 * games) {
        if (s.clock.phase === 'won' || s.clock.phase === 'lost') {
          s = createGame(seed * 1000 + days, 'standard')
          ledger = resolutionLedger()
        }
        if (s.clock.phase === 'brief') {
          const ev = act(s, { type: 'clock/startDay' })
          expect(workSecurity(ev)).toBe(0)
        }
        if (s.clock.phase === 'day') {
          if (s.clock.day >= 2 && r() < 0.5) s.incident.active = true
          if (r() < 0.3) s.job.heatStage = 1 + Math.floor(r() * 4)
          playWhile(s, () => true, monkey, (ev) => {
            ledger(s, ev)
            checkWork(s)
          })
        }
        if (s.clock.phase === 'summary') {
          checkWork(s)
          const ev = act(s, { type: 'clock/nextDay' })
          for (const t of PROBLEMS) expect(of(ev, t)).toEqual([])
          expect(workSecurity(ev)).toBe(0)
          checkWork(s)
          days++
        }
      }
    }
    expect(days).toBe(60)
  }, 60_000)
})
