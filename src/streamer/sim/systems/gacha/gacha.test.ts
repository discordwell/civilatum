import { describe, expect, it } from 'vitest'
import { FALL_SEC } from '../../../gacha/board'
import type { GameEvent, GameState } from '../../types'
import { act, both, goLive, newGame, nextDay, playSec, playUntil, talking } from '../../testkit'
import type { Script } from '../../testkit'
import { AUDIENCE, sourceValue } from '../audience'
import { UPGRADE_TEXT } from '../../../content/screens'
import { UPGRADES } from '../upgrades'
import { GACHA, autoSpinNeeds, betsOpen } from '.'

const smile: Script = (s) => act(s, { type: 'stream/face', expr: 'happy' })

/**
 * Live with Gacha Gamblor filling the frame, grinning on camera. `fans` sets the channel's size: a small one earns
 * almost nothing from subs, so money spent stays spent. (2,000 fans no longer do: since subs pay $0.90 a second per
 * 1,000 viewers and day 1 holds its opening interest for its first 30 s, they earn about $1 a second, and the broke
 * machine had its next $20 within 11 s, land-economy-w3e. 200 fans earn about $0.10.)
 */
function live(seed = 3, fans?: number): GameState {
  const s = newGame(seed)
  if (fans !== undefined) s.audience.fans = fans
  act(s, { type: 'stream/senses', mic: 'level', camera: true }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  smile(s)
  return s
}

/** A ball every `every` seconds from the first tick it runs, `count` at a time, as a player clicks; at most `limit`. */
function clicks(every: number, count: 1 | 10 = 1, limit = Infinity): Script {
  let next: number | null = null
  let n = 0
  return (s) => {
    next ??= s.clock.sec
    if (s.clock.sec + 1e-9 < next || n >= limit) return
    next += every
    n++
    act(s, { type: 'gacha/spin', count })
  }
}

/** Play `sec` seconds and return the average interest over them. */
/**
 * Past day 1's first 75 s, talking and dropping a ball a second: the grace holds interest up for 30 s and the fall
 * after it starts slow (audience day1EaseSec), so comparisons of what is on stream are made after both.
 */
function pastDay1Grace(s: GameState): GameState {
  playSec(s, AUDIENCE.day1GraceSec + AUDIENCE.day1EaseSec, both(talking, smile, clicks(1)))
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
    const s = live(3, 200)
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

/** Claude Auto-Spin bought in the shop on the bench, as a player buys it. */
function bought(s: GameState): void {
  s.money.balance = Math.max(s.money.balance, UPGRADES.autoSpin.price + 20_000)
  act(s, { type: 'mods/buy', id: 'autoSpin' })
}

/** Live with Gacha Gamblor on stream after buying Claude Auto-Spin on the bench, the keys in the terminal. */
function liveWithAuto(seed = 3): GameState {
  const s = newGame(seed)
  bought(s)
  act(s, { type: 'stream/senses', mic: 'level', camera: true }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  act(s, { type: 'desk/focus', pane: 'term:1' })
  smile(s)
  return s
}

describe('Claude Auto-Spin', () => {
  // Regression (play-w3d): the shop took $8,000 for it and no ball ever dropped. The shop kept the rule and Gacha
  // Gamblor kept its own owned flag, and nothing joined them.
  it('bought in the shop, drops balls while the player works in another window', () => {
    const s = liveWithAuto()
    playSec(s, 30)
    expect(s.gacha.machine.lastRelease).not.toBeNull()
    expect(s.money.today.spent.gacha).toBeCloseTo(30 * GACHA.autoRate * 20, -2)
    expect(s.audience.inputs.gacha.auto).toBe(true)
  })

  it('does nothing until it is bought, and its switch turns it off', () => {
    const none = live()
    act(none, { type: 'gacha/auto', on: true }, { type: 'desk/focus', pane: 'term:1' })
    playSec(none, 10)
    expect(none.gacha.machine.lastRelease).toBeNull()
    const off = liveWithAuto()
    act(off, { type: 'gacha/auto', on: false })
    playSec(off, 10)
    expect(off.gacha.machine.lastRelease).toBeNull()
    act(off, { type: 'gacha/auto', on: true })
    playSec(off, 10)
    expect(off.money.today.spent.gacha).toBeCloseTo(10 * 20, -2)
  })

  it('does what the shop says: on stream only, at the bet, and not under $1,000', () => {
    expect(UPGRADE_TEXT.autoSpin.effect).toContain(`${GACHA.autoRate} ball a second`)
    expect(UPGRADE_TEXT.autoSpin.effect).toContain(`$${GACHA.autoFloor.toLocaleString('en-US')}`)
    const offAir = liveWithAuto()
    act(offAir, { type: 'desk/air', pane: 'gacha', zone: 'off' })
    playSec(offAir, 20)
    expect(offAir.money.today.spent.gacha).toBe(0)
    const poor = liveWithAuto()
    playSec(poor, 10, (x) => void (x.money.balance = Math.min(x.money.balance, GACHA.autoFloor - 1)))
    expect(poor.money.today.spent.gacha).toBe(0)
    // What the window says it waits for (verify-economy-w3e-r1: it read "1/s" under the floor): the floor, or a bet
    // above it.
    expect(autoSpinNeeds(poor)).toBe(GACHA.autoFloor)
    poor.gacha.bet = GACHA.bets.at(-1)!
    expect(autoSpinNeeds(poor)).toBe(Math.max(GACHA.autoFloor, GACHA.bets.at(-1)!))
  })

  it('fills the seconds the player leaves empty, and entertains less than the same balls dropped by hand', () => {
    const auto = liveWithAuto()
    const hand = live()
    const a = avgInterest(auto, 90, both(talking, smile))
    const b = avgInterest(hand, 90, both(talking, smile, clicks(GACHA.autoRate)))
    expect(auto.money.today.spent.gacha).toBeCloseTo(hand.money.today.spent.gacha, -2)
    expect(b).toBeGreaterThan(a + 2)
    act(auto, { type: 'gacha/spin', count: 1 }) // a hand on the machine: chat sees him playing again
    playSec(auto, 0.1)
    expect(auto.audience.inputs.gacha.auto).toBe(false)
    const mixed = liveWithAuto()
    playSec(mixed, 30, clicks(0.8)) // a ball by hand more often than one a second leaves Claude nothing to fill
    expect(mixed.money.today.spent.gacha).toBeCloseTo(Math.ceil(30 / 0.8) * 20, -2)
  })
})

describe("the owner's intent", () => {
  // (user, 2026-12-14) "Generally you kind of want to keep a steady stream going."
  it('a steady stream of drops entertains more per dollar than bursts', () => {
    for (const seed of [1, 2, 3]) {
      const steady = pastDay1Grace(live(seed))
      const bursts = pastDay1Grace(live(seed))
      const a = avgInterest(steady, 120, both(talking, smile, clicks(1)))
      const b = avgInterest(bursts, 120, both(talking, smile, clicks(10, 10)))
      expect(steady.money.today.spent.gacha).toBe(bursts.money.today.spent.gacha)
      expect(a).toBeGreaterThan(b + 2)
    }
  })

  // (user, 2026-12-14) "you can click a lot to be entertaining but it's more expensive"
  it('clicking a lot entertains more and costs more', () => {
    for (const seed of [1, 2, 3]) {
      const calm = pastDay1Grace(live(seed))
      const mash = pastDay1Grace(live(seed))
      const spent = calm.money.today.spent.gacha // the same for both
      const a = avgInterest(calm, 120, both(talking, smile, clicks(1)))
      const b = avgInterest(mash, 120, both(talking, smile, clicks(1 / 3)))
      expect(b).toBeGreaterThan(a + 3)
      expect(mash.money.today.spent.gacha - spent).toBeGreaterThan(2.5 * (calm.money.today.spent.gacha - spent))
    }
  })

  // (user, 2026-12-14) "Gacha Gamblor costs money."
  it('with no money Gacha Gamblor does nothing: no balls, no charge, a dead machine on stream', () => {
    const broke = live(3, 200)
    const empty = live(3, 200)
    act(empty, { type: 'desk/air', pane: 'gacha', zone: 'off' })
    // Broke all along: a donation that came in would be money, and the machine would rightly take it.
    const noMoney: Script = (x) => void (x.money.balance = 0)
    const a = avgInterest(broke, 40, both(noMoney, talking, smile, clicks(1 / 3)))
    const b = avgInterest(empty, 40, both(talking, smile))
    expect(broke.gacha.machine.lastRelease).toBeNull()
    expect(broke.money.today.spent.gacha).toBe(0)
    expect(sourceValue(broke, 'gacha')).toBeLessThan(0)
    expect(a).toBeLessThan(b)
  })

  // (user, 2026-12-14) "Gacha Gamblor costs money." It buys interest, and through interest income; the machine itself
  // pays back less than it takes, so a player cannot get rich by spinning alone with nobody watching.
  it('with nobody watching, spinning only loses money: a thousand balls cost a quarter of what they bet', () => {
    for (const bet of [GACHA.bets[0]!, GACHA.bets[GACHA.bets.length - 1]!]) {
      const s = live(4, 200_000) // every bet open
      playSec(s, 0.1)
      act(s, { type: 'gacha/bet', bet })
      s.money.balance = 1_000 * bet
      const start = s.money.balance
      const nobody: Script = (x) => void (x.audience.viewers = 0)
      playSec(s, 300, both(nobody, clicks(2.1, 10, 100))) // a fresh machine's first thousand balls: one whole deck
      playSec(s, 10, nobody) // the last balls land
      const m = s.money.today
      expect(m.spent.gacha).toBe(1_000 * bet)
      expect(m.income.gacha - m.spent.gacha).toBeCloseTo(-0.24 * 1_000 * bet, 6)
      expect(s.money.balance).toBeLessThan(start - 0.2 * 1_000 * bet)
    }
  })
})
