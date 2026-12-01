// The job, driven the way the game drives it: createGame, dispatch, step. Assertions are what a player sees:
// the inbox, the chat, the calendar, job security moving, today's grade tally and the events behind the sounds.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC, WORK_END_MIN } from '../../types'
import type { Action, Email, GameEvent, GameState } from '../../types'
import { EMAILS, MEETINGS, PEOPLE, PINGS } from '../../../content/work'
import { typingFactor } from '../economy'
import { ACTION_NAME, EMAIL_WANTS, REASON, WORK, wantedLine, workUrgency } from '.'
import { BOSS_PERSON_ID } from './pings'
import { sleepNow } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

type Ev<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>
const TOL = TICK_SEC * 1.5 // arrivals land on tick boundaries

function newDay(seed: number): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  drainOutbox(s)
  return s
}

/** Sleep through days until it is the morning of `day`, then start it. */
function startDayN(s: GameState, day: number): void {
  while (s.clock.day < day) {
    if (s.clock.phase === 'brief') dispatch(s, { type: 'clock/startDay' })
    sleepNow(s)
    dispatch(s, { type: 'clock/nextDay' })
  }
  dispatch(s, { type: 'clock/startDay' })
  drainOutbox(s)
}

function play(s: GameState, seconds: number, seen: GameEvent[] = []): GameEvent[] {
  const ticks = Math.round(seconds / TICK_SEC)
  for (let i = 0; i < ticks; i++) {
    step(s, TICK_SEC)
    seen.push(...drainOutbox(s))
  }
  return seen
}

function playUntil(s: GameState, done: () => boolean, maxSec = 400, seen: GameEvent[] = []): GameEvent[] {
  for (let t = 0; t < maxSec && !done(); t += TICK_SEC) {
    step(s, TICK_SEC)
    seen.push(...drainOutbox(s))
  }
  expect(done()).toBe(true)
  return seen
}

/** Real seconds into the day at which each event of `type` fired. */
function timesOf(s: GameState, type: GameEvent['type'], seconds: number): number[] {
  const at: number[] = []
  for (let i = 0; i < Math.round(seconds / TICK_SEC); i++) {
    step(s, TICK_SEC)
    for (const ev of drainOutbox(s)) if (ev.type === type) at.push(s.clock.elapsedSec)
  }
  return at
}

const gaps = (t: number[]): number[] => t.slice(1).map((x, i) => x - t[i]!)

function act(s: GameState, a: Action): GameEvent[] {
  dispatch(s, a)
  return drainOutbox(s)
}

function lookAt(s: GameState, view: 'work' | 'home'): void {
  dispatch(s, { type: 'player/look', view })
  play(s, DESK_TO_BED + 0.1) // the walk across the room
}

const of = <T extends GameEvent['type']>(events: GameEvent[], type: T): Ev<T>[] => events.filter((e): e is Ev<T> => e.type === type)
/** (user, 2026-11-27) Response time is the grade: a reward or grade weight for an answer with `left` of `total` to go. */
const byShare = ([late, prompt]: readonly [number, number], item: { timeLeft: number; timeTotal: number }): number =>
  late + (prompt - late) * Math.min(1, Math.max(0, item.timeLeft / item.timeTotal))
const securityFor = (events: GameEvent[], reason: string): number =>
  of(events, 'security').filter((e) => e.reason === reason).reduce((sum, e) => sum + e.delta, 0)

const openEmail = (s: GameState, ok: (e: Email) => boolean = () => true): Email | undefined =>
  s.work.emails.find((e) => e.state === 'open' && ok(e))
const emailDef = (contentId: string) => EMAILS.find((d) => d.id === contentId)!
const pingContext = (contentId: string) => PINGS.find((d) => d.id === contentId)!.context

