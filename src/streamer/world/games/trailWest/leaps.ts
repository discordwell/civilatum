import { add, mix3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { say } from '../../ride/moments'
import type { State, V3 } from '../../types'
import { toss } from './crew'
import { FLOAT } from './float'
import type { Ox, Run } from './run'
import { squash } from './tower'
import { comes, tell } from './words'

// Oxen jump: onto the roof, onto each other, off again.

export const newOx = (no: number, where: Ox['where'], at: V3, yaw: number, d = 0, u = 0): Ox => ({
  no, where, at, yaw, t: 0, from: at, turn: 0, long: 0, goal: 'top', bend: 0, bendV: 0, press: 0, pressV: 0, d, u,
})

/** Off he goes, up onto the others. */
export function up(r: Run, s: State, i: number, long = 42 + 2 * r.tower.length): void {
  const o = r.oxen[i]!
  Object.assign(o, { where: 'leaps', t: 0, from: o.at, turn: o.yaw, long, goal: 'top' })
  say(s, 'moo', 2, o.at, r.tower.length)
}
/** And down: to a dry spot, or to his place before the wagon (`at` moves on then, see `heads`). */
export function down(r: Run, s: State, i: number, from: V3, goal: 'dry' | 'yoke' | 'bridge', at: V3): void {
  Object.assign(r.oxen[i]!, { where: 'leaps', t: 0, from, turn: s.ride.yaw, long: goal === 'dry' ? 46 : goal === 'bridge' ? 22 : 34, goal, at, bend: 0, bendV: 0, press: 0, pressV: 0 })
}

/** Where a leaping ox is on his way to `to`. */
export function flight(o: Ox, to: V3): V3 {
  const u = clamp(o.t / o.long)
  const rise = to[1] - o.from[1]
  // Up a whole tower he just makes it: higher, and he would fly behind the words.
  const high = Math.max(o.goal === 'yoke' ? 1.4 : 2.4, Math.min(rise * 0.45 + 1.6, rise * 0.28 + 2.45))
  return add(mix3(o.from, to, u), [0, 1, 0], 4 * high * u * (1 - u))
}

/** Whoever has arrived sits, stands, or pulls. */
export function land(r: Run, s: State): void {
  for (const [i, o] of r.oxen.entries()) {
    o.t++
    if (o.where !== 'leaps' || o.t < o.long) continue
    if (o.goal === 'yoke') {
      Object.assign(o, { where: 'pulls', t: 0 })
      r.team.push(i)
      say(s, 'plop', 2, o.at, 1, 'land')
      continue
    }
    if (o.goal !== 'top') {
      Object.assign(o, { where: o.goal, t: 0, yaw: o.goal === 'dry' ? o.turn : o.turn + 1.4 + 0.3 * (o.no % 3) })
      say(s, 'plop', 2, o.at, 1, 'land')
      continue
    }
    Object.assign(o, { where: 'rides', t: 0 })
    r.tower.push(i)
    r.most = Math.max(r.most, r.tower.length)
    r.best = Math.max(r.best, r.most)
    squash(r, 5)
    toss(r.pegs, 0.8)
    r.float.yv -= 1.5
    // He comes from the side, and with all his weight.
    if (o.no > 1) r.float.b += Math.sign(o.u - r.float.u) * FLOAT.lands
    say(s, 'sits', o.no === 1 ? 4 : r.tower.length > 4 ? 3 : 2, o.at, r.tower.length, 'land')
    if (o.no > 1) {
      // They come faster than he types: only the last one is still news.
      r.next = r.next.filter((text) => !text.includes('OX'))
      tell(r, s, comes(r.level, o.no, r.tower.length))
    }
  }
}
