// The shop: upgrades are bought on the bench with money, and each does exactly what its words in the shop say.
import { describe, expect, it } from 'vitest'
import { UPGRADE_TEXT } from '../../../content/screens'
import { act, goLive, newGame } from '../../testkit'
import type { GameState } from '../../types'
import { MODS, UPGRADES, autoSpinRate, betUnlocked, cannotBuy, modFlags, owns, tokenPrice, workerCap } from './index'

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
    s.money.balance = 9_000
    expect(cannotBuy(s, 'caching')).toBe('money')
    expect(cannotBuy(s, 'workers16')).toBe('locked')
    act(s, { type: 'mods/buy', id: 'workers8' })
    expect(owns(s, 'workers8')).toBe(true)
    expect(cannotBuy(s, 'workers16')).toBe('money')
    s.money.balance = 50_000
    goLive(s)
    act(s, { type: 'mods/buy', id: 'workers16' })
    expect(owns(s, 'workers16')).toBe(false)
    expect(s.money.balance).toBe(50_000)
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

  it('Claude Auto-Spin: 1 ball a second while Gacha Gamblor is on stream and you are in another window', () => {
    const s = rich()
    act(s, { type: 'mods/buy', id: 'autoSpin' })
    expect(UPGRADE_TEXT.autoSpin.effect).toContain(`${MODS.autoSpinPerSec} ball a second`)
    expect(UPGRADE_TEXT.autoSpin.effect).toContain(`$${MODS.autoSpinFloor.toLocaleString('en-US')}`)
    act(s, { type: 'stream/senses', mic: 'off', camera: false })
    goLive(s)
    act(s, { type: 'desk/show', pane: 'gacha' })
    act(s, { type: 'desk/focus', pane: 'term:1' })
    expect(autoSpinRate(s)).toBe(1)
    act(s, { type: 'desk/focus', pane: 'gacha' }) // your own hands are on it
    expect(autoSpinRate(s)).toBe(0)
    act(s, { type: 'desk/focus', pane: 'chat' })
    s.money.balance = 999
    expect(autoSpinRate(s)).toBe(0)
    s.money.balance = 5_000
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' }) // Gacha off stream
    expect(autoSpinRate(s)).toBe(0)
  })

  it('without it, nothing spins for you', () => {
    const s = rich()
    goLive(s)
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/focus', pane: 'chat' })
    expect(modFlags(s)).toEqual({ autoSpin: false, workerCap: 4, tokenPrice: 1 })
    expect(autoSpinRate(s)).toBe(0)
  })

  it('bets unlock with fans, free: $100 at 50,000', () => {
    const s = newGame(1)
    expect(betUnlocked(s)).toBe(0)
    s.audience.fans = 50_000
    expect(betUnlocked(s)).toBe(1)
    s.audience.fans = 200_000
    expect(betUnlocked(s)).toBe(3)
  })
})
