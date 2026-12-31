import { add, atIn, box, FLOATS, hex, mul, rod, Sink, stamp, turned, unit } from '../../../../deadwatch/ending/mesh'
import * as P from '../../../../roll/props'
import { Distant, partOf } from '../../../../roll/props/kit'
import { clamp } from '../../../ride/tuning'
import { write } from '../../../signs/hand'
import { STUFF, type Floor, type Frame, type Prop, type Site, type State, type V3 } from '../../../types'
import { BALL } from '../ball'
import { CASE } from '../screen'
import { wagon } from '../far'
import { NEXT } from '../sheets'
import { ACTS, type ActId, refereeOf } from './acts'
import { beside, locate } from './route'
import type { Off } from './thrown'

// What lies under the edge of each act and has him: out of the same layer as the act. One every eleven metres or so, and he lands in the next one.

const O = turned([0, 0, 0], 0)
const gold = hex(0xffbd17), red = hex(0xef273a), ink = hex(0x302035), blue = hex(0x2f7be0), white = hex(0xfff5d7)

// Unlike the white rolling ball these go through the packed copy buffer. Keep real colours on every fold.
const wads: Sink[] = []
/** `level`: 0 right beside the road, 1 from eleven metres on, 2 from far away. */
function pad(level: 0 | 1 | 2): Sink {
  const far = level === 2
  if (wads[level]) return wads[level]
  const part = new Sink(), k = BALL * 1.08
  P.paperBall(part, undefined, 5, far ? 6 : 10, 4, 0, [0.8, 0.42, 0][level])
  const f = turned([0.22, 1.47, 0.52], -0.14, 0.13, -0.38)
  const yellow = hex(0xffdc40), gum = hex(0xffe664)
  const text = new Sink()
  if (!far) write(text, O, 'to do', { high: 0.126, wide: 0.55, seed: 8, colour: ink })
  for (const side of [-1, 1]) {
    const p = (x: number, y: number, lift = 0): V3 =>
      atIn(f, [x, y, 1.65 * Math.max(0, y - 0.18) ** 2 + (lift + 0.002) * side])
    for (let j = -3; j < 6; j++) {
      const a = j * 0.1, b = a + 0.1
      const n = mul(unit(add(f.z, f.y, -3.3 * Math.max(0, a - 0.13))), side)
      part.quad(p(-0.37, a), p(0.37, a), p(0.37, b), p(-0.37, b), n, side > 0 ? yellow : gum, STUFF.paper)
    }
    if (far) continue
    // Bend the handwriting about the very same crease as the little sheet.
    const d = text.data
    part.room(text.n / FLOATS)
    for (let i = 0; i < text.n; i += FLOATS) {
      const y = 0.281 + d[i + 1]
      const a = p(d[i] * side, y, 0.009)
      const n = mul(unit(add(f.z, f.y, -3.3 * Math.max(0, y - 0.18))), side)
      part.corner(a[0], a[1], a[2], n[0], n[1], n[2], ink, STUFF.paper)
    }
  }
  return wads[level] = partOf(s => stamp(s, part, turned([0, -0.87 * k, 0], 0), k))
}