describe('email', () => {
  it('arrives every WORK.email.gapSec seconds in work hours, and far more rarely after 5 PM', () => {
    const s = newDay(3)
    s.mods.autoReplyChance = 1 // nothing expires into a penalty; only arrivals matter here
    const workHours = timesOf(s, 'emailArrived', 240)
    expect(workHours[0]).toBeCloseTo(WORK.email.firstInSec, 0)
    for (const g of gaps(workHours)) {
      expect(g).toBeGreaterThanOrEqual(WORK.email.gapSec[0] - TOL)
      expect(g).toBeLessThanOrEqual(WORK.email.gapSec[1] + TOL)
    }
    expect(s.clock.minute).toBeGreaterThanOrEqual(WORK_END_MIN)

    s.clock.bedtime = 23 * 60
    const evening = timesOf(s, 'emailArrived', 240)
    expect(evening.length).toBeLessThanOrEqual(5)
    for (const g of gaps(evening)) expect(g).toBeGreaterThanOrEqual(WORK.email.gapSec[0] * WORK.afterHoursSlowdown - TOL)
  })

  it('gives each email a time limit by urgency, times mods.emailTimeMult', () => {
    expect(WORK.email.secByUrgency[3]).toBeLessThan(WORK.email.secByUrgency[2])
    expect(WORK.email.secByUrgency[2]).toBeLessThan(WORK.email.secByUrgency[1])
    const s = createGame(4)
    startDayN(s, 6) // the early days hold no urgent mail
    s.incident.active = true
    s.mods.workLoad = 20
    s.mods.emailTimeMult = 1.5
    play(s, 30)
    const urgencies = new Set(s.work.emails.map((e) => e.urgency))
    expect(urgencies.size).toBe(3)
    for (const e of s.work.emails) {
      expect(e.timeTotal).toBeCloseTo(WORK.email.secByUrgency[e.urgency] * 1.5)
      expect(e.urgency).toBe(emailDef(e.contentId).urgency)
    }
  })

  it('fills a reply by mash-typing, and sends it only once it is all typed', () => {
    const s = newDay(5)
    s.mods.workLoad = 20
    s.mods.typingMult = 1.5
    playUntil(s, () => openEmail(s, (e) => e.kind === 'ask') !== undefined)
    const e = openEmail(s, (x) => x.kind === 'ask')!
    const perKey = s.mods.replyCharsPerKey * s.mods.typingMult * typingFactor(s)

    act(s, { type: 'work/typeReply', emailId: e.id, keys: 2 })
    expect(e.replyTyped).toBeCloseTo(2 * perKey)
    const early = act(s, { type: 'work/respond', emailId: e.id })
    expect(e.state).toBe('open')
    expect(of(early, 'emailHandled')).toHaveLength(0)

    act(s, { type: 'work/typeReply', emailId: e.id, keys: 500 })
    expect(e.replyTyped).toBe(e.replyText.length)
    const handled = s.job.today.handled
    const reward = byShare(WORK.email.right, e)
    const weight = byShare(WORK.promptWeight, e)
    const sent = act(s, { type: 'work/respond', emailId: e.id })
    expect(e.state).toBe('done')
    expect(e.handled).toEqual({ by: 'you', action: 'respond' })
    expect(securityFor(sent, REASON.emailRight)).toBeCloseTo(reward)
    expect(s.job.today.handled).toBeCloseTo(handled + weight)
    expect(of(sent, 'emailHandled')[0]).toMatchObject({ emailId: e.id, result: 'right', action: 'respond', by: 'you' })
  })

  // (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing."
  it('fills a reply one character for each character type mode sends, hangry or not', () => {
    const s = newDay(5)
    s.mods.workLoad = 20
    s.economy.hunger = 5
    playUntil(s, () => openEmail(s, (e) => e.kind === 'ask') !== undefined)
    const e = openEmail(s, (x) => x.kind === 'ask')!
    act(s, { type: 'work/typeReplyText', emailId: e.id, chars: 3 })
    expect(e.replyTyped).toBe(3)
    for (let i = 0; i < e.replyText.length; i++) act(s, { type: 'work/typeReplyText', emailId: e.id, chars: 1 })
    expect(e.replyTyped).toBe(e.replyText.length)
    act(s, { type: 'work/respond', emailId: e.id })
    expect(e.state).toBe('done')
  })

  it('gives every email a reply of its own that fills the same way, so mashing never tells you its kind', () => {
    const s = newDay(5)
    s.mods.workLoad = 20
    playUntil(s, () => (['ask', 'fyi'] as const).every((k) => openEmail(s, (e) => e.kind === k) !== undefined))
    const perKey = s.mods.replyCharsPerKey * s.mods.typingMult * typingFactor(s)
    const texts = new Set<string>()
    for (const e of s.work.emails.filter((x) => x.state === 'open')) {
      expect(e.replyText.length, e.contentId).toBeGreaterThanOrEqual(30)
      texts.add(e.replyText)
      act(s, { type: 'work/typeReply', emailId: e.id, keys: 2 })
      expect(e.replyTyped, e.kind).toBeCloseTo(2 * perKey)
    }
    expect(texts.size).toBe(s.work.emails.filter((x) => x.state === 'open').length)
    // Respond waits for the whole reply on every kind.
    const fyi = openEmail(s, (e) => e.kind === 'fyi')!
    const early = act(s, { type: 'work/respond', emailId: fyi.id })
    expect(fyi.state).toBe('open')
    expect(of(early, 'emailHandled')).toHaveLength(0)
    expect(s.toasts.map((t) => t.text)).toContain('Finish typing the reply first.')
  })

  it('(user, 2026-11-30) costs nothing but the typing to respond to mail that wanted Archive: no penalty, no credit', () => {
    const s = newDay(5)
    s.mods.workLoad = 20
    playUntil(s, () => openEmail(s, (e) => e.kind === 'fyi') !== undefined)
    const fyi = openEmail(s, (e) => e.kind === 'fyi')!
    act(s, { type: 'work/typeReply', emailId: fyi.id, keys: 500 })
    const before = { ...s.job.today }
    const security = s.job.security
    s.work.missStreak = 2
    const sent = act(s, { type: 'work/respond', emailId: fyi.id })
    expect(fyi.state).toBe('done')
    expect(fyi.handled).toEqual({ by: 'you', action: 'respond' })
    expect(of(sent, 'emailHandled')[0]).toMatchObject({ emailId: fyi.id, result: 'unneeded', action: 'respond', by: 'you' })
    expect(of(sent, 'security')).toEqual([])
    expect(of(sent, 'phishClicked')).toEqual([])
    expect(s.job.security).toBe(security)
    expect(s.job.today).toEqual(before) // no credit, no fumble
    expect(s.work.missStreak).toBe(0) // you were there: a streak of misses ends
    expect(s.toasts.filter((t) => t.tone === 'bad')).toEqual([])
  })

  it('types slower when hangry', () => {
    const s = newDay(5)
    s.mods.workLoad = 20
    playUntil(s, () => openEmail(s, (e) => e.kind === 'ask') !== undefined)
    const e = openEmail(s, (x) => x.kind === 'ask')!
    s.economy.hunger = 10
    expect(typingFactor(s)).toBeLessThan(1)
    act(s, { type: 'work/typeReply', emailId: e.id, keys: 1 })
    expect(e.replyTyped).toBeCloseTo(s.mods.replyCharsPerKey * s.mods.typingMult * typingFactor(s))
    expect(e.replyTyped).toBeLessThan(s.mods.replyCharsPerKey * s.mods.typingMult)
  })

  it('scores Archive: right on an FYI for 0.3 to 0.9 by how much of its clock was left, a wrong call on an ask', () => {
    const s = newDay(6)
    s.mods.workLoad = 20
    playUntil(s, () => openEmail(s, (e) => e.kind === 'fyi') !== undefined && openEmail(s, (e) => e.kind === 'ask') !== undefined)
    const good = openEmail(s, (e) => e.kind === 'fyi')!
    const bad = openEmail(s, (e) => e.kind === 'ask')!
    const before = { ...s.job.today }

    const [reward, weight] = [byShare(WORK.email.right, good), byShare(WORK.promptWeight, good)]
    expect(reward).toBeGreaterThan(WORK.email.right[0])
    const right = act(s, { type: 'work/archive', emailIds: [good.id] })
    expect(good.state).toBe('done')
    expect(securityFor(right, REASON.emailRight)).toBeCloseTo(reward)

    const wrong = act(s, { type: 'work/archive', emailIds: [bad.id] })
    expect(bad.state).toBe('wrong')
    expect(securityFor(wrong, REASON.emailWrong)).toBeCloseTo(WORK.email.wrong)
    expect(of(wrong, 'emailHandled')[0]).toMatchObject({ result: 'wrong', action: 'archive', by: 'you' })
    expect(s.job.today.handled).toBeCloseTo(before.handled + weight)
    expect(s.job.today.fumbled).toBe(before.fumbled + 1)
    // The toast says what was right, so a wrong call teaches the rule.
    expect(s.toasts.at(-1)!.text).toBe(`Wrong call on "${bad.subject}". It wanted a response.`)
  })

  it('wants a response to an ask, and Archive for an FYI or a phish', () => {
    expect(EMAIL_WANTS).toEqual({ ask: 'respond', fyi: 'archive', phish: 'archive' })
    expect(wantedLine('ask')).toBe('It wanted a response.')
    expect(wantedLine('fyi')).toBe('It wanted Archive.')
    expect(ACTION_NAME).toEqual({ respond: 'Respond', archive: 'Archive' })
  })

  it('(user, 2026-11-30) archives several emails in one action, each scored on its own', () => {
    const s = newDay(6)
    s.mods.workLoad = 20
    playUntil(s, () => s.work.emails.filter((e) => e.state === 'open' && e.kind !== 'ask').length >= 2 && openEmail(s, (e) => e.kind === 'ask') !== undefined)
    const fine = s.work.emails.filter((e) => e.state === 'open' && e.kind !== 'ask').slice(0, 2)
    const ask = openEmail(s, (e) => e.kind === 'ask')!
    const before = { ...s.job.today }
    const evs = act(s, { type: 'work/archive', emailIds: [...fine.map((e) => e.id), ask.id, ask.id, 'no-such-email'] })
    expect(of(evs, 'emailHandled').map((e) => [e.emailId, e.result])).toEqual([...fine.map((e) => [e.id, 'right']), [ask.id, 'wrong']])
    for (const e of fine) expect(e.handled).toEqual({ by: 'you', action: 'archive' })
    expect(ask.state).toBe('wrong')
    expect(s.job.today.fumbled).toBe(before.fumbled + 1)
    expect(of(evs, 'phishClicked')).toEqual([])
  })

  it('treats a response to a phish as engaging with it: a wrong call that raises phishClicked and names the tell', () => {
    const s = newDay(7)
    s.mods.workLoad = 20
    playUntil(s, () => s.work.emails.filter((e) => e.state === 'open' && e.kind === 'phish').length >= 2)
    const [archived, answered] = s.work.emails.filter((e) => e.state === 'open' && e.kind === 'phish')

    const ok = act(s, { type: 'work/archive', emailIds: [archived!.id] })
    expect(archived!.state).toBe('done')
    expect(of(ok, 'phishClicked')).toHaveLength(0)

    act(s, { type: 'work/typeReply', emailId: answered!.id, keys: 500 })
    const before = s.job.today.fumbled
    const clicked = act(s, { type: 'work/respond', emailId: answered!.id })
    expect(answered!.state).toBe('wrong')
    expect(of(clicked, 'phishClicked')).toEqual([{ type: 'phishClicked', emailId: answered!.id }])
    expect(of(clicked, 'emailHandled')[0]).toMatchObject({ result: 'wrong', action: 'respond', by: 'you' })
    expect(securityFor(clicked, REASON.emailWrong)).toBeCloseTo(WORK.email.wrong)
    expect(s.job.today.fumbled).toBe(before + 1)
    const tell = emailDef(answered!.contentId).tell!
    expect(s.toasts.at(-1)!.text).toContain(`You clicked the phish: "${answered!.subject}". The tell: `)
    expect(tell.length).toBeGreaterThan(0)
  })

  it('lets the deputy answer mail whose clock runs out, mods.delegationsPerDay a day, right but for a phish', () => {
    const s = newDay(8)
    s.mods.delegationsPerDay = 2
    startDayN(s, 2) // the morning hands the deputy its day's answers
    expect(s.work.deputyLeft).toBe(2)
    s.mods.autoReplyChance = 0
    s.mods.workLoad = 3
    playUntil(s, () => openEmail(s, (e) => e.kind !== 'phish') !== undefined)
    const e = openEmail(s, (x) => x.kind !== 'phish')!
    s.mods.workLoad = 0 // nothing else arrives to take the deputy's answers first
    act(s, { type: 'work/archive', emailIds: s.work.emails.filter((x) => x !== e && x.state === 'open').map((x) => x.id) })
    // Untouched for its whole clock, so mail can wait for a sitting...
    playUntil(s, () => e.timeLeft <= TICK_SEC * 2)
    expect(e.state).toBe('open')
    const handled = s.job.today.handled
    const evs = play(s, TICK_SEC * 4)
    // ...then answered right as it runs out, with no action of yours, for the reward at the buzzer.
    expect(e.state).toBe('done')
    expect(e.handled).toEqual({ by: 'deputy', action: EMAIL_WANTS[e.kind] })
    expect(of(evs, 'emailHandled').find((x) => x.emailId === e.id)).toMatchObject({ result: 'right', by: 'deputy' })
    expect(of(evs, 'emailMissed')).toEqual([])
    expect(securityFor(evs, REASON.emailDelegated)).toBeCloseTo(WORK.email.right[0])
    expect(s.job.today.handled).toBeGreaterThan(handled)
    expect(s.work.deputyLeft).toBe(1)
    expect(s.toasts.map((t) => t.text)).toContain(`Your deputy answered "${e.subject}"`)

    // It cannot spot a phish: it clicks it, with every consequence.
    startDayN(s, 3)
    s.mods.autoReplyChance = 0
    s.mods.workLoad = 20
    s.mods.phishFilter = 0
    playUntil(s, () => openEmail(s, (x) => x.kind === 'phish') !== undefined)
    const phish = openEmail(s, (x) => x.kind === 'phish')!
    for (const other of s.work.emails) if (other !== phish && other.state === 'open') act(s, { type: 'work/archive', emailIds: [other.id] })
    s.mods.workLoad = 0 // nothing else arrives to take the deputy's answers first
    const seen = playUntil(s, () => phish.state !== 'open')
    expect(phish.state).toBe('wrong')
    expect(phish.handled).toEqual({ by: 'deputy', action: 'respond' })
    expect(of(seen, 'phishClicked')).toEqual([{ type: 'phishClicked', emailId: phish.id }])
    expect(securityFor(seen, REASON.deputyPhished)).toBeCloseTo(WORK.email.wrong)
    expect(s.toasts.some((t) => t.text.startsWith(`Your deputy clicked the phish: "${phish.subject}"`))).toBe(true)
  })

  it('the deputy leaves mail you are typing a reply into alone while its clock runs (checker, 2026-12-01)', () => {
    const s = newDay(8)
    s.mods.workLoad = 3
    s.work.deputyLeft = 3
    playUntil(s, () => openEmail(s, (e) => e.kind === 'ask') !== undefined)
    const e = openEmail(s, (x) => x.kind === 'ask')!
    s.mods.workLoad = 0
    // Type a little each second for most of its clock: the deputy never takes it out from under you.
    while (e.timeLeft > 3) {
      act(s, { type: 'work/typeReply', emailId: e.id, keys: 1 })
      play(s, 1)
    }
    expect(e.state).toBe('open')
    expect(s.work.deputyLeft).toBe(3)
  })

  it('keeps the deputy to work hours', () => {
    const s = newDay(8)
    s.clock.bedtime = 23 * 60 // long clocks: let the evening run
    s.mods.workLoad = 3
    s.work.deputyLeft = 0
    playUntil(s, () => s.clock.minute >= WORK_END_MIN)
    s.work.deputyLeft = 5
    const evs = play(s, Math.max(...Object.values(WORK.email.secByUrgency)) + 1) // every email open at 5 PM runs out
    expect(of(evs, 'emailMissed').length).toBeGreaterThan(0)
    expect(of(evs, 'emailHandled').filter((e) => e.by === 'deputy')).toEqual([])
    expect(s.work.deputyLeft).toBe(5)
  })

  it('runs the deputy dry at mods.delegationsPerDay answers, until the next morning', () => {
    const s = newDay(8)
    s.mods.workLoad = 20
    s.work.deputyLeft = 1
    const seen = play(s, 200)
    const byDeputy = of(seen, 'emailHandled').filter((e) => e.by === 'deputy')
    expect(byDeputy).toHaveLength(1)
    expect(of(seen, 'emailMissed').length).toBeGreaterThan(1) // after it, mail runs out
    expect(s.work.deputyLeft).toBe(0)
    startDayN(s, 2)
    expect(s.work.deputyLeft).toBe(s.mods.delegationsPerDay)
  })

  it('lets the auto-reply catch mail before the deputy spends an answer on it', () => {
    const s = newDay(8)
    s.mods.workLoad = 20
    s.mods.autoReplyChance = 1
    s.work.deputyLeft = 2
    const seen = play(s, 200)
    expect(of(seen, 'emailHandled').filter((e) => e.by === 'auto').length).toBeGreaterThan(1)
    expect(of(seen, 'emailHandled').filter((e) => e.by === 'deputy')).toEqual([])
    expect(s.work.deputyLeft).toBe(2)
  })

  it('costs WORK.email.missedPerUrgency x urgency when an email runs out, unless the auto-reply catches it', () => {
    const s = newDay(9)
    s.work.deputyLeft = 0
    s.clock.bedtime = 23 * 60 // long clocks: let the evening run
    playUntil(s, () => s.work.emails.length > 0)
    const e = s.work.emails[0]!
    playUntil(s, () => e.timeLeft <= TICK_SEC)
    const missed = s.job.today.missed
    const ev = play(s, TICK_SEC * 2)
    expect(e.state).toBe('missed')
    expect(e.handled).toBeNull()
    // Another email can run out in the same instant; each one costs missedPerUrgency x its own urgency.
    const gone = of(ev, 'emailMissed').map((m) => s.work.emails.find((x) => x.id === m.emailId)!)
    expect(gone).toContain(e)
    const cost = gone.reduce((sum, x) => sum + WORK.email.missedPerUrgency * x.urgency, 0)
    expect(securityFor(ev, REASON.emailMissed)).toBeCloseTo(cost)
    expect(s.job.today.missed).toBeGreaterThanOrEqual(missed + gone.length * WORK.gradeWeight.email)
    play(s, WORK.email.lingerSec + TICK_SEC)
    expect(s.work.emails).not.toContain(e)

    s.mods.autoReplyChance = 1
    playUntil(s, () => openEmail(s) !== undefined)
    const caught = s.work.emails.filter((x) => x.state === 'open').sort((x, y) => x.timeLeft - y.timeLeft)[0]!
    playUntil(s, () => caught.timeLeft <= TICK_SEC)
    const late = play(s, TICK_SEC * 2)
    expect(caught.state).toBe('done')
    expect(securityFor(late, REASON.emailMissed)).toBe(0)
    expect(of(late, 'emailHandled')[0]).toMatchObject({ emailId: caught.id, result: 'right', by: 'auto' })
  })

  it('ignores work actions unless your hands are on the work laptop', () => {
    const s = newDay(10)
    playUntil(s, () => openEmail(s) !== undefined)
    const e = openEmail(s)!
    dispatch(s, { type: 'player/look', view: 'home' })
    act(s, { type: 'work/archive', emailIds: [e.id] })
    play(s, DESK_TO_BED + 0.1)
    act(s, { type: 'work/archive', emailIds: [e.id] })
    act(s, { type: 'work/typeReply', emailId: e.id, keys: 10 })
    act(s, { type: 'work/app', app: 'chat' })
    expect(e.state).toBe('open')
    expect(e.replyTyped).toBe(0)
    expect(s.work.app).toBe('mail')

    dispatch(s, { type: 'player/look', view: 'work' })
    act(s, { type: 'work/archive', emailIds: [e.id] }) // still walking
    expect(e.state).toBe('open')
    play(s, DESK_TO_BED + 0.1)
    act(s, { type: 'work/archive', emailIds: [e.id] })
    expect(e.state).not.toBe('open')
  })

  it('(user, 2026-11-30) works mail only in the mail app and answers chat only in Slacker, one switch apart', () => {
    const s = newDay(10)
    s.mods.workLoad = 20
    playUntil(s, () => openEmail(s) !== undefined && s.work.pings.some((p) => p.state === 'open'))
    const e = openEmail(s)!
    const p = s.work.pings.find((x) => x.state === 'open')!
    expect(s.work.app).toBe('mail')
    act(s, { type: 'work/ping', pingId: p.id, reply: 0 })
    expect(p.state).toBe('open')

    act(s, { type: 'work/app', app: 'chat' })
    expect(s.work.app).toBe('chat')
    act(s, { type: 'work/typeReply', emailId: e.id, keys: 10 })
    act(s, { type: 'work/archive', emailIds: [e.id] })
    act(s, { type: 'work/respond', emailId: e.id })
    expect(e.replyTyped).toBe(0)
    expect(e.state).toBe('open')
    act(s, { type: 'work/ping', pingId: p.id, reply: 0 })
    expect(p.state).not.toBe('open')

    act(s, { type: 'work/app', app: 'mail' })
    act(s, { type: 'work/archive', emailIds: [e.id] })
    expect(e.state).not.toBe('open')
    // Each morning starts in the mail app.
    act(s, { type: 'work/app', app: 'chat' })
    startDayN(s, 2)
    expect(s.work.app).toBe('mail')
  })

  // The deputy used to step in at half an email's clock, so a player who let mail collect for a sitting every 2
  // in-game hours handed it a phish to click on about a third of days (checker, 2026-12-01). It now only answers mail
  // whose clock runs out.
  it('(user, 2026-11-30) gives mail time to be batched: working it once every 60 s misses none, and the deputy never steps in', () => {
    for (const seed of [21, 22, 23, 1, 2, 3, 4, 5]) {
      const s = createGame(seed)
      startDayN(s, 4)
      s.mods.dropInRate = 0
      s.incident.active = false
      s.mods.probeRate = 0
      s.mods.phishFilter = 0
      s.mods.delegationsPerDay = 3 // Delegate to Deputy
      s.work.deputyLeft = 3
      const seen: GameEvent[] = []
      let nextSitting = 60
      while (s.clock.minute < WORK_END_MIN - 30) {
        play(s, TICK_SEC, seen)
        if (s.clock.elapsedSec < nextSitting) continue
        nextSitting += 60
        // A sitting: every open email, the right way, at once.
        for (const e of s.work.emails.filter((x) => x.state === 'open')) {
          if (EMAIL_WANTS[e.kind] === 'archive') act(s, { type: 'work/archive', emailIds: [e.id] })
          else {
            act(s, { type: 'work/typeReply', emailId: e.id, keys: 500 })
            act(s, { type: 'work/respond', emailId: e.id })
          }
        }
      }
      expect(of(seen, 'emailArrived').length).toBeGreaterThan(10)
      expect(of(seen, 'emailMissed')).toEqual([])
      expect(of(seen, 'emailHandled').filter((e) => e.by === 'deputy')).toEqual([])
      expect(of(seen, 'phishClicked')).toEqual([])
      expect(s.work.deputyLeft).toBe(3)
    }
  })

  it('holds mail back until its minDay, and incident mail until the hackers are in', () => {
    const s = newDay(11)
    s.mods.workLoad = 30
    s.incident.active = false
    const day1 = of(play(s, 14), 'emailArrived').map((ev) => emailDef(s.work.emails.find((e) => e.id === ev.emailId)!.contentId))
    expect(day1.length).toBeGreaterThan(5)
    for (const d of day1) expect(d.minDay).toBe(1)

    startDayN(s, 5)
    s.mods.workLoad = 30
    s.incident.active = false
    const arrived = (sec: number) =>
      of(play(s, sec), 'emailArrived').map((ev) => emailDef(s.work.emails.find((e) => e.id === ev.emailId)!.contentId))
    const quiet = arrived(14)
    for (const d of quiet) {
      expect(d.minDay).toBeLessThanOrEqual(5)
      expect(d.tags).not.toContain('incident')
    }
    expect(quiet.some((d) => d.minDay > 1)).toBe(true)

    s.incident.active = true
    expect(arrived(14).some((d) => d.tags.includes('incident'))).toBe(true)
  })

  it('names the attackers the incident picked', () => {
    const s = createGame(12)
    startDayN(s, 6)
    s.incident.active = true
    s.incident.attacker = 'Lukewarm Ferret'
    s.mods.workLoad = 40
    const named = (e: Email) => JSON.stringify(emailDef(e.contentId)).includes('{attacker')
    playUntil(s, () => s.work.emails.some(named), 200)
    const e = s.work.emails.find(named)!
    const text = [e.fromName, e.fromAddress, e.subject, e.body, e.replyText].join(' ')
    expect(text).toMatch(/Lukewarm Ferret|lukewarm-ferret/)
    expect(text).not.toContain('{')
  })
})

