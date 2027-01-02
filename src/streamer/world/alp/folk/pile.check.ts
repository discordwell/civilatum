// tsx src/streamer/world/alp/folk/pile.check.ts [hat,hat|-] [who,who]: does whoever rides along sit on what is under him? Each of the five on each hat and on his bare helmet, and each on each of the others, as they are drawn, riding.
// For every two that sit on each other: how far apart they are at the nearest, how deep the one is in the other, both along the way the lower one is up, and how much of them lies on. And whose feet are on somebody's eyes.
import { add, ball, dot, FLOATS, len, mul, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { fleshed } from '../../cast/craft/flesh'
import { game } from '../../games/alp'
import { hero, type HeroFrames } from '../../hero'
import { domeOf } from '../../hero/dome'
import { liftsOf, meOf, riders } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import type { Frame, State, V3 } from '../../types'
import { alpHats } from '../hats/index'

const WHO = ['snail', 'dormouse', 'frog', 'hedgehog', 'marmot'], CELL = 0.03
const w = buildNow(game.map)
/** Somebody rides, with these on his head and those on them, and has done so for a while. */
export function piled(hats: readonly string[], who: readonly string[], ticks = 60): State {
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
export function drawn(s: State): { him: Sink; frames: HeroFrames; each: Map<string, Sink> } {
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
if (process.argv[1]?.endsWith('pile.check.ts')) {
  const [some, whom] = process.argv.slice(2), on = some === '-' ? [] : ['', ...(some ? some.split(',') : alpHats.map((h) => h.id))], who = whom ? whom.split(',') : WHO
  const row = (name: string, all: (string)[]): void => console.log(name.padEnd(12), all.map((c) => c.padEnd(18)).join(''))
  const say = ({ gap, on }: Laid): string => `${gap > 0.03 ? 'AIR ' : gap < -0.16 ? 'IN ' : ''}${gap.toFixed(2)}  ${(on * 1e4).toFixed(0)} cm2`
  row('', who)
  for (const hat of on) row(hat || 'his helmet', who.map((id) => { const d = drawn(piled(hat ? [hat] : [], [id])); return say(laid(d.him, d.each.get(id)!, { ...d.frames.lid!, y: d.frames.seat!.y })) }))
  for (const under of who) row(`on ${under}`, WHO.map((id) => { if (id === under) return '-'; const d = drawn(piled(['felt'], [under, id])); return say(laid(d.each.get(under)!, d.each.get(id)!, d.frames.lid!)) }))
}
