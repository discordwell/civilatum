import { atIn } from '../../deadwatch/ending/mesh'
import type { Car, State, V3, World } from '../types'
import type { Near } from './bodies'
import type { Felt } from './carbody'
import { CARS, frameOf, G, heart } from './cars'
import { groundAt } from './ground'
import { say } from './moments'
import { putBack } from './safe'
import { waterAt } from './water'

// A car in the water swims like a dog: not well, but it always gets out. Up a bank it hauls itself. Where there is only a wall
// it pushes for a moment, goes back until nothing is over its nose, and leaps, as high as it takes. Ashore it shakes itself.

/** How deep it lies in the water. */
export const DEEP = 1
/** Ticks after the water in which it still hauls itself out; how long it pushes in vain, and how slow that is, m/s. */
const HAULS = 50, PUSHES = 28, SLOW = 1.4
/** Up the bank and back down again is in vain too: so many metres in so many ticks. Dry for this long, and it is another time. */
const ROUND = { far: 7, ticks: 150, dry: 300 }
/** It goes back this fast, for so many ticks. */
const BACK = { fast: 6, least: 10, most: 80 }
/** So far ahead of its nose it looks for ground, so high, and so much higher than that it leaps. */
const LOOKS = 5, HIGH = 24, OVER = 1.2
/** Ashore for so many ticks it shakes itself, so long, so fast (radians a tick) and so hard (radians a second), if it was in for so long. */
export const SHAKE = { after: 14, long: 34, fast: 0.85, hard: 1.5, wet: 40 }
/** So often in one place, and then nothing leads out of here. This near to the water it may still hang over its edge. */
const MOST = 3, HUNG = 5

/** Before it drives: whatever way up it went under, it comes up again like a cork. */
export function rises(w: World, c: Car): void {
  const level = waterAt(w, c.at[0], c.at[2])
  if (level === null || c.at[1] > level) return
  const mid = heart(c), under = level - mid[1] - (DEEP - CARS[c.model].heavy) - 0.5
  // Under a roof there is no water: that is a cellar.
  if (under < 0 || w.solid.ray(mid, [mid[0], level, mid[2]])) return
  c.vy += (Math.min(9, 2 + under * 4) - c.vy) * 0.14
  c.v *= 0.98
  c.side *= 0.98
}

/**
 * After it has driven. `c.bug` remembers: `wet`, `drips` the ticks it still hauls, `pushes`, `run` how long it has gone back,
 * `over` the height it leaps to and `fast` how fast it goes there, `leaps`; and `rx` `rz` `since` where it was when, `last` `lx` `lz` when and where it was in the water;
 * `soaked` how long it has been in, `shakes` the ticks it still shakes itself.
 */
export function swims(w: World, s: State, c: Car, felt: Felt, drive: number, near: readonly Near[]): void {
  const b = c.bug
  const wet = felt.wet > 0.4, way = Math.sign(drive)
  if (wet && !b.drips) say(s, 'splash', 3, c.at, Math.min(1, felt.landed / 14 + Math.abs(c.v) / 40 + 0.2))
  b.wet = wet ? 1 : 0
  if (b.shakes) {
    const age = SHAKE.long - --b.shakes
    c.spin = [c.spin[0] + Math.cos(age * SHAKE.fast) * SHAKE.hard * (b.shakes / SHAKE.long), c.spin[1], c.spin[2]]
    if (!b.shakes || c.air) delete b.shakes
  }
  const here = Math.hypot(c.at[0] - b.rx, c.at[2] - b.rz) < ROUND.far && s.tick - b.last < ROUND.dry
  const slow = !!way && !c.air && Math.hypot(c.v, c.side) < SLOW
  if (felt.wet) {
    b.soaked = (b.soaked ?? 0) + 1
    if (!here || !way) Object.assign(b, { rx: c.at[0], rz: c.at[2], since: s.tick, leaps: 0 })
    Object.assign(b, { drips: HAULS, last: s.tick, lx: c.at[0], lz: c.at[2] })
  } else if (!b.drips) return
  // Hung over the edge it is not out yet.
  else if (!(slow && Math.hypot(c.at[0] - b.lx, c.at[2] - b.lz) < HUNG) && !--b.drips) return done(b)
  else if (b.soaked > SHAKE.wet && b.drips <= HAULS - SHAKE.after && !c.air) {
    b.shakes = SHAKE.long
    b.soaked = 0
    say(s, 'shakes', 1, c.at)
  }

  if (b.over !== undefined) {
    b.drips = HAULS
    // Up along the wall, and over it.
    c.v = c.at[1] > b.over ? way * Math.max(b.fast, c.v * way) : c.v * 0.9
    if (c.at[1] > b.over || c.vy < 0 || !c.air) delete b.over
    return
  }
  if (b.run) {
    if (!way) return void delete b.run
    c.v = -way * BACK.fast
    if (++b.run > BACK.least && leaps(w, s, c, way, near) || b.run > BACK.most) delete b.run
    return
  }
  b.pushes = slow ? (b.pushes ?? 0) + 1 : 0
  if (b.pushes < PUSHES && !(wet && s.tick - b.since > ROUND.ticks)) return
  b.pushes = 0
  b.since = s.tick
  b.run = 1
  if (++b.leaps <= MOST) return
  b.leaps = 0
  done(b)
  putBack(w, s)
}

const done = (b: Car['bug']): void => ['drips', 'pushes', 'run', 'over', 'fast'].forEach((k) => delete b[k])

/** Over whatever stands in its way, be it a wall or somebody. True when nothing is over its nose, and it is off. */
function leaps(w: World, s: State, c: Car, way: number, near: readonly Near[]): boolean {
  const { wheels: [[front, , left]], hull } = CARS[c.model], over = OVER + (c.ox ? 1 : 0)
  const x = Math.cos(c.yaw) * way, z = -Math.sin(c.yaw) * way
  let top = c.at[1], far = front
  for (let d = front; d < front + LOOKS + (c.bug.run / 60) * BACK.fast; d += 0.8) for (const aside of [left, 0, -left]) {
    const y = groundAt(w, near, c.at[0] + x * d - z * aside, c.at[1] + HIGH, c.at[2] + z * d + x * aside)?.y ?? top
    if (y > top + 0.1) [top, far] = [y, d]
  }
  const f = frameOf(c), up = top + over - c.at[1]
  for (const [hx, hy, hz, r] of hull) for (const more of [0, r]) {
    const p = atIn(f, [hx + more * way, hy, hz])
    if (w.solid.ray(p, [p[0], p[1] + up, p[2]] as V3)) return false
  }
  c.bug.over = top + 0.2
  // As long as it is up there, it goes that far and stands on it.
  c.bug.fast = Math.max(5 + front * 1.2, (far + 1.5) / (2 * Math.sqrt((2 * (over - 0.2)) / G)))
  c.vy = Math.sqrt(2 * G * up)
  c.air = 1
  say(s, 'leap', 3, c.at, Math.min(1, (top - c.at[1]) / 10))
  return true
}