describe('pings', () => {
  it('arrive every gapSec and give secByUrgency to answer, by urgency', () => {
    const s = newDay(13)
    s.mods.autoReplyChance = 1
    const seen: GameEvent[] = []
    const at: number[] = []
    for (let i = 0; i < 2400; i++) {
      step(s, TICK_SEC)
      for (const ev of drainOutbox(s)) {
        seen.push(ev)
        if (ev.type !== 'pingArrived') continue
        at.push(s.clock.elapsedSec)
        const p = s.work.pings.find((x) => x.id === ev.pingId)!
        const def = PINGS.find((d) => d.id === p.contentId)!
        expect(p.timeTotal).toBeCloseTo(WORK.ping.secByUrgency[def.urgency] * s.mods.pingTimeMult)
        expect(p.timeTotal).toBeGreaterThanOrEqual(Math.min(...Object.values(WORK.ping.secByUrgency)))
        expect(p.timeTotal).toBeLessThanOrEqual(Math.max(...Object.values(WORK.ping.secByUrgency)))
        expect(p.fromName).toBe(PEOPLE.find((x) => x.id === def.from)!.name)
        expect([...p.replies].sort((a, b) => a.text.localeCompare(b.text))).toEqual([...def.replies].sort((a, b) => a.text.localeCompare(b.text)))
      }
    }
    expect(at[0]).toBeCloseTo(WORK.ping.firstInSec, 0)
    expect(at.length).toBeGreaterThanOrEqual(4)
    for (const g of gaps(at)) {
      expect(g).toBeGreaterThanOrEqual(WORK.ping.gapSec[0] - TOL)
      expect(g).toBeLessThanOrEqual(WORK.ping.gapSec[1] + TOL)
    }
  })

  it('scores replies: good +0.25 to +0.75 by the clock left, bad and missed cost, unless the auto-reply catches it', () => {
    const s = newDay(14)
    s.mods.workLoad = 20
    playUntil(s, () => s.work.pings.filter((p) => p.state === 'open').length >= 3)
    const [a, b, c] = s.work.pings.filter((p) => p.state === 'open')
    const before = { ...s.job.today }
    act(s, { type: 'work/app', app: 'chat' }) // chat is answered in Slacker

    const [reward, weight] = [byShare(WORK.ping.good, a!), byShare(WORK.promptWeight, a!)]
    const good = act(s, { type: 'work/ping', pingId: a!.id, reply: a!.replies.findIndex((r) => r.good) })
    expect(a!.state).toBe('done')
    expect(securityFor(good, REASON.pingGood)).toBeCloseTo(reward)
    expect(of(good, 'pingHandled')[0]).toMatchObject({ pingId: a!.id, good: true })

    const bad = act(s, { type: 'work/ping', pingId: b!.id, reply: b!.replies.findIndex((r) => !r.good) })
    expect(b!.state).toBe('wrong')
    expect(securityFor(bad, REASON.pingBad)).toBeCloseTo(WORK.ping.bad)
    expect(s.job.today.handled).toBeCloseTo(before.handled + weight)
    expect(s.job.today.fumbled).toBe(before.fumbled + 1)

    playUntil(s, () => c!.timeLeft <= TICK_SEC)
    const late = play(s, TICK_SEC * 2)
    expect(c!.state).toBe('missed')
    expect(of(late, 'pingMissed').map((e) => e.pingId)).toContain(c!.id)
    expect(securityFor(late, REASON.pingMissed)).toBeCloseTo(WORK.ping.missed * of(late, 'pingMissed').length)

    s.mods.autoReplyChance = 1
    const d = s.work.pings.find((p) => p.state === 'open')!
    playUntil(s, () => d.timeLeft <= TICK_SEC)
    const caught = play(s, TICK_SEC * 2)
    expect(d.state).toBe('done')
    expect(securityFor(caught, REASON.pingMissed)).toBe(0)
  })

  describe('fit the moment', () => {
    /** The context of every ping that lands in the next `sec`, read as it lands. */
    const contextsIn = (s: GameState, sec: number) => {
      const out: string[] = []
      for (let i = 0; i < Math.round(sec / TICK_SEC); i++) {
        step(s, TICK_SEC)
        for (const ev of of(drainOutbox(s), 'pingArrived')) out.push(pingContext(s.work.pings.find((p) => p.id === ev.pingId)!.contentId))
      }
      return out
    }
    const busy = (seed: number) => {
      const s = newDay(seed)
      s.mods.workLoad = 40
      s.mods.autoReplyChance = 1
      play(s, WORK.ping.firstInSec)
      return s
    }

    it('sends only everyday pings on a quiet day', () => {
      const s = busy(15)
      const quiet = contextsIn(s, 10)
      expect(quiet.length).toBeGreaterThan(5)
      expect(new Set(quiet)).toEqual(new Set(['any']))
    })

    it('sends incident pings only while the hackers are in', () => {
      const s = busy(16)
      expect(contextsIn(s, 10)).not.toContain('incident')
      s.incident.active = true
      expect(contextsIn(s, 25)).toContain('incident')
    })

    it('sends heat pings once heat reaches stage 1', () => {
      const s = busy(17)
      expect(contextsIn(s, 10)).not.toContain('heat')
      s.job.heat = 25
      s.job.heatStage = 1
      expect(contextsIn(s, 60)).toContain('heat')
    })

    it('sends "you there?" pings while you show Away', () => {
      const s = busy(18)
      expect(contextsIn(s, 10)).not.toContain('away')
      lookAt(s, 'home')
      play(s, s.mods.awayGraceSec)
      expect(s.work.presence).toBe('away')
      expect(contextsIn(s, 20)).toContain('away')
    })

    it('sends meeting pings while you are in a meeting', () => {
      let seed = 19
      while (!newDay(seed).work.meetings.some((x) => x.endMin - x.startMin === 60)) seed++
      const s = busy(seed)
      const m = s.work.meetings.find((x) => x.endMin - x.startMin === 60)!
      expect(contextsIn(s, 5)).not.toContain('meeting')
      playUntil(s, () => m.state === 'ringing')
      act(s, { type: 'work/joinMeeting', meetingId: m.id })
      expect(contextsIn(s, 25)).toContain('meeting')
    })
  })
})

