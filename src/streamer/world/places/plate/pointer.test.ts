import { expect, test } from 'vitest'
import { add, dot, mul, unit, type V3 } from '../../../deadwatch/ending/mesh'
import { pointerFrame } from './pointer'

// An art director's picture 06 (2026-12-31): over the plate the pointer had lain down, and from as low as he is one saw it on edge, "two loose white triangles".
test('the pointer has its face to the lens from everywhere, and none of it is in the ground', () => {
  for (const eye of [[12, 1, 0], [5, 0.9, 9], [-14, 6, 3], [2, 15, 4]] as V3[]) for (let y = 0.1; y < 12; y += 0.4) {
    const f = pointerFrame([0, y, 0], eye, 0)
    expect(dot(f.x, unit([eye[0], eye[1] - y, eye[2]])), `from ${eye}, ${y} up`).toBeGreaterThan(0.99)
    // Its tail, and its two wings.
    for (const [u, v] of [[1.72, -5], [0, -4.3], [3.1, -3.1]] as const) expect(add(add(f.o, mul(f.z, -u)), f.y, v)[1], `from ${eye}, ${y} up`).toBeGreaterThan(-0.05)
  }
})
