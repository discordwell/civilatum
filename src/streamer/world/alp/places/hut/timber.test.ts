import { expect, it } from 'vitest'
import { FLOATS, Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../stuff'
import { skin } from './timber'

// The shingles of both roofs had their rows the other way round and so looked down: lit from below, black from near and grey from afar, and nobody had seen why (two art directors, 2027-01-02).
it('whatever is closed looks outwards, whichever way round somebody has laid its rows', () => {
  // A shingle: wide, flat, and a little thicker at its foot.
  const row = (x: number, h: number): V3[] => [[x, h, 1.2], [x, h + 0.02, 0], [x, h, -1.2], [x, 0, -1.2], [x, 0, 1.2]], rows = [row(0, 0.15), row(3, 0.2), row(6, 0.25)]
  for (const all of [rows, rows.map((r) => [...r].reverse())]) {
    const s = new Sink()
    skin(s, all, [0.5, 0.5, 0.5], ALP.shingle)
    for (let i = 0; i < s.n; i += FLOATS) {
      const [, y, z, , up, side] = s.data.subarray(i, i + 6)
      expect(up! * (y! - 0.1)).toBeGreaterThanOrEqual(0)
      expect(side! * z!).toBeGreaterThanOrEqual(-1e-6)
    }
  }
})
