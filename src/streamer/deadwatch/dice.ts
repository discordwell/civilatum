// The match's dice: mulberry32 with its state in the match, so a match replays from its seed.
export interface Rolls {
  rng: number
}

export function rand(s: Rolls): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0
  let t = s.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const between = (s: Rolls, lo: number, hi: number): number => lo + rand(s) * (hi - lo)

/** One of them, any. */
export const pick = <T>(s: Rolls, of: readonly T[]): T => of[Math.min(of.length - 1, Math.floor(rand(s) * of.length))]!
