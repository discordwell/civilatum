import { dice, hex, mix3, mul, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Site } from '../../types'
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
  s.quad([ax + u, y, az + v], [bx + u, y, bz + v], [bx - u, y, bz - v], [ax - u, y, az - v], UP, c, STUFF.road)
}
/** Part of a ring. */
function ring(s: Sink, x: number, z: number, r: number, wide: number, c: RGB, from = 0, to = Math.PI * 2, y = Y): void {
  const n = Math.max(4, Math.ceil((to - from) * Math.max(5, r / 1.4)))
  const p = (a: number, q: number): V3 => [x + Math.cos(a) * q, y, z + Math.sin(a) * q]
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    s.quad(p(a, r - wide / 2), p(b, r - wide / 2), p(b, r + wide / 2), p(a, r + wide / 2), UP, c, STUFF.road)
  }
}
/** Bays in a row along x, open to one side: `deep` below 0 to the north. */
function bays(s: Sink, x: number, z: number, n: number, wide: number, deep: number): void {
  for (let i = 0; i <= n; i++) {
    const xx = x + i * wide
    for (let j = 0; j < 12; j++) {
      const u = dice(i * 73 + j + x)
      if (u < 0.09) continue
      const t = (j + (u < 0.34 ? 0.3 : 0)) / 12
      const c = mix3(worn, white, 0.34 + 0.45 * u)
      stripe(s, xx, z + t * deep, xx, z + (j + 1) * deep / 12, 0.13 + u * 0.09, c)
      if (i < n) stripe(s, xx + t * wide, z, xx + (j + 1) * wide, z, 0.16 + u * 0.06, c)
    }
  }
}

export function setMarks(site: Site): void {
  site.draw((s) => {
    bays(s, 204, -202.6, 6, 4.6, 8)
    bays(s, 150, -201.6, 6, 4.6, 6.4)
    bays(s, 172, -101.6, 11, 4.6, -3)
    bays(s, 163, -141, 4, 4.5, 7.5)
    bays(s, 166, -166, 3, 4.6, 6)
    litter(s, 165.7, -136.1)
    litter(s, 220, -166)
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

// A slotted iron drain, a few windblown leaves and a torn parking stub.
function litter(s: Sink, x: number, z: number) {
  const y = F + 0.043, steel = hex(0x51485a)
  const line = (u: number, v: number, w: number, c: RGB, h: number) =>
    stripe(s, x + u, z - v, x + u, z + v, w, c, y + h)
  line(0, 0.53, 1.4, steel, 0)
  line(0, 0.45, 1.26, C.ink, 0.007)
  for (let i = -4; i <= 4; i++) line(i * 0.135, 0.45, 0.065, steel, 0.013)
  for (let i = 0; i < 8; i++) {
    const f = turned([x + 1.8 * dice(i + x) - 0.85, y + 0.024, z + 1.7 * dice(i + z) - 0.6], i * 7.2)
    const c = i % 2 ? hex(0xc98235) : hex(0xc6aa44)
    const p = (u: number, v: number): V3 =>
      [f.o[0] + u * f.x[0] + v * f.z[0], f.o[1] + 0.4 * Math.abs(v), f.o[2] + u * f.x[2] + v * f.z[2]]
    for (const k of [-1, 1]) {
      s.quad(p(-0.16, 0), p(-0.075, -0.083 * k), p(0.05, -0.07 * k), p(0.2, 0),
        UP, k < 0 ? c : mul(c, 0.78), STUFF.paper)
    }
    s.quad(p(-0.26, 0.023), p(-0.25, 0.033), p(-0.12, 0.004), p(-0.12, -0.005), UP, worn, STUFF.wood)
  }
  const slip = (v: number, w: number, c: RGB, h: number) =>
    stripe(s, x + 0.81 + v, z + 0.84 - v * 0.42, x + 0.94 + v, z + 1.15 - v * 0.42, w, c, y + h)
  slip(0, 0.63, C.white, 0)
  slip(0.2, 0.13, C.red, 0.007)
  for (let i = 0; i < 5; i++) slip(-0.22 + i * 0.057, 0.017, C.ink, 0.006)
  for (let i = 0; i < 14; i++) {
    const u = x + 2 + dice(x + i) * 2.5, v = z + 0.8 + 1.7 * dice(z - i)
    const r = 0.07 + 0.78 * dice(i * 2) ** 3, level = F + 0.013 + i * 0.0014
    const p = (j: number): V3 => {
      const a = j * Math.PI / 9, k = r * (0.83 + 0.31 * dice(i * 73 + j % 18))
      return [u + k * Math.cos(a), level, v + k * Math.sin(a) * 0.72]
    }
    for (let j = 0; j < 18; j += 2)
      s.quad([u, level, v], p(j), p(j + 1), p(j + 2), UP, i % 2 ? hex(0x462f58) : hex(0x543b5f), STUFF.gloss)
  }
}
