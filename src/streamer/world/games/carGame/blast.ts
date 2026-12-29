import { dice } from '../../../deadwatch/ending/mesh'
import { spun } from '../../ride/loose'
import type { Car, State, V3, World } from '../../types'
import { PLATE } from './lanes'
import { going } from './state'

// What becomes of a wall when he drives into it. It does not give way as boxes would, it goes off: for half a second each box
// flies on a curve of its own, and only then the engine's pile has it, where they knock and roll.

/** So far to each side one hit takes everything with it. */
const REACH = 15
/** Ticks on the curve, and how hard it pulls them down, m/s². */
const FLIES = 34, G = 15
/** The way he and the eye behind him need free, to each side, and the seconds until the eye is there. */
const WAY = { half: 4.6, soon: 0.5 }

export interface Blast { tick: number; at: V3; yaw: number; v: number; who: number[] }

/** All that still stands in one row with what he has just hit. */
export function blastOf(w: World, s: State, c: Car, first: number): Blast {
  const from = w.loose[first]!.at
  const { yaw } = going(s)
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)]
  const moved = new Map(s.loose.map((l) => [l.i, l]))
  const who: number[] = []
  w.loose.forEach(({ at }, i) => {
    const old = moved.get(i)
    if (old && (old.quiet > 0 || Math.hypot(old.at[0] - at[0], old.at[2] - at[2]) > 1)) return
    const [dx, dz] = [at[0] - from[0], at[2] - from[2]]
    if (Math.abs(dx * cy - dz * sy) > 3 || Math.hypot(dx, dz) > REACH) return
    who.push(i)
    if (!old) s.loose.push({ i, at, q: w.loose[i]!.q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
  })
  return { tick: s.tick, at: c.at, yaw, v: Math.min(18, Math.max(9, Math.abs(c.v))), who }
}

/** Up over him, on before him, and to the sides like two doors: how one box begins, and how it turns. */
function push(w: World, s: State, b: Blast, i: number): { v: V3; turn: V3 } {
  const { kind, at } = w.loose[i]!
  const [cy, sy] = [Math.cos(b.yaw), Math.sin(b.yaw)]
  const aside = (at[0] - b.at[0]) * sy + (at[2] - b.at[2]) * cy
  const high = at[1] - b.at[1], big = kind.half[1] > 1
  const near = Math.exp(-(aside * aside) / (big ? 55 : 24))
  const [p, q, e, f] = [1, 2, 3, 4].map((n) => dice(i * 7.3 + s.seed + n * 31)) as [number, number, number, number]
  const side = aside === 0 ? 1 : Math.sign(aside)
  const free = Math.max(0, WAY.half + (big ? 1.4 : 0) - Math.abs(aside)) / WAY.soon
  const up = (big ? 9 : 7) * near + 2 + (big ? 3 : 5) * p * near + high * (0.7 + 0.5 * near)
  const on = b.v * (0.12 + 1.25 * near) * (0.85 + 0.4 * q)
  // Whoever flies high enough need not go aside as well.
  const out = side * (free * (high > 2.5 ? 0.35 : 0.85) * (0.8 + 0.4 * e) + 1 + 3 * f)
  const spin = big ? 4 : 9
  return { v: [cy * on + sy * out, up, -sy * on + cy * out], turn: [(q - 0.5) * 2 * spin, (e - 0.5) * 2 * spin, (p - 0.5) * 2 * spin] }
}

/** One tick of all that is on its curve. False when it is over. */
export function fly(w: World, s: State, b: Blast): boolean {
  const t = (s.tick - b.tick) / 60
  const all = new Set(b.who)
  for (const l of s.loose) if (all.has(l.i)) {
    const { at, q, kind } = w.loose[l.i]!
    const { v, turn } = push(w, s, b, l.i)
    const y = at[1] + v[1] * t - (G / 2) * t * t
    // One that is down is down.
    if (y < PLATE.top + Math.min(...kind.half)) {
      b.who.splice(b.who.indexOf(l.i), 1)
      continue
    }
    Object.assign(l, { at: [at[0] + v[0] * t, y, at[2] + v[2] * t], q: spun(q, turn, t), v: [v[0], v[1] - G * t, v[2]], w: turn, quiet: 0 })
  }
  return s.tick - b.tick < FLIES
}
