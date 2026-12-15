import { describe, expect, it } from 'vitest'
import { FALL_SEC } from '../../../gacha/board'
import type { GameEvent, GameState } from '../../types'
import { act, both, goLive, newGame, nextDay, playSec, playUntil, talking } from '../../testkit'
import type { Script } from '../../testkit'
import { sourceValue } from '../audience'
import { GACHA, betsOpen, grantAutoSpin } from '.'

const smile: Script = (s) => act(s, { type: 'stream/face', expr: 'happy' })

/**
 * Live with Gacha Gamblor filling the frame, grinning on camera. `fans` sets the channel's size: a small one earns
 * almost nothing from subs, so money spent stays spent.
 */
function live(seed = 3, fans?: number): GameState {
  const s = newGame(seed)
  if (fans !== undefined) s.audience.fans = fans
  act(s, { type: 'stream/senses', mic: 'level', camera: true }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  smile(s)
  return s
}

/** A ball every `every` seconds, `count` at a time, as a player clicks; at most `limit` clicks. */
function clicks(every: number, count: 1 | 10 = 1, limit = Infinity): Script {
  let next = 0
  let n = 0
  return (s) => {
    if (s.clock.sec + 1e-9 < next || n >= limit) return
    next += every
    n++
    act(s, { type: 'gacha/spin', count })
  }
}

/** Play `sec` seconds and return the average interest over them. */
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

const moments = (events: GameEvent[]) =>
  events.flatMap((e) => (e.type === 'audience/moment' ? [e.kind] : [])).reduce<Record<string, number>>((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {})

describe('a spin', () => {
  it('charges the bet at once and banks the payout when the ball lands', () => {
    const s = live()
    const before = s.money.balance
    act(s, { type: 'gacha/spin', count: 1 })
    expect(s.money.today.spent.gacha).toBe(20)
    expect(s.money.balance).toBe(before - 20)
    const ball = s.gacha.machine.balls[0]!
    playSec(s, FALL_SEC - 0.2)
    expect(s.money.today.income.gacha).toBe(0)
    playSec(s, 0.4)
    expect(s.money.today.income.gacha).toBe(ball.payout)
    expect(s.gacha.machine.balls).toEqual([])
  })

  it('×10 charges ten bets and drops ten balls', () => {
    const s = live()
    act(s, { type: 'gacha/spin', count: 10 })
    expect(s.money.today.spent.gacha).toBe(200)
    expect(s.gacha.machine.balls).toHaveLength(10)
  })

  it('does nothing off the live stream', () => {
    const s = newGame()
    act(s, { type: 'gacha/spin', count: 1 })
    goLive(s)
    act(s, { type: 'clock/pause', paused: true }, { type: 'gacha/spin', count: 1 })
    expect(s.money.today.spent.gacha).toBe(0)
    expect(s.gacha.machine.balls).toEqual([])
  })

  it('works from 12 PM again the next day, whatever time the last ball fell the day before', () => {
    const s = live()
    playUntil(s, (x) => x.clock.sec > 359, clicks(1))
    act(s, { type: 'gacha/spin', count: 10 })
    playUntil(s, () => false)
    expect(s.gacha.machine.balls).toEqual([]) // balls still falling at midnight were banked
    expect(s.money.today.closeBalance).toBe(s.money.balance)
    nextDay(s)
    goLive(s)
    act(s, { type: 'gacha/spin', count: 1 })
    expect(s.gacha.machine.balls).toHaveLength(1)
  })
})

describe('moments', () => {
  it('raises an Epic, Legendary, Jackpot or near miss for chat as each lands on stream, at the table rates', () => {
    const s = live()
    s.money.balance = 1e9
    // 1,000 drops: the deck deals exactly the table's share of each slot in every thousand.
    const events = playSec(s, 205, clicks(0.2, 1, 1000))
    expect(s.money.today.spent.gacha).toBe(20_000)
    expect(moments(events)).toMatchObject({ epic: 70, legendary: 9, jackpot: 1, 'near miss': 21 })
  })

  it('raises none for a machine nobody sees', () => {
    const s = live()
    act(s, { type: 'desk/air', pane: 'gacha', zone: 'off' })
    const events = playSec(s, 60, clicks(0.2))
    expect(Object.keys(moments(events)).filter((k) => k !== 'donation')).toEqual([])
  })

  it('makes going broke at the machine a moment, once, when the last ball is down', () => {
    const s = live(3, 2_000)
    s.money.balance = 90
    const events = playSec(s, 15, clicks(0.2))
    expect(s.money.balance).toBeLessThan(20)
    expect(moments(events).broke).toBe(1)
  })
})

describe('bets', () => {
  it('open with the channel\'s fans and stay open', () => {
    const s = newGame()
    expect(betsOpen(s)).toEqual([20])
    act(s, { type: 'gacha/bet', bet: 100 })
    expect(s.gacha.bet).toBe(20) // not open yet
    s.audience.fans = 81_000
    goLive(s)
    const events = playSec(s, 0.1)
    expect(betsOpen(s)).toEqual([20, 100, 500])
    expect(events.filter((e) => e.type === 'gacha/unlocked')).toEqual([
      { type: 'gacha/unlocked', bet: 100 },
      { type: 'gacha/unlocked', bet: 500 },
    ])
    act(s, { type: 'gacha/bet', bet: 500 })
    act(s, { type: 'gacha/spin', count: 1 })
    expect(s.money.today.spent.gacha).toBe(500)
    s.audience.fans = 45_000
    playSec(s, 0.1)
    expect(betsOpen(s)).toEqual([20, 100, 500])
  })

  it('a bigger bet entertains more', () => {
    const low = live()
    const high = live()
    high.audience.fans = 50_000
    playSec(high, 0.1)
    act(high, { type: 'gacha/bet', bet: 100 })
    expect(avgInterest(high, 90, both(talking, smile, clicks(1)))).toBeGreaterThan(avgInterest(low, 90, both(talking, smile, clicks(1))) + 2)
  })
})

describe('auto-spin', () => {
  it('is an upgrade: the switch does nothing until it is owned', () => {
    const s = live()
    act(s, { type: 'gacha/auto', on: true })
    playSec(s, 5)
    expect(s.gacha.machine.lastRelease).toBeNull()
    grantAutoSpin(s)
    act(s, { type: 'gacha/auto', on: true })
    playSec(s, 10)
    expect(s.money.today.spent.gacha).toBeCloseTo(10 * 20, -2)
  })

  it('drops a ball a second at the bet, and entertains less than the same balls dropped by hand', () => {
    const auto = live()
    const hand = live()
    grantAutoSpin(auto)
    act(auto, { type: 'gacha/auto', on: true })
    const a = avgInterest(auto, 90, both(talking, smile))
    const b = avgInterest(hand, 90, both(talking, smile, clicks(GACHA.autoRate)))
    expect(auto.money.today.spent.gacha).toBeCloseTo(hand.money.today.spent.gacha, -2)
    expect(auto.audience.inputs.gacha.auto).toBe(true)
    expect(b).toBeGreaterThan(a + 2)
    act(auto, { type: 'gacha/spin', count: 1 }) // a hand on the machine: chat sees him playing again
    playSec(auto, 0.1)
    expect(auto.audience.inputs.gacha.auto).toBe(false)
  })

  it('waits while the money cannot cover the bet', () => {
    const s = live(3, 2_000)
    grantAutoSpin(s)
    act(s, { type: 'gacha/auto', on: true })
    s.money.balance = 10
    playSec(s, 10)
    expect(s.money.today.spent.gacha).toBe(0)
    expect(s.gacha.auto.on).toBe(true)
  })

  it('keeps spending off stream, and says so once a day', () => {
    const s = live()
    grantAutoSpin(s)
    act(s, { type: 'gacha/auto', on: true }, { type: 'desk/air', pane: 'gacha', zone: 'off' })
    const events = playSec(s, 20)
    expect(s.money.today.spent.gacha).toBeGreaterThan(300)
    expect(events.filter((e) => e.type === 'gacha/autoOffAir')).toHaveLength(1)
  })
})

describe("the owner's intent", () => {
  // (user, 2026-12-14) "Generally you kind of want to keep a steady stream going."
  it('a steady stream of drops entertains more per dollar than bursts', () => {
    for (const seed of [1, 2, 3]) {
      const steady = live(seed)
      const bursts = live(seed)
      const a = avgInterest(steady, 120, both(talking, smile, clicks(1)))
      const b = avgInterest(bursts, 120, both(talking, smile, clicks(10, 10)))
      expect(steady.money.today.spent.gacha).toBe(bursts.money.today.spent.gacha)
      expect(a).toBeGreaterThan(b + 2)
    }
  })

  // (user, 2026-12-14) "you can click a lot to be entertaining but it's more expensive"
  it('clicking a lot entertains more and costs more', () => {
    for (const seed of [1, 2, 3]) {
      const calm = live(seed)
      const mash = live(seed)
      const a = avgInterest(calm, 120, both(talking, smile, clicks(1)))
      const b = avgInterest(mash, 120, both(talking, smile, clicks(1 / 3)))
      expect(b).toBeGreaterThan(a + 3)
      expect(mash.money.today.spent.gacha).toBeGreaterThan(2.5 * calm.money.today.spent.gacha)
    }
  })

  // (user, 2026-12-14) "Gacha Gamblor costs money."
  it('with no money Gacha Gamblor does nothing: no balls, no charge, a dead machine on stream', () => {
    const broke = live(3, 2_000)
    const empty = live(3, 2_000)
    broke.money.balance = 0
    act(empty, { type: 'desk/air', pane: 'gacha', zone: 'off' })
    const a = avgInterest(broke, 40, both(talking, smile, clicks(1 / 3)))
    const b = avgInterest(empty, 40, both(talking, smile))
    expect(broke.gacha.machine.lastRelease).toBeNull()
    expect(broke.money.today.spent.gacha).toBe(0)
    expect(sourceValue(broke, 'gacha')).toBeLessThan(0)
    expect(a).toBeLessThan(b)
  })
})
