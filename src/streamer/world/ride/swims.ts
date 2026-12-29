import type { Car, State, World } from '../types'
import type { Felt } from './carbody'
import { CARS, G } from './cars'
import { say } from './moments'
import { putBack } from './safe'

// A car in the water swims like a dog: not well, but it always gets out. Up a bank it hauls itself. Where there is only a wall
// it pushes for a moment, takes a few steps back, and leaps, as high as it takes.

/** Ticks after the water in which it still hauls itself out; how long it pushes in vain, and how slow that is, m/s; how long it goes back, and how fast. */
const HAULS = 50, PUSHES = 28, SLOW = 1.4, BACK = 20, BACKS = 6
/** So far ahead of its nose it looks for ground, so high, and so much higher than that it leaps. */
const LOOKS = 5, HIGH = 24, OVER = 1.1
/** So often in a row, and then nothing leads out of here. */
const MOST = 4

/** After it has driven. `c.bug` remembers: `wet`, `drips` the ticks it still hauls, `pushes`, `run` the ticks it goes back, `over` the height it leaps to, `leaps`. */
export function swims(w: World, s: State, c: Car, felt: Felt, drive: number): void {
  const b = c.bug
  const wet = felt.wet > 0.4
  if (wet && !b.drips) say(s, 'splash', 3, c.at, Math.min(1, felt.landed / 14 + Math.abs(c.v) / 40 + 0.2))
  b.wet = wet ? 1 : 0
  if (felt.wet) b.drips = HAULS
  else if (b.drips) b.drips--
  if (!b.drips) return void ['drips', 'pushes', 'run', 'leaps', 'over'].forEach((k) => delete b[k])

  const [front] = CARS[c.model].wheels[0]
  const way = Math.sign(drive), x = Math.cos(c.yaw) * way, z = -Math.sin(c.yaw) * way
  if (b.over !== undefined) {
    b.drips = HAULS
    // Up along the wall, and over it: the longer it is, the faster.
    if (c.at[1] > b.over) c.v = way * Math.max(5 + front * 1.2, c.v * way)
    if (c.vy < 0 || !c.air) delete b.over
    return
  }
  if (b.run) {
    c.v = -way * BACKS
    if (--b.run) return
    let top = c.at[1]
    for (let d = front; d < front + LOOKS; d += 0.8) top = Math.max(top, w.solid.under(c.at[0] + x * d, c.at[1] + HIGH, c.at[2] + z * d)?.y ?? top)
    b.over = top + 0.2
    c.vy = Math.sqrt(2 * G * (top + OVER - c.at[1]))
    c.air = 1
    return say(s, 'leap', 3, c.at, Math.min(1, (top - c.at[1]) / 10))
  }
  b.pushes = drive && !c.air && Math.hypot(c.v, c.side) < SLOW ? (b.pushes ?? 0) + 1 : 0
  if (b.pushes < PUSHES) return
  b.pushes = 0
  b.leaps = (b.leaps ?? 0) + 1
  b.run = BACK
  if (b.leaps <= MOST) return
  b.drips = 0
  putBack(w, s)
}
