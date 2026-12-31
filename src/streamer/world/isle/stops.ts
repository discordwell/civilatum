import { add, Sink, stamp, turned } from '../../deadwatch/ending/mesh'
import { waterAt } from '../ride/water'
import { board } from '../signs'
import type { Actor, State, V3, World } from '../types'
import { isFree } from './first/feet'
import { waitsFor } from './first/state'
import { highAt, liftsOf, meOf, type Lift, type LiftMe, type Stop } from './lift'
import { nobody, sendsNext, type NextMe } from './next'
import { before } from './pocket/flock'
import { netOf, nextTo } from './route'

// Nobody gets lost. Whoever has fallen off too often stands at the next corner already, and waves; and whoever was passed by stands by the road again some minutes later, a little ahead of the mouse, wherever that is,
// and still wants the same. Beside him the sign of his bus stop: he has waited there for a while. Nobody sees him come.

/** Seconds after he was left behind and has called; or passed by, for the first time or again at such a stop; and between any two of them. */
const LOST = 4, PASSED = 150, NEXT = 20
/** Metres along the road from the mouse to where he stands, from and to; and so far away the old one has to be, or whoever has just been lost. */
const FROM = 72, TO = 150, AWAY = 60, NEAR = 28
/** Farther than this one does not see somebody turn up; nearer only if something hides him. */
const HIDES = 105
/** Metres from the middle of the road. */
const BESIDE = [3.6, 4.6, 5.8, 7.2, 9] as const
/** What has been added to the sign by somebody who has waited there. */
const NO = ['no', 'also no', 'still no', 'why', 'no no no'] as const

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
/** He has a place of his own on the island, and leaves it only with the mouse; after that he waits wherever he has to. */
const roams = (l: Lift, me: LiftMe): boolean => !!l.want && !l.sticks && (!l.rooted || me.rode !== undefined)

/** He has sat up there, and has not stood at a corner since. */
const isLost = (me: LiftMe): boolean => me.rode !== undefined && me.left !== undefined && !me.stop && (me.does === 'walks' || me.does === 'waits')

/** Whoever stands beside a road just now has his sign there. */
export const stops: Actor<NextMe> = {
  id: 'stops', at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
  begin: nobody,
  step(me, s, w) {
    sendsNext(me, w, s)
    bringsBack(w, s)
  },
  draw(_me, sink, s, shot, w) {
    const him = s.fall?.him.at ?? s.ride.at
    for (const { id, lift: l } of liftsOf(w)) {
      const me = meOf(s, id), stop = me?.stop
      if (!stop || flat(stop.at, shot.at) > 200) continue
      // Whoever has just got on there has left it behind, right before the lens (a stranger, 2026-12-31).
      if (me.does !== 'waits' && me.does !== 'walks' && before(stop.at, shot.at, him)) continue
      stopSign(sink, stop, l)
    }
  },
}

/** Once a tick. */
export function bringsBack(w: World, s: State): void {
  if (s.tick % 30 || !isFree(s) || s.place === 'under' || s.place === 'runner') return
  const { at } = s.ride, all = liftsOf(w).flatMap(({ id, lift: l }) => { const me = meOf(s, id); return me ? [{ l, me }] : [] })
  // He has long been picked up from there.
  for (const { me } of all) if (me.stop && me.does !== 'waits' && me.does !== 'walks' && flat(me.stop.at, at) > HIDES) me.stop = null
  const lost = all.some(({ me }) => isLost(me))
  // In the first minutes one after the other comes by himself (isle/first).
  if (!lost && (waitsFor(s, 'waves') || all.some(({ me }) => me.stop && s.tick - me.stop.tick < NEXT * 60))) return
  const since = (me: LiftMe): number => Math.max(me.left!, me.stop?.tick ?? -1e6)
  const next = all.filter(({ l, me }) => (me.does === 'waits' || (me.does === 'walks' && isLost(me))) && me.left !== undefined && roams(l, me) && flat(me.at, at) > (isLost(me) ? NEAR : AWAY) && s.tick - since(me) > (isLost(me) ? LOST : PASSED) * 60)
    .sort((a, b) => since(a.me) - since(b.me))[0]
  const spot = next && ahead(w, s, all.map(({ me }) => me.at))
  if (!spot) return
  const { l, me } = next, high = highAt(l)
  Object.assign(me, { does: 'waits', since: s.tick, at: add(spot.at, [0, 1, 0], high), yaw: spot.yaw, falls: [], saw: undefined, stop: { ...spot, n: (me.stop?.n ?? -1) + 1, tick: s.tick } } satisfies Partial<LiftMe>)
}

