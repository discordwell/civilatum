// The shop: upgrades are bought on the bench with money, and each does exactly what its words in the shop say.
import { describe, expect, it } from 'vitest'
import { UPGRADE_TEXT } from '../../../content/screens'
import { act, goLive, newGame, playSec } from '../../testkit'
import type { GameState } from '../../types'
import { MODS, UPGRADES, betUnlocked, cannotBuy, modFlags, owns, tokenPrice, workerCap } from './index'

const rich = (): GameState => {
  const s = newGame(1)
  s.money.balance = 200_000
  return s
}

describe('buying', () => {
  it('takes the price from money and keeps the upgrade for the run', () => {
    const s = rich()
    act(s, { type: 'mods/buy', id: 'caching' })
    expect(owns(s, 'caching')).toBe(true)
    expect(s.money.balance).toBe(200_000 - UPGRADES.caching.price)
    expect(s.money.today.spent.upgrades).toBe(UPGRADES.caching.price)
    act(s, { type: 'mods/buy', id: 'caching' })
    expect(s.money.balance).toBe(200_000 - UPGRADES.caching.price)
  })

  it('sells only on the bench, only with the money, and the worker ladder one rung at a time', () => {
    const s = newGame(1)
    s.money.balance = UPGRADES.workers8.price
    expect(cannotBuy(s, 'caching')).toBe('money')
    expect(cannotBuy(s, 'workers16')).toBe('locked')
    act(s, { type: 'mods/buy', id: 'workers8' })
    expect(owns(s, 'workers8')).toBe(true)
    expect(cannotBuy(s, 'workers16')).toBe('money')
    const rich = UPGRADES.workers16.price + 1_000
    s.money.balance = rich
    goLive(s)
    act(s, { type: 'mods/buy', id: 'workers16' })
    expect(owns(s, 'workers16')).toBe(false)
    expect(s.money.balance).toBe(rich)
  })
})

// The owner's intent: an upgrade does what its text says, with the number the text names.
describe('each upgrade does what its text says', () => {
  it('Prompt Caching: tokens cost 25% less', () => {
    const s = rich()
    expect(tokenPrice(s)).toBe(1)
    act(s, { type: 'mods/buy', id: 'caching' })
    expect(UPGRADE_TEXT.caching.effect).toContain(`${Math.round((1 - tokenPrice(s)) * 100)}% less`)
    expect(tokenPrice(s)).toBe(0.75)
  })

  it('the worker ladder: up to 8, 16 and 32 agents at once, from 4', () => {
    const s = rich()
    expect(workerCap(s)).toBe(MODS.baseWorkers)
    expect(UPGRADE_TEXT.workers8.effect).toContain(`up from ${MODS.baseWorkers}`)
    for (const id of ['workers8', 'workers16', 'workers32'] as const) {
      act(s, { type: 'mods/buy', id })
      expect(UPGRADE_TEXT[id].effect).toContain(`Up to ${workerCap(s)} agents working at once`)
    }
    expect(workerCap(s)).toBe(32)
  })

  it('a new run owns none of them', () => {
    expect(modFlags(rich())).toEqual({ autoSpin: false, workerCap: 4, tokenPrice: 1 })
  })

  it('bets unlock with fans, free: $100 at 50,000', () => {
    const s = newGame(1)
    expect(betUnlocked(s)).toBe(0)
    s.audience.fans = 50_000
    goLive(s)
    playSec(s, 0.1)
    expect(betUnlocked(s)).toBe(1)
    s.audience.fans = 200_000
    playSec(s, 0.1)
    expect(betUnlocked(s)).toBe(3)
  })
})
