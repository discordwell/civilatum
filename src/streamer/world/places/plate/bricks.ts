import { box, hex, mul, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe } from '../../../roll/props/kit'
import { STUFF, type Site } from '../../types'

// Toy bricks as big as houses.

export const red: RGB = hex(0xef273a)
export const gold: RGB = hex(0xffbd17)
export const blue: RGB = hex(0x2374de)
/** One course is so high. */
export const COURSE = 1

/**
 * Laid bricks that fill a box: courses of 1 m, each shifted by half a brick, and low studs on the top. `long` is the length of one
 * brick, laid along the longer side.
 */
export function laid(s: Sink, low: V3, high: V3, c: RGB = red, long = 3): void {
  const [w, h, d] = [high[0] - low[0], high[1] - low[1], high[2] - low[2]]
  const alongX = w >= d
  const run = alongX ? w : d
  const rows = Math.max(1, Math.round(h / COURSE))
  for (let j = 0; j < rows; j++) {
    const [y0, y1] = [low[1] + (h * j) / rows, low[1] + (h * (j + 1)) / rows]
    const cuts = [0]
    for (let x = j % 2 ? long / 2 : long; x < run - 0.4; x += long) cuts.push(x)
    cuts.push(run)
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1], cuts[i]]
      const mid = (a + b) / 2
      const o: V3 = alongX ? [low[0] + mid, (y0 + y1) / 2, low[2] + d / 2] : [low[0] + w / 2, (y0 + y1) / 2, low[2] + mid]
      const half: V3 = alongX ? [(b - a) / 2 - 0.015, (y1 - y0) / 2, d / 2] : [w / 2, (y1 - y0) / 2, (b - a) / 2 - 0.015]
      block(s, turned(o, 0), half, mul(c, 0.94 + 0.06 * ((i + j) % 2)), 0.06, STUFF.gloss)
    }
  }
  studs(s, [low[0], high[1], low[2]], w, d, c)
}

/** Studs on a level top, one to a square metre, so low that one rolls over them. */
export function studs(s: Sink, [x, y, z]: V3, w: number, d: number, c: RGB): void {
  const [nx, nz] = [Math.max(1, Math.round(w)), Math.max(1, Math.round(d))]
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++)
    lathe(s, turned([x + ((i + 0.5) * w) / nx, y, z + ((j + 0.5) * d) / nz], 0), [[0, 0.3], [0.05, 0.3], [0.075, 0.27]], c, 8, STUFF.gloss, 'top')
}

/** Bricks one can stand on: drawn as laid(), solid as a plain box. */
export function bricks(site: Site, low: V3, high: V3, c: RGB = red, long = 3): void {
  site.draw((s) => laid(s, low, high, c, long), { seen: 500 })
  site.draw((s) => box(s, turned([(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2], 0),
    [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2, (high[2] - low[2]) / 2], c), { solid: 'only', floor: 'rubber' })
}
