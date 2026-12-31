import { add, ball, cross, dice, hex, len, mul, rod, sub, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { sized } from '../../cast/paint'
import { kept } from '../../draw/kept'
import { slab } from '../../signs/cut'
import { kraft } from '../../things/packing'
import { STUFF, type Actor, type Prop, type RGB, type Shot, type Site, type V3 } from '../../types'
import { printed, upperEdge } from './sides'
import { beside } from './way/route'
import { coloured } from './way/coloured'

// A chain of lights, from the carton that says THIS SIDE UP over the way and along its first bend: by night one sees by it where it goes up, and lights run along it that way.

/** As light: over 1 it shines past its edge. */
const SHINES: readonly RGB[] = [[2.7, 1.8, 0.6], [2.9, 0.6, 0.35], [0.4, 2.3, 0.9], [0.6, 1.3, 2.9], [2.7, 1.2, 0.2]]
const GLASS = [0xffc23a, 0xe8392e, 0x2fae5c, 0x2f7de0, 0xff8a1f].map(hex)
const HALF = 0.16, STAYS = 0.0032

/** Lights at these points, `much` of 0 to 1. With `running`, the tick, one after the other goes bright, in their order, `by` at a time. */
export function glows(sink: Sink, shot: Shot, at: readonly V3[], much: number, running: number | null, by = 1, tints: readonly RGB[] = [SHINES[0]!]): void {
  sink.room(at.length * 6)
  const n = Math.ceil(at.length / by)
  at.forEach((o, i) => {
    const to = sub(shot.at, o), far = len(to), z = mul(to, 1 / (far || 1)), k0 = Math.floor(i / by)
    const wave = running === null ? 0.7 : Math.max(0.22, 1 - (((running / 5 - k0) % Math.min(n, 9)) + Math.min(n, 9)) % Math.min(n, 9) * 0.3)
    const k = Math.max(HALF, far * STAYS) * (0.8 + 0.7 * wave), x = mul(unit(cross([0, 1, 0], z)), k), y = mul(cross(z, unit(x)), k), c = mul(tints[i % tints.length]!, much * wave)
    const p = (u: number, v: number): V3 => add(add(add(o, x, u), y, v), z, 0.3)
    sink.quad(p(-1, 0), p(0, -1), p(1, 0), p(0, 1), z, c, STUFF.glow)
  })
}

/** The posts along the outside of the way, in metres along it: drinking straws. Before them two tall ones, one on each side of where it begins. */
const POSTS = [33, 41, 49, 57, 65] as const, ASIDE = 5.7, HIGH = 4.6
const GATE = { d: 26, left: -4.4, right: 5.4, high: 10.6 } as const
const APART = 1.15
/** So many points on a rope that hangs through by `low` metres. */
function hangs(a: V3, b: V3, low: number): V3[] {
  const n = Math.max(3, Math.round(len(sub(b, a)) / APART))
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * low * t * (1 - t), a[2] + (b[2] - a[2]) * t] })
}
/** The lid of that carton, torn off: it hangs in the middle of the gate, and says the same to both sides. From the west one sees nothing else, for the folder stands before the carton. */
const LID = { wide: 3.1, high: 1.95, size: 0.2 } as const
const lid: Prop = { id: 'heap.lid', seen: 300, draw: (s) => kept(s, () => {
  const { wide, high, size } = LID, edge = Array.from({ length: 22 }, (_, i): readonly [number, number] => {
    // Torn along its upper edge, cut along the others.
    return i < 20 ? [wide * (1 - (2 * i) / 19), high + (dice(i * 7) - 0.5) * 0.22] : [i === 20 ? -wide : wide, -high]
  })
  slab(s, { o: [0, 0, 0.05], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, edge, { thick: 0.1, front: kraft, back: kraft, side: mul(kraft, 1.25), stuff: STUFF.liner, rim: STUFF.card })
  for (const way of [0, Math.PI]) printed(s, sized(turned([0, -0.05, way ? -0.06 : 0.06], way), [size, size, 1]), 1)
}) }

export function fairy(site: Site): void {
  const mine = coloured(site)
  const foot = (d: number, aside: number): V3 => { const [x, , z] = beside(d, aside); return [x, site.land(x, z), z] }
  const posts = [{ foot: foot(GATE.d, GATE.left), high: GATE.high }, { foot: foot(GATE.d, GATE.right), high: GATE.high }, ...POSTS.map((d) => ({ foot: foot(d, ASIDE), high: HIGH }))]
  const tops = posts.map(({ foot: [x, y, z], high }): V3 => [x, y + high, z])
  const [left, right] = upperEdge(site)
  // Over where it begins, from post to post up the way, and from the carton down to it on both sides.
  const over = hangs(tops[0]!, tops[1]!, 0.8)
  const chain = [...over, ...tops.slice(2).flatMap((p, i) => hangs(tops[i + 1]!, p, 0.7).slice(1))]
  const ropes = [chain, hangs(tops[2]!, left, 1.6), hangs(tops[6]!, right, 1.2)]
  mine.draw((s) => {
    posts.forEach(({ foot: o, high }, i) => {
      const n = Math.round(high / 0.55), way = hex([0xe8392e, 0x2f7de0, 0x2fae5c][i % 3]!)
      // Of paper, striped, and stuck into the ground.
      for (let k = 0; k < n; k++) rod(s, [o[0], o[1] - 0.2 + (k * (high + 0.3)) / n, o[2]], [o[0], o[1] - 0.2 + ((k + 1) * (high + 0.3)) / n, o[2]], 0.17, k % 2 ? way : hex(0xf6efdc), STUFF.paper, 8)
    })
  }, { seen: 420 })
  mine.draw((s) => {
    for (const rope of ropes) for (let i = 1; i < rope.length; i++) rod(s, rope[i - 1]!, rope[i]!, 0.035, hex(0x2d4a3a), STUFF.rubber, 3)
    ropes.forEach((rope) => rope.forEach(([x, y, z], i) => ball(s, turned([x, y - 0.2, z], 0), [0.14, 0.2, 0.14], GLASS[i % GLASS.length]!, STUFF.gloss, 6)))
  }, { seen: 230, flat: true })
  const nail = over[over.length >> 1]!, faces = beside(GATE.d + 1), from = beside(GATE.d - 1), at = new Float32Array(12)
  const yaw = Math.atan2(from[0] - faces[0], from[2] - faces[2])
  const lights: Actor<{ now: number; push: number }> = {
    id: 'heap.fairy', at: [24, 14, 78], wakes: 260, seen: 420, begin: () => ({ now: 0, push: 0 }),
    step(me, s) {
      me.now = s.tick
      const near = Math.hypot(s.ride.at[0] - nail[0], s.ride.at[2] - nail[2]) < 3
      me.push += ((near ? Math.min(1, Math.abs(s.ride.v) / 8) : 0) - me.push) * (near ? 0.2 : 0.012)
    },
    draw(_me, sink, s, shot) {
      const dark = s.night ?? 0
      for (const rope of ropes) glows(sink, shot, rope.map(([x, y, z]): V3 => [x, y - 0.2, z]), 0.45 + 0.55 * dark, s.tick, 1, SHINES)
    },
    // By night a lamp hangs over where it begins.
    lights: (_me, s) => ((s.night ?? 0) < 0.15 || Math.hypot(s.ride.at[0] - nail[0], s.ride.at[2] - nail[2]) > 150 ? [] : [{ at: add(beside(GATE.d - 1), [0, 1, 0], 0.05), r: 6, high: 13, hue: mul([1.5, 1.1, 0.6], s.night!), air: 0.12 }]),
    copies(me) {
      // It hangs from the rope by its upper edge, and swings behind whoever goes through under it.
      const t = me.now / 60, f = turned(nail, yaw + 0.05 * Math.sin(t * 0.9), 0.05 * Math.sin(t * 1.3) + 0.5 * me.push * Math.sin(t * 5)), o = add(f.o, f.y, -LID.high - 0.15)
      at.set([...o, ...f.x, ...f.y, ...f.z])
      return [{ prop: lid, at, n: 1 }]
    },
  }
  mine.actor(lights)
}
