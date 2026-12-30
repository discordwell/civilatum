import { atIn, dice, hex, rod, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF } from '../../world/types'
import { courseOf } from '../course'
import { ease } from '../math'
import { stand } from '../model'
import { dogHead, driver, grandma, stationWagon, suitcase } from '../props/family'
import { Distant, lathe } from '../props/kit'
import { at } from '../toys'
import type { Course } from '../types'
import { lying, profile, slab, type Part } from './draw'
import { fit, model, put, toy } from './fit'

const bags: Float32Array[] = []
let paws: Float32Array, face: Float32Array
const poses: Float32Array[][] = [[], []]
/** Where Grandma sits: along the way, over it, across it, and how far she has turned to us. */
export const ROOF = { x: 208.15, up: 5.15, z: 0.91, yaw: -0.69 }

/** A blade of grass a hand wide and up to his knee, bent over the edge, and many of them. */
function turf(m: Sink, c: Course, a: number, b: number, z: number, wide: number, seed: number) {
  for (let j = 0; j < 26; j++) {
    const [u, v, w] = [dice(seed * 3 + j), dice(seed * 5 + j + 7), dice(seed + j * 3 + 1)]
    const f = at(lying(c, a + (b - a) * u, 0, z + (v - 0.5) * 2.1 * wide), [0, 0, 0], w * 6.3)
    const [high, fat, bow] = [0.16 + 0.24 * w * w, 0.035 + 0.02 * v, 0.1 * (u - 0.2)]
    const p = (x: number, y: number, d = 0) => atIn(f, [x, y, d])
    m.quad(p(-fat, 0), p(fat, 0), p(fat * 0.8, high * 0.6, bow * 0.5), p(-fat * 0.8, high * 0.6, bow * 0.5), f.y, blade[j % 4], STUFF.leaves)
    m.quad(p(-fat * 0.8, high * 0.6, bow * 0.5), p(fat * 0.8, high * 0.6, bow * 0.5), p(0, high, bow * 1.4), p(0, high, bow * 1.4), f.y, blade[(j + 1) % 4], STUFF.leaves)
  }
}
const blade = [0x7fb63f, 0x98c850, 0x68a13c, 0xb4d65e].map((h) => hex(h))

export const family: Part = {
  id: 'family',
  way(m, c, a, b, i) {
    if (a >= 205) return
    slab(m, c, a, b, -2.2, 2.2, 0, 0.52, i % 3 ? 0xe9bd80 : 0xe2b478, 0xa8613f, STUFF.dirt)
    for (const side of [-1, 1]) {
      const z = side * 2.04
      const k = 0.18 + dice(i + side) * 0.16
      slab(m, c, a, b, z - k, z + k, 0.019, 0.24, i % 4 ? 0x7cb444 : 0x8fc04e, 0x4c7a48, STUFF.leaves)
      if (!(m instanceof Distant)) turf(m, c, a, b, z, k, i + side * 50)
    }
  },
  // A lantern in the mouth of the tent: somebody has waited up for them. Its light is Look.lamp (hours.ts).
  set(m, c) {
    const f = stand(c, 193, 0, -4.35)
    for (const [y, r] of [[0.06, 0.2], [0.72, 0.17]]) lathe(m, at(f, [0, y, 0]), [[-0.05, r], [0.05, r * 0.92]], hex(0x3d3650), 12, 0, 'both')
    lathe(m, f, [[0.12, 0.13], [0.25, 0.17], [0.5, 0.17], [0.66, 0.11]], hex(0xffc45c), 12, STUFF.glow, 'both')
    for (const k of [0, 1, 2, 3]) rod(m, atIn(f, [0.19 * Math.cos(k * 1.571 + 0.4), 0.08, 0.19 * Math.sin(k * 1.571 + 0.4)]), atIn(f, [0.16 * Math.cos(k * 1.571 + 0.4), 0.72, 0.16 * Math.sin(k * 1.571 + 0.4)]), 0.022, hex(0x3d3650), 0, 5)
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
        slab(m, c, a, b, -2.21, 2.21, -0.01, 0.97, 0x098285, 0x099292, 0, -0.01, closed)
        slab(m, c, a, b, 2.21, 2.23, -0.17, 0.45, 0xe8a045, 0x8d422d, 0, -0.17, closed)
        if (!(m instanceof Distant)) slab(m, c, a, b, 2.23, 2.25, -0.19, 0.043, 0xffd490, 0xffd490, 0, -0.19, closed)
        if (!(m instanceof Distant)) slab(m, c, a, b, 2.23, 2.25, -0.56, 0.043, 0xffd490, 0xffd490, 0, -0.56, closed)
        slab(m, c, a, b, -2.2, 2.2, h, Math.max(h, end) + 0.04,
          bonnet ? 0x21b7ad : seat ? 0xffbd43 : 0xf27331,
          bonnet ? 0x097f87 : 0xc2382f, 0, end, closed)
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
