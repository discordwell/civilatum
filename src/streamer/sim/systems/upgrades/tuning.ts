import type { UpgradeId } from './types'

/**
 * The shop's catalogue (economy.md's first version). The worker cap ladder is 4, 8, 16, 32 (SPEC section 10): a run
 * starts at 4 and buys each rung in turn, at economy.md's prices for those rungs.
 */
export const UPGRADES: Record<UpgradeId, { price: number; after?: UpgradeId; workers?: number }> = {
  autoSpin: { price: 8_000 },
  workers8: { price: 8_000, workers: 8 },
  workers16: { price: 20_000, after: 'workers8', workers: 16 },
  workers32: { price: 40_000, after: 'workers16', workers: 32 },
  caching: { price: 10_000 },
}

export const MODS = {
  /** Agents at once before any rung is bought. */
  baseWorkers: 4,
  /** Auto-spin: one ball a second at the current bet (SPEC section 10), and none once money is under this. */
  autoSpinPerSec: 1,
  autoSpinFloor: 1_000,
  /** Prompt caching: tokens cost this share of their price. */
  cachedPrice: 0.75,
  /** Gacha Gamblor's bets unlock at these fans, free (economy.md): $20, $100, $500, $2,500. */
  betFans: [0, 50_000, 80_000, 150_000],
  bets: [20, 100, 500, 2_500],
}
