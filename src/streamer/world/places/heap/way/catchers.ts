import { add, FLOATS, hex, mul, rod, type Sink, turned } from '../../../../deadwatch/ending/mesh'
import * as P from '../../../../roll/props'
import { clamp } from '../../../ride/tuning'
import type { Actor, Floor, Frame, Prop, Site, State, V3 } from '../../../types'
import { crumpled } from '../ball'
import { ACTS, type ActId, refereeOf } from './acts'
import { beside, locate } from './route'
import type { Off } from './thrown'

// What lies under the edge of each act and has him: out of the same layer as the act. One every eleven metres or so, and he lands in the next one.

export interface Catcher { d: number; /** Where he lands in it. */ top: V3; /** On the mountain's side. */ inner: boolean; f: Frame }
interface Kind {
  /** How deep he sinks into it, how high its top is over its foot, how far out and how far under the road that top is. */
  gives: number
  high: number
  out: number
  down: number
  size?: number
  floor: Floor
  draw(s: Sink, squash: number): void
}
const O = turned([0, 0, 0], 0)
const gold = hex(0xffbd17), red = hex(0xef273a), ink = hex(0x302035), blue = hex(0x2f7be0), white = hex(0xfff5d7)

/** A parasol the wind has turned inside out: it is a bowl now. */
function bowl(s: Sink, squash: number): void {
  rod(s, [0, 0, 0], [0, 2.3 - squash, 0], 0.1, ink, 0, 8)
  const rim = (i: number): V3 => {
    const a = (i * Math.PI) / 8, dip = i % 2 ? 0 : 0.32
    return [Math.cos(a) * (2.75 - squash * 0.5), 3.5 - dip + squash * 0.5, Math.sin(a) * (2.75 - squash * 0.5)]
  }
  const half = (i: number): V3 => { const [x, , z] = rim(i); return [x * 0.55, 2.45 - squash * 0.9, z * 0.55] }
  const foot: V3 = [0, 2.1 - squash, 0]
  for (let i = 0; i < 16; i++) for (const up of [1, -1]) {
    const c = i % 4 < 2 ? red : gold
    const [a, b] = up > 0 ? [i + 1, i] : [i, i + 1]
    s.room(9)
    for (const [p, q, r] of [[foot, half(a), half(b)], [half(a), rim(a), rim(b)], [half(a), rim(b), half(b)]] as const) for (const v of [p, q, r]) {
      const l = Math.hypot(v[0], v[2]) || 1
      s.corner(v[0], v[1], v[2], (-v[0] / l) * 0.6 * up, 0.8 * up, (-v[2] / l) * 0.6 * up, c, 0)
    }
  }
}
/** A round canvas on legs, from the stunt lot. */
function canvas(s: Sink, squash: number): void {
  const n = 18, R = 2.5
  const ring = (i: number, r: number, y: number): V3 => [Math.cos((i * 2 * Math.PI) / n) * r, y, Math.sin((i * 2 * Math.PI) / n) * r]
  for (let i = 0; i < n; i++) {
    rod(s, ring(i, R, 1.5), ring(i + 1, R, 1.5), 0.17, i % 2 ? red : white, 0, 6)
    if (i % 3 === 0) rod(s, ring(i, R, 1.5), ring(i, R + 0.25, 0), 0.09, ink, 0, 6)
    for (const up of [1, -1]) {
      const [a, b] = up > 0 ? [i + 1, i] : [i, i + 1]
      const [y0, y1] = [1.45 - squash * 1.15, 1.48 - squash * 0.62]
      s.room(9)
      for (const v of [[0, y0, 0], ring(a, R * 0.5, y1), ring(b, R * 0.5, y1), ring(a, R * 0.5, y1), ring(a, R, 1.5), ring(b, R, 1.5), ring(a, R * 0.5, y1), ring(b, R, 1.5), ring(b, R * 0.5, y1)] as V3[])
        s.corner(v[0], v[1], v[2], 0, up, 0, blue, 0)
    }
  }
}
/** Cartons, thrown together. */
function boxes(s: Sink, squash: number): void {
  const k = 1 - 0.55 * squash
  for (const [x, z, yaw, size] of [[-1.5, -0.7, 0.3, 1.25], [1.3, -0.9, -0.5, 1.1], [0.1, 1.2, 1.2, 1.2], [0, 0, 0.1, 1.35]] as const) {
    const f = turned([x * (1 + squash * 0.25), size === 1.35 ? 0.9 * k : 0, z * (1 + squash * 0.25)], yaw)
    P.carton(s, { ...f, x: mul(f.x, size), y: mul(f.y, size * k), z: mul(f.z, size) })
  }
}
const KINDS: Record<ActId, Kind> = {
  crooked: { gives: 1.3, high: 2.9, out: 8.6, down: 2.6, floor: 'card', draw: boxes },
  planks: { gives: 1.3, high: 5, out: 8.4, down: 3.6, floor: 'cloth', draw: (s, squash) => P.coveredWagon(s, O, squash) },
  tyres: { gives: 1, high: 2.28, out: 8.4, down: 2.6, size: 1.35, floor: 'rubber', draw: (s, squash) => P.tyreStack(s, O, squash) },
  gusts: { gives: 1.2, high: 2.3, out: 8.8, down: 2.8, floor: 'cloth', draw: bowl },
  gutter: { gives: 1.3, high: 1.5, out: 8.6, down: 2.8, floor: 'cloth', draw: canvas },
  cloud: { gives: 0.9, high: 2.1, out: 8.2, down: 2.8, size: 1.25, floor: 'cloth', draw: (s, squash) => {
    for (const [i, yaw] of [0.1, -0.2, 0.05].entries()) P.mattress(s, turned([0, i * (0.95 - squash * 0.5), 0], yaw), squash)
  } },
  ramp: { gives: 1.6, high: 4, out: 6, down: 4.5, floor: 'paper', draw: (s, squash) => {
    const f = turned([0, 2.1 * (1 - squash * 0.5), 0], 0.7)
    crumpled(s, { ...f, y: mul(f.y, 1 - squash * 0.5), x: mul(f.x, 1 + squash * 0.2), z: mul(f.z, 1 + squash * 0.2) })
  } },
}
export const gives = (act: number): number => KINDS[ACTS[act]!.id].gives
const EVERY = 11

