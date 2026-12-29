import { add, hex, mul } from '../../../deadwatch/ending/mesh'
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
    const b = from
    const [r] = roadAt(site, b)!
    const mid = bear(b, r, 0)
    const a = (b * Math.PI) / 180 + (site.dice() - 0.5) * 0.12
    // Up the road, and to the right of whoever goes up it.
    const go: V3 = [Math.cos(a), 0, -Math.sin(a)], right: V3 = [Math.sin(a), 0, Math.cos(a)]
    const at = (x: number, d: number, lift = 0.05): V3 => {
      const p = add(add(mid, right, x), go, d)
      return [p[0], site.land(p[0], p[2]) + lift, p[2]]
    }
    site.draw((s) => {
      for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) {
        const [x0, x1] = [-WIDE + i * 0.9, -WIDE + (i + 1) * 0.9]
        const [d0, d1] = [-HALF + j * HALF, j * HALF]
        // Torn off by hand at both ends.
        const tear = (x: number, d: number): number => (Math.abs(x) > WIDE - 0.01 ? x + Math.sin(d * 9 + b) * 0.16 : x)
        s.quad(at(tear(x0, d0), d0), at(tear(x1, d0), d0), at(tear(x1, d1), d1), at(tear(x0, d1), d1), [0, 1, 0], (i * 7 + j) % 5 ? tape : worn, 27)
      }
    }, { seen: 160 })
    const up = add(at(0, 0.6, 0), mul(at(0, -0.6, 0), -1))
    const l = Math.hypot(...up)
    site.draw((s) => write(s, { o: at(0, 0, 0.11), x: right, y: mul(up, 1 / l), z: [0, 1, 0] }, FILES[layer.id]!, { high: 1.2, wide: 8.2, lines: 1, seed: Math.round(b), fat: 0.66, long: 1.7 }), { seen: 110 })
    yield
  }
}
