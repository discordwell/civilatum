import { atIn, Sink, stamp, turned } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import type { Actor, Car } from '../../types'
import { PLATE } from './lanes'
import { behind, board, front, pen, PEN, sheet, stroke, tape, type Outline, type Point } from './paper'

// Traffic: four cars cut out of cardboard cross all three lanes at x = 0. They have no motors either. Honk, and they wait.

export const TRAFFIC = 'traffic'
const DT = 1 / 60, SPEED = 7, WAITS = 150, LIES = 210
const [FROM, TO] = [PLATE.z - PLATE.rz - 6, PLATE.z + PLATE.rz + 6]
const SPACE = (TO - FROM) / 4

/** Where it is, how fast; over how far, how fast, which way; and until when it lies. */
type One = [z: number, v: number, over: number, fast: number, way: number, up: number]
export interface Traffic { all: One[]; waits: number }

export const trafficActor = (): Actor<Traffic> => ({
  id: TRAFFIC, at: [0, PLATE.top, PLATE.z], wakes: 400, seen: 400,
  begin: () => ({ all: [0, 1, 2, 3].map((k): One => [FROM + (k + 0.3) * SPACE, SPEED, 0, 0, 1, 0]), waits: 0 }),
  step(me, s) {
    const car = s.ride as Car
    me.all.forEach((one, k) => {
      const down = one[4] !== 0 && one[5] > s.tick
      const next = me.all[(k + 1) % 4]!
      const room = (next[0] - one[0] + (TO - FROM)) % (TO - FROM)
      // It waits when somebody honks, and behind one that lies there.
      const want = down || me.waits > s.tick ? 0 : room < 10 ? next[1] : SPEED
      one[1] += (want - one[1]) * 0.09
      one[0] += one[1] * DT
      if (one[0] > TO) one[0] -= TO - FROM
      if (down) {
        if (one[2] === Math.PI / 2) return
        one[3] += Math.sin(one[2] + 0.1) * 9 * DT
        one[2] = Math.min(Math.PI / 2, one[2] + one[3] * DT)
        if (one[2] === Math.PI / 2) {
          say(s, 'fwap', 1, [0, PLATE.top, one[0]], 0.4, 'traffic')
        }
      } else if (one[2]) {
        // Somebody puts it up again.
        one[2] = Math.max(0, one[2] - 2.4 * DT)
        one[3] = 0
      }
      if (down || one[2] > 0.4 || s.fall) return
      if (Math.abs(car.at[2] - one[0]) < 4.6 && Math.abs(car.at[0]) < 3.4 && car.at[1] < PLATE.top + 2) {
        one[3] = 2.5
        one[4] = car.v * Math.cos(car.yaw) >= 0 ? 1 : -1
        one[5] = s.tick + LIES
        car.v *= 0.7
        say(s, 'bump', 2, [0, PLATE.top + 1, one[0]], 0.4)
      }
    })
  },
  heard(me, s) { me.waits = s.tick + WAITS },
  draw(me, sink, s) {
    me.all.forEach(([z, v, over, , way], k) => {
      const bob = Math.sin(s.tick * 0.4 + k * 2) * 0.05 * Math.min(1, v / 3)
      stamp(sink, drawn(k), turned([0, PLATE.top + 0.05 + bob, z], 0, bob * 0.4, -over * way))
    })
  },
})

const SHAPE: Outline = [[-3.1, 0.55], [-2.5, 0.55], [-2.3, 0.1], [-1.7, -0.02], [-1.1, 0.1], [-0.95, 0.55], [0.95, 0.55], [1.1, 0.1], [1.7, -0.02], [2.3, 0.1], [2.5, 0.55], [3.1, 0.6], [3.05, 1.5], [1.9, 1.7], [1.2, 2.75],
  [-1.6, 2.8], [-2.3, 1.75], [-3.05, 1.6]]
const parts: Sink[] = []
/** It looks along x, so one sees its side from the lanes; it drives to the left of whoever drives east. */
function drawn(k: number): Sink {
  if (parts[k]) return parts[k]
  const s = (parts[k] = new Sink())
  const f = turned([0, 0, 0], 0)
  sheet(s, f, SHAPE, 0.22, board(k * 3 + 1))
  for (const [g, x] of [[front(f, 0, 0, 0.22), 1], [behind(f, 0, 0, 0.22), -1]] as const) {
    pen(s, { ...g, o: atIn(g, [0, 1.12, 0]) }, 'CAR', { high: 0.95, seed: k + x + 3 })
    for (const c of [-1.7, 1.7]) stroke(s, g, Array.from({ length: 13 }, (_, i): Point => [c + Math.cos(i * 0.524) * 0.5, 0.55 + Math.sin(i * 0.524) * 0.5]), 0.07, PEN)
    stroke(s, g, [[-1.75, 1.85], [-1.35, 2.5], [-0.1, 2.5], [-0.1, 1.85], [-1.75, 1.85]], 0.05, PEN)
    stroke(s, g, [[0.15, 1.85], [0.15, 2.5], [1.05, 2.45], [1.5, 1.85], [0.15, 1.85]], 0.05, PEN)
    tape(s, g, x * 2.5, 1.3, 0.8, 0.22, 0.4)
  }
  return s
}