/** Along the road the mouse is on, the way he goes: the first level place beside it that is free. */
function ahead(w: World, s: State, others: readonly V3[]): { at: V3; yaw: number } | null {
  const { at, yaw, v } = s.ride, net = netOf(w), way = v < -0.5 ? -1 : 1
  let i = nextTo(w, at, 16), was = -1, [dx, dz] = [Math.cos(yaw) * way, -Math.sin(yaw) * way]
  if (i < 0) return null
  for (let gone = 0; gone < TO;) {
    let [best, most] = [-1, -0.2]
    for (let k = net.from[i]!; k < net.from[i + 1]!; k++) {
      const j = net.to[k]!, [x, z] = [net.x[j]! - net.x[i]!, net.z[j]! - net.z[i]!], l = Math.hypot(x, z)
      if (j === was || l < 0.05) continue
      const on = (x * dx + z * dz) / l
      if (on > most) [best, most] = [j, on]
    }
    if (best < 0) return null
    const [x, z] = [net.x[best]! - net.x[i]!, net.z[best]! - net.z[i]!], l = Math.hypot(x, z)
    ;[was, i, gone] = [i, best, gone + l]
    ;[dx, dz] = [dx * 0.5 + (x / l) * 0.5, dz * 0.5 + (z / l) * 0.5]
    const p: V3 = [net.x[i]!, net.y[i]!, net.z[i]!]
    if (gone < FROM || flat(p, at) < FROM * 0.75) continue
    // On his right, where he sees him before he is there.
    for (const side of [1, -1]) for (const off of BESIDE) {
      const q: V3 = [p[0] - (z / l) * side * off, p[1], p[2] + (x / l) * side * off], g = w.solid.under(q[0], p[1] + 2.5, q[2])
      if (!g || Math.abs(g.y - p[1]) > 1.4 || g.n[1] < 0.95 || (waterAt(w, q[0], q[2]) ?? -1e3) > g.y - 0.3 || onRoad(w, q) || others.some((o) => flat(o, q) < 14)) continue
      const o: V3 = [q[0], g.y, q[2]], over = (a: V3, h: number): V3 => [a[0], a[1] + h, a[2]]
      if ([1, 2.8].some((h) => w.solid.ray(over(p, h), over(o, h))) || w.solid.ray(over(o, 0.4), over(o, 6))) continue
      if (flat(o, at) < HIDES && !w.solid.ray(over(at, 3.4), over(o, 2))) continue
      return { at: o, yaw: Math.atan2(z, -x) }
    }
  }
  return null
}
/** Metres to the nearest road, 0 on one. */
export function offRoad({ land }: World, [x, , z]: V3): number {
  const i = Math.round((x + land.half) / land.cell), j = Math.round((z + land.half) / land.cell)
  return land.road?.[j * land.side + i] ?? 24
}
/** Nobody waits in the middle of another road. */
const onRoad = (w: World, p: V3): boolean => offRoad(w, p) < 0.5

/** So long are the posts of a sign that somebody small stands on: it ends where his feet are (lift.ts `highAt`). With the long ones he had stood in the middle of BUS. */
const LOW = 0.97
const signs = new Map<string, Sink>()
/** The sign beside him, its face to whoever comes; and what he has brought for the wait. */
function stopSign(sink: Sink, { at, yaw, n }: Stop, { waits, perches }: Lift): void {
  const text = NO[Math.min(n, NO.length - 1)]!, post = perches ? LOW : 2.1, key = `${post} ${text}`
  let sign = signs.get(key)
  if (!sign) {
    signs.set(key, (sign = new Sink()))
    board('BUS', 'green', { under: text, high: 0.7, post }).draw(sign)
  }
  const f = turned(at, yaw)
  // Beside him, or under him.
  stamp(sink, sign, perches ? f : { ...f, o: add(add(at, f.x, -0.9), f.z, -2.1) })
  if (!waits) return
  let under = seats.get(waits)
  if (!under) {
    seats.set(waits, (under = new Sink()))
    waits.draw(under)
  }
  stamp(sink, under, f)
}
const seats = new WeakMap<NonNullable<Lift['waits']>, Sink>()
