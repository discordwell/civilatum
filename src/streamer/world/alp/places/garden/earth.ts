import type { RGB } from '../../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { sheet } from '../../grown'
import { dug, G, ground, level, on, path, PATH } from './lay'

// The earth of the garden: dug, raked, drawn up into ridges, with the furrow he rides in. One skin on each side of the path; he rolls on it as it is drawn.

const LOAM: RGB = [0.3, 0.205, 0.135], DRY: RGB = [0.42, 0.31, 0.215]
/** How far beside the middle line the beds begin. */
const EDGE = 0.9
export function* earth(site: Site): Generator<void, void, void> {
  for (const side of [1, -1]) for (let s0 = -G.s; s0 < G.s; s0 += 24) {
    // Across it is fine enough for a furrow, along it needs less.
    const wide = G.t - PATH - EDGE, across = 58
    site.draw((sink) => sheet(sink, (u, v) => {
      const s = s0 + v * 24, k = (u + 1) / 2, near = path(s) + side * (PATH + EDGE * 0.4), t = side > 0 ? near + k * (G.t - near) : -G.t + k * (near + G.t)
      const inner = side > 0 ? k : 1 - k, [x, z] = on(s, t)
      // At the path it runs out flat, and under it.
      const e = rise(0, 2.6, inner * wide)
      return [x, mix(level(s, t) - 0.45, ground(s, t), e), z]
    }, {
      kind: 'earth', net: [across, 26], flip: true,
      c: (u, v) => {
        const s = s0 + v * 24, k = (u + 1) / 2, t = side > 0 ? k * G.t : -G.t + k * G.t, d = 0.5 + 0.5 * hills(s / 6, t / 6, 61)
        return [LOAM[0] + (DRY[0] - LOAM[0]) * d * 0.7, LOAM[1] + (DRY[1] - LOAM[1]) * d * 0.7, LOAM[2] + (DRY[2] - LOAM[2]) * d * 0.7]
      },
      as: (u, v) => { const s = s0 + v * 24, k = (u + 1) / 2, t = side > 0 ? k * G.t : -G.t + k * G.t; return [0, Math.min(1, Math.max(0, dug(s, t) * 0.5))] },
    }), { solid: true, floor: 'dirt', seen: 500 })
    yield
  }
}
