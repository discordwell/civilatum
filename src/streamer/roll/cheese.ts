import { hex, Sink, stamp, turned, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { drawer } from './drawn'
import { TAU } from './math'
import { T } from './tuning'
import { STUFF } from './types'

const red = hex(0xff293c)
const { wedge } = T
const half = 0.485

// A revolved profile, cut through to the axle. On the two cut faces tint carries the local coordinates
// of the cheese so the pits can turn with it. The lip rolls over the cut like sealing wax.
function cut({ rind, lip, flesh, face }: { rind: V3; lip: V3; flesh: V3; face: number }, tread = false, whole = false) {
  const gap = whole ? 0 : wedge
  const slices = tread ? 40 : 54
  const wax = new Sink()
  const arc = (i: number) => gap + (TAU - 2 * gap) * i / slices
  const pt = (a: number, r: number, z: number): V3 => [r * Math.sin(a), -r * Math.cos(a), z]
  for (const side of [-1, 1]) {
    const rings = [
      [0, half, Math.PI / 2], [0.89, half, Math.PI / 2],
      [0.91, 0.51, 1.57], [0.955, 0.502, 1], [0.988, 0.474, 0.41], [1, 0.424, 0],
      ...(tread ? [[1.006, 0.349, 0], [1, 0.32, -0.36], [1, 0, 0]] :
        [[1.002, 0.072, 0], [1.008, 0.05, 0.12], [1.008, 0, 0]]),
    ]
    wax.room(slices * (rings.length - 1) * 6)
    for (let i = 0; i < slices; i++) for (let j = 0; j < rings.length - 1; j++) {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const a = arc(i + Number(k === 1 || k === 2))
        const [r, z, tilt] = rings[j + Number(k >= 2)]
        const [x, y] = pt(a, r, 0)
        const [nx, ny] = pt(a, Math.cos(tilt), 0)
        // A band of exposed cheese between two wax shoulders. Repeat a strip of the same
        // pitted face, mirrored at the joins so a hole never breaks across a seam.
        if (tread && j === 7) {
          const u = (a - gap) * 4 / (TAU - 2 * gap)
          const uv: V3 = [1.55 * (Math.abs(1 - u % 2) - 0.5), side * z + 0.05, side]
          wax.corner(x, y, z * side, nx, ny, Math.sin(tilt) * side, uv, STUFF.cheese)
          continue
        }
        const c: V3 = j >= 7 ? lip : j > 0 ? rind : face === STUFF.cheese ? [x, y, side] : flesh
        wax.corner(x, y, z * side, nx, ny, Math.sin(tilt) * side, c, j === 0 ? face : STUFF.gloss)
      }
    }
    if (whole) continue
    const a = side * wedge
    const n: V3 = [-Math.cos(a) * side, -Math.sin(a) * side, 0]
    for (const [lo, hi] of [[0, 0.92], [0.92, 1]]) {
      wax.quad(pt(a, lo, half), pt(a, hi, half), pt(a, hi, -half), pt(a, lo, -half), n, lo ? rind : flesh, 0)
    }
  }
  return wax
}
const paint = { rind: red, lip: hex(0xff6640), flesh: hex(0xffad1c), face: STUFF.cheese }
const wheel = cut(paint)
export const openRind = (whole = false) => cut(paint, true, whole)
/** Of the test course: a yellow cylinder, somebody has cut the wedge out, and nobody has drawn the holes yet. */
const yellow = hex(0xffcf33)
const cylinder = cut({ rind: yellow, lip: yellow, flesh: hex(0xf0b41e), face: STUFF.matt })

export function cheese(m: Sink, at: Frame, plain = false) {
  const by = plain ? null : drawer()
  if (by) by.cheese(m, at)
  else stamp(m, plain ? cylinder : wheel, at)
}

export const spin = (a: number) => turned([0, 0, 0], 0, 0, -a)