describe('presence', () => {
  it('shows Away after awayGraceSec off the work laptop in work hours, and drains security 0.04/s', () => {
    const s = newDay(20)
    s.mods.autoReplyChance = 1
    dispatch(s, { type: 'player/look', view: 'home' })
    play(s, s.mods.awayGraceSec - 1)
    expect(s.work.presence).toBe('active')
    const turned = play(s, 2)
    expect(s.work.presence).toBe('away')
    expect(of(turned, 'presence')).toEqual([{ type: 'presence', presence: 'away' }])

    const drained = play(s, 10)
    expect(securityFor(drained, REASON.away)).toBeCloseTo(-WORK.presence.awayDrainPerSec * 10, 1)

    // Away locked the laptop (user, 2026-11-27): you show Away until you are back in, on the last digit of the code
    // texted to your phone (user, 2026-11-28).
    dispatch(s, { type: 'player/look', view: 'work' })
    play(s, DESK_TO_BED + WORK.presence.codeSec + 0.2)
    expect(s.work.presence).toBe('away')
    const code = s.work.signin!.code
    for (const d of code) dispatch(s, { type: 'work/codeDigit', digit: Number(d) })
    const back = play(s, 1)
    expect(s.work.presence).toBe('active')
    expect(of(back, 'presence')).toEqual([{ type: 'presence', presence: 'active' }])
    expect(securityFor(play(s, 5), REASON.away)).toBe(0)
  })

  it('brings pings 50% faster while Away', () => {
    expect(WORK.ping.awaySpeedup).toBeGreaterThan(1)
    const s = newDay(21)
    s.mods.autoReplyChance = 1
    dispatch(s, { type: 'player/look', view: 'home' })
    play(s, s.mods.awayGraceSec + 1)
    expect(s.work.presence).toBe('away')
    const awayFrom = s.clock.elapsedSec + WORK.ping.gapSec[1] // the gap drawn before you left has run out by then
    const at = timesOf(s, 'pingArrived', 210).filter((t) => t >= awayFrom)
    expect(at.length).toBeGreaterThanOrEqual(3)
    for (const g of gaps(at)) {
      expect(g).toBeGreaterThanOrEqual(WORK.ping.gapSec[0] / WORK.ping.awaySpeedup - TOL)
      expect(g).toBeLessThanOrEqual(WORK.ping.gapSec[1] / WORK.ping.awaySpeedup + TOL)
    }
  })

  it('stays Active with the mouse jiggler, and after work hours', () => {
    const s = newDay(22)
    s.mods.autoReplyChance = 1
    s.mods.autoPresence = true
    dispatch(s, { type: 'player/look', view: 'home' })
    const jiggled = play(s, 40)
    expect(s.work.presence).toBe('active')
    expect(securityFor(jiggled, REASON.away)).toBe(0)

    s.mods.autoPresence = false
    s.clock.bedtime = 23 * 60
    playUntil(s, () => s.clock.minute >= WORK_END_MIN + 2)
    expect(s.work.presence).toBe('active')
    const evening = play(s, 40)
    expect(s.work.presence).toBe('active')
    expect(securityFor(evening, REASON.away)).toBe(0)
  })
})

