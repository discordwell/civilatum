import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import type { V3 } from '../types'
import { mark } from './mark'

it('lies over the letters painted on the floor, and in the picture where he will come down', () => {
  const eye: V3 = [-7, 3.4, 5], at: V3 = [1, 0, -1], ring = new Sink(), flat = new Sink()
  mark(ring, at, [0, 1, 0], 1, eye)
  mark(flat, at, [0, 1, 0], 1)
  expect(ring.n).toBe(flat.n)
  for (let i = 0; i < ring.n; i += FLOATS) {
    const [p, q] = [ring, flat].map((s) => [0, 1, 2].map((k) => s.data[i + k]! - eye[k]!)) as [number[], number[]]
    const near = Math.hypot(...p), far = Math.hypot(...q)
    // The same way from the eye.
    for (let k = 0; k < 3; k++) expect(p[k]! / near).toBeCloseTo(q[k]! / far, 4)
    // What is painted there lies up to 10 cm over the floor.
    expect(near).toBeLessThan((far * (eye[1] - at[1] - 0.1)) / (eye[1] - at[1] - 0.026))
  }
})
