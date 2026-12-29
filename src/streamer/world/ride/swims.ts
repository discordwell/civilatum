import { atIn } from '../../deadwatch/ending/mesh'
import type { Car, State, V3, World } from '../types'
import type { Felt } from './carbody'
import { CARS, frameOf, G } from './cars'
import { say } from './moments'
import { putBack } from './safe'

// A car in the water swims like a dog: not well, but it always gets out. Up a bank it hauls itself. Where there is only a wall
// it pushes for a moment, goes back until nothing is over its nose, and leaps, as high as it takes.

/** Ticks after the water in which it still hauls itself out; how long it pushes in vain, and how slow that is, m/s. */
const HAULS = 50, PUSHES = 28, SLOW = 1.4
/** Up the bank and back down again is in vain too: so many metres in so many ticks. Dry for this long, and it is another time. */
const ROUND = { far: 7, ticks: 150, dry: 300 }
/** It goes back this fast, for so many ticks. */
const BACK = { fast: 6, least: 10, most: 80 }
/** So far ahead of its nose it looks for ground, so high, and so much higher than that it leaps. */
const LOOKS = 5, HIGH = 24, OVER = 1.1
/** So often in a row, and then nothing leads out of here. */
const MOST = 3

/**
 * After it has driven. `c.bug` remembers: `wet`, `drips` the ticks it still hauls, `pushes`, `run` how long it has gone back,
 * `over` the height it leaps to and `fast` how fast it goes there, `leaps`; and `rx` `rz` `since` where it was when, `last` when it was in the water.
 */
export function swims(w: World, s: State, c: Car, felt: Felt, drive: number): void {
  const b = c.bug
  const wet = felt.wet > 0.4, way = Math.sign(drive)
  if (wet && !b.drips) say(s, 'splash', 3, c.at, Math.min(1, felt.landed / 14 + Math.abs(c.v) / 40 + 0.2))
  b.wet = wet ? 1 : 0
  if (felt.wet) {
    const here = Math.hypot(c.at[0] - b.rx, c.at[2] - b.rz) < ROUND.far && s.tick - b.last < ROUND.dry
    if (!here || !way) Object.assign(b, { rx: c.at[0], rz: c.at[2], since: s.tick })
    b.drips = HAULS
    b.last = s.tick
  } else if (!b.drips) return
  else if (!--b.drips) return done(b)

  if (b.over !== undefined) {
    b.drips = HAULS
    // Up along the wall, and over it.
    c.v = c.at[1] > b.over ? way * Math.max(b.fast, c.v * way) : c.v * 0.9
    if (c.vy < 0 || !c.air) delete b.over
    return
  }
  if (b.run) {
    if (!way) return void delete b.run
    c.v = -way * BACK.fast
    if (++b.run > BACK.least && leaps(w, s, c, way) || b.run > BACK.most) delete b.run
    return
  }
  b.pushes = way && !c.air && Math.hypot(c.v, c.side) < SLOW ? (b.pushes ?? 0) + 1 : 0
  if (b.pushes < PUSHES && !(wet && s.tick - b.since > ROUND.ticks)) return
  b.pushes = 0
  b.since = s.tick
  b.run = 1
  b.leaps = (b.leaps ?? 0) + 1
  if (b.leaps <= MOST) return
  done(b)
  putBack(w, s)
}

const done = (b: Car['bug']): void => ['drips', 'pushes', 'run', 'leaps', 'over', 'fast'].forEach((k) => delete b[k])

/** True when nothing was in the way, and it is off. */
function leaps(w: World, s: State, c: Car, way: number): boolean {
  const { wheels: [[front]], hull } = CARS[c.model]
  const x = Math.cos(c.yaw) * way, z = -Math.sin(c.yaw) * way
  let top = c.at[1], far = front
  for (let d = front; d < front + LOOKS + (c.bug.run / 60) * BACK.fast; d += 0.8) {
    const y = w.solid.under(c.at[0] + x * d, c.at[1] + HIGH, c.at[2] + z * d)?.y ?? top
    if (y > top + 0.1) [top, far] = [y, d]
  }
  const f = frameOf(c), up = top + OVER - c.at[1]
  for (const [hx, hy, hz, r] of hull) for (const more of [0, r]) {
    const p = atIn(f, [hx + more * way, hy, hz])
    if (w.solid.ray(p, [p[0], p[1] + up, p[2]] as V3)) return false
  }
  c.bug.over = top + 0.2
  // As long as it is up there, it goes that far and stands on it.
  c.bug.fast = Math.max(5 + front * 1.2, (far + 1.5) / (2 * Math.sqrt((2 * (OVER - 0.2)) / G)))
  c.vy = Math.sqrt(2 * G * up)
  c.air = 1
  say(s, 'leap', 3, c.at, Math.min(1, (top - c.at[1]) / 10))
  return true
}
