import { describe, expect, it } from 'vitest'
import type { BotKind } from '../../../overlock/bot'
import { makeReport } from '../../../overlock/report'
import { createOverlock } from '../../../overlock/engine'
import { act, answering, both, goLive, newGame, playSec, playUntil, spinning, talking } from '../../testkit'
import type { Script } from '../../testkit'
import type { GameEvent, GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { sourceValue } from '../audience'
import { GACHA } from '../gacha'
import { overlockStatus } from '.'
import { overlockHands, playOverlock } from './play'

const smile: Script = (s) => act(s, { type: 'stream/face', expr: 'happy' })

/** A person at Overlock: the real match, played by one of Overlock's scripted players, reporting as the window does. */
function playing(kind: BotKind, seed = 5): Script {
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
  it('Overlock played well is free entertainment', () => {
    const played = live({ day: 2 })
    const empty = live({ day: 2, overlock: false })
    const money = played.money.balance
    const a = avgInterest(played, 90, both(talking, smile, answering, playing('skilled')))
    const b = avgInterest(empty, 90, both(talking, smile, answering))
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
  it('a broke player can recover on Overlock, where the dead machine loses the stream', () => {
    const atMachine = live({ day: 2, fans: 2_000, overlock: false })
    act(atMachine, { type: 'desk/show', pane: 'gacha' })
    const onOverlock = live({ day: 2, fans: 2_000 })
    for (const s of [atMachine, onOverlock]) {
      s.money.balance = 0
      s.audience.interest = 30
    }
    playUntil(atMachine, () => false, both(talking, smile, answering, spinning))
    playUntil(onOverlock, () => false, both(talking, smile, answering, playing('skilled')))
    expect(atMachine.clock.endedBy).toBe('dead')
    expect(onOverlock.clock.endedBy).toBe('time')
    expect(onOverlock.audience.today.closeInterest).toBeGreaterThan(45) // from 30
    expect(onOverlock.audience.today.closeViewers).toBeGreaterThan(onOverlock.audience.today.openViewers)
    expect(onOverlock.money.balance).toBeGreaterThan(GACHA.bets[0]! * 2) // back at the machine, twice over
  })
})
