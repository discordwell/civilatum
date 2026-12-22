import { describe, expect, it } from 'vitest'
import { BOT_KINDS } from '../../../deadwatch/bot'
import { makeReport } from '../../../deadwatch/report'
import { createDeadwatch } from '../../../deadwatch/engine'
import { act, both, goLive, newGame, playSec, playUntil, replying, spinning, talking } from '../../testkit'
import type { Script } from '../../testkit'
import type { GameEvent, GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { sourceValue } from '../audience'
import { GACHA } from '../gacha'
import { deadwatchStatus } from '.'
import { HAND_KINDS } from './hand'
import { deadwatchHands, playDeadwatch } from './play'
import type { DeadwatchPlayer } from './play'

const smile: Script = (s) => act(s, { type: 'stream/face', expr: 'happy' })

/**
 * Someone at Deadwatch: the real match, reporting as the window does, played by a person's hands (hand.ts: careless
 * about 4 kills a minute up to pro about 32) or left to one of the ways of not playing (deadwatch/bot.ts).
 */
function playing(kind: DeadwatchPlayer, seed = 5): Script {
  const hands = deadwatchHands(kind, seed)
  return (s) => {
    if (s.audience.share.deadwatch > 0) for (const a of playDeadwatch(hands, TICK_SEC)) act(s, a)
  }
}

/** Live on `day` with Deadwatch filling the frame (or nothing on air), talking and grinning on camera. */
function live(opts: { deadwatch?: boolean; day?: number; fans?: number } = {}): GameState {
  const s = newGame(4)
  if (opts.fans !== undefined) s.audience.fans = opts.fans
  if (opts.day) s.clock.day = opts.day
  act(s, { type: 'stream/senses', mic: 'level', camera: true })
  act(s, opts.deadwatch === false ? { type: 'desk/air', pane: 'term:1', zone: 'off' } : { type: 'desk/show', pane: 'deadwatch' })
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

// The report's plumbing, driven by the pro's hand where a test needs a steady stream of kills.
describe('reports', () => {
  it('turn into what the audience reads: skill while played, idle with no input, autopilot for a frozen aim', () => {
    const s = live()
    playSec(s, 20, playing('pro'))
    expect(deadwatchStatus(s).kind).toBe('active')
    expect(s.audience.inputs.deadwatch.perf).toBeGreaterThan(0.7)
    const idle = live()
    playSec(idle, 20, playing('idle'))
    expect(idle.audience.inputs.deadwatch).toMatchObject({ idle: true, perf: 0 })
    const frozen = live()
    playSec(frozen, 20, playing('frozen'))
    expect(frozen.audience.inputs.deadwatch).toMatchObject({ autopilot: true, perf: 0 })
  })

  it('read as idle once they stop coming: the last good second is not held forever', () => {
    const s = live()
    playSec(s, 10, playing('pro'))
    expect(s.audience.inputs.deadwatch.idle).toBe(false)
    playSec(s, 3)
    expect(s.audience.inputs.deadwatch.idle).toBe(true)
  })

  it('are ignored off the live stream', () => {
    const s = newGame()
    const match = createDeadwatch({ seed: 1 })
    act(s, { type: 'deadwatch/report', report: makeReport(match, null, true) })
    expect(s.deadwatch.last).toBeNull()
  })

  it('raise chat\'s moments for kills and deaths, at most one every few seconds', () => {
    const s = live()
    const events = playSec(s, 120, playing('pro'))
    const kinds = events.flatMap((e) => (e.type === 'audience/moment' && e.kind !== 'donation' ? [e.kind] : []))
    expect(kinds).toContain('headshot')
    expect(kinds).toContain('multikill')
    expect(['headshot', 'multikill', 'death']).toEqual(expect.arrayContaining(kinds))
    const t = s.deadwatch.today
    expect(t.kills).toBeGreaterThan(35)
    expect(kinds.length).toBeGreaterThan(8)
    expect(kinds.length).toBeLessThanOrEqual(120 / 6 + 1)
  })

  it('say when the play on stream turns idle or autopilot, for chat', () => {
    const said = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'deadwatch/status' ? [e.status.kind] : []))
    const s = live()
    expect(said(playSec(s, 15, playing('frozen'))).at(-1)).toBe('autopilot')
    act(s, { type: 'desk/air', pane: 'deadwatch', zone: 'off' })
    expect(said(playSec(s, 15))).toEqual([])
  })
})

