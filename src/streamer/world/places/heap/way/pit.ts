import { box, hex, rod, stamp, Sink, turned, within } from '../../../../deadwatch/ending/mesh'
import { tyre } from '../../../../roll/props'
import { duck, racer } from '../../../cast'
import type { Frame, V3 } from '../../../types'

// Who throws the tyres: a duck changes the wheels of the car that lies here. He has been at it for a while. Each one he takes off goes over his shoulder,
// without looking.

const T = { reaches: 0.35, turns: 0.6, throws: 0.78 }
const steel = hex(0x9ab0c9), red = hex(0xef273a)
let made: Sink | null = null
const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
/**
 * The duck and his car. `f` faces down the road, to whoever comes; the car stands behind him. `u`: 0 he has just thrown one, 1 he throws the next. `him`: somebody
 * stands right before him, and he has the next one in the air: `stops`.
 */
export function pitStop(s: Sink, f: Frame, u: number, stops: number, him: V3, t: number): void {
  // Up on a jack, its bonnet to the mountain, and never the same wheel missing twice.
  const car = within(f, turned([-2.6, 0.75, 0.3], Math.PI / 2, 0, 0.06))
  racer(s, car, { hit: 0.3 })
  rod(s, within(f, turned([-2.6, 0, 1.2], 0)).o, within(f, turned([-2.6, 0.9, 1.2], 0)).o, 0.22, red, 1, 8)
  box(s, within(f, turned([-2.6, 0.1, 1.2], 0)), [0.6, 0.1, 0.5], steel, 1)
  // He bends to the car, comes up with a wheel, and over his shoulder it goes.
  const [down, up, off] = [ease(u / T.reaches), ease((u - T.reaches) / (T.turns - T.reaches)), ease((u - T.throws) / (1 - T.throws))]
  const back = Math.PI * (1 - stops)
  const bends = (down - up) * (1 - stops)
  const g = within(f, turned([0, 0.02 + 0.06 * Math.abs(Math.sin(t * 7)) * (1 - stops), 0], back, 0, -0.35 * bends))
  const size = 1.5
  const mine: Frame = { o: g.o, x: [g.x[0] * size, g.x[1] * size, g.x[2] * size], y: [g.y[0] * size, g.y[1] * size, g.y[2] * size], z: [g.z[0] * size, g.z[1] * size, g.z[2] * size] }
  duck(s, mine, { style: 5, nod: stops ? 0 : 0.5 * bends, flap: Math.max(up - off, stops), target: stops > 0.5 ? him : undefined, quack: stops * (0.5 + 0.5 * Math.sin(t * 20)) * 0.4 })
  if (up <= 0 && !stops) return
  if (!made) tyre((made = new Sink()))
  // Over his head, in both wings.
  const high = stops ? 1 : up
  const o = within(f, turned([-1.2 * (1 - high) - 0.1, 0.6 + 2.35 * high + (stops ? 0.1 * Math.sin(t * 9) : 0), 0], 0)).o
  if (off < 0.5) stamp(s, made, { o, x: f.x, y: f.y, z: f.z }, 1.1)
}
