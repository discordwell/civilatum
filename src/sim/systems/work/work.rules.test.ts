// The integration rules of the work laptop: response time is the grade (user, 2026-11-27), and the optional
// content fields (heatMin, tell, leak, meeting context) with the phish filter. Content is the real table plus a
// few test entries, so these hold whatever the writers' final files contain.
import { describe, expect, it, vi } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { sleepNow, typeTheCode } from '../../testkit'
import { TICK_SEC } from '../../types'
import { canUse } from '../../util'
import type { Email, GameEvent, GameState, Ping } from '../../types'
import type { EmailDef, MeetingDef, PingDef } from '../../../content/types'
import { adjustHeat } from '../job'
import { EMAILS } from '../../../content/work'
import { REASON, WORK } from '.'

// vi.hoisted: the mock below is hoisted above the imports, so its content must be too.
const { TEST_EMAILS, TEST_PINGS, TEST_MEETINGS } = vi.hoisted(() => {
  const callouts = [{ question: 'CIO?', bluff: 'Yes.' }]
  const TEST_EMAILS: EmailDef[] = [
    { id: 't-press', from: { name: 'Test Reporter', address: 'desk@ledger.example' }, subject: 'Test: comment on the commits?', body: 'A test press email.', kind: 'fyi', urgency: 1, minDay: 1, tags: ['press'], heatMin: 2 },
    { id: 't-phish', from: { name: 'Badge Office', address: 'verify@badge-verify.example' }, subject: 'Test: verify your badge', body: 'A test phish.', kind: 'phish', urgency: 2, minDay: 1, tags: ['it'], tell: 'the sender is badge-verify.example' },
  ]
  const TEST_PINGS: PingDef[] = [
    { id: 't-leak', from: 'cos', text: 'Test: what are you working on?', replies: [{ text: 'Mostly the agents.', good: false, leak: true }, { text: 'The modernization plan.', good: true }, { text: 'Stuff.', good: false }], urgency: 2, context: 'any' },
  ]
  const TEST_MEETINGS: MeetingDef[] = [
    { id: 't-m-incident', title: 'Test Breach Bridge', organizer: 'ciso', durationMin: 30, minDay: 1, context: 'incident', callouts },
    { id: 't-m-heat', title: 'Test Optics Huddle', organizer: 'comms', durationMin: 30, minDay: 1, context: 'heat', callouts },
  ]
  return { TEST_EMAILS, TEST_PINGS, TEST_MEETINGS }
})

vi.mock('../../../content/work', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../../content/work')>()
  return { ...real, EMAILS: [...real.EMAILS, ...TEST_EMAILS], PINGS: [...real.PINGS, ...TEST_PINGS], MEETINGS: [...real.MEETINGS, ...TEST_MEETINGS] }
})

type Ev<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>
const of = <T extends GameEvent['type']>(events: GameEvent[], type: T): Ev<T>[] => events.filter((e): e is Ev<T> => e.type === type)

function newDay(seed: number, workLoad = 1): GameState {
  const s = createGame(seed)
  s.mods.workLoad = workLoad
  dispatch(s, { type: 'clock/startDay' })
  drainOutbox(s)
  return s
}
function play(s: GameState, until: (s: GameState) => boolean, maxSec = 300, seen: GameEvent[] = []): GameEvent[] {
  for (let t = 0; t < maxSec && s.clock.phase === 'day' && !until(s); t += TICK_SEC) {
    step(s, TICK_SEC)
    seen.push(...drainOutbox(s))
  }
  return seen
}
function act(s: GameState, a: Parameters<typeof dispatch>[1]): GameEvent[] {
  dispatch(s, a)
  return drainOutbox(s)
}
/** Play `sec` seconds; returns the events and the kind of every email that reached the inbox. */
function arrivals(s: GameState, sec: number): { ev: GameEvent[]; kinds: Email['kind'][] } {
  const ev: GameEvent[] = []
  const kinds: Email['kind'][] = []
  for (let t = 0; t < sec && s.clock.phase === 'day'; t += TICK_SEC) {
    step(s, TICK_SEC)
    const fresh = drainOutbox(s)
    for (const e of of(fresh, 'emailArrived')) kinds.push(s.work.emails.find((x) => x.id === e.emailId)!.kind)
    ev.push(...fresh)
  }
  return { ev, kinds }
}
const securityFor = (events: GameEvent[], reason: string): number => of(events, 'security').filter((e) => e.reason === reason).reduce((n, e) => n + e.delta, 0)

