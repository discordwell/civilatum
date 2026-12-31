import { Sink, WORLD, hex, mul, stamp, atIn, type Frame, type RGB, type V3 } from '../../deadwatch/ending/mesh'
export * from '../../roll/props/kit'
export { atIn, box, rod, tube, along, bend, WORLD, mul, turned, within, stamp, clamp, hex, smooth, mix3, sub, unit,
  type Frame, type Sink, type RGB, type V3 } from '../../deadwatch/ending/mesh'

export const halfPi = Math.PI / 2, yellow = hex(0xffcc19), aqua = hex(0x5ae4f1)
export interface View { far?: number }

/** The same place, everything in it larger. */
export const sized = (f: Frame, k: number | V3): Frame => {
  const [a, b, c] = typeof k === 'number' ? [k, k, k] : k
  return { o: f.o, x: mul(f.x, a), y: mul(f.y, b), z: mul(f.z, c) }
}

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

/** What lies in its place and does not move just now, though it can: made once, in the world, and copied from then on. */
export function laid(build: (s: Sink) => void) {
  let mesh: Float32Array | undefined
  return (s: Sink) => {
    if (!mesh) {
      scratch.clear()
      build(scratch)
      mesh = scratch.data.slice(0, scratch.n)
    }
    s.room(mesh.length / 10)
    s.data.set(mesh, s.n)
    s.n += mesh.length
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
