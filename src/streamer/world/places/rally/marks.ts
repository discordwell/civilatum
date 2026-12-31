import { mul, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { red, white } from '../../../roll/props/kit'
import { write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { trackAt } from './line'

// What is painted on the road: it lies a finger over the land and follows it.

const OVER = 0.05
/** A piece of paint in the road's own measure: from `s0` to `s1` along it, from `a` to `b` metres to the right of its middle. */
export function patch(s: Sink, site: Site, s0: number, s1: number, a: number, b: number, colour: RGB, over = OVER): void {
  const [n, m] = [Math.max(1, Math.round(Math.abs(s1 - s0))), Math.max(1, Math.round(Math.abs(b - a) / 1.4))]
  const p = (i: number, j: number): V3 => {
    const [x, , z] = trackAt(s0 + ((s1 - s0) * i) / n, a + ((b - a) * j) / m).at
    return [x, site.land(x, z) + over, z]
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) s.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [0, 1, 0], colour, STUFF.matt)
}

/** Red and white stones along the edge of a bend. */
function kerb(s: Sink, site: Site, s0: number, s1: number, side: number): void {
  const n = Math.round((s1 - s0) / 1.8)
  for (let i = 0; i < n; i++) {
    const [a, b] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n]
    const w = Math.sign(side)
    const p = (at: number, d: number, up: number): V3 => {
      const [x, , z] = trackAt(at, side + d * w).at
      return [x, site.land(x, z) + up, z]
    }
    const c = i % 2 ? white : red
    s.quad(p(a, -0.55, 0.03), p(a, 0.5, 0.17), p(b, 0.5, 0.17), p(b, -0.55, 0.03), [0, 1, 0], c, STUFF.matt)
    const out = trackAt(a)
    s.quad(p(a, 0.5, 0.17), p(a, 0.56, -0.2), p(b, 0.56, -0.2), p(b, 0.5, 0.17), mul([Math.sin(out.yaw), 0, Math.cos(out.yaw)], w), c, STUFF.matt)
  }
}

/** Seven places on the grid, two and two; the fifth is his. [s, side] of the middle of each. */
export const GRID: readonly (readonly [s: number, side: number])[] = [[-6, -3], [-10, 3], [-14, -3], [-18, 3], [-22, -3], [-26, 3], [-30, -3]]

/** `line`: so far along the road one starts there: 0 in the race, LINE of gate.ts on the island. */
export function paintRoad(site: Site, line = 0): void {
  site.draw((s) => {
    for (const [s0, s1, side] of [[62, 108, 6.8], [90, 140, -6.8], [106, 144, 6.8], [258, 312, -6.3], [306, 356, -6.3], [393, 446, -5.3], [376, 402, 5.3], [491, 524, -5.3], [525, 553, 5.9],
      [493, 511, 5.3], [555, 595, 6.8], [600, 651, 6.8], [555, 585, -6.8], [620, 655, -6.8]]) kerb(s, site, s0, s1, side)
    // The line one starts at, in squares.
    for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) patch(s, site, line - 0.8 + j * 0.8, line + j * 0.8, i - 7, i - 6, (i + j) % 2 ? white : [0.12, 0.13, 0.2])
    for (const [from, side] of GRID) {
      const at = from + line
      patch(s, site, at + 2.7, at + 3, side - 1.7, side + 1.7, white)
      for (const k of [-1, 1]) patch(s, site, at + 0.6, at + 3, side + k * 1.7 - 0.13, side + k * 1.7 + 0.13, white)
    }
    // His is still free.
    const his = trackAt(line + GRID[4][0] + 0.6, GRID[4][1])
    const [fx, fz] = [Math.cos(his.yaw), -Math.sin(his.yaw)]
    write(s, { o: [his.at[0], site.land(his.at[0], his.at[2]) + 0.08, his.at[2]], x: [-fz, 0, fx], y: [fx, 0, fz], z: [0, 1, 0] }, '2', { high: 2.1, colour: white, wobble: 0.6, seed: 2, fat: 0.62 })
    // The zebra.
    for (let i = 0; i < 7; i++) patch(s, site, ZEBRA - 2, ZEBRA + 2, i * 2 - 6.5, i * 2 - 5.5, white)
  }, { seen: 500 })
}
/** Where Mother crosses. */
export const ZEBRA = 10
