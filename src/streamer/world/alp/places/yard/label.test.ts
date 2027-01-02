import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { label, side, WIDE } from './label'

// The cellar has the label of whoever drew it last (draw/alp/label.ts), cut into corners: drawn with something this does not know it would be a blank disc on three hundred cheeses, and nobody would hear of it.
it('cuts the label that is drawn into corners: its paper is round and as wide as it should be, and there are words and a mouse on it', () => {
  for (const fine of [0, 1, 2] as const) {
    const s = new Sink(), colours = new Set<string>()
    label(s, side([0, 0, 0], [0, 0, 1]), fine)
    let wide = 0
    for (let i = 0; i < s.n; i += FLOATS) {
      const [x, y] = [s.data[i]!, s.data[i + 1]!]
      wide = Math.max(wide, Math.hypot(x, y))
      colours.add([6, 7, 8].map((k) => s.data[i + k]!.toFixed(2)).join())
    }
    expect(wide).toBeCloseTo(WIDE, 1)
    expect(colours.size, `in size ${fine}`).toBeGreaterThan(3)
    expect(s.n / FLOATS / 3, `triangles in size ${fine}`).toBeGreaterThan([60, 300, 900][fine]!)
    expect(s.n / FLOATS / 3, `triangles in size ${fine}`).toBeLessThan([500, 2000, 5000][fine]!)
  }
})
