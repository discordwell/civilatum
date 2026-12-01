// When the store steps the sim. The sim only moves in fixed ticks of TICK_SEC, and the store takes as many a real
// second as the input mode's scale allows: ten mashing, about one typing the words (typing/pace.ts). Anything that
// waits on a tick, a walk you just set off above all, waits up to one real tick: 0.1 s mashing, 0.9 s typing. So a
// walk set off when the next tick is further away than a mashing tick takes it at once, and the sim runs a little
// slower after it until the time it took early is paid back: the clock keeps its pace, and a walk starts on the press.
// Pure, so the pace is unit-tested.
import { TICK_SEC } from '../sim/types'

/** While time is owed, this share of each real second's sim time repays it: the game runs that much slower. */
export const REPAY_SHARE = 0.25
/** The sim runs at most this far ahead of the wall clock: past it, a walk waits for its tick as it comes. */
export const MAX_OWED = 3 * TICK_SEC

export interface Ticks {
  /** Sim seconds banked toward the next tick. */
  acc: number
  /** Sim seconds the sim has run ahead of the wall clock by ticks taken early. */
  owed: number
}

export const newTicks = (): Ticks => ({ acc: 0, owed: 0 })

/** Sim seconds a real second at `scale`, now: slower while time is owed. */
export function rateOf(t: Ticks, scale: number): number {
  return t.owed > 0 ? scale * (1 - REPAY_SHARE) : scale
}

/** `dt` real seconds have passed at `scale` sim seconds a real second: the number of ticks now due. */
export function advance(t: Ticks, dt: number, scale: number): number {
  const due = dt * scale
  const pay = Math.min(t.owed, due * REPAY_SHARE)
  t.owed -= pay
  t.acc += due - pay
  let n = 0
  while (t.acc >= TICK_SEC) {
    t.acc -= TICK_SEC
    n++
  }
  return n
}

/**
 * Take the next tick now, when it is further off than a mashing tick (never mashing) and the sim is not already
 * MAX_OWED ahead. True when the caller should step the sim once.
 */
export function takeEarly(t: Ticks, scale: number): boolean {
  const left = TICK_SEC - t.acc
  if (left / scale <= TICK_SEC + 1e-9 || t.owed + left > MAX_OWED + 1e-9) return false
  t.owed += left
  t.acc = 0
  return true
}
