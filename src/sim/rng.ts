import type { GameState } from './types'

// mulberry32, with its state kept in GameState so a run replays from its seed.
export function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0
  let t = s.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** Integer in [lo, hi], both inclusive. */
export function randInt(s: GameState, lo: number, hi: number): number {
  return lo + Math.floor(rand(s) * (hi - lo + 1))
}
export function randRange(s: GameState, lo: number, hi: number): number {
  return lo + rand(s) * (hi - lo)
}
export function chance(s: GameState, p: number): boolean {
  return rand(s) < p
}
export function pick<T>(s: GameState, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick from an empty list')
  return items[Math.floor(rand(s) * items.length)]!
}
/**
 * Pick from `items` with the run's dice without moving them: the same state and `salt` pick the same item, and nothing
 * else in the run draws differently for it. For wording that must change no outcome (your boss's texts).
 */
export function pickQuiet<T>(s: GameState, items: readonly T[], salt: number): T {
  if (items.length === 0) throw new Error('pick from an empty list')
  const copy = { rng: (s.rng ^ Math.imul(salt | 0, 0x9e3779b1)) | 0 } as GameState
  return items[Math.floor(rand(copy) * items.length)]!
}
/** A rate per second: did it fire within dt? */
export function chancePerSec(s: GameState, perSec: number, dt: number): boolean {
  return rand(s) < 1 - Math.exp(-perSec * dt)
}
export function shuffled<T>(s: GameState, items: readonly T[]): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
/** Pick an item whose id is not in `seen`; when all are seen, reuse. Records the pick in `seen`. */
export function pickFresh<T extends { id: string }>(s: GameState, items: readonly T[], seen: string[]): T {
  const fresh = items.filter((it) => !seen.includes(it.id))
  const got = pick(s, fresh.length > 0 ? fresh : items)
  if (!seen.includes(got.id)) seen.push(got.id)
  return got
}
