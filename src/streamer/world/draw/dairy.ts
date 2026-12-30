// Each patch of the cut surface has one gas bubble in it. Start at its floor,
// curl out over its lip, then fill to the four neighbours. Even the small
// mesh used for shadows has the holes.
import type { V3 } from '../../deadwatch/ending/mesh'
import { T } from '../../roll/tuning'
import { cloth as c, Sculpt, tau } from './sculpt'

const sin = Math.sin, cos = Math.cos, mix = (a: number, b: number, t: number) => a + (b - a) * t
const pt = (a: number, r: number, z: number): V3 => [r * sin(a), -r * cos(a), z]
type Surface = (x: number, y: number, depth: number) => V3
const section = [
  [0, 1.18], [0.43, 1.1], [0.76, 0.87], [0.96, 0.49], [0.94, 0.16], [0.98, 0.023], [1.07, 0],
] as const
const simple = [[0, 1], [0.87, 0.72], [0.96, 0.07], [1.09, 0]] as const
const edge = [[0.89, 0.485], [0.9, 0.5], [0.92, 0.506], [0.955, 0.502], [0.98, 0.484],
  [0.995, 0.46], [1, 0.424], [1, 0.347], [0.997, 0.331], [0.992, 0.32]] as const

export function* dairy(m: Sculpt, whole: boolean) {
  const start = m.count, gap = whole ? 0 : T.wedge, arc = tau - 2 * gap
  const n = [2, 3, 8][m.level]!
  const rings = m.level ? section : simple
  let seed = whole ? 45 : 811
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  function cell(kind: number, surface: Surface, width: number, height: number, radius: number, flip: boolean,
    steps = n) {
    const r = Math.min(width, height) * radius
    const x = mix(r * 1.23, width - r * 1.23, random()), y = mix(r * 1.24, height - r * 1.24, random())
    const stretch = 0.88 + random() * 0.22
    const deep = 0.66 + random() * 0.37
    const shape = (s: number, t: number) => {
      const u = s * 4
      const a = (u < 1 ? u : u < 2 ? 1 : u < 3 ? 3 - u : 0) * width - x
      const b = (u < 1 ? 0 : u < 2 ? u - 1 : u < 3 ? 1 : 4 - u) * height - y
      const length = Math.hypot(a, b)
      const v = Math.min(rings.length - 1, Math.max(0, t * rings.length))
      const i = Math.min(rings.length - 2, Math.floor(v))
      const [r0, d0] = rings[i]!, [r1, d1] = rings[i + 1]!
      const ratio = mix(r0, r1, v - i) * r * (1 + 0.047 * sin(2 * tau * s)) / Math.max(length, 0.0001)
      const flat = Math.max(0, t * rings.length - v)
      return surface((x + a * mix(ratio, 1, flat)) / width, (y + b * mix(ratio * stretch, 1, flat)) / height,
        mix(d0, d1, v - i) * r * deep)
    }
    // At the corners look to the same neighbour from both sides of the seam.
    m.patch(0, kind, steps * 4, rings.length, (s, t) => shape((s + 1) % 1, t),
      (_, v) => [Math.min(1, (1 - v) * 1.37), r], flip)
  }

  for (const d of [-1, 1]) {
    const w = n * 12, last = edge.length - 1
    const wax = (u: number, v: number) => {
      const i = Math.max(0, Math.min(last - 1, Math.floor(v * last)))
      const [r, z] = edge[i]!, [r1, z1] = edge[i + 1]!
      const t = v * last - i, a = gap + arc * u
      const waver = 0.003 * sin(a * 18 + d) * sin(v * Math.PI)
      return pt(a, mix(r, r1, t) + waver, d * (mix(z, z1, t) + waver))
    }
    m.patch(0, c.Wax, w, last, wax, undefined, d > 0)
    yield
    // Two belts of holes. A scattering of smaller eyes between the hub and the larger ones.
    for (const outer of [true, false]) {
      const sectors = outer ? 12 : 6
      const a = outer ? 0.525 : 0.186, b = outer ? 0.89 : 0.525
      for (let i = 0; i < sectors; i++) {
        const size = 0.083 + random() ** 1.38 * 0.297
        cell(c.Cheese, (x, y, h) => pt(gap + arc * (x + i) / sectors, mix(a, b, y), d * (0.485 - h)),
          (a + b) * 0.5 * arc / sectors, b - a, size, d < 0, outer ? n : n * 2)
        if (i % 4 === 3) yield
      }
    }
    m.patch(0, c.Cheese, w, 1, (u, v) => pt(gap + arc * u, 0.186 * v, d * 0.485),
      () => [0, 0], d > 0)
    if (whole) continue
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
      cell(c.Crumb, (x, y, h) => {
        const [a, b, z] = pt(d * gap, (j + x) * 0.89 / 3, (i + y - 1) * 0.485)
        return [a + h * cos(gap) * d, b + h * sin(gap), z]
      }, 0.89 / 3, 0.485, 0.091 + 0.189 * random(), d > 0)
    }
    // The little red cap at the end of each shoulder of wax.
    for (const side of [0, 1]) {
      const a = side ? tau - gap : gap
      const end: V3 = [side ? cos(gap) : -cos(gap), -sin(gap), 0]
      m.patch(0, c.Wax, 1, last, (u, v) => {
        const [x, y, z] = wax(side, v)
        return [u * x + (1 - u) * sin(a) * 0.89, u * y - (1 - u) * cos(a) * 0.89, z]
      }, undefined, false, () => end)
      m.patch(0, c.Wax, 1, 1, (u, v) => pt(a, mix(0.89, 0.992, v), u * 0.32 * d), undefined, false, () => end)
    }
    yield
  }
  for (let i = 0; i < 12; i++) {
    cell(c.Cheese, (x, y, h) => pt(gap + arc * (i + x) / 12, 0.992 - h, (y - 0.5) * 0.64),
      arc / 12, 0.64, 0.083 + 0.216 * random(), true)
    if (i % 4 === 3) yield
  }
  m.part(whole ? 'whole' : 'wheel', start)
}
