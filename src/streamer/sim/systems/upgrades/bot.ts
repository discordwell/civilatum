// How the headless player shops on the bench (sim/bot.ts calls this for a profile with `shop`): the upgrades sold
// here and the agents' cards, straps and harnesses, in the order it wants them, each once it is open and the money
// left after it still covers what the profile keeps in hand. Actions only, read off the state as the bench shows it.
import { incomeRate } from '../money'
import { TOTAL_POINTS } from '../build'
import { CLOCK } from '../clock'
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

/** The first thing on its list it would buy at the next bench: open now, not owned. */
function nextWant(s: GameState, policy: ShopPolicy): { id: UpgradeId | UnlockId; price: number } | null {
  for (const id of policy.wants) {
    const upgrade = isUpgrade(id)
    const why = upgrade ? cannotBuy(s, id) : null
    if (why === 'owned' || why === 'locked' || (!upgrade && unlockStatus(s, id) !== 'open')) continue
    return { id, price: upgrade ? UPGRADES[id].price : UNLOCKS.find((u) => u.id === id)!.price }
  }
  return null
}

/**
 * What it keeps in hand live for its next purchase: what nextBuy needs to make it, that price and `keepSec` seconds of
 * its income, while it has one to make, so the next bench can buy the next rung of its ladder (spending it all live
 * and saving nothing left the best with no Swarm on day 3 and $75,000 it could not spend, fix-money-w3g-r1). Nothing
 * once the build will be done within a day at today's pace: a purchase then would build nothing. Regression
 * (verify-money-w3g-r1): bots kept minutes of income in hand live whatever they meant to buy, and ended won seasons
 * with days of it. Regression (build-rules-w3i): it kept the bare price, so a bench short of the `keepSec` seconds
 * nextBuy also wants bought nothing and the day's saving waited a day.
 */
export function savingFor(s: GameState, policy: ShopPolicy): number {
  const want = nextWant(s, policy)
  if (!want) return 0
  const pace = s.clock.sec >= 60 ? (s.build.today.points / s.clock.sec) * CLOCK.liveSec : 0
  if (TOTAL_POINTS - s.build.points <= pace) return 0
  return need(want.price, s, policy)
}

/** The balance that buys a thing at this price and keeps `keepSec` seconds of income in hand after it. */
const need = (price: number, s: GameState, policy: ShopPolicy): number => price + policy.keepSec * incomeRate(s)

/**
 * Its next purchase on this bench, or null when nothing more fits. It goes down its list in order: one still locked is
 * passed over (the Chest Rig opens with the Climbing Harness, on a later call), and at the first open one it cannot
 * pay for while keeping `keepSec` seconds of its income in hand it stops and saves for it.
 */
export function nextBuy(s: GameState, policy: ShopPolicy): Action | null {
  // The first bench has no receipts to go by, and nothing of the agents' is open before the build begins.
  if (s.clock.phase !== 'bench' || !s.money.yesterday) return null
  const want = nextWant(s, policy)
  if (!want || s.money.balance < need(want.price, s, policy)) return null
  return isUpgrade(want.id) ? { type: 'mods/buy', id: want.id } : { type: 'agents/buy', id: want.id }
}
