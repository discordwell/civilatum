import { describe, expect, it } from 'vitest'
import { makeReport } from '../../../overlock/report'
import { createOverlock } from '../../../overlock/engine'
import { act, both, goLive, newGame, playSec, playUntil, replying, spinning, talking } from '../../testkit'
import type { Script } from '../../testkit'
import type { GameEvent, GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { sourceValue } from '../audience'
import { GACHA } from '../gacha'
import { overlockStatus } from '.'
import { HAND_KINDS } from './hand'
import { overlockHands, playOverlock } from './play'
import type { OverlockPlayer } from './play'

const smile: Script = (s) => act(s, { type: 'stream/face', expr: 'happy' })

/**
 * Someone at Overlock: the real match, reporting as the window does, played by a person's hands (hand.ts: careless
 * about 5 kills a minute up to pro about 29, the honest top) or by one of Overlock's scripted players (overlock/bot.ts:
 * skilled, casual and novice are aimbots that read the state, an upper bound; frozen, spray and idle are ways of not
 * playing).
 */
function playing(kind: OverlockPlayer, seed = 5): Script {
  const hands = overlockHands(kind, seed)
  return (s) => {
    if (s.audience.share.overlock > 0) for (const a of playOverlock(hands, TICK_SEC)) act(s, a)
  }
}

/** Live on `day` with Overlock filling the frame (or nothing on air), talking and grinning on camera. */
function live(opts: { overlock?: boolean; day?: number; fans?: number } = {}): GameState {
  const s = newGame(4)
  if (opts.fans !== undefined) s.audience.fans = opts.fans
  if (opts.day) s.clock.day = opts.day
  act(s, { type: 'stream/senses', mic: 'level', camera: true })
  act(s, opts.overlock === false ? { type: 'desk/air', pane: 'term:1', zone: 'off' } : { type: 'desk/show', pane: 'overlock' })
  goLive(s)
  smile(s)
  return s
}

function avgInterest(s: GameState, sec: number, script: Script): number {
  let sum = 0
  let n = 0
  playSec(s, sec, (x) => {
    script(x)
    sum += x.audience.interest
    n++
  })
  return sum / n
}

// The report's plumbing, driven by the skilled aimbot where a test needs a steady stream of kills (an upper bound, not
// a person: no balance number here rests on it).
describe('reports', () => {
  it('turn into what the audience reads: skill while played, idle with no input, autopilot for a frozen aim', () => {
    const s = live()
    playSec(s, 20, playing('skilled'))
    expect(overlockStatus(s).kind).toBe('active')
    expect(s.audience.inputs.overlock.perf).toBeGreaterThan(0.7)
    const idle = live()
    playSec(idle, 20, playing('idle'))
    expect(idle.audience.inputs.overlock).toMatchObject({ idle: true, perf: 0 })
    const frozen = live()
    playSec(frozen, 20, playing('frozen'))
    expect(frozen.audience.inputs.overlock).toMatchObject({ autopilot: true, perf: 0 })
  })

  it('read as idle once they stop coming: the last good second is not held forever', () => {
    const s = live()
    playSec(s, 10, playing('skilled'))
    expect(s.audience.inputs.overlock.idle).toBe(false)
    playSec(s, 3)
    expect(s.audience.inputs.overlock.idle).toBe(true)
  })

  it('are ignored off the live stream', () => {
    const s = newGame()
    const match = createOverlock({ seed: 1 })
    act(s, { type: 'overlock/report', report: makeReport(match, null, true) })
    expect(s.overlock.last).toBeNull()
  })

  it('raise chat\'s moments for kills and deaths, at most one every few seconds', () => {
    const s = live()
    const events = playSec(s, 120, playing('skilled'))
    const kinds = events.flatMap((e) => (e.type === 'audience/moment' && e.kind !== 'donation' ? [e.kind] : []))
    expect(new Set(kinds)).toEqual(new Set(['headshot', 'multikill']))
    const t = s.overlock.today
    expect(t.kills).toBeGreaterThan(60)
    expect(kinds.length).toBeGreaterThan(8)
    expect(kinds.length).toBeLessThanOrEqual(120 / 6 + 1)
  })

  it('say when the play on stream turns idle or autopilot, for chat', () => {
    const said = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'overlock/status' ? [e.status.kind] : []))
    const s = live()
    expect(said(playSec(s, 15, playing('frozen'))).at(-1)).toBe('autopilot')
    act(s, { type: 'desk/air', pane: 'overlock', zone: 'off' })
    expect(said(playSec(s, 15))).toEqual([])
  })
})

