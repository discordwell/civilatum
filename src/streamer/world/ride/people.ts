import type { Input, State, Wheel } from '../types'
import type { Leap } from './park'
import { DT, wrap } from './tuning'

// Scripted people at the keys, for the check: what they see waits in a queue until they have reacted; they press a key a
// little too late and hold it a little too long; they guess when to jump. A busy one looks away 1 to 2.5 s now and then, keys
// as they were, or with his hands off. `eyes`: what a place gives them to see, how far they want to turn to the right (places/heap/way/hands.ts).

export const PEOPLE = {
  /** `aim`: how far off he lets it get before he steers. `keep`: how long he presses at least. `slip`: how wrong a jump is, in metres. */
  beginner: { delay: 0.45, aim: 0.24, keep: 0.22, slip: 2.6, brakes: 0.25, blind: 0.3, pumps: false },
  average: { delay: 0.23, aim: 0.14, keep: 0.1, slip: 1.3, brakes: 0.75, blind: 0.06, pumps: false },
  /** He has found out that standing up out of a bend pushes: where it goes straight on he swings to and fro, or jumps and kicks the cheese round. And he slows down in time. */
  good: { delay: 0.14, aim: 0.09, keep: 0.05, slip: 0.4, brakes: 0.75, blind: 0.02, pumps: true },
} as const
export type Who = keyof typeof PEOPLE

export interface Route { points: readonly (readonly [number, number])[]; leaps: readonly Leap[]; loop: boolean }
export interface Person { (s: State): Input; at: number; laps: number }

export function person(who: Who, seed: number, route: Route, busy: false | 'keeps' | 'lets go' = false, eyes?: (s: State) => number | null): Person {
  const p = PEOPLE[who]
  let n = (seed * 62071 + 11) >>> 0
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  const queue: Input[] = []
  const delay = Math.round(p.delay / DT)
  let [steer, since, away, back, crouch] = [0, 0, busy ? 240 + dice() * 300 : Infinity, 0, 0]
  let slip = 0
  let leap = -1
  let sees = 0
  let swing = 1
  let trick = 0
  let last: Input = {}
  const me = ((s: State): Input => {
    const r = s.ride as Wheel
    if (s.tick >= away) {
      back = s.tick + 60 + dice() * 90
      away = back + 240 + dice() * 360
    }
    if (s.fall) {
      steer = crouch = trick = queue.length = 0
      return {}
    }
    const target = route.points[me.at]!
    const before = route.points[(me.at + route.points.length - 1) % route.points.length]!
    const along = [target[0] - before[0], target[1] - before[1]] as const
    const left = [target[0] - r.at[0], target[1] - r.at[2]] as const
    if (Math.hypot(...left) < 2.5 || (along[0] * left[0] + along[1] * left[1] < 0 && Math.hypot(...left) < 12)) {
      me.at++
      if (me.at >= route.points.length) {
        me.at = route.loop ? 0 : route.points.length - 1
        me.laps++
      }
    }
    if (s.tick < back) return (last = busy === 'lets go' ? {} : { ...last, jump: false })
    const v = Math.abs(r.v)
    // Where he looks: a bit further along the way.
    const next = route.points[(me.at + 1) % route.points.length]!
    const far = Math.hypot(...left)
    const u = Math.max(0, 1 - far / (3 + v * 0.7))
    const aim = [left[0] + (next[0] - target[0]) * u * 0.5, left[1] + (next[1] - target[1]) * u * 0.5] as const
    const off = eyes?.(s) ?? -wrap(Math.atan2(-aim[1], aim[0]) - r.yaw)
    const falls = r.trouble > 0
    if (falls && !sees) sees = dice() < p.blind ? 2 : 1
    if (!falls) sees = 0
    if (falls && sees === 1) [steer, since] = [-Math.sign(r.lean), s.tick]
    else if (!steer && Math.abs(off) > p.aim) [steer, since] = [Math.sign(off), s.tick]
    // He lets go a little before he points there: how much, he has to guess.
    else if (steer && s.tick - since > p.keep / DT && off * steer < Math.abs(r.lean) * (who === 'beginner' ? 0.35 : 0.6)) steer = 0
    // The next gap, when he is on the way to it.
    const i = route.leaps.findIndex((l) => {
      const [dx, dz] = [l.from[0] - r.at[0], l.from[1] - r.at[2]]
      const [gx, gz] = [l.to[0] - l.from[0], l.to[1] - l.from[1]]
      const g = Math.hypot(gx, gz)
      const d = (dx * gx + dz * gz) / g
      return d > -1 && d < 12 && Math.abs(dx * gz - dz * gx) / g < 3 && r.at[1] > 1
    })
    const leaping = i >= 0
    // How sharply the way bends there: radians a metre.
    const bends = Math.abs(wrap(Math.atan2(target[1] - next[1], next[0] - target[0]) - Math.atan2(-along[1], along[0]))) / Math.max(1, Math.hypot(next[0] - target[0], next[1] - target[1]))
    const free = p.pumps && !falls && !eyes && bends < 0.03
    // Every now and then a big jump, and in it he presses Space once more.
    if (trick > 0 || (free && !leaping && v > 6 && far > 6 && bends < 0.012 && Math.abs(off) < 0.12 && Math.abs(r.lean) < 0.15 && dice() < 0.02)) trick = trick > 58 ? 0 : trick + 1
    if (free && !trick && v > 5 && Math.abs(off) < 0.45) {
      if (r.lean * swing > 0.5 || off * swing < -0.3) swing = -swing
      steer = swing
    }
    // And out of every bend he pulls himself up, instead of waiting for it.
    const up = p.pumps && !falls && !eyes && !steer && v > 4 && Math.abs(r.lean) > 0.2 ? -Math.sign(r.lean) : 0
    const slow = Math.abs(off) > 0.8 && v > 4 && p.brakes > 0.5
    let jump = false
    if (i >= 0) {
      const l = route.leaps[i]!
      const [gx, gz] = [l.to[0] - l.from[0], l.to[1] - l.from[1]]
      const d = ((l.from[0] - r.at[0]) * gx + (l.from[1] - r.at[2]) * gz) / Math.hypot(gx, gz)
      if (i !== leap) {
        leap = i
        slip = (dice() - 0.5) * p.slip + 0.5
        crouch = l.need === 'tap' ? 10 : 34
      }
      jump = d - v * p.delay < slip + v * crouch * DT && d - v * p.delay > slip
    } else leap = -1
    jump ||= (trick > 0 && trick <= 31) || (trick > 44 && trick <= 48)
    queue.push({ drive: slow ? 0 : 1, lean: steer || up, jump })
    last = queue.length > delay ? queue.shift()! : last
    return last
  }) as Person
  me.at = 0
  me.laps = 0
  return me
}
