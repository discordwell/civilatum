import { kraft } from '../../things/packing'
import { atIn, hex, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, lathe, line, metal, oak, sides, tri } from '../../../roll/props/kit'
import { along, LONG, whereOn } from '../../places/ring/road'
import { unseen } from '../../places/rally/seven'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type RGB, type State, type World } from '../../types'
import type { LiftMe } from '../lift'
import { wrap } from './sums'

// The dummy has been out of his carton once, and has found out what his arms are for: they point both ways. From now on he stands at every crossing of the ring road before one gets there, up on a
// post, a board on each arm, and he is right. Whoever runs into the post turns him round a few times; then he is right again.

/** The six crossings, clockwise on the map; what lies there by the name it has in the trash. */
const CROSSINGS: readonly { x: number; z: number; name: string }[] = [
  { x: 0, z: 170, name: 'CAR GAME (1)' }, { x: -151.5, z: 77.5, name: 'trail_west_OLD' }, { x: -132.5, z: -105, name: 'last exit DO NOT DELETE' },
  { x: 0, z: -170, name: 'flamingos (made by ai)' }, { x: 133, z: -106, name: 'fliplot final FINAL 2' }, { x: 151, z: 77.5, name: 'cone rally' },
]
let marks: number[] | null = null
const crossings = (): number[] => (marks ??= CROSSINGS.map(({ x, z }) => whereOn(x, z).s))
/** Metres before the crossing, and to the right of the middle of the road, for whoever comes along it; and so far he has turned towards him, or one would see his boards from their edge. */
const BEFORE = 10.5, BESIDE = 5.9, TURNED = 0.65
/** So high he stands: a mouse on his cheese reads what is at the height of his eyes, and sees him from the last bend. */
const POST = 2.3
const n = CROSSINGS.length, ring = (v: number): number => ((v % LONG) + LONG) % LONG

export interface Points { spin: number; at: number; /** For whom he stands there: 1 who goes round clockwise, -1 the other way. */ way: 1 | -1; /** The boards: what is written on each, and how far that is. */ left: string; right: string }
const own = (me: LiftMe): Points => { const o = (me.own ??= {}) as Points; o.spin ??= 0; o.at ??= -1; if (Math.abs(o.way) !== 1) o.way = 1; return o }

/** The next crossing in the way he goes, or the one he is at. */
function next(s: State): { i: number; way: 1 | -1 } {
  const { at: [x, , z], yaw, v } = s.ride, here = whereOn(x, z), on = along(here.s), way = Math.cos(yaw - on.yaw) * (v < -0.5 ? -1 : 1) >= 0 ? 1 : -1
  let [best, left] = [0, Infinity]
  crossings().forEach((m, i) => { const d = ring((m - here.s) * way + 14); if (d < left) [best, left] = [i, d] })
  return { i: best, way }
}
const stands = (w: World, i: number, way: 1 | -1): { at: V3; yaw: number } => {
  const p = along(crossings()[i]! - way * BEFORE, way * BESIDE)
  return { at: [p.x, (w.solid.under(p.x, 60, p.z)?.y ?? 0) + POST, p.z], yaw: p.yaw + (way > 0 ? 0 : Math.PI) + Math.PI / 2 + TURNED }
}

