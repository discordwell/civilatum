// mulberry32, split into its step and its output so a machine can keep the state as a plain number in saved data.

/** The state after one step. */
export const step = (s: number): number => (s + 0x6d2b79f5) | 0

/** A state's 32-bit output, as an unsigned integer. */
export function out(s: number): number {
  let t = Math.imul(s ^ (s >>> 15), s | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return (t ^ (t >>> 14)) >>> 0
}

/** Floats in [0, 1) from a seed, for one-off draws that keep no state (a ball's bounces). */
export function floats(seed: number): () => number {
  let s = seed | 0
  return () => {
    s = step(s)
    return out(s) / 4294967296
  }
}
