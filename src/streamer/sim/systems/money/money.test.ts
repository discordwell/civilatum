import { describe, expect, it } from 'vitest'
import { pickWeighted } from '../../rng'
import { act, goLive, newGame, nextDay, playSec, playStream, playUntil, talking } from '../../testkit'
import type { Script } from '../../testkit'
import { AGENTS } from '../agents/tuning'
import { interestTarget, viewerTarget } from '../audience'
import { MONEY, canAfford, charge, criticalFans, earn, earnedOf, giftCredit, isBroke } from '.'

const holdAt = (interest: number): Script => (s) => {
  s.audience.interest = interest
}

describe('income', () => {
  it('trickles in from subs with viewers and interest', () => {
    const s = newGame()
    goLive(s)
    const before = s.money.today.income.subs
    playSec(s, 0.1, holdAt(70))
    const { viewers, interest } = s.audience
    const rate = (viewers / 1000) * MONEY.subPer1k * (interest / 100) ** MONEY.subPower
    expect(s.money.today.income.subs - before).toBeCloseTo(rate * 0.1, 3)
  })

  it('brings donations of about $215 at a rate that grows faster than interest', () => {
    const dice = { rng: 5 }
    let sum = 0
    for (let i = 0; i < 20_000; i++) sum += pickWeighted(dice, MONEY.donoSizes, MONEY.donoWeights)
    expect(sum / 20_000).toBeGreaterThan(196)
    expect(sum / 20_000).toBeLessThan(236)
    const count = (interest: number) => {
      const s = newGame(3)
      goLive(s)
      playUntil(s, () => false, holdAt(interest))
      return s.money.today.donations
    }
    // (80/40)^1.5 = 2.8 (MONEY.donoPower), times the viewers' own difference
    expect(count(80) / count(40)).toBeGreaterThan(2.5)
  })

  it('stops when chat is dead', () => {
    const s = newGame()
    playStream(s)
    nextDay(s)
    goLive(s)
    playUntil(s, () => s.audience.interest === 0)
    const at0 = s.money.balance
    playUntil(s, () => false)
    expect(s.clock.endedBy).toBe('dead')
    expect(s.money.balance).toBe(at0)
  })

  it('gives the HUD its rates in dollars a second', () => {
    const s = newGame()
    goLive(s)
    playSec(s, 20, (x) => {
      holdAt(70)(x)
      charge(x, 5 * 0.1, 'tokens')
    })
    expect(s.money.rate.out).toBeCloseTo(5, 0)
    expect(s.money.rate.in).toBeGreaterThan(10)
  })
})

// (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again. but you can do that"
describe('the critical audience', () => {
  it("is where an ordinary stream's income pays one agent's raw prompt in Regular mode", () => {
    const agent = AGENTS.rate.build * AGENTS.workerSec
    const perSec = (fans: number, seed: number): number => {
      const s = newGame(seed)
      s.audience.fans = fans
      goLive(s)
      // An ordinary stream: entertainment 1, chat where that settles it, viewers where that interest settles them, and
      // the fans held where they were set (under startFans a liked stream wins fans back as it plays: build-comeback-w3j
      // made that comeback faster, and five minutes of it took the critical audience a third higher than it was set).
      const interest = interestTarget(1)
      const hold: Script = (x) => {
        x.audience.fans = fans
        x.audience.interest = interest
        x.audience.viewers = viewerTarget(x.audience.fans, interest)
      }
      playSec(s, 5, hold)
      const from = earnedOf(s.money.today)
      playSec(s, 300, hold)
      return (earnedOf(s.money.today) - from) / 300
    }
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8]
    const at = seeds.map((seed) => perSec(criticalFans(), seed))
    const mean = at.reduce((a, x) => a + x, 0) / at.length
    expect(mean / agent).toBeGreaterThan(0.85)
    expect(mean / agent).toBeLessThan(1.15)
    // Under it a stream buys only a share of one agent's time; well over it, more than one.
    for (const seed of seeds.slice(0, 3)) {
      expect(perSec(criticalFans() / 4, seed)).toBeLessThan(agent)
      expect(perSec(criticalFans() * 3, seed)).toBeGreaterThan(agent)
    }
  })
})

describe('charge', () => {
  it('takes gifted credit before money for tokens, and only for tokens', () => {
    const s = newGame()
    giftCredit(s, 1000)
    expect(charge(s, 1500, 'tokens')).toBe(true)
    expect(s.money).toMatchObject({ credit: 0, balance: MONEY.startMoney - 500, tokens: 1500 })
    expect(s.money.today).toMatchObject({ creditUsed: 1000, spent: { tokens: 500 } })
    giftCredit(s, 1000)
    expect(charge(s, 100, 'gacha')).toBe(true)
    expect(s.money.credit).toBe(1000)
  })

  it('refuses what the balance cannot cover, and charges nothing', () => {
    const s = newGame()
    const out = s.money.balance
    expect(canAfford(s, out + 1, 'gacha')).toBe(false)
    expect(charge(s, out + 1, 'gacha')).toBe(false)
    expect(s.money.balance).toBe(out)
    expect(s.pending.map((e) => e.type)).toContain('money/refused') // delivered when the tick or action that charged ends
    expect(charge(s, out, 'upgrades')).toBe(true)
    expect(s.money.balance).toBe(0)
    expect(isBroke(s)).toBe(true)
  })

  it('leaves no gifted credit overnight', () => {
    const s = newGame()
    goLive(s)
    giftCredit(s, 15_000)
    playUntil(s, () => false, talking)
    expect(s.money.credit).toBe(0)
  })
})

describe('receipts', () => {
  it('close the day and are yesterday on the next bench', () => {
    const s = newGame()
    act(s, { type: 'stream/senses', mic: 'level', camera: false }, { type: 'desk/show', pane: 'gacha' })
    goLive(s)
    earn(s, 600, 'gifts')
    playUntil(s, () => false, talking)
    const day = s.money.today
    expect(day.closeBalance).toBe(s.money.balance)
    expect(day.income.gifts).toBe(600)
    expect(day.closeBalance - day.openBalance).toBeCloseTo(Object.values(day.income).reduce((a, b) => a + b, 0), 6)
    nextDay(s)
    expect(s.money.yesterday).toBe(day)
    expect(s.money.today.openBalance).toBe(s.money.balance)
  })
})