describe("the owner's intent", () => {
  // (user, 2026-12-14) "You can play OverLock, Which is like a basic shooting game. It does not cost money."
  // Played well: the pro hand, about 29 kills a minute, the fastest honest one (fix-aim-w3k-r1, seed 5: interest 66.6;
  // the sharp hand, about 25, 63.1; the practised, about 15, 52.3; the skilled aimbot 69.5).
  it('Overlock played well is free entertainment', () => {
    const played = live({ day: 2 })
    const empty = live({ day: 2, overlock: false })
    const money = played.money.balance
    const a = avgInterest(played, 90, both(talking, smile, replying, playing('pro')))
    const b = avgInterest(empty, 90, both(talking, smile, replying))
    expect(a).toBeGreaterThan(b + 30)
    expect(a).toBeGreaterThan(60)
    expect(played.money.spent).toBe(0)
    expect(played.money.balance).toBeGreaterThan(money)
  })

  // (user, 2026-12-14) "if you're just sitting around in Overlock or if you're just playing on autopilot, people are
  // just going to be so annoyed."
  it('idle Overlock is worse than an empty stream box, and so is autopilot: chat leaves sooner', () => {
    /** How long the stream lasts, talking and grinning through it. */
    const lasts = (s: GameState, script: Script = () => {}) => {
      playUntil(s, () => false, both(talking, smile, script))
      expect(s.clock.endedBy).toBe('dead')
      return s.clock.sec
    }
    const empty = lasts(live({ day: 2, overlock: false }))
    for (const kind of ['idle', 'frozen', 'spray'] as const) {
      const s = live({ day: 2 })
      playSec(s, 10, both(talking, smile, playing(kind)))
      expect(sourceValue(s, 'overlock')).toBeLessThan(sourceValue(s, 'empty'))
      expect(lasts(s, playing(kind))).toBeLessThan(empty - 10)
    }
    // Leaving it up with nobody at it at all (the window not even drawing) is idle too.
    expect(lasts(live({ day: 2 }))).toBeLessThan(empty - 10)
  })

  // (user, 2026-12-14) "So playing Overlock is like your recovery mode"
  // Every hand from careless (about 5 kills a minute) to pro (about 29) lives to midnight with more viewers than it
  // opened with and money for the machine; the pro closes at interest 58.1 from 30 (fix-aim-w3k-r1, seed 5: careless
  // 37.1, ordinary 35.5, good 44.0, practised 40.5, sharp 52.6; the skilled aimbot 60.2). Over days from the floor:
  // recover.test.ts.
  it('a broke player can recover on Overlock, where the dead machine loses the stream', () => {
    const broke = (s: GameState): GameState => {
      s.money.balance = 0
      s.audience.interest = 30
      return s
    }
    const atMachine = broke(live({ day: 2, fans: 2_000, overlock: false }))
    act(atMachine, { type: 'desk/show', pane: 'gacha' })
    playUntil(atMachine, () => false, both(talking, smile, replying, spinning))
    expect(atMachine.clock.endedBy).toBe('dead')
    for (const hand of HAND_KINDS) {
      const onOverlock = broke(live({ day: 2, fans: 2_000 }))
      playUntil(onOverlock, () => false, both(talking, smile, replying, playing(hand)))
      const t = onOverlock.audience.today
      expect(onOverlock.clock.endedBy, hand).toBe('time')
      expect(t.closeViewers, hand).toBeGreaterThan(t.openViewers)
      expect(onOverlock.money.balance, hand).toBeGreaterThan(GACHA.bets[0]! * 2) // back at the machine, twice over
      if (hand === 'pro') expect(t.closeInterest).toBeGreaterThan(45) // from 30
    }
  })
})