/** A parasol the wind has turned inside out: it is a bowl now. */
function bowl(s: Sink, squash: number): void {
  rod(s, [0, 0, 0], [0, 2.3 - squash, 0], 0.1, ink, STUFF.metal, 8)
  const halfPanel = s instanceof Distant ? 1 : 3
  const rim = (i: number): V3 => {
    const a = (i * Math.PI) / (8 * halfPanel), dip = 0.16 * (1 + Math.cos(8 * a))
    return [Math.cos(a) * (2.75 - squash * 0.5), 3.5 - dip + squash * 0.5, Math.sin(a) * (2.75 - squash * 0.5)]
  }
  const half = (i: number): V3 => { const [x, , z] = rim(i); return [x * 0.55, 2.45 - squash * 0.9, z * 0.55] }
  const foot: V3 = [0, 2.1 - squash, 0]
  for (let i = 0; i < 16 * halfPanel; i++) for (const up of [1, -1]) {
    const c = i % (4 * halfPanel) < 2 * halfPanel ? red : gold
    const [a, b] = up > 0 ? [i + 1, i] : [i, i + 1]
    s.room(9)
    for (const [p, q, r] of [[foot, half(a), half(b)], [half(a), rim(a), rim(b)], [half(a), rim(b), half(b)]] as const) for (const v of [p, q, r]) {
      const l = Math.hypot(v[0], v[2]) || 1
      s.corner(v[0], v[1] + up * 0.03, v[2], (-v[0] / l) * 0.6 * up, 0.8 * up, (-v[2] / l) * 0.6 * up, c, STUFF.cloth)
    }
  }
}
/** A round canvas on legs, from the stunt lot. */
function canvas(s: Sink, squash: number): void {
  const n = 18, R = 2.5
  const ring = (i: number, r: number, y: number): V3 => [Math.cos((i * 2 * Math.PI) / n) * r, y, Math.sin((i * 2 * Math.PI) / n) * r]
  for (let i = 0; i < n; i++) {
    rod(s, ring(i, R, 1.5), ring(i + 1, R, 1.5), 0.17, i % 2 ? red : white, STUFF.cloth, 6)
    if (i % 3 === 0) rod(s, ring(i, R, 1.5), ring(i, R + 0.25, 0), 0.09, ink, STUFF.metal, 6)
    for (const up of [1, -1]) {
      const [a, b] = up > 0 ? [i + 1, i] : [i, i + 1]
      const [y0, y1] = [1.45 - squash * 1.15, 1.48 - squash * 0.62]
      s.room(9)
      for (const v of [[0, y0, 0], ring(a, R * 0.5, y1), ring(b, R * 0.5, y1), ring(a, R * 0.5, y1), ring(a, R, 1.5), ring(b, R, 1.5), ring(a, R * 0.5, y1), ring(b, R, 1.5), ring(b, R * 0.5, y1)] as V3[])
        s.corner(v[0], v[1] + up * 0.03, v[2], 0, up, 0, blue, STUFF.cloth)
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
/** How deep he sinks into each, how high its top is over its foot, how much of it is in the ground at most, how far out and how far under the road that top is; `room` it takes up. */
const KINDS = {
  boxes: { gives: 1, high: 2.9, sunk: 0.6, out: 10.2, down: 2.6, size: 1, room: [2.6, 1.3, 2.2], floor: 'card', draw: boxes },
  wagon: { gives: 1.3, high: 5, sunk: 9, out: 8.4, down: 4, size: 1, room: [4.4, 2.3, 2], floor: 'cloth', draw: (s, squash) => P.coveredWagon(s, O, squash) },
  tyres: { gives: 1, high: 2.28, sunk: 0.35, out: 10.2, down: 2.6, size: 1.35, room: [1.3, 1.1, 1.3], floor: 'rubber', draw: (s, squash) => P.tyreStack(s, O, squash) },
  parasol: { gives: 1.2, high: 2.3, sunk: 0.6, out: 8.8, down: 2.8, size: 1, room: null, floor: 'cloth', draw: bowl },
  canvas: { gives: 1.3, high: 1.5, sunk: 9, out: 6.4, down: 3, size: 1, room: null, floor: 'cloth', draw: canvas },
  beds: { gives: 0.9, high: 2.1, sunk: 0.3, out: 10, down: 2.8, size: 1.25, room: [2.1, 1.3, 1.4], floor: 'cloth', draw: (s, squash) => {
    for (const [i, yaw] of [0.1, -0.2, 0.05].entries()) P.mattress(s, turned([0, i * (0.95 - squash * 0.5), 0], yaw), squash)
  } },
  /** One of those on the shelf, which lies as high as the road. */
  bed: { gives: 0.7, high: 1.08, sunk: 0, out: 0, down: 0, size: 1.25, room: [2.1, 0.54, 1.4], floor: 'cloth', draw: (s, squash) => P.mattress(s, O, squash) },
  paper: { gives: 1.6, high: 4, sunk: 0.9, out: 7, down: 4.5, size: 1, room: [1.4, 1.6, 1.4], floor: 'paper', draw: (s, squash) => {
    const f = turned([0, 2.1 * (1 - squash * 0.5), 0], 0.7)
    stamp(s, pad(s instanceof Distant ? 2 : plainer ? 1 : 0), f, [1 + squash * 0.2, 1 - squash * 0.5, 1 + squash * 0.2])
  } },
} satisfies Record<string, { gives: number; high: number; sunk: number; out: number; down: number; size: number; room: V3 | null; floor: Floor; draw(s: Sink, squash: number): void }>
type Kind = keyof typeof KINDS
const OF: Record<ActId, Kind> = { crooked: 'boxes', planks: 'wagon', tyres: 'tyres', gusts: 'parasol', bounce: 'canvas', cloud: 'beds', ramp: 'paper' }

export interface Catcher { kind: Kind; d: number; /** Where he lands in it. */ top: V3; /** On the mountain's side. */ inner: boolean; f: Frame }
export const gives = (c: Catcher): number => KINDS[c.kind].gives
const EVERY = 11
/** On the shelf he is blown off onto the mattresses, for there the road has no edge. */
const beds = NEXT.map(([dx, dz, , yaw]): Catcher => {
  const o: V3 = [63 + dx, 25.5, -22.8 + dz]
  const top = add(o, [0, 1, 0], KINDS.bed.high * KINDS.bed.size)
  return { kind: 'bed', d: locate(top, 40)!.d, top, inner: false, f: turned(o, yaw) }
})
/** Where they all lie, never so deep that he would sink into the ground under them. */
const plan = (land: (x: number, z: number) => number): readonly (readonly Catcher[])[] => ACTS.map(({ id, from, to, both }) => {
  const n = Math.max(1, Math.round((to - from) / EVERY))
  const kind = OF[id]
  const { high, out, down, size, sunk, gives: deep } = KINDS[kind]
  const row = (both ? [1, -1] : [1]).flatMap((side) => Array.from({ length: n }, (_, i): Catcher => {
    const d = kind === 'canvas' && side > 0 ? from + 1 + ((i + 0.5) / n) * (to - from - 2) : from + 3 + ((i + 0.5) / n) * (to - from)
    // Between the road and the case of the screen there is only so much room: under its roof nobody sees what has caught him.
    const far = kind === 'canvas' ? Math.min(out, beside(d)[2] - CASE.z1 - 2.1) : out
    const [x, y, z] = side > 0 ? beside(d, far, -down) : id === 'ramp' ? beside(d, -3.4, -2.9) : beside(d, -5.5, -1.2)
    // And its rim lies free all round, as far as that goes.
    const rim = kind !== 'canvas' ? -99 : Math.min(beside(d)[1] - (side > 0 ? 1.8 : 0.6), Math.max(...[0, 1, 2, 3, 4, 5].map((k) => land(x + 2.6 * Math.cos(k * 1.05), z + 2.6 * Math.sin(k * 1.05)))) + 0.25)
    const top: V3 = [x, Math.max(y, rim, land(x, z) + Math.max(deep - 0.35, high * size - sunk)), z]
    return { kind, d, top, inner: side < 0, f: turned(add(top, [0, 1, 0], -high * size), locate(top, 40)!.yaw + Math.sin(i * 5) * 0.3) }
  }))
  return id === 'gusts' ? [...row.filter(({ top }) => beds.every((b) => Math.hypot(b.top[0] - top[0], b.top[2] - top[2]) > 6.5)), ...beds] : row
})
let all = plan(() => -99)
export const catchersOf = (act: number): readonly Catcher[] => all[act]!
/** Where they lie, x, z and how much room each needs: nothing else of the mountain may be there. */
export const lying = (): [number, number, number][] => [...all.flatMap((a) => a.map(({ top }): [number, number, number] => [top[0], top[2], 5])),
  // And nothing where the road itself is gone: he goes through the air there.
  ...ACTS.filter((a) => a.both).flatMap(({ from, to }) => Array.from({ length: Math.ceil((to - from) / 3) + 3 }, (_, i): [number, number, number] => {
    const [x, , z] = beside(from - 3 + i * 3)
    return [x, z, 5.5]
  }))]

/** How far it is pressed in now, 0 to 1, and past 0 as it comes back. */
function pressed(off: Off, tick: number): number {
  const t = (tick - off.tick) / 60
  return [off.hit, off.lands].reduce((sum, at) => {
    const u = t - at
    return sum + (u < 0 ? 0 : u < 0.17 ? Math.sin((u / 0.17) * Math.PI) : -0.3 * Math.exp(-(u - 0.17) * 5) * Math.sin((u - 0.17) * 24))
  }, 0)
}
/** The one in the middle is being drawn. */
let plainer = false
const props = (Object.keys(KINDS) as Kind[]).map((kind) => ({ kind, prop: { id: `heap.catcher.${kind}`, draw: (s) => KINDS[kind].draw(s, 0), far: kind === 'wagon' ? (s) => wagon(s) : undefined,
  ...(kind === 'paper' && { plain: 11, between: { upto: 28, draw: (s: Sink) => { plainer = true; KINDS.paper.draw(s, 0); plainer = false } } }), floor: KINDS[kind].floor } satisfies Prop }))
const sized = ({ f, kind }: Catcher): readonly number[] => [...f.o, ...[f.x, f.y, f.z].flatMap((a) => mul(a, KINDS[kind].size))]
const part = new Sink()
interface Me { his: readonly [act: number, i: number] | null }
export function catching(site: Site): void {
  all = plan(site.land)
  site.actor<Me>({
    id: 'heap.way.catchers', at: [0, 25, 0], wakes: 150, seen: 190, begin: () => ({ his: null }),
    step(me, s) {
      const off = refereeOf(s)?.off as Off | null | undefined
      me.his = off ? [off.act, off.catcher] : null
    },
    copies: ({ his }) => props.map(({ kind, prop }) => {
      const at = all.flatMap((a, k) => a.flatMap((c, i) => (c.kind !== kind || (his?.[0] === k && his[1] === i) ? [] : sized(c))))
      return { prop, at: Float32Array.from(at), n: at.length / 12 }
    }),
    draw({ his }, sink, s: State) {
      const off = refereeOf(s)?.off as Off | null | undefined
      if (!his || !off) return
      const c = all[his[0]]![his[1]]!
      part.clear()
      KINDS[c.kind].draw(part, clamp(pressed(off, s.tick), -0.4, 1))
      stamp(sink, part, c.f, KINDS[c.kind].size)
    },
  })
  for (const c of all.flat()) {
    const { room, size, floor } = KINDS[c.kind]
    if (room) site.draw((s) => box(s, { ...c.f, o: add(c.f.o, c.f.y, room[1] * size) }, mul(room, size), ink), { solid: 'only', floor })
  }
}
