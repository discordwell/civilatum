import { expect, it } from 'vitest'
import { dice, dot, len, mul, sub, type V3 } from '../../../../deadwatch/ending/mesh'
import { keepsOff } from './feather'

// Two art directors, 2027-01-01: a feather had lain over the eye of a hen, and grey paper flew past the lens before his best face.
it('keeps a feather two wheels from the lens, and off the line from there to every face', () => {
  const lens: V3 = [0, 3, 0], faces: readonly V3[] = [[11, 2, 1], [16, 7, -6]], r = (k: number, far: number): number => (dice(k) * 2 - 1) * far
  for (let i = 0; i < 4000; i++) {
    const p = keepsOff([r(i, 18), 3 + r(i + 0.3, 7), r(i + 0.7, 12)], { lens, faces }), d = sub(p, lens)
    expect(len(d)).toBeGreaterThan(5.19)
    for (const face of faces) {
      const way = sub(face, lens), t = dot(d, way) / len(way)
      // Half a feather, and as much of the face as there is at that distance.
      if (t > 0 && t < len(way)) expect(len(sub(d, mul(way, t / len(way))))).toBeGreaterThan(0.6 + (1 * t) / len(way))
    }
  }
})
