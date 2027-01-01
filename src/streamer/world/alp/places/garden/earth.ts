import type { RGB } from '../../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { sheet } from '../../grown'
import { dug, G, level, on, path, PATH } from './lay'

// The earth of the garden: dug, raked, drawn up into ridges, with the furrow he rides in. One skin on each side of the path; he rolls on it as it is drawn.

const LOAM: RGB = [0.27, 0.2, 0.15], DRY: RGB = [0.38, 0.3, 0.235]
/** How far beside the middle line the beds begin; metres of a piece along the path, and how many points it has across and along. */
const EDGE = 0.9, LONG = 8, ACROSS = 58, ALONG = 9
export function* earth(site: Site): Generator<void, void, void> {
  const wide = G.t - PATH - EDGE
  for (const side of [1, -1] as const) for (let s0 = -G.s; s0 < G.s; s0 += LONG) {
    // Worked out once for each point, and a few rows at a time: the net asks for each of them three times.
    const high = new Float32Array((ACROSS + 1) * (ALONG + 1)), where = (i: number, j: number): readonly [s: number, t: number, inner: number] => {
      const s = s0 + (j / ALONG) * LONG, k = i / ACROSS, near = path(s) + side * (PATH + EDGE * 0.4)
      return [s, side > 0 ? near + k * (G.t - near) : -G.t + k * (near + G.t), side > 0 ? k : 1 - k]
    }
    for (let j = 0; j <= ALONG; j++) {
      for (let i = 0; i <= ACROSS; i++) { const [s, t] = where(i, j); high[j * (ACROSS + 1) + i] = dug(s, t) }
      if (j % 3 === 2) yield
    }
    const at = (u: number, v: number): readonly [i: number, j: number, over: number] => { const [i, j] = [Math.round(((u + 1) / 2) * ACROSS), Math.round(v * ALONG)]; return [i, j, high[j * (ACROSS + 1) + i]!] }
    site.draw((sink) => sheet(sink, (u, v) => {
      const [i, j, over] = at(u, v), [s, t, inner] = where(i, j), [x, z] = on(s, t)
      // At the path it runs out flat, and under it; and at the fence it goes under the turf, here a little sooner and there later. Under the land as it really lies there, for the path is worn up to a metre deeper than the garden: its edge had hung in the air beside it, and at the gate
      // all of it ended like a tray (2027-01-01). Two hands' breadth under it, for that has a point every two metres only.
      const beside = on(s, path(s) + side * (PATH + EDGE * 0.4)), foot = Math.min(level(s, t) - 0.45, site.land(beside[0], beside[1]) - 0.15), low = Math.min(level(s, t) - 0.08, site.land(x, z) - 0.15)
      const fence = Math.min(G.s - Math.abs(s), G.t - Math.abs(t)), brink = Math.min(fence * 2.5, fence + 0.9 * hills(s / 2.1, t / 2.1, 62))
      return [x, mix(low, mix(foot, level(s, t) + over, rise(0, 2.6, inner * wide)), rise(0.2, 2, brink)), z]
    }, {
      kind: 'earth', net: [ACROSS, ALONG], flip: true,
      c: (u, v) => {
        const [i, j] = at(u, v), [s, t] = where(i, j), d = 0.35 + 0.35 * hills(s / 6, t / 6, 61)
        return [mix(LOAM[0], DRY[0], d), mix(LOAM[1], DRY[1], d), mix(LOAM[2], DRY[2], d)]
      },
      as: (u, v) => [0, Math.min(1, Math.max(0, at(u, v)[2] * 0.5))],
    }), { solid: true, floor: 'dirt', seen: 500 })
    yield
  }
}
