// What has come off the roof: it bounces down the road behind them, is grey, is gone. What the storm takes flies into its mouth.
import { add, atIn, stamp, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { thing, THINGS, type ThingId } from '../../places/exit/luggage'
import type { World } from '../../types'
import type { Dropped, Trip } from './state'

const DT = 1 / 60, G = 16
export function drop(r: Trip, id: string, at: V3, v: V3, tick: number, eaten = 0) {
  const k = id.length + r.dropped.length
  r.dropped.push({ id, at, v, turn: [0, 0, 0], spin: [Math.sin(k * 3) * 5, Math.cos(k) * 3, Math.cos(k * 2) * 6], tick, eaten })
  r.gone.push(id)
  if (r.dropped.length > 14) r.dropped.shift()
}

export function stepDropped(r: Trip, w: World, tick: number) {
  for (const d of r.dropped) {
    if (d.eaten) continue
    const half = Math.min(...THINGS[d.id as ThingId].size) / 2
    d.v = [d.v[0] * 0.998, d.v[1] - G * DT, d.v[2] * 0.998]
    d.at = add(d.at, d.v, DT)
    d.turn = add(d.turn, d.spin, DT)
    const g = w.solid.under(d.at[0], d.at[1] + 1.5, d.at[2])
    if (g && d.at[1] < g.y + half) {
      const hard = -d.v[1]
      d.at = [d.at[0], g.y + half, d.at[2]]
      d.v = [d.v[0] * 0.74, hard > 2 ? hard * 0.42 : 0, d.v[2] * 0.74]
      const slow = hard > 2 ? 0.8 : 0.86
      d.spin = [d.spin[0] * slow, d.spin[1] * slow, d.spin[2] * slow]
      // It comes to lie on one of its sides.
      if (hard <= 2) d.turn = [d.turn[0] + (flat(d.turn[0]) - d.turn[0]) * 0.16, d.turn[1], d.turn[2] + (flat(d.turn[2]) - d.turn[2]) * 0.16]
    }
  }
  r.dropped = r.dropped.filter((d) => (d.eaten ? tick - d.eaten < 40 : d.at[1] > -70 && tick - d.tick < 60 * 40))
}
const flat = (a: number) => Math.round(a / (Math.PI / 2)) * (Math.PI / 2)

/** `mouth`: where the storm's head is, if it is there. */
export function drawDropped(s: Sink, r: Trip, mouth: V3 | null, tick: number) {
  for (const d of r.dropped) {
    const id = d.id as ThingId, on = id === 'lamp' ? 1 : undefined
    const { size } = THINGS[id]
    let k = 1, at = d.at
    if (d.eaten) {
      const u = Math.min(1, (tick - d.eaten) / 34)
      if (mouth) at = [0, 1, 2].map((i) => d.at[i]! + (mouth[i]! - d.at[i]!) * u * u + (i === 1 ? Math.sin(u * Math.PI) * 2.2 : 0)) as unknown as V3
      k = 1 - 0.75 * u * u
    }
    const f: Frame = turned(at, d.turn[1], d.turn[0], d.turn[2])
    const o = atIn(f, [0, (-size[1] / 2) * k, 0])
    stamp(s, thing(id, on), { o, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k, f.y[1] * k, f.y[2] * k], z: [f.z[0] * k, f.z[1] * k, f.z[2] * k] })
  }
}
