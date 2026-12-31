import { add, atIn, clamp, dice, hex, mul, sub, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { sway } from '../../../roll/menu'
import { puff } from '../../../roll/props/kit'
import { canShove, shoves } from '../../isle/first/near'
import { firstOf } from '../../isle/first/state'
import { say } from '../../ride/moments'
import { toFrame, toQuat } from '../../ride/turns'
import { STUFF, type Actor, type Loose, type Quat, type Site, type State, type World } from '../../types'
import { PLATE, TOP } from './ground'
import { KINDS, LETTER, ROW } from './title'

// BIG CHEESE stands across the way, and he goes through it. Nobody is hurt: each letter flies over him or past him and comes down
// flat beside his way, one after the other, and each is a note of the tune. The arrow puts them up again, not always in order.

const N = KINDS.length
export const TITLE = 'plate.title'
/** The first nine notes of the tune, in eighths, and how long an eighth is while he rolls at 7 m/s. */
const BEATS = [0, 2, 3, 5, 8, 10, 11, 13, 16], EIGHTH = 0.15, FIRST = 0.5

/** One letter in the air: from where to where, the ticks at which it leaves and lands. */
interface Flight { /** It comes down right beside him, on that side, and shoves him (isle/first/near.ts). */ shoves?: 1 | -1; i: number; from: V3; q: Quat; to: V3; spin: number; twist: number; leaves: number; lands: number; note: number }
export interface Title {
  /** Which letter stands in each place of ROW; -1 for none. */
  row: number[]
  fly: Flight[]
  /** The tick at which somebody last went through it, 0 for never; and how often it has been put up again. */
  hit: number
  again: number
  /** It came down by itself, and nobody was there. */
  self: boolean
  /** The tick at which BIG begins to come down onto CHEESE; 0 it is there. */
  big: number
  /** Which way he went through it. */
  way: V3
  /** Somewhere else than on the plate: Big Cheese's own page puts it across the ring road (cheese/film.ts), and the arrow brings it home. */
  stand?: Stand
}

/** Which of them, in the order in which they come down, shoves somebody new; and how far beside him it lands. */
const SHOVER = 3, BESIDE = 3.1
/** Where the title stands: its middle on the ground, and the way its front looks. */
export interface Stand {
  at: V3
  look: number
  /** So far to the right of the middle stands BIG: left out, where one sees the mountain to the left of it, over CHE. */
  big?: number
  /** Times as large as at home; what multiplies the colours of each letter, for another light; and metres each place of ROW stands higher than `at`, on uneven ground. */
  size?: number
  tints?: readonly RGB[]
  feet?: readonly number[]
}
const BIG_AT = 5
export const acrossOf = (stand: Stand, k: number): number => ROW[k].across + (ROW[k].up ? stand.big ?? BIG_AT : 0)

const numbers = new WeakMap<World, number[]>()
/** The letters by their numbers in World.loose. */
export function lettersOf(w: World): number[] {
  let all = numbers.get(w)
  if (!all) numbers.set(w, all = KINDS.map((k) => w.loose.findIndex((l) => l.kind === k)))
  return all
}
/** Puts a loose thing somewhere, fast asleep. While it is `held` nothing touches it. `flies`: it is in the air, and the eye need not make room for it (ride/sight.ts). */
export function place(s: State, i: number, at: V3, q: Quat, held = false, flies = false, { size, tint }: Pick<Loose, 'size' | 'tint'> = {}): void {
  let l = s.loose.find((k) => k.i === i)
  if (!l) s.loose.push(l = { i, at, q, v: [0, 0, 0], w: [0, 0, 0], quiet: 99 } satisfies Loose)
  Object.assign(l, { at, q, v: [0, 0, 0], w: [0, 0, 0], quiet: flies ? 0 : 99, held, size, tint })
}

/** How large letter `k` is there, and in which colour. */
export const worn = (stand: Stand | undefined, k: number): Pick<Loose, 'size' | 'tint'> => ({ size: stand?.size, tint: stand?.tints?.[k] })

/** Where letter `letter` stands when it is in place number `k`. */
export function slot(stand: Stand, k: number): { at: V3; q: Quat } {
  const { at, look, size = 1, feet } = stand, { up, turn } = ROW[k], across = acrossOf(stand, k)
  const f = turned(at, look)
  return { at: atIn(f, [0, (feet?.[k] ?? 0) + (up + LETTER.high / 2) * size, -across * size]), q: toQuat(turned([0, 0, 0], look + turn)) }
}

const about = (axis: V3, a: number, f: Pick<Frame, 'x' | 'y' | 'z'>): Pick<Frame, 'x' | 'y' | 'z'> => {
  const [c, n] = [Math.cos(a), Math.sin(a)]
  const r = (v: V3): V3 => {
    const d = v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2]
    const x: V3 = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]]
    return add(add(mul(v, c), x, n), axis, d * (1 - c))
  }
  return { x: r(f.x), y: r(f.y), z: r(f.z) }
}

