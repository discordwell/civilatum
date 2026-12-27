import { box, hex, Sink, stamp, turned, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { TAU } from './course'
import { T } from './tuning'

const red = hex(0xff293c)
const amber = hex(0xffad1c)
const wax = new Sink()
const { wedge } = T
const slices = 54
const half = 0.485

// A revolved profile, cut through to the axle. On the two cut faces tint carries the local coordinates
// of the cheese so the pits can turn with it. The lip rolls over the cut like sealing wax.
function cut() {
  const arc = (i: number) => wedge + (TAU - 2 * wedge) * i / slices
  const pt = (a: number, r: number, z: number): V3 => [r * Math.sin(a), -r * Math.cos(a), z]
  for (const side of [-1, 1]) {
    const rings = [
      [0, half, Math.PI / 2], [0.89, half, Math.PI / 2],
      [0.91, 0.51, 1.57], [0.955, 0.502, 1], [0.988, 0.474, 0.41], [1, 0.424, 0],
      [1.002, 0.072, 0], [1.008, 0.05, 0.12], [1.008, 0, 0],
    ]
    wax.room(slices * (rings.length - 1) * 6)
    for (let i = 0; i < slices; i++) for (let j = 0; j < rings.length - 1; j++) {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const a = arc(i + Number(k === 1 || k === 2))
        const [r, z, tilt] = rings[j + Number(k >= 2)]
        const [x, y] = pt(a, r, 0)
        const [nx, ny] = pt(a, Math.cos(tilt), 0)
        const c: V3 = j === 0 ? [x, y, side] : j >= 7 ? hex(0xff6640) : red
        wax.corner(x, y, z * side, nx, ny, Math.sin(tilt) * side, c, j === 0 ? 2 : 1)
      }
    }
    const a = side * wedge
    const n: V3 = [-Math.cos(a) * side, -Math.sin(a) * side, 0]
    for (const [lo, hi] of [[0, 0.92], [0.92, 1]]) {
      wax.quad(pt(a, lo, half), pt(a, hi, half), pt(a, hi, -half), pt(a, lo, -half), n, lo ? red : amber, 0)
    }
  }
}
cut()

export function cheese(m: Sink, at: Frame, cube: boolean) {
  if (!cube) stamp(m, wax, at)
  else {
    box(m, at, [0.84, 0.84, 0.81], red, 1)
    box(m, at, [0.76, 0.76, 0.82], hex(0xffc12a))
  }
}

export const spin = (a: number) => turned([0, 0, 0], 0, 0, -a)
