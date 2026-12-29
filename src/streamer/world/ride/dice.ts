import type { State } from '../types'

/** The next number from the run's own dice, 0 to 1. */
export function roll(s: State): number {
  s.dice = (s.dice + 0x6d2b79f5) | 0
  let t = Math.imul(s.dice ^ (s.dice >>> 15), 1 | s.dice)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** Dice of somebody's own, from the run's seed and his name: the same whoever else woke up before him. */
export function diceOf(seed: number, id: string): () => number {
  let h = seed | 0
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const own = { dice: h } as State
  return () => roll(own)
}