describe('response time is the grade (user, 2026-11-27)', () => {
  it('a right answer earns more the sooner it comes: +0.9 at once, less as its clock runs down', () => {
    const s = newDay(31, 20)
    s.job.security = 50 // room to rise
    const decidable = (e: Email) => e.state === 'open' && e.kind === 'fyi'
    play(s, (st) => st.work.emails.some((e) => decidable(e) && e.timeLeft >= e.timeTotal - TICK_SEC))
    const fresh = s.work.emails.find((e) => decidable(e) && e.timeLeft >= e.timeTotal - TICK_SEC)!
    const quick = securityFor(act(s, { type: 'work/archive', emailIds: [fresh.id] }), REASON.emailRight)
    expect(quick).toBeGreaterThan(WORK.email.right[1] - 0.01)

    play(s, (st) => st.work.emails.some((e) => decidable(e) && e.timeLeft < e.timeTotal / 4))
    const stale = s.work.emails.find((e) => decidable(e) && e.timeLeft < e.timeTotal / 4)!
    const share = stale.timeLeft / stale.timeTotal
    const handled = s.job.today.handled
    const slow = securityFor(act(s, { type: 'work/archive', emailIds: [stale.id] }), REASON.emailRight)
    expect(slow).toBeCloseTo(WORK.email.right[0] + (WORK.email.right[1] - WORK.email.right[0]) * share)
    expect(slow).toBeLessThan(quick - 0.4)
    // ...and it counts for less of an item in today's grade.
    expect(s.job.today.handled - handled).toBeCloseTo(WORK.promptWeight[0] + (WORK.promptWeight[1] - WORK.promptWeight[0]) * share)
  })

  it('misses in a row while Away cost awayMissGrowth more each; handling something ends the streak; a miss while Active costs the base', () => {
    const s = newDay(32, 6)
    s.job.security = 100
    dispatch(s, { type: 'player/look', view: 'home' })
    const away = play(s, (st) => st.work.missStreak >= 4, 400)
    const misses = of(away, 'security').filter((e) => e.reason === REASON.pingMissed || e.reason === REASON.emailMissed)
    expect(misses.length).toBeGreaterThanOrEqual(4)
    // Normalised by each item's base cost, every miss costs 1.25x the one before.
    const urgency = new Map(of(away, 'emailArrived').map((e) => [e.emailId, e.urgency]))
    const bases = away.flatMap((e) => (e.type === 'pingMissed' ? [WORK.ping.missed] : e.type === 'emailMissed' ? [WORK.email.missedPerUrgency * urgency.get(e.emailId)!] : []))
    const mult = misses.map((m, i) => m.delta / bases[i]!)
    for (let i = 1; i < mult.length; i++) expect(mult[i]! / mult[i - 1]!).toBeCloseTo(1 + WORK.awayMissGrowth, 5)

    // Back at the work laptop: across the room and, since Away locked it (user, 2026-11-27), the code from your
    // phone (user, 2026-11-28).
    dispatch(s, { type: 'player/look', view: 'work' })
    play(s, (st) => !typeTheCode(st) && canUse(st, 'work') && st.work.pings.some((p) => p.state === 'open'))
    const p = s.work.pings.find((x) => x.state === 'open')!
    act(s, { type: 'work/app', app: 'chat' })
    act(s, { type: 'work/ping', pingId: p.id, reply: p.replies.findIndex((r) => r.good) })
    expect(s.work.missStreak).toBe(0)

    // At the laptop but not answering: the next miss costs its base price and starts no streak.
    const present: GameEvent[] = []
    for (let t = 0; t < 120 && !present.some((e) => e.type === 'pingMissed' || e.type === 'emailMissed'); t += TICK_SEC) {
      step(s, TICK_SEC)
      present.push(...drainOutbox(s))
    }
    const missed = of(present, 'security').filter((e) => e.reason === REASON.pingMissed || e.reason === REASON.emailMissed)
    expect(missed.length).toBeGreaterThan(0)
    expect(s.work.presence).toBe('active')
    expect(s.work.missStreak).toBe(0)
    const first = present.find((e) => e.type === 'pingMissed' || e.type === 'emailMissed')!
    if (first.type === 'pingMissed') expect(missed[0]!.delta).toBeCloseTo(WORK.ping.missed)
    else expect(missed[0]!.delta).toBeCloseTo(WORK.email.missedPerUrgency * s.work.emails.find((e) => e.id === (first as Ev<'emailMissed'>).emailId)!.urgency)
  })
})

