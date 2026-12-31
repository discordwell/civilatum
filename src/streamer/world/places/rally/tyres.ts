import { hex, mix3, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe, red, tyreBlack, white } from '../../../roll/props/kit'
import { STUFF, type Prop, type Site } from '../../types'
import { trackAt } from './line'

// Walls of old tyres where a bend ends in something hard or in the sea. They turn a car round and give it back to the road.

const [R, H] = [1.32, 0.74]
const stack = (s: Sink, colour: readonly [number, number, number]) => {
  for (const [i, [dx, dz]] of [[0.05, -0.04], [-0.06, 0.05], [0.03, 0.06]].entries())
    lathe(s, turned([dx, i * H, dz], i), [[0.03, R * 0.9, i === 1 ? colour : undefined], [H * 0.24, R], [H * 0.76, R, i === 1 ? colour : undefined],
      [H * 0.97, R * 0.88], [H * 0.97, R * 0.55], [0.03, R * 0.55]],
        i === 1 ? colour : i ? hex(0x33374e) : tyreBlack, 32, STUFF.rubber, 'loop')
}
const stackOf = (id: string, colour: readonly [number, number, number]): Prop => ({
  id: `rally.tyres.${id}`, plain: 27, draw: (s) => stack(s, colour),
  far(s) {
    lathe(s, turned([0, 0, 0], 0), [[0, R * 0.92], [H * 0.3, R], [H * 0.95, R * 0.94, colour],
      [H * 1.3, R], [H * 1.95, R * 0.94], [H * 2.4, R], [H * 3, R * 0.88]], tyreBlack, 13, STUFF.rubber, 'top')
  },
  seen: 420,
})
const kinds = [stackOf('white', white), stackOf('red', red)]

/** A wall of them from `s0` to `s1`, `side` metres to the right of the road's middle there. One slides along it. */
export function tyreWall(site: Site, s0: number, s1: number, side: (u: number) => number): void {
  const at = (u: number): V3 => {
    const [x, , z] = trackAt(s0 + (s1 - s0) * u, side(u)).at
    return [x, site.land(x, z), z]
  }
  const line = Array.from({ length: 161 }, (_, i) => at(i / 160))
  const far = line.map(() => 0)
  for (let i = 1; i < line.length; i++) far[i] = far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2])
  const long = far[160], n = Math.round(long / (2 * R + 0.04))
  const spots = Array.from({ length: n + 1 }, (_, i) => {
    const d = (i / n) * long
    const k = Math.max(1, far.findIndex((v) => v >= d - 1e-6))
    return mix3(line[k - 1], line[k], (d - far[k - 1]) / (far[k] - far[k - 1]))
  })
  for (const [i, [x, y, z]] of spots.entries()) {
    site.put(kinds[i & 1], x, z, { y: y - 0.05, abs: true, yaw: i * 1.7 })
    // Where the ground falls away under their edge there are three more below: they hung over it (2026-12-30).
    const low = Math.min(...[0, 1, 2, 3, 4, 5].map((k) => site.land(x + Math.cos(k * 1.05) * R, z + Math.sin(k * 1.05) * R)))
    if (y - low > 0.3) site.put(kinds[i & 1], x, z, { y: y - 0.05 - H * 3, abs: true, yaw: i * 1.7 + 0.6 })
  }
  site.draw((s) => {
    for (let i = 1; i < spots.length; i++) {
      const [a, b] = [spots[i - 1], spots[i]]
      const k = R / (Math.hypot(b[0] - a[0], b[2] - a[2]) || 1)
      const [dx, dz] = [(b[0] - a[0]) * k, (b[2] - a[2]) * k]
      const [e, f]: V3[] = [[i === 1 ? a[0] - dx : a[0], a[1], i === 1 ? a[2] - dz : a[2]], [i === spots.length - 1 ? b[0] + dx : b[0], b[1], i === spots.length - 1 ? b[2] + dz : b[2]]]
      const p = (q: V3, w: number, h: number): V3 => [q[0] - dz * w, q[1] + h, q[2] + dx * w]
      const top = H * 3
      for (const w of [-1, 1]) s.quad(p(e, w, -0.5), p(f, w, -0.5), p(f, w, top), p(e, w, top), [-dz * w / R, 0, dx * w / R], white, 0)
      s.quad(p(e, -1, top), p(f, -1, top), p(f, 1, top), p(e, 1, top), [0, 1, 0], white, 0)
      if (i === 1) s.quad(p(e, -1, -0.5), p(e, 1, -0.5), p(e, 1, top), p(e, -1, top), [-dx / R, 0, -dz / R], white, 0)
      if (i === spots.length - 1) s.quad(p(f, -1, -0.5), p(f, 1, -0.5), p(f, 1, top), p(f, -1, top), [dx / R, 0, dz / R], white, 0)
    }
  }, { solid: 'only', floor: 'rubber' })
}
