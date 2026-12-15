// The guests: buzz from code on stream, their email when it is full, and the visit with its lines to answer.
import { describe, expect, it } from 'vitest'
import { GUEST_GOODBYES, GUEST_LINES, MAIL_BY_ID } from '../../../content/mail'
import { TIERS } from '../../../builds'
import { drainOutbox } from '../../core'
import { act, both, goLive, newGame, playSec, playUntil, reachTier, replying, talking } from '../../testkit'
import type { Action, GameEvent, GameState } from '../../types'
import { sourceValue } from '../audience'
import { presetHarness } from '../agents'
import { buildTo } from '../build'
import { workerCap } from '../upgrades'
import { GUESTS_TUNING as T, farewell, onCall, openLine } from './index'

/** Live with a microphone, the game built to `tier` on earlier days, code filling the frame. */
function codeStream(tier = 3, seed = 2): GameState {
  const s = newGame(seed)
  act(s, { type: 'stream/senses', mic: 'level', camera: false })
  buildTo(s, TIERS[tier]!.points)
  goLive(s)
  act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
  return s
}

/** Open the guests' email and accept it. */
function accept(s: GameState): void {
  const m = s.inbox.mail.find((x) => x.kind === 'invite' && x.state === 'unread')!
  const d = MAIL_BY_ID[m.def]!
  const choice = d.choices.findIndex((c) => c.verb === 'accept')
  act(s, { type: 'inbox/open', id: m.id }, { type: 'inbox/choose', id: m.id, choice })
}

/** Fill buzz and play until the guests' email is in. */
function invited(s: GameState): void {
  s.guests.buzz = 99.99
  playUntil(s, (x) => x.inbox.mail.some((m) => m.kind === 'invite'), talking, 30)
}

/** Talking and grinning, as a streamer who is enjoying it does. */
const lively = (s: GameState): void => {
  talking(s)
  if (s.senses.hold.until - s.clock.sec < 0.5) act(s, { type: 'stream/emote', expr: 'happy' })
}

/** A script that answers every guest line right, a second after it opens. */
const answering = (s: GameState): void => {
  lively(s)
  const line = openLine(s)
  if (line && s.clock.sec - line.at >= 1) {
    const wrong = line.def.ask!.wrong
    act(s, { type: 'guests/answer', id: line.id, option: wrong === 0 ? 1 : 0 })
  }
}

