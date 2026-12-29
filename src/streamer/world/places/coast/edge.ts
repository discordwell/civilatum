import { hex, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, line, red, white } from '../../../roll/props/kit'
import { sea } from '../../ride/sea'
import { board, write } from '../../signs'
import { STUFF, type Actor, type Prop, type Site } from '../../types'

// Where the sea stops. It is a slab, 40 m thick, cut off straight like the edge of a table: sand, then dirt, then more dirt. Along
// the edge floats a buoy every 96 m.

const HALF = 384
const LAYERS: readonly (readonly [from: number, to: number, colour: V3, name: string])[] = [
  [-0.3, -6, hex(0x2aa6c4), ''], [-6, -13, hex(0xf0cf90), 'sand'], [-13, -25, hex(0xb07a4c), 'dirt'], [-25, -40, hex(0x8a5a3c), 'more dirt'],
]
const SIDES = [{ x: 0, z: -1 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }] as const

const BUOY: Prop = { id: 'coast-buoy', seen: 420, draw(s: Sink) {
  const f = turned([0, 0, 0], 0)
  for (const [y0, y1, r0, r1, c] of [[-0.7, 0.1, 0.5, 1.15, red], [0.1, 0.5, 1.15, 1.0, white], [0.5, 1.6, 0.8, 0.4, red], [1.6, 2.6, 0.4, 0.22, white]] as const) for (let k = 0; k < 9; k++) {
    const [a, b] = [(k / 9) * Math.PI * 2, ((k + 1) / 9) * Math.PI * 2]
    const p = (q: number, y: number, r: number): V3 => [Math.cos(q) * r, y, Math.sin(q) * r]
    s.quad(p(b, y0, r0), p(a, y0, r0), p(a, y1, r1), p(b, y1, r1), [Math.cos((a + b) / 2), 0.2, Math.sin((a + b) / 2)], c, STUFF.gloss)
  }
  line(s, f, [0, 2.5, 0], [0, 4.6, 0], 0.06, white, 5)
} }

export function edge(site: Site): void {
  for (const { x, z } of SIDES) {
    const along: V3 = [-z, 0, x]
    const p = (d: number, y: number, out = 0): V3 => [x * (HALF + out) + along[0] * d, y, z * (HALF + out) + along[2] * d]
    site.draw((s) => {
      LAYERS.forEach(([from, to, c, name], n) => {
        // Cut with a knife that was not quite sharp.
        for (let k = 0; k < 32; k++) {
          const [a, b] = [-HALF + k * 24, -HALF + k * 24 + 24]
          const wave = (d: number, m: number): number => (m === 0 ? 0 : Math.sin(d * 0.05 + m * 2) * 0.7 + Math.sin(d * 0.13 + m) * 0.4)
          s.quad(p(a, to + wave(a, n + 1)), p(b, to + wave(b, n + 1)), p(b, from + wave(b, n)), p(a, from + wave(a, n)), [x, 0, z], c, n ? STUFF.dirt : STUFF.gloss)
        }
        if (name) for (const d of [-240, -80, 80, 240]) write(s, { o: p(d, (from + to) / 2, 0.3), x: [-along[0], 0, -along[2]], y: [0, 1, 0], z: [x, 0, z] }, name, { high: 3.4, colour: n === 1 ? hex(0x6b4a2f) : hex(0xffe9c4), middle: true })
      })
    }, { seen: 900 })
  }
  // The buoys, and what somebody has written on them.
  const sign = board('rest of sea: later', 'card', { post: 0, wide: 3.2 })
  const spots = SIDES.flatMap(({ x, z }) => Array.from({ length: 8 }, (_, k) => {
    const d = -HALF + 48 + k * 96
    return { x: x * (HALF - 5) - z * d, z: z * (HALF - 5) + x * d, yaw: Math.atan2(z, -x) }
  }))
  const actor: Actor<{ tick: number }> = {
    id: 'coast.buoys', at: [0, 0, 0], wakes: 1200, seen: 1200,
    begin: () => ({ tick: 0 }),
    step(me, s) { me.tick = s.tick },
    draw() {},
    copies(me) {
      const [a, b] = [new Float32Array(spots.length * 12), new Float32Array(spots.length * 12)]
      spots.forEach((q, i) => {
        const w = sea(me.tick / 60, q.x, q.z, 6)
        const f = turned([q.x, w.y, q.z], q.yaw, w.dz * 1.6, -w.dx * 1.6)
        a.set([...f.o, ...f.x, ...f.y, ...f.z], i * 12)
        b.set([f.o[0] + f.y[0] * 3.9 + f.x[0] * 0.1, f.o[1] + f.y[1] * 3.9, f.o[2] + f.y[2] * 3.9 + f.x[2] * 0.1, ...f.x, ...f.y, ...f.z], i * 12)
      })
      return [{ prop: BUOY, at: a, n: spots.length }, { prop: sign, at: b, n: spots.length }]
    },
  }
  site.actor(actor)
  void block
}
