import { add, cross, dot, hex, mul, sub, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { paperBall } from '../../../roll/props'
import { STUFF, type Prop, type Put, type RGB, type Site, type V3 } from '../../types'
import { bear, layerAt, slopeAt, VIEW } from './shape'

// The snow on the mountain: paper that was thrown at the basket, years of it, half sunk into each other.

const white: RGB = hex(0xf6f3e8)
/** A lump with flat faces, `n` round it and `rows` high; where two lie side by side each has a shape of its own. */
function lump(s: Sink, seed: number, n: number, rows: number): void {
  const dice = (i: number): number => {
    const x = Math.sin((i + seed * 71) * 127.1 + 311.7) * 43758.5453
    return x - Math.floor(x)
  }
  const at = (i: number, j: number): V3 => {
    const a = ((i % n) + (j % 2) * 0.5) / n * 2 * Math.PI, b = (j / rows) * Math.PI
    const r = j === 0 || j === rows ? 0.86 : 0.74 + 0.34 * dice((i % n) * 7 + j * 31)
    return [Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r]
  }
  const face = (a: V3, b: V3, c: V3): void => {
    let m = unit(cross(sub(b, a), sub(c, a)))
    if (dot(m, add(add(a, b), c)) < 0) m = mul(m, -1)
    s.room(3)
    for (const p of [a, b, c]) s.corner(p[0], p[1], p[2], m[0], m[1], m[2], white, STUFF.paper)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    if (j) face(at(i, j), at(i + 1, j), at(i + (j % 2), j + 1))
    if (j < rows - 1) face(at(i + 1, j), at(i + (j % 2), j + 1), at(i + 1 + (j % 2), j + 1))
  }
}
const lumps: readonly Prop[] = Array.from({ length: 12 }, (_, i) => {
  // Keep the same three collision shapes, in order, under the different stocks.
  const seed = 1 + i % 3
  const sheet = (s: Sink, soft: number) =>
    paperBall(s, turned([0, -0.855, 0], 0), i, 8, i % 4, +(i % 4 === 3), soft)
  return {
    id: `heap.snow.${i}`, solid: (s) => lump(s, seed, 6, 4), floor: 'paper',
    draw: (s) => sheet(s, 0.76), plain: 11, between: { upto: 28, draw: (s) => sheet(s, 0.4) }, far: (s) => lump(s, seed, 5, 3), seen: 460,
  }
})

/** `free`: whether there is room for one of so many metres. */
export function* snow(site: Site, free: (b: number, y: number, r: number) => boolean): Generator<void, void, void> {
  for (let i = 0, put = 0; i < 1400 && put < 210; i++) {
    if (i % 100 === 99) yield
    const b = site.dice() * 360
    // Few at the bottom, and most of them round the edge of the terrace.
    const y = 40.3 - 30 * site.dice() ** 1.7
    const size = 1 + site.dice() ** 2 * 2.6
    if (!free(b, y, size)) continue
    const [x, , z] = bear(b, slopeAt(y), 0)
    const how: Put = { of: layerAt(y).id, y: -size * (0.1 + site.dice() * 0.35), size, yaw: site.dice() * 6.28, tilt: [site.dice(), site.dice()] }
    // Where one stands on the terrace and looks (heap.view) one lay before his wheel.
    if (Math.hypot(x - VIEW[0], z - VIEW[1]) > VIEW[2]) site.put(lumps[put % lumps.length]!, x, z, how)
    put++
  }
}
