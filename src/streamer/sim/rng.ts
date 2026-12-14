// Streamer Mode's dice are Civilatum's (src/sim/rng.ts: mulberry32 with its state kept in the game state), so both
// games replay from a seed the same way. Those functions read and write only `.rng`; their signatures name Civilatum's
// GameState, so these restate them over anything that has an `rng`. The import is type-only on Civilatum's state, so
// none of Civilatum's code comes with it.
import * as civ from '../../sim/rng'
import type { GameState as CivState } from '../../sim/types'

/** Anything that carries dice: the game state, or a bot's own. */
export interface Dice {
  rng: number
}
const civState = (d: Dice): CivState => d as unknown as CivState

export const rand = (d: Dice): number => civ.rand(civState(d))
/** Integer in [lo, hi], both inclusive. */
export const randInt = (d: Dice, lo: number, hi: number): number => civ.randInt(civState(d), lo, hi)
export const randRange = (d: Dice, lo: number, hi: number): number => civ.randRange(civState(d), lo, hi)
export const chance = (d: Dice, p: number): boolean => civ.chance(civState(d), p)
export const pick = <T>(d: Dice, items: readonly T[]): T => civ.pick(civState(d), items)
/** A rate per second: did it fire within dt? */
export const chancePerSec = (d: Dice, perSec: number, dt: number): boolean => civ.chancePerSec(civState(d), perSec, dt)
/** Pick by weight: `weights[i]` is item i's share. */
export function pickWeighted<T>(d: Dice, items: readonly T[], weights: readonly number[]): T {
  let left = rand(d) * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < items.length; i++) {
    left -= weights[i]!
    if (left < 0) return items[i]!
  }
  return items[items.length - 1]!
}