/** Down it comes: all of it that stands, from where he goes through it at `v` along `way`. */
export function bring(s: State, me: Title, stand: Stand, p: V3, way: V3, v: number, only?: (k: number) => boolean, w?: World): void {
  const f = turned(stand.at, stand.look), size = stand.size ?? 1
  // Beside the way he goes, and not beside the middle of the title: whoever came at it aslant had them come down on himself, at every third angle.
  const goes: V3 = only ? way : [Math.cos(s.ride.yaw) * Math.sign(s.ride.v || 1), 0, -Math.sin(s.ride.yaw) * Math.sign(s.ride.v || 1)], right: V3 = [-goes[2], 0, goes[0]]
  const mine = -((p[0] - f.o[0]) * f.z[0] + (p[2] - f.o[2]) * f.z[2])
  // The one he hits first, then its neighbours; what stands on top goes before what is under it.
  const order = ROW.map((r, k) => ({ k, far: Math.abs(acrossOf(stand, k) * size - mine) - (r.up ? 1.5 : 0) }))
    .filter(({ k }) => me.row[k] >= 0 && (only?.(k) ?? true)).sort((a, b) => a.far - b.far)
  const pace = 7 / clamp(v, 5, 12)
  const front = p
  order.forEach(({ k }, n) => {
    const i = me.row[k]
    const { at, q } = slot(stand, k)
    const lands = FIRST + BEATS[n] * EIGHTH * pace
    const long = Math.min(lands, (ROW[k].up ? 1.05 : 0.9) + (n ? 0 : 0.3))
    // Beside his way and a little ahead of him, left and right by turns, near and far by turns.
    // The late ones stay on their own side: across his way they would fly in front of the eye.
    const own = ((at[0] - p[0]) * right[0] + (at[2] - p[2]) * right[2]) < 0 ? -1 : 1
    const side = only ? 1 : n > 4 ? own : n % 2 ? 1 : -1
    // On his right is the eye: there they keep farther away.
    const lat = only ? n * 6 : [5, 5.4, 9.8, 10.2][n % 4] + (side > 0 ? 2.4 : 0)
    const ahead = only ? 5 + n : 2.5 + Math.min(11.5, lands * v * 0.62)
    const to = add(add(front, goes, ahead), right, side * lat)
    const ground = me.stand && w && w.solid.under(to[0], to[1] + 6, to[2])
    me.fly.push({ i, from: at, q, note: n, leaves: s.tick + Math.round((lands - long) * 60), lands: s.tick + Math.round(lands * 60),
      to: ground ? [to[0], ground.y + (LETTER.thick / 2) * size, to[2]] : [clamp(to[0], PLATE.x0 + 3, PLATE.x1 - 3), TOP + LETTER.thick / 2, clamp(to[2], PLATE.z0 + 3, PLATE.z1 - 3)],
      spin: ROW[k].up && n % 2 ? 2 : 1, twist: (dice(s.tick + n) - 0.5) * 0.7 })
    me.row[k] = -1
  })
  // The fourth one is not beside him by chance.
  if (!only && canShove(s) && me.fly.length > SHOVER) me.fly[me.fly.length - order.length + SHOVER]!.shoves = -1
  me.big = 0
  me.way = way
  me.self = false
  me.hit = s.tick
  say(s, 'title', 5, p, clamp(v / 10))
}

