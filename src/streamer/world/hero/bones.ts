// The stage sometimes stamps a second copy or flattens the whole picture. Send four points
// through the very same transform. Both triangles have zero area, even after a squash.
import { FLOATS, mul, sub } from '../../deadwatch/ending/mesh'
import type { Frame, Sink, V3 } from '../types'

export const MARK = -81
export const STEP = 0.25
export const kinds = ['mouse', 'portrait', 'ears', 'wheel', 'whole'] as const
export type Model = typeof kinds[number]

/** How many more numbers the first bone of a figure brings along: his face (draw/mien.ts says which is which). */
export const MIEN = 14
const plain: readonly number[] = new Array(MIEN).fill(0)

/** Six corners, written straight into the sink: he has forty bones in every picture. */
export function bone(m: Sink, { o, x, y, z }: Frame, start?: Model, a = 0, b = 0, c = 0, d = 0, mien = plain) {
  m.room(6)
  const to = m.data
  let i = m.n
  const corner = (axis: V3 | null, r: number, g: number, b: number, stuff: number) => {
    const k = axis ? STEP : 0, v = axis ?? o
    to[i++] = o[0] + v[0] * k
    to[i++] = o[1] + v[1] * k
    to[i++] = o[2] + v[2] * k
    to[i++] = 0
    to[i++] = 1
    to[i++] = 0
    to[i++] = r
    to[i++] = g
    to[i++] = b
    to[i++] = stuff
  }
  corner(null, a, b, c, start ? MARK - kinds.indexOf(start) : 0)
  corner(x, d, mien[12]!, mien[13]!, 0)
  corner(x, mien[0]!, mien[1]!, mien[2]!, 0)
  corner(y, mien[3]!, mien[4]!, mien[5]!, 0)
  corner(z, mien[6]!, mien[7]!, mien[8]!, 0)
  corner(z, mien[9]!, mien[10]!, mien[11]!, 0)
  m.n = i
}

/** Keep the tips in his picture, even seen from the back. */
export function bounds(m: Sink, { o, x, y, z }: Frame, rx: number, ry: number, rz: number) {
  m.room(24)
  const to = m.data
  let i = m.n
  for (let n = 0; n < 8; n++) {
    const a = n & 1 ? rx : -rx, b = n & 2 ? ry : -ry, c = n & 4 ? rz : -rz
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) to[i++] = o[k]! + x[k]! * a + y[k]! * b + z[k]! * c
      to[i] = to[i + 2] = to[i + 3] = to[i + 4] = to[i + 5] = to[i + 6] = 0
      to[i + 1] = 1
      i += 7
    }
  }
  m.n = i
}

/** The bone that begins at this corner, read back. */
function frameAt(d: Float32Array, at: number): Frame {
  const p = (k: number): V3 => [d[at + k * FLOATS]!, d[at + k * FLOATS + 1]!, d[at + k * FLOATS + 2]!]
  const o = p(0), axis = (k: number): V3 => mul(sub(p(k), o), 1 / STEP)
  return { o, x: axis(1), y: axis(3), z: axis(4) }
}
/** The frame of the first cheese in there: it turns with it. */
export function cheeseOf(m: Sink, from = 0): Frame | null {
  for (let i = from; i < m.n; i += 3 * FLOATS) if (m.data[i + 9] === MARK - kinds.indexOf('wheel') || m.data[i + 9] === MARK - kinds.indexOf('whole')) return frameAt(m.data, i)
  return null
}
/** What the painter is handed (draw/skin.ts), read back: the frames of the first mouse in there. 0 head, 1 helmet, 2 3 ears, 4 chest, 5 6 paws, 7 8 soles; then three a limb: arms, legs; and the tail. */
export function framesOf(m: Sink, from = 0): Frame[] | null {
  const d = m.data
  for (let i = from; i < m.n; i += 3 * FLOATS) {
    if (d[i + 9] !== MARK) continue
    return Array.from({ length: 40 }, (_, b) => frameAt(d, i + b * 6 * FLOATS))
  }
  return null
}
