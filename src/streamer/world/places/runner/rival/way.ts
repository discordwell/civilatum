import type { State, V3 } from '../../../types'
import { across, find, LONG, on } from '../line'

// How somebody went down the road, and nothing of why: so far along it, so far beside its middle, so high over it, leaning so much, ten times a second. The rules of the ride may change as
// they like; whoever has gone there has gone there.

/** Ticks from one row to the next. */
export const EVERY = 6
/** So long a ride may take, in ticks: nobody is down in less, and whoever needs longer has not ridden, he has been out for a walk. */
export const LEAST = 8 * 60, MOST = 4 * 60 * 60
/** Metres along, metres to the right of the middle, metres over it, how far he leans to the right, and whether he lies there. */
export interface Here { s: number; u: number; h: number; lean: number; down: boolean }
export interface Way {
  /** From the first thread of the rug to the last. */
  ticks: number
  /** What he had on his head, from the bottom up. */
  hats: readonly string[]
  /** One every `EVERY` ticks, the first at the first thread. */
  rows: readonly Here[]
}
/** So far they may be: whatever comes by an address is held between these. */
export const WIDE = { s: [-2, LONG + 6], u: [-9, 9], h: [-6, 16], lean: [-2, 2] } as const

/** Seconds, as they hang on the line: a tenth is as much as anybody reads. */
export const tenths = (ticks: number): number => Math.round(ticks / 6)
export const timeOf = (ticks: number): string => (ticks ? (tenths(ticks) / 10).toFixed(1) : '-.-')

/** Where he is on it now, he himself and not his cheese; null beside it. */
export function hereOf(s: State): Here | null {
  const r = s.ride, at = s.fall?.him.at ?? r.at, on_ = find(at[0], at[2])
  if (!on_ || r.kind !== 'wheel') return null
  const p = on(on_.s), h = at[1] - p.y - across(p.wall, on_.u)
  return Math.abs(on_.u) > WIDE.u[1] || h < WIDE.h[0] || h > WIDE.h[1] ? null : { ...on_, h, lean: s.fall ? 0 : r.lean, down: !!s.fall }
}
/** And back: his soles on the map. Beyond its end there is no rug any more that goes up at its edges. */
export function placeOf({ s, u, h }: Pick<Here, 's' | 'u' | 'h'>): V3 {
  const p = on(s), more = s > LONG ? s - LONG : Math.min(0, s)
  return [p.x + Math.sin(p.yaw) * u + Math.cos(p.yaw) * more, p.y + (s > LONG ? 0 : across(p.wall, u)) + h, p.z + Math.cos(p.yaw) * u - Math.sin(p.yaw) * more]
}

const soft = (a: number, b: number, c: number, d: number, u: number): number => b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
/** Where he was so many ticks after the first thread. */
export function after({ rows }: Way, ticks: number): Here {
  const x = Math.max(0, Math.min(rows.length - 1, ticks / EVERY)), i = Math.min(rows.length - 2, Math.floor(x)), u = x - i
  const get = (k: number): Here => rows[Math.max(0, Math.min(rows.length - 1, k))]!
  const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
  const of = (k: 's' | 'u' | 'lean'): number => soft(a[k], b[k], c[k], d[k], u)
  // He takes off and comes down from one moment to the next: nothing is rounded there.
  return { s: of('s'), u: of('u'), h: b.h + (c.h - b.h) * u, lean: of('lean'), down: (u < 0.5 ? b : c).down }
}
