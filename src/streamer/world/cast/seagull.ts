import { blink, bearing, type Live } from './craft/alive'
import { gullOf } from './figures/gull'
import { turnOf } from './habits'
import { cross, dirIn } from '../../deadwatch/ending/mesh'
import { at, atIn, box, clamp, gold, halfPi, hex, mul, smooth, unit, type Frame, type Sink, type V3, type View } from './paint'

export interface Gull extends View { flap?: number, look?: number, steal?: number, prize?: number, live?: Live, seed?: number, shut?: number, left?: number, up?: number }
/** Its right wing folded over its side: which way is up on it, and which way it is long. */
const FOLDED: readonly [V3, V3] = [[0.08, 0.72, 0.69], [-0.98, 0.16, -0.06]]
/** `open`: 0 folded, a little more and it is out and down, 1 out and up. */
function wing(g: Frame, k: number, open: number): Frame {
  const u = smooth(open / 0.22), lift = -0.55 + 1.35 * open, to = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
  const way = unit(to(FOLDED[1], [-0.18, Math.sin(lift), Math.cos(lift)])), side = unit(cross(to(FOLDED[0], [0, Math.cos(lift), -Math.sin(lift)]), way)), top = cross(way, side)
  // The left one is the right one in a mirror.
  const m = (v: V3): V3 => dirIn(g, [v[0], v[1], v[2] * k])
  return { o: atIn(g, [0.24 - 0.36 * u, 0.1 + 0.04 * u, k * (0.37 - 0.03 * u)]), x: m(side), y: m(top), z: mul(m(way), k) }
}
/** Porcelain (figures/gull.ts). Its head hangs in its neck and nods; its lids are half down, as of somebody who has seen your sandwich; and when you look it was looking at the sky. */
export function seagull(s: Sink, f: Frame, p: Gull = {}) {
  const { flap = 0, look = 0, steal = 0, prize = 0, live } = p
  const g = at(f, [0, 0.641 + 0.66 * flap, 0], 0, 0, -steal * 0.43)
  const swings = live ? 0.055 * Math.sin(live.now * 2.3 + live.seed * 1.9) * (0.4 + 0.6 * Math.sin(live.now * 0.37 + live.seed)) + flap * 0.12 * Math.sin(live.now * 23) : 0
  const head = at(g, [0.47 + 0.191 * steal, 0.504 - 0.295 * steal, 0], look, 0, swings)
  let gaze: [number, number] = [p.left ?? 0, p.up ?? 0], shut = p.shut ?? 0.42 * (1 - flap)
  if (live?.him) {
    const [left, up] = bearing(head, live.him), far = Math.hypot(live.him[0] - head.o[0], live.him[1] - head.o[1], live.him[2] - head.o[2]), near = clamp((46 - far) / 8)
    // Every few seconds it finds something in the clouds; then it slides back to him.
    const u = turnOf(live, 6.5, 1.5), off = u < 0 ? 0 : smooth(u / 0.08) * smooth((1 - u) / 0.3), to = left > 0 ? -1 : 1
    gaze = [near * (clamp(left / 0.6, -1, 1) * (1 - off) + to * 0.9 * off), near * (clamp(up / 0.6, -1, 1) * (1 - off) + 0.95 * off)]
    shut = Math.max(shut * (1 - 0.8 * off) * (1 - 0.5 * clamp((9 - far) / 3)), blink(live.now, live.seed))
  }
  const wings = [1, -1].map((k) => wing(g, k, flap)) as [Frame, Frame]
  // In the air its feet hang behind it.
  const feet = [1, -1].map((k) => at(g, [0.02 - 0.14 * flap, -0.641 + 0.1 * flap, k * 0.177], -k * 0.18, 0, -0.9 * flap)) as [Frame, Frame]
  gullOf(s, { body: g, head, jaw: at(head, [0.36, -0.13, 0], 0, 0, -steal * 0.379 - (prize ? 0.1 : 0)), wings, feet, mien: { shut, gaze, wide: 0.6 * flap, seed: p.seed ?? live?.seed } })
  const bill = at(head, [0.8, -0.13, 0])
  if (prize) {
    const fry = at(bill, [0, 0.017, 0], 0, 0.311, halfPi)
    box(s, fry, [0.074, 0.078, 0.538], gold)
    box(s, at(fry, [0, 0, 0.514]), [0.079, 0.082, 0.096], hex(0xe42e31))
  }
  return { bill }
}