describe("the owner's intent", () => {
  // (user, 2026-12-14) "You can play OverLock, Which is like a basic shooting game. It does not cost money."
  // Played well: the pro hand, about 32 kills a minute, the fastest honest one.
  it('Deadwatch played well is free entertainment', () => {
    const played = live({ day: 2 })
    const empty = live({ day: 2, deadwatch: false })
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
  it('idle Deadwatch is worse than an empty stream box, and so is autopilot: chat leaves sooner', () => {
    /** How long the stream lasts, talking and grinning through it. */
    const lasts = (s: GameState, script: Script = () => {}) => {
      playUntil(s, () => false, both(talking, smile, script))
      expect(s.clock.endedBy).toBe('dead')
      return s.clock.sec
    }
    const empty = lasts(live({ day: 2, deadwatch: false }))
    for (const kind of ['idle', 'frozen', 'spray'] as const) {
      const s = live({ day: 2 })
      playSec(s, 10, both(talking, smile, playing(kind)))
      expect(sourceValue(s, 'deadwatch')).toBeLessThan(sourceValue(s, 'empty'))
      expect(lasts(s, playing(kind))).toBeLessThan(empty - 10)
    }
    // Leaving it up with nobody at it at all (the window not even drawing) is idle too.
    expect(lasts(live({ day: 2 }))).toBeLessThan(empty - 10)
  })

  // Found on the merge with the return from a trip (build-fps-w3s): excused while he was down, a player who spun on the
  // spot and never fired held chat to midnight.
  it.each(BOT_KINDS)('no way of not playing holds a stream as long as an empty one: %s', (kind) => {
    const lasts = (s: GameState, script: Script): number => {
      playUntil(s, () => false, both(talking, smile, script))
      expect(s.clock.endedBy).toBe('dead')
      return s.clock.sec
    }
    const empty = lasts(live({ day: 2, deadwatch: false }), () => {})
    for (const seed of [1, 5, 9]) expect(lasts(live({ day: 2 }), playing(kind, seed)), `seed ${seed}`).toBeLessThan(empty)
  })

  // (user, 2026-12-14) "So playing Overlock is like your recovery mode"
  // Every hand from careless (about 4 kills a minute) to pro (about 32) lives to midnight with more viewers than it
  // opened with and money for the machine. Over days from the floor: recover.test.ts.
  it('a broke player can recover on Deadwatch, where the dead machine loses the stream', () => {
    const broke = (s: GameState): GameState => {
      s.money.balance = 0
      s.audience.interest = 30
      return s
    }
    const atMachine = broke(live({ day: 2, fans: 2_000, deadwatch: false }))
    act(atMachine, { type: 'desk/show', pane: 'gacha' })
    playUntil(atMachine, () => false, both(talking, smile, replying, spinning))
    expect(atMachine.clock.endedBy).toBe('dead')
    for (const hand of HAND_KINDS) {
      const onDeadwatch = broke(live({ day: 2, fans: 2_000 }))
      playUntil(onDeadwatch, () => false, both(talking, smile, replying, playing(hand)))
      const t = onDeadwatch.audience.today
      expect(onDeadwatch.clock.endedBy, hand).toBe('time')
      expect(t.closeViewers, hand).toBeGreaterThan(t.openViewers)
      expect(onDeadwatch.money.balance, hand).toBeGreaterThan(GACHA.bets[0]! * 2) // back at the machine, twice over
      if (hand === 'pro') expect(t.closeInterest).toBeGreaterThan(45) // from 30
    }
  })
})
