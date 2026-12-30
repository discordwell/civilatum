import { turned, type V3 } from '../../../deadwatch/ending/mesh'
import { duckling } from '../../cast'
import { diceOf } from '../../ride/dice'
import { say } from '../../ride/moments'
import { waterAt } from '../../ride/water'
import { DT, clamp, wrap } from '../../ride/tuning'
import type { Flock, Shot, Sink, State, Wheel, World } from '../../types'
import { ways } from './kind'

// They have heard a duck, and come. One behind the other they go exactly where he went, over everything and off every edge, a moment later.

const MOST = 12
/** The first so far behind him, and each so far behind the one before. A point of his way every so many metres. */
const FIRST = 3.1, NEXT = 1.45, POINT = 0.4
const LONG = Math.ceil((FIRST + NEXT * MOST + 3) / POINT)
/** Ticks one is there for once nobody quacks any more. */
const LEAVES = 330

type Me = Flock['all'][number]

/** One more, from beside the road a little ahead of him. */
export function call(s: State, r: Wheel): void {
  const g = s.gifts!
  const f = (g.flock ??= { path: [], all: [] })
  for (const d of f.all) d.leaves = 0
  if (f.all.length >= MOST || Math.abs(r.v) < 1) return
  const d = diceOf(s.seed + s.tick, 'flock')
  const { ahead, right } = ways(r)
  const side = f.all.length % 2 ? 1 : -1
  const [a, b] = [7 + 5 * d() + Math.abs(r.v) * 0.5, side * (3.6 + 2.6 * d())]
  f.all.push({ at: [r.at[0] + ahead[0] * a + right[0] * b, r.at[1], r.at[2] + ahead[2] * a + right[2] * b], yaw: r.yaw + side * 1.6, hop: 0, vy: 6, tick: s.tick, leaves: 0 })
}

export function stepFlock(s: State, w: World): void {
  const g = s.gifts!, f = g.flock
  if (!f) return
  const him = s.fall?.him.at ?? s.ride.at
  const last = f.path.at(-1)
  const y = s.fall ? him[1] - 0.6 : him[1]
  if (!last || Math.hypot(last[0]! - him[0], last[1]! - y, last[2]! - him[2]) > POINT) {
    // Put somewhere else, they have lost him.
    if (last && Math.hypot(last[0]! - him[0], last[2]! - him[2]) > 12) f.path = []
    f.path.push([him[0], y, him[2]].map((v) => Math.round(v * 100) / 100))
    if (f.path.length > LONG) f.path.shift()
  }
  const calls = g.in?.kind === 'duck'
  f.all.forEach((d, i) => {
    if (!calls && !d.leaves) d.leaves = s.tick + LEAVES + i * 9
    const age = s.tick - d.tick
    const k = f.path.length - 1 - Math.round((FIRST + NEXT * i) / POINT)
    const to = !d.leaves && k >= 0 && age > 26 ? f.path[k]! : null
    const [x, , z] = d.at
    if (to) {
      const [dx, dz] = [to[0]! - x, to[2]! - z], far = Math.hypot(dx, dz)
      const fast = Math.min(far * 7, 5 + far * 2.2, 26) * DT
      if (far > 0.05) {
        const u = Math.min(1, fast / far)
        d.at = [x + dx * u, d.at[1], z + dz * u]
        if (far > 0.15) d.yaw = wrap(d.yaw + wrap(Math.atan2(-dz, dx) - d.yaw) * 0.25)
        d.hop += fast * 0.42
      }
      // In the air where he was in the air.
      const ground = w.solid.under(d.at[0], Math.max(to[1]!, d.at[1]) + 1.2, d.at[2])?.y ?? -Infinity
      if (to[1]! > ground + 0.5 && far < 2.5) {
        d.vy = clamp((to[1]! - d.at[1]) / DT, -14, 14)
        d.at = [d.at[0], d.at[1] + (to[1]! - d.at[1]) * 0.5, d.at[2]]
        return
      }
    } else if (d.leaves) d.yaw = wrap(d.yaw + Math.sin(s.tick / 14 + i * 2) * 0.045)
    // On his own feet, or paddling.
    d.vy = Math.max(-16, d.vy - 20 * DT)
    let ny = d.at[1] + d.vy * DT
    const ground = w.solid.under(d.at[0], d.at[1] + 1.2, d.at[2])?.y ?? -Infinity
    const water = waterAt(w, d.at[0], d.at[2])
    const floor = Math.max(ground, water === null ? -Infinity : water - 0.12)
    if (ny <= floor) [ny, d.vy] = [floor, 0]
    d.at = [d.at[0], ny, d.at[2]]
    if (d.vy === 0 && !d.leaves && to && (s.tick + i * 7) % 41 === 0 && i % 3 === 0) say(s, 'peep', 1, d.at, 0.5, 'duckling')
  })
  f.all = f.all.filter((d) => (!d.leaves || s.tick < d.leaves) && d.at[1] > -60)
  if (!f.all.length && !calls) g.flock = null
}

export function drawFlock(sink: Sink, s: State, shot: Shot): void {
  const f = s.gifts?.flock
  if (!f) return
  const him = s.fall?.him.at ?? s.ride.at
  f.all.forEach((d: Me, i) => {
    const far = Math.hypot(d.at[0] - shot.at[0], d.at[1] - shot.at[1], d.at[2] - shot.at[2])
    if (far > 110) return
    const age = s.tick - d.tick, left = d.leaves ? d.leaves - s.tick : 1e9
    const k = Math.min(1, age / 12, left / 14) * (age < 24 ? 1 + 0.35 * Math.sin((age / 24) * Math.PI) : 1)
    if (k <= 0.02) return
    const g = turned(d.at, d.yaw)
    const size = 1.28 * k
    const scaled = { o: g.o, x: mul(g.x, size), y: mul(g.y, size), z: mul(g.z, size) }
    const moves = Math.abs(d.vy) > 1.5
    const up = Math.sin(s.tick / 9 + i * 1.7) > 0.72
    duckling(sink, scaled, { step: d.hop, jump: moves ? 0.55 + 0.4 * Math.abs(Math.sin(s.tick / 2.6 + i)) : 0, call: up || d.leaves ? 1 : 0, target: [him[0], him[1] + 2, him[2]], far: far > 40 ? 1 : 0 })
  })
}
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
