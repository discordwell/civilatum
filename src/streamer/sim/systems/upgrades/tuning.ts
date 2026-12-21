import { GACHA } from '../gacha/tuning'
import type { UpgradeId } from './types'

/**
 * The shop's catalogue (economy.md's first version). The worker cap ladder is 4, 8, 16, 32 (SPEC section 10): a run
 * starts at 4 and buys each rung in turn. Prices raised with the tokens (build-economy-w3e, 2026-12-16; they were
 * $8,000, $8,000, $20,000, $40,000 and $10,000): the rungs are what lets money buy speed, so the best profile buys 8
 * on day 2 and 16 by day 4 to 6 out of a hot stream's $60,000 to $160,000 a day, and the average player its 8 on day
 * 6 or 7 (scripts/balance/streamer-season.ts). Doubled with every other dollar (build-money-w3t, 2026-12-21).
 */
export const UPGRADES: Record<UpgradeId, { price: number; after?: UpgradeId; workers?: number }> = {
  autoSpin: { price: 40_000 },
  workers8: { price: 30_000, workers: 8 },
  workers16: { price: 60_000, after: 'workers8', workers: 16 },
  workers32: { price: 120_000, after: 'workers16', workers: 32 },
  caching: { price: 50_000 },
}

export const MODS = {
  /** Agents at once before any rung is bought. */
  baseWorkers: 4,
  /** Prompt caching: tokens cost this share of their price. */
  cachedPrice: 0.75,
  /** Gacha Gamblor's bets and the fans that open them, free (the shop lists them): Gacha Gamblor's own numbers. */
  betFans: GACHA.betFans,
  bets: GACHA.bets,
}
