import { dice } from '../../../deadwatch/ending/mesh'
import { spun } from '../../ride/loose'
import type { State, V3, World } from '../../types'
import { PLATE } from './lanes'

// What becomes of a wall when he drives into it. It does not give way as boxes would, it goes off: for half a second each box
// flies on a curve of its own, and only then the engine's pile has it, where they knock and roll.

/** So far to each side one hit takes everything with it. */
const REACH = 15
/** Ticks on the curve, and how hard it pulls them down, m/s². */
const FLIES = 34, G = 15
/** The way he and the eye behind him need free, to each side, and the seconds until the eye is there. */
const WAY = { half: 4.6, soon: 0.5 }

export interface Blast { tick: number; at: V3; yaw: number; v: number; who: number[] }

/** All that still stands in one row with what has just been hit, by somebody who came to `at0` along `yaw`. */
export function blastOf(w: World, s: State, at0: V3, yaw: number, v: number, first: number): Blast {
  const from = w.loose[first]!.at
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
  return { tick: s.tick, at: at0, yaw, v: Math.min(18, Math.max(9, v)), who }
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

/**
 * Nothing that flies comes between him and the eye behind him: cardboard makes room. `him` is his head, `ahead` the way he goes.
 * The eye is where ride/careye.ts has it, about ten metres back and round to his right, and a wall that goes off lifts it (eye.ts).
 */
export function makeWay(w: World, s: State, him: V3, ahead: V3): void {
  const eye: V3 = [him[0] - ahead[0] * 9.9 - ahead[2] * 4.6, him[1] + 3.9, him[2] - ahead[2] * 9.9 + ahead[0] * 4.6]
  const to = [him[0] - eye[0], him[1] - eye[1], him[2] - eye[2]], long = to[0]! ** 2 + to[1]! ** 2 + to[2]! ** 2
  for (const l of s.loose) {
    if (l.quiet > 0 || l.at[1] < PLATE.top + 1) continue
    const d = [l.at[0] - eye[0], l.at[1] - eye[1], l.at[2] - eye[2]]
    const u = Math.max(-0.15, Math.min(0.85, (d[0]! * to[0]! + d[1]! * to[1]! + d[2]! * to[2]!) / long))
    const off = [0, 1, 2].map((k) => d[k]! - to[k]! * u + (k === 1 ? 0.35 : 0)), far = Math.hypot(...off)
    const room = 2.5 + w.loose[l.i]!.kind.half[2] * 1.4
    if (far > room) continue
    const k = (room - far) * 0.75
    // Up if it is over the line, down if under it, and always outwards.
    l.at = [0, 1, 2].map((n) => l.at[n]! + (off[n]! / (far || 1)) * k * 0.7) as unknown as V3
    l.v = [0, 1, 2].map((n) => l.v[n]! + (off[n]! / (far || 1)) * k * 7) as unknown as V3
  }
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
