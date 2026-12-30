import { puff as sphere } from '../../roll/props/kit'
import { Sink, WORLD, hex, mul, stamp, atIn, type Frame, type RGB, type V3 } from '../../deadwatch/ending/mesh'
export * from '../../roll/props/kit'
export { atIn, box, rod, tube, along, bend, WORLD, mul, turned, within, stamp, clamp, hex, smooth, mix3, sub, unit,
  type Frame, type Sink, type RGB, type V3 } from '../../deadwatch/ending/mesh'

export const halfPi = Math.PI / 2, yellow = hex(0xffcc19), aqua = hex(0x5ae4f1)
export interface View { far?: number }

// Same ellipsoid as the props, but keep the unit coordinates. Several hundred of these can move at once.
const globes = new Map<number, Float32Array>()
const ball = new Sink()
export function puff(s: Sink, f: Frame, [a, b, d]: V3, c: RGB, n = 8, stuff = 0, rows = Math.ceil(n / 2)) {
  const id = n * 100 + rows
  let points = globes.get(id)
  if (!points) {
    ball.clear()
    sphere(ball, WORLD, [1, 1, 1], [1, 1, 1], n, 0, rows)
    points = new Float32Array(ball.n / 10 * 3)
    for (let i = 0, j = 0; i < ball.n; i += 10) {
      points[j++] = ball.data[i]
      points[j++] = ball.data[i + 1]
      points[j++] = ball.data[i + 2]
    }
    globes.set(id, points)
  }
  s.room(points.length / 3)
  const { x, y, z, o } = f
  for (let i = 0; i < points.length; i += 3) {
    const u = points[i], v = points[i + 1], w = points[i + 2]
    const px = u * a, py = v * b, pz = w * d
    const nx = u / a, ny = v / b, nz = w / d
    const k = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz)
    s.corner(o[0] + x[0] * px + y[0] * py + z[0] * pz, o[1] + x[1] * px + y[1] * py + z[1] * pz,
      o[2] + x[2] * px + y[2] * py + z[2] * pz, (x[0] * nx + y[0] * ny + z[0] * nz) * k,
      (x[1] * nx + y[1] * ny + z[1] * nz) * k, (x[2] * nx + y[2] * ny + z[2] * nz) * k, c, stuff)
  }
}

/** The same place, everything in it larger. */
export const sized = (f: Frame, k: number): Frame => ({ o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) })

// Cache rigid pieces only. Keep a tight copy, not one full-size streaming buffer per piece.
const scratch = new Sink()
export function piece(build: (s: Sink, f: Frame) => void) {
  let mesh: Sink | undefined
  return (s: Sink, f: Frame, scale = 1) => {
    if (!mesh) {
      scratch.clear()
      build(scratch, WORLD)
      mesh = new Sink()
      mesh.data = scratch.data.slice(0, scratch.n)
      mesh.n = scratch.n
    }
    stamp(s, mesh, f, scale)
  }
}

// A stroke of marker on the xy plane. Slight overruns at joins like a felt pen.
export function stroke(s: Sink, f: Frame, points: number[][], w: number, c: RGB) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1], [u, v] = points[i]
    const r = w * 0.5 / Math.hypot(u - x, v - y)
    const a = r * (u - x), b = r * (v - y)
    const pt = (k: number, h: number) => atIn(f, [k ? u + a * 0.5 - b * h : x - a * 0.5 - b * h,
      k ? v + b * 0.5 + a * h : y - b * 0.5 + a * h, 0])
    s.quad(pt(0, -1), pt(1, -1), pt(1, 1), pt(0, 1), f.z, c, 0)
  }
}
