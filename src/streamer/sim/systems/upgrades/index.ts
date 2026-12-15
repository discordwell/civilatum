// The upgrades system: the shop sells on the bench, and every upgrade is a flag the system it changes reads here.
// Auto-spin is read by Gacha Gamblor, the worker cap and the token price by the agents: those systems call
// autoSpinRate(), workerCap() and tokenPrice() rather than this slice.
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { guestWorkers } from '../guests'
import { charge } from '../money'
import { MODS, UPGRADES } from './tuning'
import type { ModFlags, UpgradeId } from './types'

export { MODS, UPGRADES }

export const owns = (s: GameState, id: UpgradeId): boolean => s.mods.owned.includes(id)

/** Why an upgrade cannot be bought now, or null when it can. */
export function cannotBuy(s: GameState, id: UpgradeId): 'owned' | 'locked' | 'money' | 'live' | null {
  const u = UPGRADES[id]
  if (owns(s, id)) return 'owned'
  if (s.clock.phase !== 'bench') return 'live'
  if (u.after && !owns(s, u.after)) return 'locked'
  if (s.money.balance < u.price) return 'money'
  return null
}

export const modsSystem: System = {
  id: 'mods',
  init(s) {
    s.mods = { owned: [] }
  },
  handle(s, a) {
    if (a.type !== 'mods/buy') return false
    const why = cannotBuy(s, a.id)
    const price = UPGRADES[a.id].price
    if (why || !charge(s, price, 'upgrades')) {
      emit(s, { type: 'mods/refused', id: a.id, why: why ?? 'money' })
      return true
    }
    s.mods.owned.push(a.id)
    emit(s, { type: 'mods/bought', id: a.id, price })
    return true
  },
}

/** Workers allowed at once across all terminals: the ladder's rung, plus the guests' while they are on call. */
export function workerCap(s: GameState): number {
  const rung = Math.max(MODS.baseWorkers, ...s.mods.owned.map((id) => UPGRADES[id].workers ?? 0))
  return rung + guestWorkers(s)
}

/** A worker-second's cost as a share of its list price: prompt caching takes a quarter off, fast mode or not. */
export const tokenPrice = (s: GameState): number => (owns(s, 'caching') ? MODS.cachedPrice : 1)

/**
 * Balls a second Claude drops for you now: one, at your bet, while Gacha Gamblor is on stream, your keys are in
 * another window and money is at least $1,000; otherwise none. Gacha Gamblor's system drops them.
 */
export function autoSpinRate(s: GameState): number {
  if (!owns(s, 'autoSpin') || s.clock.phase !== 'live') return 0
  const busy = s.desk.focus !== 'gacha'
  return s.audience.share.gacha > 0 && busy && s.money.balance >= MODS.autoSpinFloor ? MODS.autoSpinPerSec : 0
}

/** Every upgrade's effect at once, for a system or a readout. */
export const modFlags = (s: GameState): ModFlags => ({
  autoSpin: owns(s, 'autoSpin'),
  workerCap: workerCap(s),
  tokenPrice: tokenPrice(s),
})

/** The highest Gacha Gamblor bet level the channel's fans have unlocked (0 is $20). */
export const betUnlocked = (s: GameState): number => MODS.betFans.filter((f) => s.audience.fans >= f).length - 1
