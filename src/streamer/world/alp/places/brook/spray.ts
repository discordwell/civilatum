import { diceOf } from '../../../land/noise'
import { LONG, middle, POOL, RUN } from '../../stream'
import { onLedge } from './rocks'
import { CHANNEL, LEAK, onWheel, WHEEL } from './works'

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
    list.add(fx + r(-2.6, 2.6), POOL.y + 0.1, fz + r(-1.4, 1.4), (2 * up) / 14.5, Math.cos(a) * v, up, Math.sin(a) * v, dice(), r(0.022, 0.062), 0.3, 0, 0)
  }
  // What glints behind the water is the bell, and the drops that fall past it: small lights that come and go.
  const [bx, by, bz] = onLedge(269)
  for (let i = 0; i < 22; i++) list.add(bx + r(-0.95, 0.95), by + r(3, 5.7), bz - 0.7 + r(-0.1, 0.5), r(0.35, 1.3), 0, 0.01, 0, dice(), r(0.05, 0.11), 0.1, r(5, 14), 1)
  // And off every step.
  for (const { a, b } of steps) for (let i = 0; i < 46; i++) {
    const u = r(0.1, 1), side = r(-1, 1) * a.wide * 0.8, [x, z] = [b.x - a.x, b.z - a.z], l = Math.hypot(x, z), up = r(1.6, 4.6)
    list.add(a.x + x * u + (z / l) * side, a.y + (b.y - a.y) * u + 0.1, a.z + z * u - (x / l) * side, (2 * up) / 14.5 + 0.12, (x / l) * r(0.4, 3) + r(-1, 1), up, (z / l) * r(0.4, 3) + r(-1, 1), dice(), r(0.018, 0.045), 0.35, 0, 0)
  }
  // Off the wheel: from every board as it comes up and over, the lower the more; and where the channel shoots against it, up in a fan.
  const { r: far, sole, half, turns, down } = WHEEL
  for (let i = 0; i < 900; i++) {
    const a = 0.25 + 3.6 * dice() ** 1.7, out = r(sole - 0.3, far), [x, y, z] = onWheel(a, out, r(-half, half)), v = turns * out, k = r(0.75, 1)
    const fall = y - 49.4, vy = Math.sin(a) * v * k
    list.add(x, y, z, Math.max(0.2, (vy + Math.sqrt(vy * vy + 29 * fall)) / 14.5), down[0] * Math.cos(a) * v * k, vy, down[2] * Math.cos(a) * v * k, dice(), r(0.018, 0.05), 0.045, 0, 0)
  }
  const e = CHANNEL.at(-1)!
  for (let i = 0; i < 260; i++) {
    const a = r(-0.5, 1.5), v = r(3, 9.5), side = r(-1, 1) * 3.4
    list.add(e[0] + down[0] * r(1.8, 3.6), e[1] - r(0.2, 1.6), e[2] + down[2] * r(1.8, 3.6), r(0.5, 1.15), down[0] * Math.cos(a) * v * 0.7 + WHEEL.axis[0] * side, Math.sin(a) * v + 2.4, down[2] * Math.cos(a) * v * 0.7 + WHEEL.axis[2] * side, dice(), r(0.02, 0.06), 0.12, 0, 0)
  }
  // Under the leaky joint, and here and there along the whole of it.
  for (let i = 0; i < 90; i++) {
    const j = i < 50 ? LEAK : 2 + Math.floor(dice() * (CHANNEL.length - 2)), [x, y, z] = CHANNEL[j]!
    list.add(x + r(-1.4, 1.4), y - r(0.4, 0.8), z + r(-1.4, 1.4), r(0.7, 1.05), r(-0.3, 0.3), r(-0.6, 0), r(-0.3, 0.3), dice(), r(0.03, 0.06), 0.05, 0, 0)
  }
  return list.done()
}

export function mists(): Float32Array {
  const list = new List(), dice = diceOf('mists'), r = (a: number, b: number): number => a + (b - a) * dice()
  const m = middle(0, LONG[0] - 0.3), [fx, fz] = [m.x + m.way[0] * 6.2, m.z + m.way[1] * 6.2]
  // Where it comes down it boils, white and low; over that it rises, thin, and there the bow is.
  for (let i = 0; i < 34; i++) { const a = r(0, 6.2832), v = r(0.8, 3.4); list.add(fx + r(-4.6, 4.6), POOL.y + r(-0.2, 0.7), fz + r(-2, 2), r(1.1, 2.2), Math.cos(a) * v, r(0.9, 3), Math.sin(a) * v, dice(), r(1.2, 2.9), 0.35, r(0.45, 0.85), 0.15) }
  for (let i = 0; i < 26; i++) {
    const a = r(0, 6.2832), v = r(0.6, 2.4)
    list.add(fx + r(-3, 3), POOL.y + r(0, 1.2), fz + r(-2, 2), r(4, 7), Math.cos(a) * v, r(0.8, 2.6), Math.sin(a) * v + 0.5, dice(), r(2.6, 5.4), 0.4, r(0.16, 0.34), 1)
  }
  // And one cloud of it hangs over the gorge: from the round one sees by that where the fall is.
  for (let i = 0; i < 14; i++) { const a = r(0, 6.2832); list.add(fx + r(-5, 5), POOL.y + r(3, 13), fz + r(0, 7), r(7, 11), Math.cos(a) * r(0.3, 1.4), r(0.9, 2.2), Math.sin(a) + 0.8, dice(), r(5, 8.5), 0.4, r(0.07, 0.14), 1) }
  for (const { a, b } of steps) for (let i = 0; i < 3; i++) list.add(b.x + r(-2, 2), b.y + 0.4, b.z + r(-1.5, 1.5), r(2.4, 4), r(-0.4, 0.4), r(0.5, 1.2), r(0, 0.8), dice(), r(1.2, 2.2), 0.4, r(0.1, 0.2), 0.25)
  // Round the foot of the wheel.
  for (let i = 0; i < 9; i++) { const [x, y, z] = onWheel(r(-0.7, 0.5), WHEEL.r + 0.3, r(-2, 2)); list.add(x, y + 0.6, z, r(2, 3.6), WHEEL.down[0] * r(0.5, 2.4), r(0.6, 1.8), WHEEL.down[2] * r(0.5, 2.4), dice(), r(1.3, 2.6), 0.35, r(0.12, 0.24), 0.8) }
  // Where it is gone over the edge.
  const e = middle(1, LONG[1])
  for (let i = 0; i < 12; i++) list.add(e.x + e.way[0] * r(6, 13) + r(-5, 5), e.y - r(12, 26), e.z + e.way[1] * r(6, 13) + r(-5, 5), r(5, 8), r(-0.5, 1.5), r(-1, 1.2), r(-0.5, 1), dice(), r(3, 6), 0.4, r(0.1, 0.22), 0.4)
  return list.done()
}