describe('optional content fields', () => {
  it('heatMin: press mail waits for the heat stage it names', () => {
    const patient = (s: GameState) => Object.assign(s.mods, { emailTimeMult: 100, pingTimeMult: 100 }) // nothing times out
    const cool = newDay(41, 30)
    patient(cool)
    expect(of(play(cool, () => false, 240), 'emailArrived').length).toBeGreaterThan(EMAILS.length) // the pool came round
    expect(cool.work.seenContent).not.toContain('t-press')

    const hot = newDay(41, 30)
    patient(hot)
    adjustHeat(hot, 45, 'test') // stage 2
    expect(hot.job.heatStage).toBe(2)
    play(hot, (st) => st.work.seenContent.includes('t-press'), 240)
    expect(hot.work.seenContent).toContain('t-press')
  })

  it('tell: a mishandled phish says what gave it away', () => {
    const s = newDay(42, 30)
    play(s, (st) => st.work.emails.some((e) => e.contentId === 't-phish' && e.state === 'open'), 240)
    const e = s.work.emails.find((x) => x.contentId === 't-phish' && x.state === 'open')!
    act(s, { type: 'work/typeReply', emailId: e.id, keys: 500 })
    const ev = act(s, { type: 'work/respond', emailId: e.id })
    expect(of(ev, 'phishClicked')).toHaveLength(1)
    expect(s.toasts.map((t) => t.text)).toContainEqual(expect.stringContaining('The tell: the sender is badge-verify.example'))
  })

  it('leak: a bad reply that gives away the agents costs heat on top of security; delivery keeps the flag', () => {
    const s = newDay(43, 0)
    s.mods.heatDecay = 0
    const ping: Ping = { id: 'ping-t', contentId: 't-leak', fromName: 'Chief', fromRole: '', text: 'Test', replies: TEST_PINGS[0]!.replies.map((r) => ({ ...r })), timeLeft: 20, timeTotal: 20, state: 'open' }
    s.work.pings.unshift(ping)
    s.work.app = 'chat'
    const ev = act(s, { type: 'work/ping', pingId: ping.id, reply: 0 })
    expect(securityFor(ev, REASON.pingBad)).toBeCloseTo(WORK.ping.bad)
    expect(s.job.heat).toBeCloseTo(WORK.ping.leakHeat)
    expect(of(ev, 'heat').map((h) => h.reason)).toContain(REASON.pingLeak)

    const plain = newDay(43, 0)
    plain.mods.heatDecay = 0
    plain.work.pings.unshift({ ...ping, replies: ping.replies.map((r) => ({ ...r })) })
    plain.work.app = 'chat'
    act(plain, { type: 'work/ping', pingId: ping.id, reply: 2 }) // bad, no leak
    expect(plain.job.heat).toBe(0)

    const busy = newDay(44, 40)
    play(busy, (st) => st.work.pings.some((p) => p.contentId === 't-leak'), 240)
    expect(busy.work.pings.find((p) => p.contentId === 't-leak')!.replies.filter((r) => r.leak).map((r) => r.text)).toEqual(['Mostly the agents.'])
  })

  it('meeting context: incident meetings need the hackers in, heat meetings a noticed CIO', () => {
    const booked = (s: GameState) => s.work.meetings.map((m) => m.contentId)
    let contextual = 0
    for (let seed = 1; seed <= 40; seed++) {
      const s = createGame(seed)
      expect(booked(s)).not.toContain('t-m-incident')
      expect(booked(s)).not.toContain('t-m-heat')
      dispatch(s, { type: 'clock/startDay' })
      sleepNow(s)
      s.incident.active = true
      s.job.heat = 30
      s.job.heatStage = 1
      dispatch(s, { type: 'clock/nextDay' })
      contextual += booked(s).filter((id) => id === 't-m-incident' || id === 't-m-heat').length
    }
    expect(contextual).toBeGreaterThan(0)
  })

  it('phish filter: a quarantined phish never reaches the inbox, with a small toast', () => {
    expect(arrivals(newDay(45, 30), 120).kinds).toContain('phish')

    const filtered = newDay(45, 30)
    filtered.mods.phishFilter = 1
    const toasts: string[] = []
    const shown = (st: GameState) => {
      for (const t of st.toasts) if (!toasts.includes(t.text)) toasts.push(t.text)
    }
    const { kinds } = arrivals(filtered, 0)
    for (let i = 0; i < 1200; i++) {
      kinds.push(...arrivals(filtered, TICK_SEC).kinds)
      shown(filtered)
    }
    expect(kinds.length).toBeGreaterThan(50)
    expect(kinds).not.toContain('phish')
    expect(toasts.some((t) => t.startsWith('Phish filter quarantined'))).toBe(true)
  })
})
