// The stage sometimes stamps a second copy or flattens the whole picture. Send four points
// through the very same transform. Both triangles have zero area, even after a squash.
import { add, atIn, WORLD } from '../../deadwatch/ending/mesh'
import type { Frame, Sink, V3 } from '../types'

export const MARK = -81
export const STEP = 0.25
export const kinds = ['mouse', 'portrait', 'ears', 'wheel', 'whole'] as const
export type Model = typeof kinds[number]

/** How many more numbers the first bone of a figure brings along: his face (draw/mien.ts says which is which). */
export const MIEN = 12
const plain: readonly number[] = new Array(MIEN).fill(0)

export function bone(m: Sink, f: Frame, start?: Model, a = 0, b = 0, c = 0, d = 0, mien = plain) {
  m.room(6)
  const x = add(f.o, f.x, STEP), y = add(f.o, f.y, STEP), z = add(f.o, f.z, STEP)
  const three = (i: number): V3 => [mien[i]!, mien[i + 1]!, mien[i + 2]!]
  m.corner(...f.o, 0, 1, 0, [a, b, c], start ? MARK - kinds.indexOf(start) : 0)
  m.corner(...x, 0, 1, 0, [d, 0, 0], 0)
  m.corner(...x, 0, 1, 0, three(0), 0)
  m.corner(...y, 0, 1, 0, three(3), 0)
  m.corner(...z, 0, 1, 0, three(6), 0)
  m.corner(...z, 0, 1, 0, three(9), 0)
}

/** Keep the tips in his picture, even seen from the back. */
export function bounds(m: Sink, f: Frame, x: number, y: number, z: number) {
  m.room(24)
  for (let i = 0; i < 8; i++) {
    const q: V3 = atIn(f, [i & 1 ? x : -x, i & 2 ? y : -y, i & 4 ? z : -z])
    for (let j = 0; j < 3; j++) m.corner(...q, 0, 1, 0, WORLD.o, 0)
  }
}
