import { add, along, atIn, hex, tube, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { sides } from '../../../roll/props/kit'
import { smalls } from '../../things/small'
import { STUFF, type Actor, type Site } from '../../types'
import { part, put } from './bake'
import { down } from './ground'
import { gustAt } from './wind'

// Washing on the quay, between two pencils, and the sun shines through it: a red union suit with its flap open, a handkerchief, a sock that
// has lost the other one. It hangs from clothes pegs, and those are asleep, too.

const red = hex(0xd8432f), white = hex(0xfff3d6), blue = hex(0x3f8fc0)
/** Who hangs there: its outline as rows from the line down, [from, to] across for each piece; its colour. */
interface Cloth { at: number; paint: RGB; dots?: RGB; pieces: readonly (readonly [x0: number, x1: number, top: number, low: number])[] }
const LINE: readonly Cloth[] = [
  { at: 1.15, paint: white, dots: red, pieces: [[-0.7, 0.7, 0, 1.25]] },
  { at: 3.35, paint: red, pieces: [[-0.55, 0.55, 0, 1.15], [-1, -0.55, 0.05, 0.4], [0.55, 1, 0.05, 0.4], [-0.52, -0.06, 1.15, 2.2], [0.06, 0.52, 1.15, 2.2]] },
  { at: 5.3, paint: blue, pieces: [[-0.24, 0.24, 0, 0.85], [-0.24, 0.62, 0.85, 1.22]] },
]
const LONG = 6.6, HIGH = 3

export function washing(site: Site, u: number, v: number): void {
  const p = down(u, v), y = site.land(p.x, p.z), f = turned([p.x, y, p.z], p.yaw + 0.25)
  for (const k of [0, LONG]) {
    const o = atIn(f, [k, 1.5, 0])
    // The pencil stands on its point.
    site.draw((s) => put(s, part('pencil far', (q) => smalls.pencil!.far!(q)), turned(o, p.yaw, 0, Math.PI / 2 + (k ? 0.05 : -0.04))), { seen: 160 })
  }
  const actor: Actor<0> = {
    id: 'trail.washing', at: atIn(f, [LONG / 2, 1.5, 0]), wakes: 30, seen: 120,
    begin: () => 0,
    step() {},
    draw(_me, sink, s) {
      const t = s.tick / 60, gust = Math.abs(gustAt(t, s.seed, p.x)[0]) / 7
      const sag = (x: number): number => HIGH - 0.28 * 4 * (x / LONG) * (1 - x / LONG)
      tube(sink, along([0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => atIn(f, [k * LONG, sag(k * LONG), 0])), () => 0.025, f.y), { c: white, segs: 4 })
      for (const c of LINE) {
        for (const [x0, x1, top, low] of c.pieces) sheet(sink, f, c, x0, x1, top, low, (x, d) => {
          const deep = d * (0.16 + 0.75 * gust), wave = Math.sin(t * 2.6 + c.at + x * 1.8 - d * 2.2) * 0.13 * d + Math.sin(t * 1.1 + c.at) * 0.1 * d
          return atIn(f, [c.at + x + Math.sin(t * 1.9 + d * 2 + c.at) * 0.03 * d, sag(c.at) - d * (1 - gust * 0.22), deep + wave])
        })
        const peg = part('clothesPeg up', (q) => smalls.clothesPeg!.far!(q))
        for (const k of sides) {
          const x = c.at + (c.pieces[0]![1] - 0.12) * k
          put(sink, peg, { ...turned(atIn(f, [x, sag(x) - 0.1, 0]), 0), x: [f.y[0] * 0.55, f.y[1] * 0.55, f.y[2] * 0.55], y: [f.z[0] * 0.55, f.z[1] * 0.55, f.z[2] * 0.55], z: [f.x[0] * 0.55, f.x[1] * 0.55, f.x[2] * 0.55] })
        }
      }
    },
  }
  site.actor(actor)
}
/** A piece of cloth between those edges, `P(across, down)` where a point of it is now. */
function sheet(s: Sink, f: Frame, c: Cloth, x0: number, x1: number, top: number, low: number, P: (x: number, d: number) => V3): void {
  const [n, m] = [Math.max(2, Math.round((x1 - x0) / 0.28)), Math.max(2, Math.round((low - top) / 0.24))]
  const g = (i: number, j: number): V3 => P(x0 + ((x1 - x0) * i) / n, top + ((low - top) * j) / m)
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, b, d, e] = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]
    const lean = ((e[0] - a[0]) * f.z[0] + (e[2] - a[2]) * f.z[2]) * 2.4
    const nz = add([f.z[0], 0, f.z[2]], [0, 1, 0], lean)
    const paint = c.dots && (i + j) % 2 && i % 3 !== 2 ? c.dots : c.paint
    s.quad(a, b, d, e, nz, paint, STUFF.cloth)
  }
}
