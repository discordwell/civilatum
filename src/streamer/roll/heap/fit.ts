import { FLOATS, Sink, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { floor, slope, STEEP, tilt } from '../course'
import { Distant } from '../props/kit'
import type { Course } from '../types'

// Keep a compact copy, without the spare room of a builder. Make the two extremes of a movement once.
// Assembling a frame then costs a copy or an interpolation, even for the big toys.
const normal = new Sink(), small = new Distant()
export function model(build: (m: Sink) => void, distant = false) {
  const scratch = distant ? small : normal
  scratch.clear()
  build(scratch)
  return scratch.data.slice(0, scratch.n)
}

export function put(m: Sink, a: Float32Array, b?: Float32Array, k = 0) {
  m.room(a.length / FLOATS)
  if (!b || !k) m.data.set(a, m.n)
  else {
    const d = m.data
    for (let i = 0, j = m.n; i < a.length; i++, j++) d[j] = a[i] + (b[i] - a[i]) * k
  }
  m.n += a.length
}

/** A local model translated, turned and scaled. Written out: every picture has thousands of these corners. */
export function toy(m: Sink, mesh: Float32Array, f: Frame, size: number | V3 = 1) {
  const [w, h, l] = typeof size === 'number' ? [size, size, size] : size
  const [ox, oy, oz] = f.o, [xx, xy, xz] = f.x, [yx, yy, yz] = f.y, [zx, zy, zz] = f.z
  m.room(mesh.length / FLOATS)
  const d = m.data
  d.set(mesh, m.n)
  for (let i = 0, j = m.n; i < mesh.length; i += FLOATS, j += FLOATS) {
    const a = mesh[i] * w, b = mesh[i + 1] * h, c = mesh[i + 2] * l
    const p = mesh[i + 3], q = mesh[i + 4], r = mesh[i + 5]
    d[j] = ox + xx * a + yx * b + zx * c
    d[j + 1] = oy + xy * a + yy * b + zy * c
    d[j + 2] = oz + xz * a + yz * b + zz * c
    d[j + 3] = xx * p + yx * q + zx * r
    d[j + 4] = xy * p + yy * q + zy * r
    d[j + 5] = xz * p + yz * q + zz * r
  }
  m.n += mesh.length
}

/** Bend a local mesh around the spiral. The same distance and tilt as the wheel, even at the ends.
 * A vertical offset is measured straight up (never along a tilted normal). Only used at build time. */
export function fit(c: Course, mid: number, mesh: Float32Array,
  adjust: (x: number, y: number, z: number) => V3) {
  // Rings, planks and wheels have many vertices at the same distance along the way.
  const sample = (x: number) => {
    const a = c.shape.bearing(x)
    return { sin: Math.sin(a), cos: Math.cos(a), radius: c.shape.rad(x), height: floor(c, x),
      grade: slope(c, x), bank: tilt(c, x) * STEEP }
  }
  const slices = new Map<number, ReturnType<typeof sample>>()
  for (let i = 0; i < mesh.length; i += FLOATS) {
    const [dx, dy, z] = adjust(mesh[i], mesh[i + 1], mesh[i + 2])
    let slice = slices.get(dx)
    if (!slice) slices.set(dx, slice = sample(mid + dx))
    const { sin, cos, radius, height, grade, bank } = slice
    const ny = mesh[i + 4]
    const nx = mesh[i + 3] - grade * ny, nz = mesh[i + 5] + bank * ny
    mesh[i] = sin * (radius + z)
    mesh[i + 1] = height - z * bank + dy
    mesh[i + 2] = cos * (radius + z)
    mesh[i + 3] = nx * cos + nz * sin
    mesh[i + 5] = -nx * sin + nz * cos
  }
  return mesh
}
