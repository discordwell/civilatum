// A crown of leaves. A tree is made of balls and cones (things/grove.ts), and against the sky those have corners. So when the page loads leaves grow on them: each a small
// folded sheet with a tip that hangs a little and stands out over the edge, on every ball only where it does not lie inside another one; and what is under them goes dark.
import { FLOATS } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'

/** Less than so many square metres of leaves is a clump of grass, and that stays as it is. */
const LEAST = 3
/** Leaves on a square metre near by. */
const MANY = 8
/** Which of them are there: every so many-th, and so much longer than usual; and whether each has round shoulders or is only folded.
 * `needles`: narrow ones, more of them, that hang down. */
export interface Thick { every: number; long: number; round: boolean; needles?: boolean }

export interface Crown {
  /** Corners as in a Sink, and for each how far along its leaf it lies: 0 where that grows, 1 at its tip. */
  data: Float32Array
  tip: Float32Array
}

/** The same dice for everybody, so that two trees of a kind are one. */
function rolls(seed: number): () => number {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** What is made of leaves among these corners, ready to be asked. */
export function boughs(data: Float32Array, first: number, n: number) {
  const at: number[] = []
  let area = 0
  const sizes: number[] = []
  for (let i = first * FLOATS; i < (first + n) * FLOATS; i += FLOATS * 3) {
    if (data[i + 9] !== STUFF.leaves) continue
    const [ax, ay, az] = [data[i + 10]! - data[i]!, data[i + 11]! - data[i + 1]!, data[i + 12]! - data[i + 2]!]
    const [bx, by, bz] = [data[i + 20]! - data[i]!, data[i + 21]! - data[i + 1]!, data[i + 22]! - data[i + 2]!]
    const size = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2
    if (size < 1e-5) continue
    at.push(i)
    sizes.push(size)
    area += size
  }
  // The same triangles as an origin and two sides, for the question what lies inside.
  const flat = new Float64Array(at.length * 9)
  at.forEach((i, k) => {
    for (let a = 0; a < 3; a++) {
      flat[k * 9 + a] = data[i + a]!
      flat[k * 9 + 3 + a] = data[i + 10 + a]! - data[i + a]!
      flat[k * 9 + 6 + a] = data[i + 20 + a]! - data[i + a]!
    }
  })
  /** Whether a point lies in one of the balls: then whoever goes out from it comes through a wall an odd number of times. */
  const inside = (x: number, y: number, z: number, dx: number, dy: number, dz: number): boolean => {
    let through = 0
    for (let k = 0; k < flat.length; k += 9) {
      const e1x = flat[k + 3]!, e1y = flat[k + 4]!, e1z = flat[k + 5]!, e2x = flat[k + 6]!, e2y = flat[k + 7]!, e2z = flat[k + 8]!
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x
      const det = e1x * px + e1y * py + e1z * pz
      if (det > -1e-9 && det < 1e-9) continue
      const tx = x - flat[k]!, ty = y - flat[k + 1]!, tz = z - flat[k + 2]!
      const u = (tx * px + ty * py + tz * pz) / det
      if (u < 0 || u > 1) continue
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x
      const v = (dx * qx + dy * qy + dz * qz) / det
      if (v < 0 || u + v > 1) continue
      if ((e2x * qx + e2y * qy + e2z * qz) / det > 0) through++
    }
    return through % 2 === 1
  }
  return { area, at, sizes, inside, data }
}
export type Boughs = ReturnType<typeof boughs>
export const grows = (b: Boughs): boolean => b.area > LEAST

/** Leaves on all of it. `r`: how large the whole tree is; `yield`s every few hundred. */
export function* leaves({ data: d, at, sizes, inside }: Boughs, r: number, { every, long, round, needles = false }: Thick): Generator<void, Crown> {
  const roll = rolls(7)
  const out: number[] = [], tip: number[] = []
  const usual = (0.24 + 0.05 * Math.min(r, 6)) * long
  let due = 0, busy = 0, one = 0
  for (let k = 0; k < at.length; k++) {
    const i = at[k]!
    for (due += sizes[k]! * MANY * (needles ? 1.7 : 1); due >= 1; due--) {
      let [u, v] = [roll(), roll()]
      if (u + v > 1) [u, v] = [1 - u, 1 - v]
      const w = 1 - u - v
      const on = (a: number) => d[i + a]! * w + d[i + 10 + a]! * u + d[i + 20 + a]! * v
      const [x, y, z] = [on(0), on(1), on(2)]
      let [nx, ny, nz] = [on(3), on(4), on(5)]
      const nl = Math.hypot(nx, ny, nz) || 1
      ;[nx, ny, nz] = [nx / nl, ny / nl, nz / nl]
      const [turn, lean, big, tone, warm] = [roll() * 6.283, roll(), roll(), roll(), roll()]
      // The same ones whether few are asked for or many: whoever comes nearer sees more leaves between those that were there.
      if (one++ % every) continue
      if (inside(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06, nx, ny, nz)) continue
      if (++busy % 160 === 0) yield
      // Two directions in the surface; a leaf points along one of them, a little down and a little out.
      const s = Math.abs(ny) > 0.9 ? [1, 0, 0] : [0, 1, 0]
      let ux = s[1]! * nz - s[2]! * ny, uy = s[2]! * nx - s[0]! * nz, uz = s[0]! * ny - s[1]! * nx
      const ul = Math.hypot(ux, uy, uz) || 1
      ;[ux, uy, uz] = [ux / ul, uy / ul, uz / ul]
      const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux
      const [c, q, o] = [Math.cos(turn), Math.sin(turn), 0.22 + 0.75 * lean * lean]
      let dx = ux * c + vx * q + nx * o, dy = uy * c + vy * q + ny * o - (needles ? 1.5 : 0.55), dz = uz * c + vz * q + nz * o
      const dl = Math.hypot(dx, dy, dz) || 1
      ;[dx, dy, dz] = [dx / dl, dy / dl, dz / dl]
      // Never into the crown.
      const deep = dx * nx + dy * ny + dz * nz
      if (deep < 0.12) {
        const k_ = 0.12 - deep
        ;[dx, dy, dz] = [dx + nx * k_, dy + ny * k_, dz + nz * k_]
      }
      let ax = dy * nz - dz * ny, ay = dz * nx - dx * nz, az = dx * ny - dy * nx
      const al = Math.hypot(ax, ay, az) || 1
      ;[ax, ay, az] = [ax / al, ay / al, az / al]
      // The side of the leaf that looks out.
      const fx = ay * dz - az * dy, fy = az * dx - ax * dz, fz = ax * dy - ay * dx
      const out_ = fx * nx + fy * ny + fz * nz < 0 ? -1 : 1
      const high = usual * (0.72 + 0.6 * big) * (needles ? 1.35 : 1), wide = high * (needles ? 0.1 : 0.27 + 0.07 * tone), fold = high * (needles ? 0.04 : 0.1)
      const light = 0.84 + 0.34 * tone, gold = (warm - 0.5) * 0.14
      const colour = [on(6) * (light + gold), on(7) * (light + gold * 0.3), on(8) * (light - gold)]
      const put = (along: number, side: number, up: number, half: number) => {
        const a = along * high - high * 0.16, b = side * wide, e = 0.02 + up * fold - along * along * high * 0.12
        // Mostly it takes the light as the whole crown does, or a tree would be a heap of scraps.
        const [mx, my, mz] = [nx * 1.25 + (fx * out_ - ax * half * 0.35) * 0.55, ny * 1.25 + (fy * out_ - ay * half * 0.35) * 0.55, nz * 1.25 + (fz * out_ - az * half * 0.35) * 0.55]
        const ml = Math.hypot(mx, my, mz) || 1
        const dark = 0.74 + 0.38 * along
        out.push(x + dx * a + ax * b + nx * e, y + dy * a + ay * b + ny * e, z + dz * a + az * b + nz * e, mx / ml, my / ml, mz / ml,
          Math.min(1, colour[0]! * dark), Math.min(1, colour[1]! * dark), Math.min(1, colour[2]! * dark), STUFF.leaves)
        tip.push(along)
      }
      for (const h of [-1, 1]) {
        if (round) {
          put(0, 0, 0, h); put(0.34, h, 1, h); put(0.72, h * 0.72, 0.8, h)
          put(0, 0, 0, h); put(0.72, h * 0.72, 0.8, h); put(1, 0, 0, h)
        } else { put(0, 0, 0, h); put(0.42, h, 1, h); put(1, 0, 0, h) }
      }
    }
  }
  return { data: Float32Array.from(out), tip: Float32Array.from(tip) }
}

/** What the leaves grow on: a little smaller, and dark, for one looks at it through them. */
export function under(data: Float32Array, first: number, n: number, deep: number): Float32Array {
  const out = data.slice(first * FLOATS, (first + n) * FLOATS)
  for (let i = 0; i < out.length; i += FLOATS) if (out[i + 9] === STUFF.leaves) {
    for (let a = 0; a < 3; a++) {
      out[i + a]! -= out[i + 3 + a]! * deep
      out[i + 6 + a]! *= [0.74, 0.82, 0.74][a]!
    }
  }
  return out
}