describe('buzz', () => {
  it('fills with code on stream while chat is interested, and not with Gacha Gamblor', () => {
    const code = codeStream()
    playSec(code, 40, lively)
    expect(code.audience.interest).toBeGreaterThanOrEqual(T.buzzInterest)
    expect(code.guests.buzz).toBeGreaterThan(8)
    expect(code.guests.buzz).toBeLessThan(10.5)

    const gacha = codeStream()
    act(gacha, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/air', pane: 'gacha', zone: 'fill' })
    playSec(gacha, 40, lively)
    expect(gacha.audience.share.terminal).toBe(0)
    expect(gacha.guests.buzz).toBe(0)
  })

  // Regression (integrate2): the guests counted moments of kind 'agent', a stand-in no system opens, so the agents'
  // own moments on stream (a first swarm, a steer, an explosion) never filled the meter.
  it('grows by reacting to an agent moment chat saw, and by a new tier shown on stream', () => {
    const s = codeStream(2)
    s.guests.buzz = 10
    s.audience.interest = 40 // under 50: code alone adds nothing
    s.agents.cards.push('swarm')
    s.agents.harnesses = [presetHarness('SWARM IT', s.agents.cards, s.agents.strap)]
    const prompt: Action[] = [
      { type: 'agents/chip', term: 1, chip: 1 },
      { type: 'agents/mash', term: 1, keys: 30 },
      { type: 'agents/send', term: 1 },
    ]
    act(s, ...prompt)
    expect(drainOutbox(s)).toContainEqual({ type: 'agents/moment', kind: 'firstSwarm', term: 1, seen: true })
    act(s, { type: 'stream/emote', expr: 'happy' })
    expect(s.guests.buzz).toBeCloseTo(13, 5)
    reachTier(s, 3)
    playSec(s, 0.1)
    expect(s.guests.buzz).toBeCloseTo(21, 1)
  })
})

describe("the guests' email", () => {
  it('comes when buzz is full, once the game reaches tier 3', () => {
    const early = codeStream(2)
    early.guests.buzz = 100
    playSec(early, 20, talking)
    expect(early.inbox.mail.some((m) => m.kind === 'invite')).toBe(false)
    reachTier(early, 3)
    playSec(early, 0.2, talking)
    const m = early.inbox.mail.find((x) => x.kind === 'invite')!
    expect(MAIL_BY_ID[m.def]!.from.name).toBe('trq212')
    expect(m.due).toBeCloseTo(m.at + 60, 5)
  })

  it('waits for the next stream when the visit would not fit before midnight', () => {
    const s = codeStream()
    playSec(s, 200, talking)
    s.guests.buzz = 100
    playUntil(s, () => false, talking)
    expect(s.inbox.mail.some((m) => m.kind === 'invite')).toBe(false)
    act(s, { type: 'clock/nextDay' }, { type: 'clock/goLive' })
    playSec(s, 6, talking)
    expect(s.inbox.mail.some((m) => m.kind === 'invite')).toBe(true)
  })

  it('turned down, drops buzz to 60, and they ask again when it refills', () => {
    const s = codeStream()
    invited(s)
    const m = s.inbox.mail.find((x) => x.kind === 'invite')!
    act(s, { type: 'inbox/open', id: m.id }, { type: 'inbox/choose', id: m.id, choice: 1 })
    expect(s.guests.buzz).toBe(60)
    s.guests.buzz = 99.99
    playSec(s, 2, talking)
    const invites = s.inbox.mail.filter((x) => x.kind === 'invite').map((x) => x.def)
    expect(invites).toEqual(['guests-invite', 'guests-invite-again'])
  })

  it('let lapse, does the same as turning it down', () => {
    const s = codeStream()
    invited(s)
    playSec(s, 61, talking)
    expect(s.guests.buzz).toBeLessThanOrEqual(61)
    expect(onCall(s)).toBe(false)
  })
})

describe('the visit', () => {
  it('starts the moment the email is accepted, with tokens, interest, more agents and code worth watching', () => {
    const s = codeStream()
    s.audience.novelty.code = 0.2 // mid-run: code alone is dull
    invited(s)
    expect(sourceValue(s, 'terminal')).toBeLessThan(0.5)
    const interest = s.audience.interest
    const cap = workerCap(s)
    accept(s)
    expect(onCall(s)).toBe(true)
    expect(s.money.credit).toBe(15_000)
    expect(s.audience.interest).toBeGreaterThanOrEqual(Math.min(100, interest + 15) - 1e-9)
    expect(workerCap(s)).toBe(cap + 8)
    expect(sourceValue(s, 'terminal')).toBeGreaterThanOrEqual(1.7)
  })

  it('lasts 180 s when every line is answered, and adds a tenth to the fans at midnight', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const start = s.clock.sec
    const events: GameEvent[] = playUntil(s, (x) => !onCall(x), answering)
    expect(s.clock.sec - start).toBeCloseTo(180, 0)
    const lines = events.filter((e) => e.type === 'guests/line')
    expect(lines.length).toBe(GUEST_LINES.length)
    expect(events.filter((e) => e.type === 'guests/answered' && e.right)).toHaveLength(lines.length)
    playUntil(s, () => false, lively)
    const bonus = s.audience.today.bonusFans
    expect(bonus / (s.audience.fans - bonus)).toBeCloseTo(0.1, 6)
  })

  it('a line left on read costs 3 interest and cuts the call 7.5 s; a misread costs 1 and no time', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    playUntil(s, (x) => openLine(x) !== null, talking)
    const ends = s.guests.visit!.endsAt
    const interest = s.audience.interest
    const missed = playUntil(s, (x) => openLine(x) === null, talking)
    expect(missed.some((e) => e.type === 'guests/missed')).toBe(true)
    expect(s.guests.visit!.endsAt).toBeCloseTo(ends - 7.5, 5)
    expect(s.audience.interest).toBeLessThan(interest)

    playUntil(s, (x) => openLine(x) !== null, talking)
    const line = openLine(s)!
    const before = s.audience.interest
    act(s, { type: 'guests/answer', id: line.id, option: line.def.ask!.wrong })
    expect(s.audience.interest).toBeCloseTo(before - 1, 5)
    expect(s.guests.visit!.endsAt).toBeCloseTo(ends - 7.5, 5)
  })

  // Regression (integrate): the guests and chat were built apart, and the guests' lines never reached chat, so chat
  // neither showed them nor cooled when they were left on read.
  it('come into chat in their colours, and a line left on read counts against the share of asks answered', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const readingChat = both(talking, replying) // every one of chat's own asks answered
    playUntil(s, (x) => openLine(x) !== null, readingChat)
    const line = openLine(s)!
    const inChat = (x: GameState) => x.chat.log.some((l) => l.kind === 'msg' && l.paint === 'guest' && l.text === line.def.text)
    expect(inChat(s)).toBe(true)
    const missed = playUntil(s, (x) => openLine(x) === null, readingChat)
    expect(missed.some((e) => e.type === 'guests/missed')).toBe(true)
    playSec(s, 0.1, readingChat)
    expect(s.audience.inputs.asksAnswered).toBeLessThan(1)
  })

  it('takes an answer by saying the guest\'s name, or by a Say line sent to them', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    playUntil(s, (x) => openLine(x) !== null, talking)
    const before = s.audience.interest
    act(s, { type: 'stream/heard', words: ['yo', 'potato'], final: false })
    expect(openLine(s)).toBeNull()
    expect(s.audience.interest).toBeCloseTo(before + 2, 5)

    playUntil(s, (x) => openLine(x) !== null, talking)
    const line = openLine(s)!
    act(s, { type: 'stream/say', keys: 12 }, { type: 'stream/sayEnter', to: `guest:${line.id}` })
    expect(openLine(s)).toBeNull()
    expect(s.guests.today.answered).toBe(2)
  })

  // Regression (verify-mail-w2-r1): the curated goodbyes were never said; the call just ended.
  it('ends with each guest\'s goodbye: chat hears it, and the tiles keep it a moment', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const events = playUntil(s, (x) => !onCall(x), answering)
    const byes = events.filter((e) => e.type === 'guests/bye')
    expect(byes.map((e) => [e.guest, e.text])).toEqual(GUEST_GOODBYES.map((l) => [l.guest, l.text]))
    expect(events.indexOf(byes.at(-1)!)).toBeLessThan(events.findIndex((e) => e.type === 'guests/leave'))
    expect(farewell(s)).toEqual(GUEST_GOODBYES)
    playSec(s, T.byeSec - 0.5, lively)
    expect(farewell(s)).toEqual(GUEST_GOODBYES)
    playSec(s, 0.6, lively)
    expect(farewell(s)).toEqual([])
  })

  it('ends at midnight with the stream: nothing runs overnight', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    act(s, { type: 'clock/endStream' })
    expect(onCall(s)).toBe(false)
    expect(s.audience.inputs.guests).toBe(false)
    expect(s.audience.lifts).toEqual({})
  })
})
