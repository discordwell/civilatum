import { courseOf } from './course'
import { jumpAt, leapsOf, nextCase } from './bot'
import { slow } from './state'
import { PEOPLE, T } from './tuning'
import type { Input, State } from './types'

/**
 * People at the keys, for the check: what they see waits in a queue until they have reacted, they guess how long to crouch,
 * and a correction is held until the lean looks safe, for a while at least. A busy one looks away 1 to 2.5 s every 4 to 10 s,
 * keys as they were.
 */
export function person(who: keyof typeof PEOPLE, seed: number, busy = false) {
  let dice = seed * 62071
  const rand = () => {
    dice = (Math.imul(22695477, dice) + 1) >>> 0
    return dice / 4294967296
  }
  const p = PEOPLE[who]
  const delay = Math.round(p.delay * 60)
  const queue: Input[] = []
  let target = -1
  /** How wrong it is about where to jump, where it means to jump over a case, and for how many ticks it crouches. */
  let slip = 0
  let dodge = 0
  let hold = 0
  let steer = 0
  let since = 0
  let away = busy ? 240 + rand() * 360 : Infinity
  let back = 0
  let last: Input = {}
  const crouch = (k: number) => Math.round(60 * (p.hold + rand() * p.variation) * k)
  return (s: State): Input => {
    if (s.tick >= away) {
      back = s.tick + 60 + rand() * 90
      away = back + 240 + rand() * 360
    }
    if (s.fall) {
      hold = 0
      target = -1
      if (!p.fights) {
        steer = queue.length = 0
        return {}
      }
      // The key stays down until he has seen that he is up again.
      queue.push({ drive: 1, lean: steer })
      return (last = queue.length > delay ? queue.shift()! : last)
    }
    if (s.tick < back) return { ...last, jump: false }
    const lean = s.lean + s.z * 0.1
    if (steer === 0 && Math.abs(lean) > p.threshold) [steer, since] = [-Math.sign(lean), s.tick]
    else if (steer * lean > -0.05 && s.tick - since >= p.keep * 60) steer = 0
    const leaps = leapsOf(courseOf(s))
    const n = leaps.findIndex((l) => s.x < l.edge)
    const leap = leaps[n]
    if (leap && !s.air && leap.to - s.x < 9 && (n !== target || (hold <= 0 && s.speed < 0.3))) {
      // Seen for the first time, or thrown back by it: another go, with a run-up of its own.
      target = n
      hold = crouch(leap.need < 0.15 ? 0.5 : 1)
      slip = (rand() - 0.5) * p.spread * 0.6 - (leap.gap ? 0.7 : 0.1)
      // Far too soon, or over the edge with the key still down.
      if (rand() < p.lapse) slip += rand() < 0.5 ? 1.6 : -3
      dodge = 0
    }
    const off = nextCase(s)
    if (hold <= 0 && off < 7.5 && off > 5 && !s.air) {
      hold = crouch(0.6)
      // The case comes on too: where the two of them will be 2 m apart.
      dodge = s.x + ((off - 2 + (rand() - 0.5) * p.spread * 0.5) * s.speed) / (s.speed + T.cases.speed * slow(s))
    }
    const aim = dodge || (leap ? jumpAt(leap, s.speed) + slip : Infinity)
    // Once down, Space stays down for as long as they mean to crouch.
    const jump = hold > 0 && (queue.at(-1)?.jump || s.x + Math.max(0, s.speed) * ((hold + delay) / 60) >= aim)
    if (jump) hold--
    queue.push({ drive: 1, lean: steer, jump })
    last = queue.length > delay ? queue.shift()! : {}
    return last
  }
}