export function points(me: LiftMe, s: State, w: World): boolean {
  const o = own(me), him = s.ride.at
  o.spin = Math.abs(o.spin) < 0.02 ? 0 : o.spin * 0.985
  // In his carton he stays until nobody looks: one has to have seen that he fits.
  if (s.tick % 20 === 0) {
    const { i, way } = next(s), to = stands(w, i, way), gone = Math.hypot(me.at[0] - him[0], me.at[2] - him[2])
    if ((i !== o.at || way !== o.way) && Math.hypot(to.at[0] - him[0], to.at[2] - him[2]) > 34 && (gone > 95 || (gone > 24 && unseen(s, w, me.at))) && (o.at < 0 ? gone > 45 : true)) {
      const m = crossings(), [on, back] = [(i + n + way) % n, (i + n - way) % n], far = (v: number): string => `${Math.round(ring(v) / 10) * 10} m`
      // His right hand points on along the road, and his left hand back to where one comes from.
      Object.assign(o, { at: i, way, right: `${CROSSINGS[on]!.name}|${far((m[on]! - m[i]!) * way)}`, left: `${CROSSINGS[back]!.name}|${far((m[i]! - m[back]!) * way)}` })
      Object.assign(me, { at: to.at, yaw: to.yaw, v: [0, 0, 0] })
    }
  }
  if (o.at < 0) return false
  const [dx, dz] = [me.at[0] - him[0], me.at[2] - him[2]]
  if (Math.hypot(dx, dz) < 1.9 && Math.abs(him[1] + POST - me.at[1]) < 2 && Math.abs(s.ride.v) > 1.5 && Math.abs(o.spin) < 4) {
    o.spin = Math.min(16, 7 + Math.abs(s.ride.v)) * (Math.cos(s.ride.yaw) * dz + Math.sin(s.ride.yaw) * dx > 0 ? -1 : 1)
    say(s, 'knock', 2, me.at, 0.7, 'pin')
  }
  me.yaw += o.spin / 60
  if (Math.abs(o.spin) < 2) me.yaw += wrap(stands(w, o.at, o.way).yaw - me.yaw) * 0.05
  return true
}
/** He is out: nobody has to see him in his carton. */
export const isOut = (s: State): boolean => (((s.cast.dummy as LiftMe | undefined)?.own as Points | undefined)?.at ?? -1) >= 0

const card = kraft, pale = hex(0xe0a468)
/** The post under him, and on each arm a board like an arrow, written on both sides. */
export function drawBoards(s: Sink, f: Frame, o: Partial<Points>, now: number): void {
  if ((o.at ?? -1) < 0) return
  lathe(s, at(f, [0, -POST - 0.1, 0]), [[0, 0.42], [0.22, 0.36], [0.24, 0.11, oak], [POST + 0.06, 0.09], [POST + 0.08, 0.34, gold], [POST + 0.13, 0.34]], metal, 9)
  for (const k of sides) {
    const [name = '', far = ''] = (k > 0 ? o.right : o.left)?.split('|') ?? []
    const g = at(f, [0, 1.36, k * 1.12], 0, 0, 0.05 * Math.sin(now * 1.6 + k) + (o.spin ?? 0) * 0.03)
    for (const z of [-0.42, 0.42]) line(s, g, [0, 0.12, z], [0, -0.08, z], 0.018, metal, 3)
    arrow(s, at(g, [0, -0.5, k * 0.38], 0), k)
    for (const front of sides) {
      // Whoever stands before him reads it, and whoever comes from behind does too.
      const face = at(g, [front * 0.045, -0.5, k * 0.32], front > 0 ? Math.PI / 2 : -Math.PI / 2)
      write(s, at(face, [0, 0.17, 0]), name, { high: 0.24, wide: 1.75, lines: 1, fat: 0.85, seed: 5 + k })
      write(s, at(face, [0, -0.17, 0]), far, { high: 0.3, wide: 1.4, lines: 1, fat: 0.95, seed: 9 })
    }
  }
}
function arrow(s: Sink, f: Frame, k: number): void {
  const [a, b, tip, h] = [-0.98 * k, 0.78 * k, 1.36 * k, 0.42]
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  const put = (q: readonly V3[], normal: V3, c: RGB): void => { for (let i = 2; i < q.length; i++) tri(s, q[0]!, q[i - 1]!, q[i]!, normal, c, STUFF.card) }
  const edge: readonly (readonly [y: number, z: number])[] = [[-h, a], [-h, b], [0, tip], [h, b], [h, a]]
  for (const x of sides) {
    const q = edge.map(([y, z]) => p(x * 0.035, y, z)), front = x * k < 0 ? q : [...q].reverse()
    put(front, x > 0 ? f.x : [-f.x[0], -f.x[1], -f.x[2]], card)
  }
  edge.forEach(([y, z], i) => {
    const [y1, z1] = edge[(i + 1) % edge.length]!, l = Math.hypot(y1 - y, z1 - z), way: V3 = [0, 1, 2].map((q) => (f.y[q]! * (z - z1) + f.z[q]! * (y1 - y)) * (k / l)) as unknown as V3
    s.quad(p(-0.035, y, z), p(0.035, y, z), p(0.035, y1, z1), p(-0.035, y1, z1), way, pale, STUFF.card)
  })
}
