import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { BOX, lunch, weave } from './tools'

// Two art directors, 2027-01-01: an outer leaf of the salad in the basket went out through the wicker, and hung there before it like a folded strip of green card. What hangs out over the rim may.
it('has nothing in the basket that goes through its wall', () => {
  /** How far out a point is, 1 in the wall. */
  const out = (x: number, y: number, z: number): number => { const h = y / BOX.high; return Math.hypot(x / weave(0, h)[0], z / weave(Math.PI / 2, h)[2]) }
  for (const near of [0, 1, 2] as const) {
    const s = new Sink(), through = new Set<string>()
    lunch(s, near)
    for (let t = 0; t < s.n; t += FLOATS * 3) for (let e = 0; e < 3; e++) {
      const [a, b] = [e, (e + 1) % 3].map((k) => [0, 1, 2].map((j) => s.data[t + k * FLOATS + j]!) as [number, number, number]) as [[number, number, number], [number, number, number]], [p, q] = [out(...a), out(...b)]
      if (p < 1 === q < 1) continue
      const y = a[1] + ((b[1] - a[1]) * (1 - p)) / (q - p)
      if (y > 0 && y < BOX.high * 0.95) through.add(`${near}: ${a.map((v) => v.toFixed(1)).join(' ')}`)
    }
    expect([...through]).toEqual([])
  }
})