/** Where a letter is on its way, `u` from 0 to 1. */
function flying(o: Flight, way: V3, u: number): { at: V3; q: Quat } {
  const t = (o.lands - o.leaves) / 60
  const g = 17
  const up = (o.to[1] - o.from[1]) / t + (g * t) / 2
  const now = u * t
  const at: V3 = [o.from[0] + (o.to[0] - o.from[0]) * u, o.from[1] + up * now - (g * now * now) / 2, o.from[2] + (o.to[2] - o.from[2]) * u]
  // Over backwards, away from whoever hit it, until it lies on its back and can be read.
  const axis: V3 = [way[2], 0, -way[0]]
  const start = toFrame(o.q, [0, 0, 0])
  const front = start.x[0] * way[0] + start.x[2] * way[2] < 0 ? 1 : -1
  const f = about(axis, front * u * (Math.PI / 2 + (o.spin - 1) * Math.PI * 2), start)
  return { at, q: toQuat(about([0, 1, 0], o.twist * u, f)) }
}

/** Half of him and his cheese, to the side and along his way, and how high they are; and over so many metres it gives way. */
const HIS = { aside: 0.62, along: 1.15, high: 4 }, GIVES = 0.9
/**
 * Where it flies so that it goes past him and not through him, on the side on which it is. He had stood in the middle of a B in his first seconds, for a third of one ("inside the letter, body cut off by it", a stranger, 2026-12-31).
 */
function past(s: State, at: V3, q: Quat, size: number, side?: 1 | -1): V3 {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held) return at
  const f = toFrame(q, at), half = [(LETTER.thick / 2) * size, (LETTER.high / 2) * size, (LETTER.wide / 2) * size], reach = (d: V3): number => [f.x, f.y, f.z].reduce((sum, a, k) => sum + half[k]! * Math.abs(a[0] * d[0] + a[1] * d[1] + a[2] * d[2]), 0)
  const ahead: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)], right: V3 = [-ahead[2], 0, ahead[0]], d = sub(at, r.at)
  const along = Math.abs(d[0] * ahead[0] + d[2] * ahead[2]), lat = d[0] * right[0] + d[2] * right[2], to = side ?? (lat < 0 ? -1 : 1)
  // How far it is into him along his way and from above: just at his edge it has not moved yet, further in it is beside him.
  const into = Math.min(reach(ahead) + HIS.along - along, r.at[1] + HIS.high - (at[1] - reach([0, 1, 0]))), much = reach(right) + HIS.aside - lat * to
  return into <= -GIVES || much <= 0 ? at : add(at, right, to * much * clamp((into + GIVES) / GIVES))
}
/** BIG as one toy: it drops, sways, nearly goes, and stands. */
const DROP = 0.42
function bigFrame(stand: Stand, t: number): Frame {
  const big = stand.big ?? BIG_AT, base = turned(add(stand.at, [0, 1, 0], LETTER.high), stand.look)
  const fall = clamp(t / DROP)
  const lean = t > DROP ? (sway(t - DROP) * Math.PI) / 180 * Math.exp(-Math.max(0, t - DROP - 5) * 2) + 0.2 * Math.exp(-(t - DROP) * 1.6) * Math.sin((t - DROP) * 5.2) : 0.05
  // It tips over the end of its row that is lower.
  const end = Math.sign(lean) * 4
  const pivot = atIn(base, [0, 17 * (1 - fall * fall), -end - big])
  const [c, n] = [Math.cos(lean), Math.sin(lean)]
  const y = add(mul(base.y, c), base.z, -n)
  const z = add(mul(base.z, c), base.y, n)
  const f: Frame = { o: pivot, x: base.x, y, z }
  return { ...f, o: atIn(f, [0, 0, end + big]) }
}
/** Seconds after its drop at which it is quite still. */
const STILL = 7

