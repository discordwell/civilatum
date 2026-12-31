import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import { towerHigh } from '../ride/hats'
import { found } from '../cast/craft/flesh'
import { CORNERS } from '../cast/craft/figure'
import type { State, V3 } from '../types'
import { crownOf } from './tower'

// Under something low all that he has on his head ducks: hats, and whoever sits on them, are pressed together from the crown of his helmet up, and spring up again behind it (the car wash, places/ring/wash.ts).
// `State.stoop` is how much of its height is left of it. It is only how he is drawn: to the rules the tower is as high as ever.

/** From the ground to the crown of his helmet; and so little is left of the highest tower. */
const CROWN = 3.55, LEAST = 0.28
/** How soon it is down, and how it comes up again: a little too far, and back. */
const DOWN = 13, UP = { pulls: 190, damps: 9.5 }

/** Once a tick: `low` metres over his foot are free, or null. */
export function stoops(s: State, me: { stoop: number; stoopV: number }, low: number | null): void {
  const tall = towerHigh(s), to = low === null || !tall ? 1 : Math.max(LEAST, Math.min(1, (low - CROWN) / tall))
  if (low !== null) [me.stoop, me.stoopV] = [me.stoop + (to - me.stoop) * (1 - Math.exp(-DOWN / 60)), 0]
  else {
    me.stoopV += ((1 - me.stoop) * UP.pulls - me.stoopV * UP.damps) / 60
    me.stoop += me.stoopV / 60
    if (Math.abs(1 - me.stoop) < 0.004 && Math.abs(me.stoopV) < 0.05) [me.stoop, me.stoopV] = [1, 0]
  }
  if (me.stoop === 1) delete s.stoop
  else s.stoop = me.stoop
}

/** Where a point of the tower is then. */
export function stooped(s: State, p: V3): V3 {
  if (s.stoop === undefined) return p
  const { o, y } = crownOf(s), h = (p[0] - o[0]) * y[0] + (p[1] - o[1]) * y[1] + (p[2] - o[2]) * y[2], by = h > 0 ? h * (s.stoop - 1) : 0
  return [p[0] + y[0] * by, p[1] + y[1] * by, p[2] + y[2] * by]
}

/** All that has been drawn of him from there on, pressed together: figures too, for in the sink each of their bones is a cross of points, and a cross has to stay one (cast/craft). */
export function stoop(sink: Sink, from: number, s: State): void {
  if (s.stoop === undefined || s.fall) return
  const { o, y } = crownOf(s), d = sink.data, k = s.stoop, wide = 1 + (1 - k) * 0.22
  const high = (i: number): number => (d[i]! - o[0]) * y[0] + (d[i + 1]! - o[1]) * y[1] + (d[i + 2]! - o[2]) * y[2]
  const press = (i: number, u: number): void => {
    const h = high(i), out = 1 + (wide - 1) * u, up = h * k
    for (let a = 0; a < 3; a++) d[i + a] = o[a]! + (d[i + a]! - o[a]! - y[a]! * h) * out + y[a]! * up
  }
  for (let i = from; i < sink.n;) {
    const it = d[i + FLOATS - 1]! < -500 ? found(d, i)?.it : undefined, bones = it?.names.length ?? 0
    for (let b = 0; b < bones; b++, i += CORNERS * FLOATS) if ((high(i) + high(i + FLOATS)) / 2 > 0) for (let c = 0; c < CORNERS; c++) press(i + c * FLOATS, 1)
    if (it) continue
    // Softly from the crown on, so that a brim that hangs over it is not cut.
    const h = high(i)
    if (h > 0) press(i, Math.min(1, h / 0.5))
    i += FLOATS
  }
}
