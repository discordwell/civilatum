import type { GameEvent, GameState } from './types'

export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)

/** Raise an event. Systems get it when the current tick or action ends; the UI gets it from state.outbox. */
export function emit(s: GameState, ev: GameEvent): void {
  s.pending.push(ev)
}

/**
 * A rolling record of a value over the last few seconds, as runs: `{ v: true, sec: 2.3 }`. The talk meter keeps 10 s
 * of it and the face 30 s, and runs stay a handful long where 300 samples would not.
 */
export interface Span<T> {
  v: T
  sec: number
}

/** Add `dt` seconds of `v` and forget whatever falls more than `windowSec` back. */
export function pushSpan<T>(log: Span<T>[], v: T, dt: number, windowSec: number): void {
  const last = log[log.length - 1]
  if (last && last.v === v) last.sec += dt
  else log.push({ v, sec: dt })
  let over = log.reduce((a, x) => a + x.sec, 0) - windowSec
  while (over > 1e-9 && log.length > 0) {
    const first = log[0]!
    if (first.sec <= over) {
      over -= first.sec
      log.shift()
    } else {
      first.sec -= over
      over = 0
    }
  }
}

/** The share of the recorded time for which `test` held. Early in a stream it is over the time there is, at least 1 s. */
export function spanShare<T>(log: readonly Span<T>[], test: (v: T) => boolean): number {
  let all = 0
  let hit = 0
  for (const x of log) {
    all += x.sec
    if (test(x.v)) hit += x.sec
  }
  return hit / Math.max(all, 1)
}