export const titleActor = (home: Stand): Actor<Title> => ({
  id: TITLE, at: home.at, wakes: 110, seen: 200,
  begin: () => ({ row: ROW.map((_, k) => k), fly: [], hit: 0, again: 0, self: false, big: 0, way: [0, 0, -1] }),
  step(me, s, w) {
    const all = lettersOf(w), stand = me.stand ?? home
    if (me.big) {
      // Before its time it is still up in the sky.
      const t = Math.max(-0.2, (s.tick - me.big) / 60)
      const f = bigFrame(stand, t)
      const jolt = t > DROP ? 0.16 * Math.exp(-(t - DROP) * 9) * Math.abs(Math.sin((t - DROP) * 16)) : 0
      for (const [k, i] of me.row.entries()) if (i >= 0) {
        const { at, q } = slot(stand, k)
        const local = turned([0, 0, 0], stand.look)
        const d = sub(at, add(stand.at, [0, 1, 0], LETTER.high))
        const rel = (v: V3): V3 => [v[0] * local.x[0] + v[2] * local.x[2], v[1], v[0] * local.z[0] + v[2] * local.z[2]]
        if (t < 0) { if (ROW[k].up) place(s, all[i], add(at, [0, 1, 0], 30), q, true) } else if (!ROW[k].up) place(s, all[i], [at[0], at[1] + jolt * (1 + (k % 2)), at[2]], q)
        else {
          const g = toFrame(q, [0, 0, 0])
          place(s, all[i], atIn(f, rel(d)), toQuat({ x: atIn({ ...f, o: [0, 0, 0] }, rel(g.x)), y: atIn({ ...f, o: [0, 0, 0] }, rel(g.y)), z: atIn({ ...f, o: [0, 0, 0] }, rel(g.z)) }))
        }
      }
      if (s.tick - me.big === Math.round(DROP * 60)) say(s, 'slam', 4, add(stand.at, [0, 1, 0], LETTER.high), 1)
      if (t > STILL) me.big = 0
    }
    through(me, s, w, stand)
    // While he hangs over the edge he brushes those that lie beside him, and one in five had dragged him down (2026-12-30): until he is up again they are out of his reach.
    const hangs = !!firstOf(s)?.near
    for (const o of me.fly) {
      const i = all[o.i]
      if (s.tick < o.leaves) {
        // It has understood what is coming.
        const t = (s.tick - me.hit) / 60
        const shake = 0.05 * Math.min(1, t * 6)
        const q = toQuat(about(me.way[0] ? [0, 0, 1] : [1, 0, 0], shake * Math.sin(s.tick * 0.9 + o.i), toFrame(o.q, [0, 0, 0])))
        // Whoever comes at the title aslant is at the next letter before its turn has come: it makes room for him where it stands.
        place(s, i, past(s, o.from, q, stand.size ?? 1), q, true, true, worn(stand, o.i))
      } else if (s.tick < o.lands) {
        // It follows him, until just before it is down.
        if (o.shoves && o.lands - s.tick > 7) {
          const r = s.ride, [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)], ahead = (r.v * (o.lands - s.tick)) / 60 + 0.6
          o.to = [r.at[0] + c * ahead + n * BESIDE * o.shoves, o.to[1], r.at[2] - n * ahead + c * BESIDE * o.shoves]
        }
        const { at, q } = flying(o, me.way, (s.tick - o.leaves) / (o.lands - o.leaves))
        place(s, i, past(s, at, q, stand.size ?? 1, o.shoves), q, true, true, worn(stand, o.i))
        if (o.lands - s.tick === 1) { const [x, , z] = past(s, at, q, stand.size ?? 1, o.shoves); o.to = [x, o.to[1], z] }
      } else {
        // Down, and it rocks a little on its back.
        const t = (s.tick - o.lands) / 60
        const { q } = flying(o, me.way, 1)
        if (!t) say(s, 'letter', 3, o.to, 1, `${o.note}`)
        if (!t && o.shoves) shoves(s, o.shoves, me.stand ? 9.5 : 11)
        const rock = 0.16 * Math.exp(-t * 6) * Math.sin(t * 26)
        place(s, i, add(o.to, [0, 1, 0], Math.abs(rock) * 1.6), toQuat(about([Math.cos(o.i), 0, Math.sin(o.i)], rock, toFrame(q, [0, 0, 0]))), hangs, hangs, worn(stand, o.i))
      }
    }
    me.fly = me.fly.filter((o) => hangs || s.tick < o.lands + 45)
  },
  draw(me, sink, s) { for (const o of me.fly) crumbs(sink, o, (s.tick - o.lands) / 60) },
})

