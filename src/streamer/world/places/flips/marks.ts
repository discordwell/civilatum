import { mul, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import type { Site } from '../../types'
import { CANNON, F, LOOP, pins, PINS } from './plan'
import { C } from './shapes'

// What is painted on the floor: it was a car park once. White bays, a line to follow, the places of the pins, and the marks
// of a great many tyres.

const UP: V3 = [0, 1, 0]
const Y = F + 0.035
const white: RGB = [0.93, 0.86, 0.86], worn: RGB = [0.27, 0.17, 0.36]

/** A line of paint from (ax, az) to (bx, bz). */
function stripe(s: Sink, ax: number, az: number, bx: number, bz: number, wide: number, c: RGB = white, y = Y): void {
  const l = Math.hypot(bx - ax, bz - az) || 1
  const [u, v] = [((bz - az) / l) * wide / 2, (-(bx - ax) / l) * wide / 2]
  s.quad([ax + u, y, az + v], [bx + u, y, bz + v], [bx - u, y, bz - v], [ax - u, y, az - v], UP, c, 0)
}
/** Part of a ring. */
function ring(s: Sink, x: number, z: number, r: number, wide: number, c: RGB, from = 0, to = Math.PI * 2, y = Y): void {
  const n = Math.max(4, Math.ceil((to - from) * Math.max(2, r / 1.4)))
  const p = (a: number, q: number): V3 => [x + Math.cos(a) * q, y, z + Math.sin(a) * q]
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    s.quad(p(a, r - wide / 2), p(b, r - wide / 2), p(b, r + wide / 2), p(a, r + wide / 2), UP, c, 0)
  }
}
/** Bays in a row along x, open to one side: `deep` below 0 to the north. */
function bays(s: Sink, x: number, z: number, n: number, wide: number, deep: number): void {
  for (let i = 0; i <= n; i++) stripe(s, x + i * wide, z, x + i * wide, z + deep, 0.24)
  stripe(s, x - 0.12, z, x + n * wide + 0.12, z, 0.24)
}

export function setMarks(site: Site): void {
  site.draw((s) => {
    bays(s, 204, -202.6, 6, 4.6, 8)
    bays(s, 150, -201.6, 6, 4.6, 6.4)
    bays(s, 172, -101.6, 11, 4.6, -3)
    // Three arrows from the canvas to the pins.
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) {
      const x = 213 + i * 4.4
      stripe(s, x, PINS.z, x - 2, PINS.z + k * 2.2, 0.62, C.yellow)
    }
    for (const [x, z] of pins()) ring(s, x, z, 1.25, 0.18, white)
    // The triangle they stand in.
    const [a, b] = [PINS.x - 3.8, PINS.x + 3 * PINS.row + 2.4]
    stripe(s, a, PINS.z, b, PINS.z - 9.6, 0.22)
    stripe(s, a, PINS.z, b, PINS.z + 9.6, 0.22)
    stripe(s, b, PINS.z - 9.6, b, PINS.z + 9.6, 0.22)
    // Round the cannon, as on a clock, and a dashed line into the loop.
    for (let i = 0; i < 24; i++) ring(s, CANNON.x, CANNON.z, CANNON.turn + 1.7, i % 2 ? 0.5 : 0.9, i % 2 ? white : C.yellow, (i / 24) * Math.PI * 2, ((i + 0.42) / 24) * Math.PI * 2)
    for (let x = 160; x < LOOP.x - 12; x += 4) stripe(s, x, LOOP.z0, x + 2.2, LOOP.z0, 0.3)
    skids(s, site)
  }, { seen: 260 })
}

/** Two tracks beside each other, in a bend. */
function skids(s: Sink, site: Site): void {
  const list: readonly (readonly [x: number, z: number, r: number, from: number, long: number])[] = [
    [172, -161, 9, 0.2, 1.9], [216, -140, 13, 3.6, 1.2], [160, -132, 7, 4.4, 2.4], [236, -166, 10, 1.1, 1.7], [152, -122, 11, 5.4, 1.1], [184, -184, 16, 0.9, 0.7], [228, -188, 8, 2.6, 2.2],
    [206, -160, 22, 4.9, 0.6], [246, -140, 9, 2.2, 1.5],
  ]
  for (const [x, z, r, from, long] of list) for (const k of [-1.6, 1.6]) {
    ring(s, x, z, r + k, 0.62, mul(worn, 1 + site.dice() * 0.12), from + site.dice() * 0.1, from + long, F + 0.026)
  }
}
