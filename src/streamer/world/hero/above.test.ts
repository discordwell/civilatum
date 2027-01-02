import { expect, it } from 'vitest'
import { add, FLOATS, mul, Sink, WORLD } from '../../deadwatch/ending/mesh'
import { standing } from '../../roll/pose'
import type { State, V3 } from '../types'
import { example } from './demo'
import { FACES } from './faces'
import { portrait } from './rig'

const head = { o: WORLD.o, x: WORLD.x, y: WORLD.y, z: WORLD.z }
/** How far his mouth is open and how far it is hidden under his muzzle, for whoever looks at that face from so many degrees over his nose and beside it. */
function mouth(face: keyof typeof FACES, high: number, round: number): { open: number; tucked: number; lips: number } {
  const s: State = { ...example('Trot', 8, 0, 0), map: 'alp' }, m = new Sink(), a = (high * Math.PI) / 180, b = (round * Math.PI) / 180
  const from: V3 = add(mul(WORLD.y, Math.sin(a) * 4), [Math.cos(a) * Math.cos(b) * 4, 0, Math.cos(a) * Math.sin(b) * 4])
  portrait(m, head, head, { ...standing(), ...FACES[face] }, 0, 'mouse', undefined, s, 0, false, 0, 0, undefined, from)
  // (Of his lips: pushed out, and his teeth shown.)
  return { open: m.data[8]!, tucked: m.data[FLOATS + 8]! - 1, lips: m.data[4 * FLOATS + 7]! + m.data[4 * FLOATS + 8]! }
}

// Looked at from above while he bent down, his mouth hung open beside his muzzle like a torn flap, and his tooth stood outside of it (two art directors, 2027-01-01).
it('from above his mouth is shut and his tooth under his muzzle, whatever he feels, and from before him it is as his face says', () => {
  for (const face of Object.keys(FACES) as (keyof typeof FACES)[]) {
    for (const round of [-50, -20, 0, 20, 50]) expect(mouth(face, 52, round), `${face}, ${round} degrees beside his nose`).toEqual({ open: 0, tucked: 1, lips: 0 })
    expect(mouth(face, 15, 20).tucked, face).toBe(0)
  }
  // Halfway up a small mouth is shut, and a laugh is not.
  expect(mouth('phew', 37, 20).open).toBe(0)
  expect(mouth('laughs', 29, 20).open).toBeGreaterThan(0.7)
})