const all: readonly (readonly Catcher[])[] = ACTS.map(({ id, from, to, both }) => {
  const n = Math.max(1, Math.round((to - from) / EVERY))
  const { high, out, down, size = 1 } = KINDS[id]
  return (both ? [1, -1] : [1]).flatMap((side) => Array.from({ length: n }, (_, i): Catcher => {
    const d = from + 3 + ((i + 0.5) / n) * (to - from)
    const top = side > 0 ? beside(d, out, -down) : beside(d, -5.5, -1.2)
    const f = turned(add(top, [0, 1, 0], -high * size), locate(top, 40)!.yaw + Math.sin(i * 5) * 0.3)
    return { d, top, inner: side < 0, f: { o: f.o, x: mul(f.x, size), y: mul(f.y, size), z: mul(f.z, size) } }
  }))
})
export const catchersOf = (act: number): readonly Catcher[] => all[act]!
/** Where they lie, x, z and how much room each needs: nothing else of the mountain may be there. */
export const lying = (): [number, number, number][] => all.flatMap((a) => a.map(({ top }): [number, number, number] => [top[0], top[2], 5]))

/** How far it is pressed in now, 0 to 1, and past 0 as it comes back. */
function pressed(off: Off, tick: number): number {
  const t = (tick - off.tick) / 60
  return [off.hit, off.lands].reduce((sum, at) => {
    const u = t - at
    return sum + (u < 0 ? 0 : u < 0.17 ? Math.sin((u / 0.17) * Math.PI) : -0.3 * Math.exp(-(u - 0.17) * 5) * Math.sin((u - 0.17) * 24))
  }, 0)
}
const props: readonly Prop[] = ACTS.map(({ id }) => ({ id: `heap.catcher.${id}`, draw: (s) => KINDS[id].draw(s, 0), floor: KINDS[id].floor }))
interface Me { his: readonly [act: number, i: number] | null }
export const catching = (site: Site): void => site.actor<Me>({
  id: 'heap.way.catchers', at: [0, 25, 0], wakes: 150, seen: 190, begin: () => ({ his: null }),
  step(me, s) {
    const off = refereeOf(s)?.off as Off | null | undefined
    me.his = off ? [off.act, off.catcher] : null
  },
  copies: (me) => all.map((a, k) => {
    const at = a.filter((_, i) => me.his?.[0] !== k || me.his[1] !== i).flatMap(({ f }) => [...f.o, ...f.x, ...f.y, ...f.z])
    return { prop: props[k]!, at: Float32Array.from(at), n: at.length / 12 }
  }),
  draw(me, sink, s: State) {
    const off = refereeOf(s)?.off as Off | null | undefined
    if (!me.his || !off) return
    const c = all[me.his[0]]![me.his[1]]!
    const u = clamp(pressed(off, s.tick), -0.4, 1)
    const from = sink.n
    KINDS[ACTS[me.his[0]]!.id].draw(sink, u)
    // Drawn about the origin: set down where it lies.
    for (let i = from; i < sink.n; i += FLOATS) for (const k of [0, 3]) {
      const p: V3 = [sink.data[i + k]!, sink.data[i + k + 1]!, sink.data[i + k + 2]!]
      const l = k ? Math.hypot(...c.f.x) : 1
      const q = add(add(add(k ? [0, 0, 0] : c.f.o, c.f.x, p[0] / l), c.f.y, p[1] / l), c.f.z, p[2] / l)
      sink.data[i + k] = q[0]
      sink.data[i + k + 1] = q[1]
      sink.data[i + k + 2] = q[2]
    }
  },
} satisfies Actor<Me>)
