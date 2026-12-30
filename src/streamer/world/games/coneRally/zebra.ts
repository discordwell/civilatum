import { mul, turned } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { duckling, mother } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { say } from '../../ride/moments'
import type { Actor, State, V3 } from '../../types'
import { along, pointAt, yawAt } from './course'
import type { Track } from './cups'
import { fieldOf } from './field'
import type { Rally } from './state'

// A mother duck and five ducklings cross the road before the last lap, and all who race wait. She is a wall and notices
// nothing. One can hop over the small ones.

const ROW = {
  /** Metres from her to the first, and from one to the next; and how fast she goes. */
  first: 1.7, next: 1.25, pace: 3.1,
  /** She waits so far from the middle, on the left, and stops as far on the other side. */
  from: -10.5, to: 15.5,
  /** They set out so many seconds before whoever leads is there: he finds them in the middle of the road, and comes out of the bend faster than he is in it. */
  calls: 3.8, faster: 6,
}
export interface Mothers {
  /** The tick they set out, 0 before; and how far across she is, metres right of the middle. */
  went: number
  at: number
  /** The tick at which each small one was run over, 0 if it was not. */
  flat: number[]
  hopped: boolean
}
export const FAMILY = 'race.family'
export const familyOf = (s: State): Mothers | undefined => s.cast[FAMILY] as Mothers | undefined

/** Are they on the road? Then whoever races waits. */
export const crossing = (s: State, t: Track): boolean => {
  const m = familyOf(s)
  if (!m?.went) return false
  const last = m.at - ROW.first - ROW.next * 4
  return last < along(t, t.half, t.zebra) + 0.4
}

/** Metres to where duck number `i` of those who wait has to stand, two and two. */
export const QUEUE = { front: 5.4, row: 6, side: 2.9 }

const chickAt = (m: Mothers, i: number) => m.at - ROW.first - i * ROW.next

/** `land`: how high the ground is there, for they wait in the grass. */
export const family = (t: Track, land: (x: number, z: number) => number): Actor<Mothers> => {
  const spotOf = (off: number): V3 => {
    const [x, , z] = pointAt(t, t.zebra, off)
    return [x, land(x, z), z]
  }
  return {
    id: FAMILY, at: [177, 6, 89], wakes: 1e4, seen: 320,
    begin: () => ({ went: 0, at: ROW.from, flat: [0, 0, 0, 0, 0], hopped: false }),
    step(m, s) {
      const r = s.game as Rally | null
      if (!r?.go) return
      const him = s.ride
      if (!m.went) {
        const at = (t.laps - 1) * t.long + (t.zebra > t.long / 2 ? t.zebra - t.long : t.zebra)
        if (![{ gone: r.done ? 0 : r.gone, car: him }, ...fieldOf(s).ducks].some(({ gone, car }) => gone > at - (Math.max(8, car.v) + ROW.faster) * ROW.calls)) return
        m.went = s.tick
        say(s, 'mother', 3, spotOf(0), 1, 'quack')
      }
      if (m.at < ROW.to) m.at += ROW.pace / 60
      if (him.kind !== 'car') return
      // Under his wheels a small one lies down flat, and gets up again behind him.
      const c = Math.cos(him.yaw), q = Math.sin(him.yaw)
      for (let i = 0; i < 5; i++) {
        const [x, y, z] = spotOf(chickAt(m, i)), dx = x - him.at[0], dz = z - him.at[2]
        if (Math.abs(dx * c - dz * q) > 2.3 || Math.abs(dx * q + dz * c) > 1.5) continue
        if (him.at[1] > y + 0.55) {
          if (!m.hopped) say(s, 'hopOver', 4, him.at, 1, 'save')
          m.hopped = true
        } else if (Math.abs(him.v) > 1 && (!m.flat[i] || s.tick > m.flat[i] + 90)) {
          m.flat[i] = s.tick
          say(s, 'duckling', 2, [x, y, z], (i + 1) / 5, 'quack')
        }
      }
    },
    // She does not give, and has not noticed.
    body(m) {
      const [x, y, z] = spotOf(m.at)
      return [{ shape: 'post', f: turned([x, y + 1.2, z], yawAt(t, t.zebra)), half: [0.95, 1.5, 0.95], floor: 'rubber', bounce: 0.5 }]
    },
    draw(m, sink, s, shot) {
      const yaw = yawAt(t, t.zebra) - Math.PI / 2, walks = m.went && m.at < ROW.to, him = s.ride.at
      const step = m.at * 0.62
      const far = Math.hypot(shot.at[0] - him[0], shot.at[2] - him[2]) > 90 ? 1 : 0
      // Waiting she looks left and right; on the other side she turns round and counts.
      const counts = m.went && !walks ? clamp((s.tick - m.went) / 60 - 7.4) : 0
      mother(sink, turned(spotOf(m.at), yaw + counts * Math.PI * 0.8), { step: walks ? step : 0, look: walks ? 0 : Math.sin(s.tick / 34) * 0.9, call: counts * (Math.sin(s.tick * 0.35) > 0 ? 1 : 0), far, live: lives(s, m, 0) })
      for (let i = 0; i < 5; i++) {
        const lies = m.flat[i] ? (s.tick - m.flat[i]) / 60 : 9
        const f = turned(spotOf(chickAt(m, i)), yaw)
        const high = lies < 0.9 ? 0.1 : lies < 1.15 ? 0.1 + 1.35 * ease((lies - 0.9) / 0.25) : 1 + 0.45 * Math.max(0, 1 - (lies - 1.15) / 0.3)
        const wide = lies < 0.9 ? 1.5 : 1
        duckling(sink, { o: f.o, x: mul(f.x, wide), y: mul(f.y, high), z: mul(f.z, wide) }, { index: i + 1, step: walks ? step : 0, jump: walks ? 0.35 : 0, look: walks ? 0.1 : Math.sin(s.tick / 20 + i) * 0.6, far, live: lives(s, m, i + 1) })
      }
    },
  }
}
