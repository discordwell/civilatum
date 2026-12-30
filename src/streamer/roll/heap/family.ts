import { dice } from '../../deadwatch/ending/mesh'
import { missed } from '../arcs'
import { courseOf } from '../course'
import { ease } from '../math'
import { stand } from '../model'
import { dogHead, driver, grandma, stationWagon, suitcase } from '../props/family'
import { Distant } from '../props/kit'
import { at } from '../toys'
import { STUFF, type Shot, type State } from '../types'
import { lying, profile, slab, streak, type Part } from './draw'
import { fit, model, put, toy } from './fit'

const bags: Float32Array[] = []
let paws: Float32Array, face: Float32Array
const poses: Float32Array[][] = [[], []]
/** How pale the station wagon is, 0 to 1: up from the storm it is behind him, and in the long fall he comes past it. */
export const passed = ({ fall: f }: State, { aim }: Shot) =>
  ease((aim[1] - 18) / 3) * (f && missed(f) ? 1 - ease((f.time - f.hang) / 0.5) : 1)

/** Where Grandma sits: along the way, over it, across it, and how far she has turned to us. */
export const ROOF = { x: 208.15, up: 5.15, z: 0.91, yaw: -0.69 }

export const family: Part = {
  id: 'family',
  way(m, c, a, b, i) {
    if (a >= 205) return
    slab(m, c, a, b, -2.2, 2.2, 0, 0.52, 0xf2c88b, 0xb46a44, STUFF.wood)
    for (const side of [-1, 1]) {
      const z = side * 2.04
      const k = 0.18 + dice(i + side) * 0.16
      slab(m, c, a, b, z - k, z + k, 0.019, 0.24, i % 4 ? 0x90c84f : 0xa8d45d, 0x548451, STUFF.grass)
      streak(m, c, a, side * (0.35 + dice(i + 31)), 0.61, 0.084, 0xd79b66)
      if (i % 3) streak(m, c, a, z, 0.7, 0.08, 0xd8eb76, 0.03)
    }
  },
  things: {
    suitcase: { draw(m, _f, t, l, s) {
      if (l.gone) return
      const n = s.things.indexOf(l) % 3
      const mesh = bags[n] ??= model(q => suitcase(q, undefined, n))
      const h = [0.548, 0.744, 0.39][n] * 0.79
      const f = lying(courseOf(s), t.x + l.x, h + l.y, l.z)
      const yaw = l.vy ? l.a : l.va ? (s.tick - l.hit) * l.va / 60 : 0
      const b = at(f, [0, 0, 0], yaw - 0.84, 0, l.vy ? l.a : 0)
      toy(m, mesh, at(b, [0, -h, 0]), 0.79)
    } },
    wagon: { still: true, draw(m, _f, t, _l, s) {
      const c = courseOf(s)
      const body = model(q => stationWagon(q, undefined, 1), m instanceof Distant)
      put(m, fit(c, t.x + t.long / 2, body,
        (x, y, z) => [x * t.long / 7.72, y - 1.48 + 1.55 * ease((y - 1.55) / 4.08), z * 1.22]))
      profile(t, (a, b, h, end, i, closed) => {
        const bonnet = i >= 10
        const seat = i === 4 || i === 8
        // A little wider than the seats, whose sides go down into it.
        slab(m, c, a, b, -2.21, 2.21, -0.01, 0.97, 0x098285, 0x099292, STUFF.cloth, -0.01, closed)
        slab(m, c, a, b, 2.21, 2.23, -0.17, 0.45, 0xe8a045, 0x8d422d, STUFF.cloth, -0.17, closed)
        if (!(m instanceof Distant)) slab(m, c, a, b, 2.23, 2.25, -0.19,
          0.043, 0xffd490, 0xffd490, STUFF.cloth, -0.19, closed)
        if (!(m instanceof Distant)) slab(m, c, a, b, 2.23, 2.25, -0.56,
          0.043, 0xffd490, 0xffd490, STUFF.cloth, -0.56, closed)
        slab(m, c, a, b, -2.2, 2.2, h, Math.max(h, end) + 0.04,
          bonnet ? 0x21b7ad : seat ? 0xffbd43 : 0xf27331,
          bonnet ? 0x097f87 : 0xc2382f, seat ? STUFF.cloth : STUFF.metal, end, closed)
      })
    } },
    grandma: { draw(m, _f, _t, _l, s) {
      const under = ease(1 - Math.abs(s.x - 209) / 3.4)
      const f = stand(courseOf(s), ROOF.x, ROOF.up, ROOF.z, ROOF.yaw)
      // Only the arm and feet change. Blend neighbouring poses in place, including the striped socks.
      const wave = Math.sin(s.tick / 7)
      const a = 1 + Math.min(0, Math.sign(wave))
      const pose = (k: number, i: number) => poses[k][i] ??= model(q => grandma(q, f, 0.29 + 0.35 * i, k))
      const first = m.n
      put(m, pose(0, a), pose(0, a + 1), Math.abs(wave))
      if (under) {
        const lo = pose(1, a), hi = pose(1, a + 1)
        for (let i = 0; i < lo.length; i++) {
          const up = lo[i] + Math.abs(wave) * (hi[i] - lo[i])
          m.data[first + i] += under * (up - m.data[first + i])
        }
      }
    } },
    dog: { draw(m, _f, t, _l, s) {
      const f = stand(courseOf(s), 210.32, 0.76, t.z)
      const look = 1 - ease((s.x - 207) / 6)
      toy(m, paws ??= model(driver), f)
      toy(m, face ??= model(dogHead), at(f, [0.1, 1.4, 0], -0.47 - 2.03 * look, 0.32 * look))
    } },
  },
}
