// How the headless player shops on the bench (sim/bot.ts calls this for a profile with `shop`): the upgrades sold
// here and the agents' cards, straps and harnesses, in the order it wants them, each once it is open and the money
// left after it still covers what the profile keeps in hand. Actions only, read off the state as the bench shows it.
import { incomeRate } from '../money'
import { UNLOCKS, unlockStatus } from '../agents/shop'
import type { UnlockId } from '../agents/shop'
import type { Action, GameState } from '../../types'
import { UPGRADES, cannotBuy } from './index'
import type { UpgradeId } from './types'

/** What it buys and what it keeps: `keepSec` seconds of yesterday's income stay in hand after any purchase. */
export interface ShopPolicy {
  wants: readonly (UpgradeId | UnlockId)[]
  keepSec: number
}

const isUpgrade = (id: UpgradeId | UnlockId): id is UpgradeId => id in UPGRADES

/**
 * Its next purchase on this bench, or null when nothing more fits. It goes down its list in order: one still locked is
 * passed over (the Chest Rig opens with the Climbing Harness, on a later call), and at the first open one it cannot
 * pay for while keeping its reserve it stops and saves for it.
 */
export function nextBuy(s: GameState, policy: ShopPolicy): Action | null {
  // The first bench has no receipts to go by, and nothing of the agents' is open before the build begins.
  if (s.clock.phase !== 'bench' || !s.money.yesterday) return null
  const keep = policy.keepSec * incomeRate(s)
  for (const id of policy.wants) {
    const upgrade = isUpgrade(id)
    const why = upgrade ? cannotBuy(s, id) : null
    if (why === 'owned' || why === 'locked' || (!upgrade && unlockStatus(s, id) !== 'open')) continue
    const price = upgrade ? UPGRADES[id].price : UNLOCKS.find((u) => u.id === id)!.price
    if (s.money.balance - price < keep) return null
    return upgrade ? { type: 'mods/buy', id } : { type: 'agents/buy', id }
  }
  return null
}