/** He is at it: with any speed at all, and from either side. */
function through(me: Title, s: State, w: World, stand: Stand): void {
  if (s.held || !me.row.some((i, k) => i >= 0 && !ROW[k].up) || s.tick - me.hit < 60 && me.hit) return
  const r = s.ride
  const f = turned(stand.at, stand.look)
  const p = s.fall?.him.at ?? r.at
  const d: V3 = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  const [far, across] = [d[0] * f.x[0] + d[2] * f.x[2], -(d[0] * f.z[0] + d[2] * f.z[2])]
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const come = (c * f.x[0] + n * f.x[2]) * r.v
  const reach = r.kind === 'car' ? 3.4 : 1.7, size = stand.size ?? 1
  if (Math.abs(across) > 13.2 * size || d[1] > 7 || Math.abs(far) > reach + Math.abs(come) / 30 || far * come >= 0 || Math.abs(come) < 0.8) return
  // Nothing stands where he goes through: it was there and is not any more.
  if (!me.row.some((i, k) => i >= 0 && Math.abs(acrossOf(stand, k) * size - across) < 3.4)) return
  const way = mul(f.x, Math.sign(come))
  bring(s, me, stand, p, way, Math.abs(r.v), undefined, w)
  r.v = Math.sign(r.v) * Math.max(Math.min(Math.abs(r.v), 4.5), Math.abs(r.v) - 2.5)
  if (r.kind === 'wheel') {
    r.help = Math.max(r.help, 45)
    r.leanV *= 0.3
  }
}

const cheeses: readonly RGB[] = [hex(0xffd433), hex(0xffb924), hex(0xe0341f), hex(0xfffbe3)]
/** What flies about when one comes down: bits of cheese. The dust is the ride's (fx/gives.ts). */
function crumbs(s: Sink, o: Flight, t: number): void {
  if (t < 0 || t > 0.7) return
  const low = o.to[1] - LETTER.thick / 2
  for (let k = 0; k < 12; k++) {
    const [a, v] = [k * 0.5236 + dice(o.i * 9 + k) * 0.5, 4 + dice(o.i * 5 + k) * 5]
    const y = 0.3 + (3 + dice(k + o.i) * 5) * t - 14 * t * t
    if (y < 0) continue
    const size = (0.1 + 0.16 * dice(k * 3 + o.i)) * clamp((0.7 - t) * 5)
    puff(s, turned([o.to[0] + Math.cos(a) * (2.2 + v * t), low + y, o.to[2] + Math.sin(a) * (2.2 + v * t)], a + t * 9, t * 11), [size, size * 0.7, size], cheeses[k % 4]!, 7, STUFF.gloss, 4)
  }
}

/** Sets the title down: its middle on the ground at (x, z), to be read by somebody who comes along `yaw`. */
export function title(site: Site, x: number, z: number, yaw: number): Stand {
  const stand: Stand = { at: [x, TOP, z], look: yaw + Math.PI }
  for (const [k, kind] of KINDS.entries()) {
    const { at } = slot(stand, k)
    site.loose(kind, at[0], at[2], { abs: true, y: at[1], yaw: stand.look + ROW[k].turn })
  }
  site.actor(titleActor(stand))
  return stand
}
/** How many letters of it there are. */
export const LETTERS = N