describe('meetings', () => {
  it('puts two or three meetings on the calendar at the brief, inside work hours, none overlapping', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = createGame(seed)
      expect(s.clock.phase).toBe('brief')
      const ms = s.work.meetings
      expect(ms.length).toBeGreaterThanOrEqual(2)
      expect(ms.length).toBeLessThanOrEqual(3)
      ms.forEach((m, i) => {
        const def = MEETINGS.find((d) => d.id === m.contentId)!
        expect(m.state).toBe('scheduled')
        expect(def.minDay).toBe(1)
        expect(m.title).toBe(def.title)
        expect(m.organizer).toBe(PEOPLE.find((p) => p.id === def.organizer)!.name)
        expect(m.endMin - m.startMin).toBe(def.durationMin)
        expect(m.startMin).toBeGreaterThan(9 * 60)
        expect(m.endMin).toBeLessThanOrEqual(WORK_END_MIN)
        expect(m.calloutsLeft).toBeGreaterThanOrEqual(1)
        expect(m.pendingCallouts).toHaveLength(m.calloutsLeft)
        if (i > 0) expect(m.startMin).toBeGreaterThanOrEqual(ms[i - 1]!.endMin)
      })
    }
  })

  it('books later meetings only from their minDay', () => {
    const s = createGame(26)
    startDayN(s, 6)
    for (const m of s.work.meetings) expect(MEETINGS.find((d) => d.id === m.contentId)!.minDay).toBeLessThanOrEqual(6)
    const later = new Set<number>()
    for (let day = 7; day <= 16; day++) {
      startDayN(s, day)
      for (const m of s.work.meetings) later.add(MEETINGS.find((d) => d.id === m.contentId)!.minDay)
    }
    expect([...later].some((d) => d > 1)).toBe(true)
  })

  it('rings at its start for 12 s; letting it ring out skips it for -6', () => {
    const s = newDay(27)
    s.mods.autoReplyChance = 1
    const m = s.work.meetings[0]!
    const rang = playUntil(s, () => m.state === 'ringing')
    expect(s.clock.minute).toBeGreaterThanOrEqual(m.startMin)
    expect(s.clock.minute).toBeLessThan(m.startMin + 1)
    expect(of(rang, 'meetingRinging').map((e) => e.meetingId)).toContain(m.id)
    expect(workUrgency(s)).toBe(1)

    const missed = s.job.today.missed
    const start = s.clock.elapsedSec
    const skipped = playUntil(s, () => m.state !== 'ringing')
    expect(m.state).toBe('skipped')
    expect(s.clock.elapsedSec - start).toBeCloseTo(WORK.meeting.ringSec, 0)
    expect(of(skipped, 'meetingSkipped')).toEqual([{ type: 'meetingSkipped', meetingId: m.id }])
    expect(securityFor(skipped, REASON.meetingSkipped)).toBeCloseTo(WORK.meeting.skipped)
    expect(s.job.today.missed).toBeGreaterThanOrEqual(missed + WORK.gradeWeight.meetingSkipped)
  })

  /** A fresh day whose first meeting has at least two callouts coming. */
  function dayWithTalkativeMeeting() {
    for (let seed = 30; seed < 90; seed++) {
      const s = newDay(seed)
      const m = s.work.meetings.find((x) => x.calloutsLeft >= 2)
      if (m) {
        s.mods.autoReplyChance = 1
        return { s, m }
      }
    }
    throw new Error('no seed gave a meeting with two callouts')
  }

  it('calls on you while joined: 7 s to click the bluff, free to look away in between', () => {
    const { s, m } = dayWithTalkativeMeeting()
    playUntil(s, () => m.state === 'ringing')
    const joined = act(s, { type: 'work/joinMeeting', meetingId: m.id })
    expect(m.state).toBe('joined')
    expect(of(joined, 'meetingJoined')).toEqual([{ type: 'meetingJoined', meetingId: m.id }])

    lookAt(s, 'home')
    const called = playUntil(s, () => m.callout !== null, 60)
    expect(of(called, 'calledOn')).toEqual([{ type: 'calledOn', meetingId: m.id }])
    expect(securityFor(called, REASON.calloutMissed)).toBe(0)
    expect(m.callout!.timeTotal).toBe(WORK.meeting.calloutSec)
    expect(workUrgency(s)).toBe(1)

    act(s, { type: 'work/answerCallout', meetingId: m.id }) // from the home laptop: nothing happens
    expect(m.callout).not.toBeNull()
    lookAt(s, 'work')
    const handled = s.job.today.handled
    const [reward, weight] = [byShare(WORK.meeting.calloutAnswered, m.callout!), byShare(WORK.promptWeight, m.callout!)]
    const answered = act(s, { type: 'work/answerCallout', meetingId: m.id })
    expect(m.callout).toBeNull()
    expect(of(answered, 'calloutAnswered')).toEqual([{ type: 'calloutAnswered', meetingId: m.id, auto: false }])
    expect(securityFor(answered, REASON.calloutAnswered)).toBeCloseTo(reward)
    expect(s.job.today.handled).toBeCloseTo(handled + WORK.gradeWeight.callout * weight)

    playUntil(s, () => m.callout !== null, 60)
    const silent = playUntil(s, () => m.callout === null, 10)
    expect(of(silent, 'calloutMissed')).toEqual([{ type: 'calloutMissed', meetingId: m.id }])
    expect(securityFor(silent, REASON.calloutMissed)).toBeCloseTo(WORK.meeting.calloutMissed)

    playUntil(s, () => m.state === 'over', 60)
    expect(s.clock.minute).toBeGreaterThanOrEqual(m.endMin)
  })

  it('lets the AI notetaker answer a callout you miss, at mods.calloutAutoChance', () => {
    const { s, m } = dayWithTalkativeMeeting()
    s.mods.calloutAutoChance = 1
    playUntil(s, () => m.state === 'ringing')
    act(s, { type: 'work/joinMeeting', meetingId: m.id })
    playUntil(s, () => m.callout !== null, 60)
    const ev = playUntil(s, () => m.callout === null, 10)
    expect(of(ev, 'calloutAnswered')).toEqual([{ type: 'calloutAnswered', meetingId: m.id, auto: true }])
    expect(of(ev, 'calloutMissed')).toHaveLength(0)
    expect(securityFor(ev, REASON.calloutMissed)).toBe(0)
  })
})

