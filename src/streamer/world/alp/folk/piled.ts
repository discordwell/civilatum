import { add, ball, dot, FLOATS, len, mul, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { fleshed } from '../../cast/craft/flesh'
import { hero, type HeroFrames } from '../../hero'
import { domeOf } from '../../hero/dome'
import { liftsOf, meOf, riders } from '../../isle/lift'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import type { Frame, State, V3, World } from '../../types'

// The pile on his head as it is drawn, corner by corner: who lies on whom, and how well. For the sheet (pile.check.ts) and for the rules that hold for all of them (sits.test.ts).

export const WHO = ['snail', 'dormouse', 'frog', 'hedgehog', 'marmot'] as const
/** So fine it is looked at, in metres. */
const CELL = 0.03
/** Somebody rides, with these on his head and those on them, and has done so for a while. */
export function piled(w: World, hats: readonly string[], who: readonly string[], ticks = 60): State {
  const s = create(w, { ride: 'wheel', seed: 3, at: w.spots['meadow.view']!, found: [...hats] })
  for (let t = 0; t < 3; t++) step(w, s, { drive: 1 })
  who.forEach((id, nth) => Object.assign(meOf(s, id)!, { does: 'rides', since: s.tick - 900, rode: s.tick - 900, nth, up: 0 }))
  for (let t = 0; t < ticks; t++) step(w, s, { drive: s.ride.v < 4 ? 1 : 0 })
  return s
}
export interface Laid { /** Metres between them where they are nearest; below 0 they are in each other, and so deep. */ gap: number; /** Square metres of the one that lie on the other, no farther than a finger. */ on: number }
/** How the upper one lies on the lower one, looked at along `up`. */
export function laid(lower: Sink, upper: Sink, { o, y }: Frame): Laid {
  const up = unit(y), x = unit(sub([1, 0, 0], mul(up, up[0]))), z: V3 = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]], highs = new Map<string, number>(), lows = new Map<string, number>()
  const each = (s: Sink, into: Map<string, number>, better: (a: number, b: number) => number): void => {
    for (let i = 0; i < s.n; i += 3 * FLOATS) {
      const p = [0, 1, 2].map((k): V3 => { const q = sub([s.data[i + k * FLOATS]!, s.data[i + k * FLOATS + 1]!, s.data[i + k * FLOATS + 2]!], o); return [dot(q, x), dot(q, up), dot(q, z)] }) as [V3, V3, V3], n = Math.min(12, Math.ceil(Math.max(len(sub(p[0], p[1])), len(sub(p[1], p[2])), len(sub(p[2], p[0]))) / CELL) + 1)
      for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const q = add(add(mul(p[0], a / n), p[1], b / n), p[2], (n - a - b) / n), key = `${Math.round(q[0] / CELL)},${Math.round(q[2] / CELL)}`; into.set(key, better(into.get(key) ?? q[1], q[1])) }
    }
  }
  each(lower, highs, Math.max)
  each(upper, lows, Math.min)
  let gap = Infinity, on = 0
  for (const [key, low] of lows) { const high = highs.get(key); if (high === undefined) continue; gap = Math.min(gap, low - high); if (low - high < 0.03) on++ }
  return { gap, on: on * CELL * CELL }
}
/** Everything of it as it is drawn: he himself with his hats, and each rider by himself. */
export function drawn(w: World, s: State): { him: Sink; frames: HeroFrames; each: Map<string, Sink> } {
  const shot = lens(eyeOf(w, s, 1.7), 1600, 900), him = new Sink(), frames: HeroFrames = {}, top = hero(him, s, w, shot, frames), each = new Map<string, Sink>()
  // His helmet goes to the card as bones, like all of him: here it is the egg it is for whoever sits on it.
  const shell = domeOf(frames.lid!)
  ball(him, { o: shell.o, x: shell.x, y: shell.y, z: shell.z }, [1, 1, 1], [0, 0, 0], 0, 40)
  const all = liftsOf(w).filter((a) => meOf(s, a.id)?.does === 'rides').sort((a, b) => meOf(s, a.id)!.nth - meOf(s, b.id)!.nth)
  // One after the other: how much is there with him, and how much without.
  let before = 0
  for (let i = 0; i < all.length; i++) {
    const sum = new Sink(), one = new Sink(), some = { ...w, actors: all.slice(0, i + 1) }
    riders(sum, some, s, shot, top, frames)
    one.room(sum.n / FLOATS)
    one.data.set(sum.data.subarray(before, sum.n))
    one.n = sum.n - before
    before = sum.n
    each.set(all[i]!.id, fleshed(one, 'outline'))
  }
  return { him: fleshed(him, 'outline'), frames, each }
}
