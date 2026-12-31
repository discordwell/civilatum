import { add, FLOATS, hex, Sink } from '../../../deadwatch/ending/mesh'
import { KEPT, KEPT_BOARD } from '../../draw/kept'
import { write } from '../../signs'
import type { PlaceId, Site, V3 } from '../../types'
import { bear, LAYERS } from './shape'
import { roadAt } from './strata'

// Where the wide way goes from one layer into the next, a strip of masking tape lies across it, and on it what this once was: he
// wrote the names on when he threw them away.

const FILES: Partial<Record<PlaceId, string>> = {
  trail: 'trail_west_OLD', rally: 'cone rally', coast: 'flamingos (made by ai)', flips: 'fliplot final FINAL 2', exit: 'last exit DO NOT DELETE',
}
const tape = hex(0xf3e6b8), worn = hex(0xe9d89f)
const HALF = 1.15, WIDE = 4.5

export function* names(site: Site): Generator<void, void, void> {
  let from = 16
  for (const layer of LAYERS.slice(1)) {
    while (from < 230 && (roadAt(site, from)?.[1] ?? 0) < layer.y) from += 0.5
    // What is drawn is drawn later: it must not look at `from`, which goes on.
    const b = from
    const [r] = roadAt(site, b)!
    const mid = bear(b, r, 0)
    const a = (b * Math.PI) / 180 + (site.dice() - 0.5) * 0.12
    // Up the road, and to the right of whoever goes up it.
    const go: V3 = [Math.cos(a), 0, -Math.sin(a)], right: V3 = [Math.sin(a), 0, Math.cos(a)]
    // It lies on the road as the road lies, hollow and all, and the writing on it too.
    const at = (x: number, d: number, lift = 0.05): V3 => {
      const p = add(add(mid, right, x), go, d)
      return [p[0], site.land(p[0], p[2]) + lift, p[2]]
    }
    site.draw((s) => {
      const [n, m] = [20, 4]
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const [x0, x1] = [WIDE * ((2 * i) / n - 1), WIDE * ((2 * (i + 1)) / n - 1)]
        const [d0, d1] = [HALF * ((2 * j) / m - 1), HALF * ((2 * (j + 1)) / m - 1)]
        // Torn off by hand at both ends.
        const tear = (x: number, d: number): number => (Math.abs(x) > WIDE - 0.01 ? x + Math.sin(d * 9 + b) * 0.16 : x)
        s.quad(at(tear(x0, d0), d0), at(tear(x1, d0), d0), at(tear(x1, d1), d1), at(tear(x0, d1), d1), [0, 1, 0], ((i >> 1) * 7 + (j >> 1)) % 5 ? tape : worn, 27 + KEPT_BOARD)
      }
    }, { seen: 160 })
    site.draw((s) => {
      const flat = new Sink()
      write(flat, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, FILES[layer.id]!, { high: 1.2, wide: 8.2, lines: 1, seed: Math.round(b), fat: 0.66, long: 1.7 })
      s.room(flat.n / FLOATS)
      for (let k = 0; k < flat.n; k += FLOATS) {
        const [x, d, , , , , r1, g1, b1, stuff] = flat.data.subarray(k, k + FLOATS) as unknown as number[]
        // To be read before the mountain has its colours as well.
        s.corner(...at(x!, d!, 0.13), 0, 1, 0, [r1!, g1!, b1!], stuff! + KEPT)
      }
    }, { seen: 110 })
    yield
  }
}
