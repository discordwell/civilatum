import { diceOf } from '../../../land/noise'
import { LONG, middle, POOL, RUN } from '../../stream'

// What flies about the brook: drops, each on a way of its own over and over again, and spray that hangs in the air. The painter moves them by the clock, nobody here (draw/alp/brook.ts).

const EACH = 12
class List {
  private all: number[] = []
  add(...v: readonly [ox: number, oy: number, oz: number, life: number, vx: number, vy: number, vz: number, from: number, size: number, stray: number, a: number, b: number]): void { this.all.push(...v) }
  done(): Float32Array { return Float32Array.from(this.all) }
}
export const each = EACH
/** The steps of the run: where each begins, how far it goes down. */
const steps = RUN.slice(1).map((b, i) => ({ a: RUN[i]!, b })).filter(({ a, b }, i, all) => a.y - b.y > 1 && i < all.length - 1)

export function drops(): Float32Array {
  const list = new List(), dice = diceOf('drops'), r = (a: number, b: number): number => a + (b - a) * dice()
  // Off the foot of the fall, up and out in all directions.
  const m = middle(0, LONG[0] - 0.3), [fx, fz] = [m.x + m.way[0] * 6.2, m.z + m.way[1] * 6.2]
  for (let i = 0; i < 260; i++) {
    const a = r(0, 6.2832), v = r(1, 5.5), up = r(3, 9.5)
    list.add(fx + r(-2.6, 2.6), POOL.y + 0.1, fz + r(-1.4, 1.4), (2 * up) / 14.5, Math.cos(a) * v, up, Math.sin(a) * v, dice(), r(0.03, 0.085), 0.3, 0, 0)
  }
  // And off every step.
  for (const { a, b } of steps) for (let i = 0; i < 46; i++) {
    const u = r(0.1, 1), side = r(-1, 1) * a.wide * 0.8, [x, z] = [b.x - a.x, b.z - a.z], l = Math.hypot(x, z), up = r(1.6, 4.6)
    list.add(a.x + x * u + (z / l) * side, a.y + (b.y - a.y) * u + 0.1, a.z + z * u - (x / l) * side, (2 * up) / 14.5 + 0.12, (x / l) * r(0.4, 3) + r(-1, 1), up, (z / l) * r(0.4, 3) + r(-1, 1), dice(), r(0.022, 0.06), 0.35, 0, 0)
  }
  return list.done()
}

export function mists(): Float32Array {
  const list = new List(), dice = diceOf('mists'), r = (a: number, b: number): number => a + (b - a) * dice()
  const m = middle(0, LONG[0] - 0.3), [fx, fz] = [m.x + m.way[0] * 6.2, m.z + m.way[1] * 6.2]
  for (let i = 0; i < 26; i++) {
    const a = r(0, 6.2832), v = r(0.6, 2.4)
    list.add(fx + r(-3, 3), POOL.y + r(0, 1.2), fz + r(-2, 2), r(4, 7), Math.cos(a) * v, r(0.8, 2.6), Math.sin(a) * v + 0.5, dice(), r(2.6, 5.4), 0.4, r(0.16, 0.34), 1)
  }
  for (const { a, b } of steps) for (let i = 0; i < 3; i++) list.add(b.x + r(-2, 2), b.y + 0.4, b.z + r(-1.5, 1.5), r(2.4, 4), r(-0.4, 0.4), r(0.5, 1.2), r(0, 0.8), dice(), r(1.2, 2.2), 0.4, r(0.1, 0.2), 0.25)
  // Where it is gone over the edge.
  const e = middle(1, LONG[1])
  for (let i = 0; i < 12; i++) list.add(e.x + e.way[0] * r(6, 13) + r(-5, 5), e.y - r(12, 26), e.z + e.way[1] * r(6, 13) + r(-5, 5), r(5, 8), r(-0.5, 1.5), r(-1, 1.2), r(-0.5, 1), dice(), r(3, 6), 0.4, r(0.1, 0.22), 0.4)
  return list.done()
}