describe('work load', () => {
  it('grows loadGrowthPerDay a day: mail on day 5 comes (1 + growth)^4 times as fast as on day 1', () => {
    const s = createGame(31)
    startDayN(s, 5)
    s.mods.autoReplyChance = 1
    const load = s.mods.workLoad * (1 + WORK.loadGrowthPerDay) ** 4
    expect(load).toBeLessThan(WORK.maxLoadGrowth) // still on the ramp
    const at = timesOf(s, 'emailArrived', 200)
    expect(at.length).toBeGreaterThan(200 / (WORK.email.gapSec[1] / load))
    for (const g of gaps(at)) {
      expect(g).toBeGreaterThanOrEqual(WORK.email.gapSec[0] / load - TOL)
      expect(g).toBeLessThanOrEqual(WORK.email.gapSec[1] / load + TOL)
    }
  })

  it('stops growing at maxLoadGrowth times day 1: late days are frantic, but a full-time job stays doable', () => {
    const s = createGame(32)
    startDayN(s, 20)
    s.mods.autoReplyChance = 1
    const load = s.mods.workLoad * WORK.maxLoadGrowth
    expect((1 + WORK.loadGrowthPerDay) ** 19).toBeGreaterThan(WORK.maxLoadGrowth)
    for (const g of gaps(timesOf(s, 'emailArrived', 150))) {
      expect(g).toBeGreaterThanOrEqual(WORK.email.gapSec[0] / load - TOL)
      expect(g).toBeLessThanOrEqual(WORK.email.gapSec[1] / load + TOL)
    }
  })
})

