import { box, hex, mul, turned, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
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
  courses(s, low, high, c, long)
  studs(s, [low[0], high[1], low[2]], high[0] - low[0], high[2] - low[2], c)
}
function courses(s: Sink, low: V3, high: V3, c: RGB, long: number): void {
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
}

/** Studs on a level top, one to a square metre, so low that one rolls over them. */
export function studs(s: Sink, [x, y, z]: V3, w: number, d: number, c: RGB): void {
  const [nx, nz] = [Math.max(1, Math.round(w)), Math.max(1, Math.round(d))]
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++)
    lathe(s, turned([x + ((i + 0.5) * w) / nx, y, z + ((j + 0.5) * d) / nz], 0), [[0, 0.3], [0.05, 0.3], [0.075, 0.27]], c, 8, STUFF.gloss, 'top')
}

/** Bricks one can stand on: drawn as laid(), solid as a plain box. */
export function bricks(site: Site, low: V3, high: V3, c: RGB = red, long = 3): void {
  site.draw((s) => courses(s, low, high, c, long), { seen: 500 })
  site.draw((s) => studs(s, [low[0], high[1], low[2]], high[0] - low[0], high[2] - low[2], c), { seen: 120 })
  site.draw((s) => box(s, turned([(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2], 0),
    [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2, (high[2] - low[2]) / 2], c), { solid: 'only', floor: 'rubber' })
}

/**
 * A slope of toy bricks, `wide` across x (or z), from (a, y0) to (b, y1) along the other axis: smooth plates on top with a groove
 * between them and a rim, courses on its sides. Solid as drawn, but for the rim.
 */
export function slope(site: Site, along: 'x' | 'z', mid: number, wide: number, [a, y0]: readonly [number, number], [b, y1]: readonly [number, number], foot: number, c: RGB = red): void {
  const p = (u: number, y: number, v: number): V3 => (along === 'x' ? [u, y, v] : [v, y, u])
  const [l, r] = [mid - wide / 2, mid + wide / 2]
  const at = (u: number): number => y0 + ((y1 - y0) * (u - a)) / (b - a)
  const run = Math.abs(b - a), way = Math.sign(b - a)
  const up = unit(p(-(y1 - y0) * way, run, 0))
  const dark = mul(c, 0.86)
  site.draw((s) => {
    const n = Math.max(1, Math.round(run / 3))
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]
      const tint = mul(c, i % 2 ? 0.95 : 1)
      s.quad(p(u0, at(u0), l), p(u0, at(u0), r), p(u1, at(u1), r), p(u1, at(u1), l), up, tint, STUFF.matt)
      // The groove, and a rim of studs along both edges.
      if (i) s.quad(p(u0 - 0.05 * way, at(u0) + 0.012, l), p(u0 - 0.05 * way, at(u0) + 0.012, r), p(u0 + 0.05 * way, at(u0) + 0.016, r), p(u0 + 0.05 * way, at(u0) + 0.016, l), up, mul(c, 0.68), STUFF.matt)
      for (let k = 0; k < 3; k++) for (const v of [l + 0.42, r - 0.42]) {
        const u = u0 + ((u1 - u0) * (k + 0.5)) / 3
        const tilt = Math.atan2((y1 - y0) * way, run)
        lathe(s, along === 'x' ? turned(p(u, at(u), v), 0, 0, tilt * way) : turned(p(u, at(u), v), 0, tilt * -way * -1, 0), [[0, 0.24], [0.06, 0.24], [0.08, 0.21]], tint, 8, STUFF.gloss, 'top')
      }
    }
    // Its sides, laid in courses that end where the slope cuts them.
    for (const v of [l, r]) for (let y = foot, j = 0; y < Math.max(y0, y1) - 0.01; y += 0.75, j++) {
      const top = y + 0.75
      const edge = (h: number): number => (Math.abs(y1 - y0) < 1e-6 ? a : a + ((b - a) * Math.min(1, Math.max(0, (h - y0) / (y1 - y0)))))
      const [full, some] = [edge(top), edge(y)]
      const high = y1 > y0 ? b : a
      const long = Math.abs(high - some)
      const cuts = [0]
      for (let q = j % 2 ? 1.5 : 3; q < long - 0.3; q += 3) cuts.push(q)
      cuts.push(long)
      const back = Math.sign(some - high) || 1
      for (let i = 1; i < cuts.length; i++) {
        const [q0, q1] = [high + back * cuts[i - 1], high + back * (cuts[i] - 0.035)]
        const h = (q: number): number => Math.min(top - 0.03, at(q))
        const bend = (full - q0) * (full - q1) < 0
        const tint = mul(dark, 0.92 + 0.08 * ((i + j) % 2))
        const nv = p(0, 0, v === l ? -1 : 1)
        const face = (m: number, o: number): void => s.quad(p(m, y, v), p(o, y, v), p(o, Math.max(y, h(o)), v), p(m, Math.max(y, h(m)), v), nv, tint, STUFF.gloss)
        if (bend) {
          face(q0, full)
          face(full, q1)
        } else face(q0, q1)
      }
    }
    const end = y1 > y0 ? b : a
    for (let y = foot, j = 0; y < Math.max(y0, y1) - 0.01; y += 0.75, j++) for (let q = l; q < r - 0.01; q += wide / 2)
      s.quad(p(end, y, q + 0.02), p(end, y, q + wide / 2 - 0.02), p(end, Math.min(y + 0.72, Math.max(y0, y1)), q + wide / 2 - 0.02), p(end, Math.min(y + 0.72, Math.max(y0, y1)), q + 0.02), p(y1 > y0 ? way : -way, 0, 0),
        mul(dark, 0.94 + 0.06 * (j % 2)), STUFF.gloss)
  }, { seen: 500 })
  // What one stands on and bumps into.
  site.draw((s) => {
    s.quad(p(a, y0, l), p(a, y0, r), p(b, y1, r), p(b, y1, l), up, c, 0)
    for (const v of [l, r]) s.quad(p(a, foot, v), p(b, foot, v), p(b, y1, v), p(a, y0, v), p(0, 0, v === l ? -1 : 1), c, 0)
    const [end, y] = y1 > y0 ? [b, y1] : [a, y0]
    s.quad(p(end, foot, l), p(end, foot, r), p(end, y, r), p(end, y, l), p(y1 > y0 ? way : -way, 0, 0), c, 0)
  }, { solid: 'only', floor: 'rubber' })
}
