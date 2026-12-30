import { atIn, hex, turned, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe, line, sides, white } from '../../../roll/props/kit'
import { smalls } from '../../things/small'
import { STUFF, type Actor, type Many, type Prop, type Site } from '../../types'
import { at, part, put, tinted } from './bake'
import { cutout, type P2 } from '../plate/shape'
import { gustAt } from './wind'
import { words } from './words'

// Every farm in the west has a wind wheel. This one came out of a computer, twenty centimetres wide, on a trestle of pencils, and nobody has
// told it that its lights are not needed here.

const black = hex(0x2b2935), grey = hex(0x4b4858)
const R = 1.52, FOOT = 1.15, HIGH = 5.75
/** Seven of them, bent like a hand. */
const BLADES: Prop = {
  id: 'fan blades', seen: 320, plain: 320,
  draw(s) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      const P = (r: number, u: number, x: number): V3 => { const b = a + u + (r - 0.4) * 0.32; return [x + (u - 0.25) * 0.55, Math.cos(b) * r, Math.sin(b) * r] }
      for (let j = 0; j < 4; j++) for (const x of sides) {
        const [r0, r1] = [0.4 + j * 0.255, 0.4 + (j + 1) * 0.255], w = (r: number): number => 0.3 + (r - 0.4) * 0.28
        const n: V3 = [x * 0.9, Math.cos(a + 1.7) * x * -0.44, Math.sin(a + 1.7) * x * -0.44]
        s.quad(P(r0, 0, x * 0.02), P(r1, 0, x * 0.02), P(r1, w(r1), x * 0.02), P(r0, w(r0), x * 0.02), n, grey, STUFF.gloss)
      }
    }
    lathe(s, at(WORLD, [-0.12, 0, 0], 0, 0, -Math.PI / 2), [[0, 0.46], [0.26, 0.46], [0.3, 0.4]], black, 18, STUFF.gloss)
    lathe(s, at(WORLD, [0.185, 0, 0], 0, 0, -Math.PI / 2), [[0, 0.32], [0.01, 0.32]], white, 18, STUFF.paper)
    words(s, at(WORLD, [0.2, 0, 0], Math.PI / 2), '12V', { high: 0.24, colour: black })
  },
}
/** The square it turns in, with a hole at each corner. */
function housing(s: Sink, f: Frame): void {
  const e = R + 0.16, c = 0.42
  const outer: P2[] = [[-e + c, -e], [e - c, -e], [e, -e + c], [e, e - c], [e - c, e], [-e + c, e], [-e, e - c], [-e, -e + c]]
  const round = (r: number, x = 0, y = 0, n = 28): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r])
  cutout(s, f, outer, { thick: 0.62, front: black, back: black, edge: tinted(black, 1.3), holes: [round(R - 0.06)], bevel: 0.03, stuff: STUFF.gloss, side: STUFF.gloss })
  for (const y of sides) for (const z of sides) lathe(s, at(f, [0.3, y * (e - 0.26), z * (e - 0.26)], 0, 0, -Math.PI / 2), [[0, 0.1], [0.05, 0.09]], hex(0xb9bac6), 8, STUFF.metal)
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.785; line(s, f, [-0.2, Math.cos(a) * 0.4, Math.sin(a) * 0.4], [-0.2, Math.cos(a + 0.3) * R, Math.sin(a + 0.3) * R], 0.05, black, 5) }
}
/** Round and round through all the colours there are. */
const hue = (h: number): RGB => {
  const k = (n: number): number => { const v = (n + h * 6) % 6; return Math.max(0, Math.min(1, Math.abs(v - 3) - 1)) }
  return [0.15 + k(5) * 1.7, 0.1 + k(3) * 1.4, 0.2 + k(1) * 1.8]
}

interface FanMe { turn: number; fast: number; now: number }
export function windWheel(site: Site, x: number, z: number, yaw: number): void {
  const y = site.land(x, z), f = turned([x, y, z], yaw), top = at(f, [0, HIGH + R + 0.1, 0])
  const pencil = part('pencil far', (q) => smalls.pencil!.far!(q))
  site.draw((s) => {
    // Two storeys of four, leaning in; matches across; and a rubber band where they meet.
    for (const [low, foot, tight] of [[0, FOOT, 0.72], [2.86, 0.72, 0.42]] as const) for (const a of sides) for (const b of sides) {
      const [p, q] = [atIn(f, [a * foot, low - 0.1, b * foot]), atIn(f, [a * tight, low + 3, b * tight])]
      const mid: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], flat = Math.hypot(d[0], d[2])
      put(s, pencil, turned(mid, Math.atan2(-d[2], d[0]), 0, Math.atan2(d[1], flat)))
    }
    for (const [h, w] of [[1.35, 0.95], [2.86, 0.74], [4.3, 0.56], [5.7, 0.43]] as const) for (let i = 0; i < 4; i++) {
      const g = at(f, [0, h, 0], (i * Math.PI) / 2)
      block(s, at(g, [w, 0, 0]), [0.06, 0.06, w + 0.12], hex(0xe8c48c), 0.02, STUFF.wood)
      lathe(s, at(g, [w, 0, w + 0.12], 0, Math.PI / 2), [[-0.06, 0.05], [0, 0.1], [0.14, 0.085], [0.2, 0.02]], hex(0xb8322c), 8)
    }
    block(s, at(f, [0, HIGH - 0.02, 0]), [0.34, 0.07, 0.5], black, 0.02)
    housing(s, top)
  }, { seen: 420 })
  site.draw((s) => { for (const a of sides) for (const b of sides) block(s, at(f, [a * 0.85, 2.9, b * 0.85]), [0.24, 3, 0.24], white) }, { solid: 'only', floor: 'wood' })
  const place = new Float32Array(12)
  const actor: Actor<FanMe> = {
    id: 'trail.fan', at: top.o, wakes: 180, seen: 320,
    begin: () => ({ turn: 0, fast: 1.1, now: 0 }),
    step(me, s) {
      me.now = s.tick
      const wind = gustAt(s.tick / 60, s.seed, x)[0]
      me.fast += (1.1 + wind * 1.6 - me.fast) * (wind ? 0.09 : 0.012)
      me.turn = (me.turn + me.fast / 60) % (Math.PI * 2)
    },
    copies(me): readonly Many[] {
      const g = at(top, [0, 0, 0], 0, me.turn)
      place.set([...g.o, ...g.x, ...g.y, ...g.z])
      return [{ prop: BLADES, at: place, n: 1 }]
    },
    draw(_me, sink, s) {
      // Its lights, in the rim.
      const n = 28
      for (let i = 0; i < n; i++) {
        const P = (k: number, x: number): V3 => { const a = (k / n) * Math.PI * 2; return atIn(top, [x, Math.cos(a) * (R - 0.075), Math.sin(a) * (R - 0.075)]) }
        const m = atIn(top, [0, -Math.cos(((i + 0.5) / n) * 6.2832), -Math.sin(((i + 0.5) / n) * 6.2832)])
        sink.quad(P(i, -0.12), P(i + 1, -0.12), P(i + 1, 0.12), P(i, 0.12), [m[0] - top.o[0], m[1] - top.o[1], m[2] - top.o[2]], hue((i / n + s.tick / 260) % 1), STUFF.glow)
      }
    },
  }
  site.actor(actor)
}