describe('urgency', () => {
  it('is calm before anything lands and rises as work waits', () => {
    const s = newDay(32)
    expect(workUrgency(s)).toBe(0)
    playUntil(s, () => s.work.emails.length > 0)
    const fresh = workUrgency(s)
    expect(fresh).toBeGreaterThan(0)
    expect(fresh).toBeLessThan(1)
    const e = s.work.emails[0]!
    playUntil(s, () => e.timeLeft < e.timeTotal / 4)
    expect(workUrgency(s)).toBeGreaterThan(fresh)
  })
})

describe('content', () => {
  it('gives every ask a reply of its own and every phish its tell', () => {
    for (const e of EMAILS) {
      expect(['ask', 'fyi', 'phish']).toContain(e.kind)
      if (e.kind === 'ask') expect(e.replyText?.length).toBeGreaterThan(0)
      else expect(e.replyText).toBeUndefined()
      expect(e.tell !== undefined).toBe(e.kind === 'phish')
      expect(e.minDay).toBeGreaterThanOrEqual(1)
    }
    // (user, 2026-11-30) An approval is answered by responding: its reply carries the call the drafts made.
    expect(EMAILS.find((e) => e.id === 'travel-blockchain-synergy-maui')!.replyText).toMatch(/^Denied/)
    expect(EMAILS.find((e) => e.id === 'renew-antivirus-no-change')!.replyText).toMatch(/^Approved/)
  })

  it('gives every ping three replies, at least one good and one bad, from someone in the cast', () => {
    const cast = new Set(PEOPLE.map((p) => p.id))
    for (const p of PINGS) {
      expect(p.replies).toHaveLength(3)
      expect(p.replies.some((r) => r.good)).toBe(true)
      expect(p.replies.some((r) => !r.good)).toBe(true)
      expect(cast.has(p.from)).toBe(true)
    }
    for (const m of MEETINGS) {
      expect(cast.has(m.organizer)).toBe(true)
      expect(m.callouts.length).toBeGreaterThan(0)
    }
  })

  it('has the front office in the cast, sending ordinary pings, so the feed can post about the boss', () => {
    // Regression: the regenerated cast renamed the Chief of Staff's id and isBossPing silently matched no one.
    expect(PEOPLE.map((p) => p.id)).toContain(BOSS_PERSON_ID)
    expect(PINGS.filter((p) => p.from === BOSS_PERSON_ID && p.context === 'any').length).toBeGreaterThan(0)
  })

  it('uses each content id once, since emails, pings and meetings share one seen list', () => {
    const ids = [...EMAILS, ...PINGS, ...MEETINGS].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('names the attackers only where the hackers are already in', () => {
    const named = (x: unknown) => JSON.stringify(x).includes('{attacker')
    for (const e of EMAILS.filter(named)) expect(e.tags).toContain('incident')
    for (const p of PINGS.filter(named)) expect(p.context).toBe('incident')
    for (const m of MEETINGS.filter(named)) expect(m.minDay).toBeGreaterThanOrEqual(3)
    const tokens = JSON.stringify([EMAILS, PINGS, MEETINGS]).match(/\{[a-zA-Z]+\}/g) ?? []
    expect(new Set(tokens)).toEqual(new Set(['{attacker}', '{attackerSlug}']))
  })
})
