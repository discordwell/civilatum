import { add, atIn, box, cross, hex, mul, type Sink, unit } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride'
import type { Actor, Body, Frame, Site, State, V3 } from '../../../types'
import { ACTS, hard, shove } from './acts'
import { beside } from './route'

// Blue mats that hang in ropes like hammocks and swing from side to side. In the middle of it one is missing: a kicker, and over.

const K = ACTS.findIndex((a) => a.id === 'gutter')
const HALF = 2.5, THICK = 0.16
const T = { every: 2.9, tilts: 0.3, swings: 0.9, late: 0.35, push: 0.95 }
const SPANS = [[186.6, 194.2], [194.6, 202.2], [205.4, 212.8], [213.2, 220.6]] as const
export const GAP = { from: 202.2, to: 205.4 }
const MATS: readonly (Frame & { half: number })[] = SPANS.map(([from, to]) => {
  const [a, b] = [beside(from, 0, 0.05), beside(to, 0, 0.05)]
  const x = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  const z = unit(cross(x, [0, 1, 0]))
  return { o: mul(add(a, b), 0.5), x, y: cross(z, x), z, half: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 }
})
interface Me { t: number; k: number }
/** How far each has swung to the right, -1 to 1. */
export const swing = (t: number, i: number): number => Math.sin(((t / 60 - i * T.late) * 2 * Math.PI) / T.every)
function hangs(f: Frame, u: number, k: number): Frame {
  const a = u * T.tilts * k
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return { o: add(add(f.o, f.z, u * T.swings * k), f.y, -0.12 * u * u), x: f.x, y: add(mul(f.y, c), f.z, s), z: add(mul(f.z, c), f.y, -s) }
}
const mats: Actor<Me> = {
  id: 'heap.way.mats', at: [18, 32, -42], wakes: 70, seen: 170, begin: () => ({ t: 0, k: 1 }),
  step(me, s) {
    me.t = s.tick
    me.k += (Math.min(1.15, 0.35 + 0.65 * hard(s, K)) - me.k) * 0.05
    const r = s.ride
    if (r.kind !== 'wheel' || r.air || s.fall || s.held) return
    MATS.forEach((f, i) => {
      const d: V3 = [r.at[0] - f.o[0], r.at[1] - f.o[1], r.at[2] - f.o[2]]
      const [x, y, z] = [f.x, f.y, f.z].map((a) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) as [number, number, number]
      if (Math.abs(x) > f.half + 0.2 || Math.abs(y) > 1.6 || Math.abs(z) > HALF + 1.6) return
      const u = swing(me.t, i)
      shove(s, r, Math.sign(u) * Math.sign(Math.cos(r.yaw - Math.atan2(-f.x[2], f.x[0])) || 1), Math.abs(u) * T.push * hard(s, K), 0.6)
      if (Math.abs(u) > 0.995 && s.tick % 6 === 0) say(s, 'creak', 1, r.at, 0.5)
    })
  },
  body: (me) => [...MATS.map((f, i): Body => {
    const u = swing(me.t, i)
    const v = ((Math.cos(((me.t / 60 - i * T.late) * 2 * Math.PI) / T.every) * 2 * Math.PI) / T.every) * T.swings * me.k
    const g = hangs(f, u, me.k)
    return { shape: 'box', f: { ...g, o: add(g.o, g.y, -THICK) }, half: [f.half, THICK, HALF], floor: 'rubber', v: mul(f.z, v) }
  }), kick(me)],
  draw(me, sink) {
    MATS.forEach((f, i) => mat(sink, hangs(f, swing(me.t, i), me.k), f))
    const b = kick(me)
    box(sink, b.f, b.half, hex(0xef273a))
  },
}
/** The kicker at the end of the second. */
function kick(me: Me): Body {
  const f = MATS[1]!
  const g = hangs(f, swing(me.t, 1), me.k)
  const a = 0.34
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const x = add(mul(g.x, c), g.y, s), y = add(mul(g.y, c), g.x, -s)
  return { shape: 'box', f: { o: add(atIn(g, [f.half - 1.05, 0.17, 0]), y, -0.05), x, y, z: g.z }, half: [1.15, 0.14, HALF - 0.1], floor: 'rubber' }
}
const blue = hex(0x2f7be0), deep = hex(0x2159ad), rope = hex(0xfff5d7)
function mat(s: Sink, g: Frame, f: Frame & { half: number }): void {
  box(s, { ...g, o: add(g.o, g.y, -THICK) }, [f.half, THICK, HALF], blue)
  for (const z of [-1, 1]) {
    box(s, { ...g, o: atIn(g, [0, 0.02, z * (HALF - 0.16)]) }, [f.half, 0.05, 0.16], deep)
    for (const x of [-1, 1]) {
      const [a, b] = [atIn(g, [x * (f.half - 0.2), 0, z * HALF]), atIn(f, [x * (f.half - 0.2), 3, z * (HALF + 1.5)])]
      const y = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), q = unit(cross(y, f.x))
      box(s, { o: mul(add(a, b), 0.5), x: cross(q, y), y, z: q }, [0.07, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2, 0.07], rope)
    }
  }
}
export const hammocks = (site: Site): void => site.actor(mats)
export const matsOf = (s: State): Me | undefined => s.cast['heap.way.mats'] as Me | undefined
