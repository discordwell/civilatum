import { atIn, clamp, hex, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { flops, jelly, sways } from '../../cast/figures'
import { sized } from '../../cast/paint'
import { say } from '../../ride/moments'
import type { State } from '../../types'
import { coloured } from './colour'
import { write } from '../../signs'

// The green things of MOUSE GAME (1). They are afraid of him: each hops off as he comes, from one place to the next, and faints when
// there is no way left.

export interface Shy {
  at: V3
  from: V3
  to: V3
  /** The tick it hopped, and for how long it is in the air. */
  left: number
  long: number
  high: number
  yaw: number
  /** Where it can still go: points, one after the other. */
  ways: V3[]
  /** The tick it fainted, 0 for not; which way it goes over. */
  faint: number
  way: number
  /** The tick it was there: it pops up like something pasted. */
  born: number
}
export const SIDE = 2
/** So near his wheel's middle and he has it. As a giant he rolled over it a hand's breadth beside and nothing happened, and there was nothing else in the world (a
 * stranger, 2026-12-29). */
const TOUCH = 3.2
export const shy = (at: V3, ways: readonly V3[], born = 0, yaw = 0): Shy =>
  ({ at, from: at, to: at, left: -99, long: 1, high: 0, yaw, ways: [...ways], faint: 0, way: 0, born })

export function hop(g: Shy, s: State, to: V3, long = 26, high = 2): void {
  Object.assign(g, { from: g.at, to, left: s.tick, long, high })
  say(s, 'hop', 1, g.at, clamp(high / 2.5), 'green')
}
export const airborne = (g: Shy, s: State): boolean => s.tick - g.left <= g.long

/** One tick. `near`: so close and he frightens it. Returns true in the tick it faints. */
export function stepShy(g: Shy, s: State, near: number): boolean {
  const u = (s.tick - g.left) / g.long
  if (u <= 1) {
    g.at = [g.from[0] + (g.to[0] - g.from[0]) * u, g.from[1] + (g.to[1] - g.from[1]) * u + g.high * 4 * u * (1 - u), g.from[2] + (g.to[2] - g.from[2]) * u]
    if (s.tick - g.left === g.long) say(s, 'plop', 1, g.at, 0.4, 'green')
  }
  if (g.faint || s.tick < g.born) return false
  const he = s.fall?.him.at ?? s.ride.at
  const [dx, dz] = [g.at[0] - he[0], g.at[2] - he[2]]
  const far = Math.hypot(dx, dz)
  // He has it: it stands stiff, and over it goes.
  if (u > 1 && far < (s.bugs.includes('mouseGiant') ? 5 : TOUCH) && Math.abs(g.at[1] - he[1]) < 3) {
    g.faint = s.tick
    g.way = Math.atan2(-dz, dx)
    say(s, 'plop', 4, g.at, 1, 'green')
    return true
  }
  if (u > 1 && far < near && g.ways.length) hop(g, s, g.ways.shift()!)
  return false
}

const white = hex(0xffffff)
/** In colour, where nothing else has any. */
export function drawShy(k: Sink, g: Shy, s: State): void {
  if (s.tick < g.born) return
  const far = Math.hypot(g.at[0] - s.ride.at[0], g.at[2] - s.ride.at[2])
  const u = clamp((s.tick - g.left) / g.long)
  const land = s.tick - g.left - g.long
  const born = s.tick - g.born
  // Far off it is larger than it is: it is what he is looking for.
  const seen = 1 + 1.3 * clamp((far - 34) / 60)
  const pop = seen * (g.born && born < 16 ? 1 + 0.35 * Math.exp(-born * 0.25) * Math.cos(born * 0.6) : 1)
  const squash = g.faint ? 0.25 * Math.exp(-Math.max(0, s.tick - g.faint - 22) * 0.12) * (s.tick - g.faint > 22 ? 1 : 0) : u < 1 ? -0.3 * Math.sin(u * Math.PI) : 0.42 * Math.exp(-land * 0.16) * Math.cos(land * 0.42)
  // On the spot it hops a little, up and down; the nearer he is the less.
  const calm = u >= 1 && !g.faint && land > 20 ? Math.abs(Math.sin((s.tick + g.born) * 0.09)) * 0.5 * clamp((far - 9) / 14) : 0
  const shiver = g.faint || u < 1 ? 0 : 0.05 * clamp((14 - far) / 6)
  const o: V3 = [g.at[0] + Math.sin(s.tick * 1.9) * shiver, g.at[1] + calm, g.at[2] + Math.cos(s.tick * 2.3) * shiver]
  let f = turned(o, g.yaw)
  if (g.faint) {
    const over = (Math.PI / 2) * Math.min(1, ((s.tick - g.faint) / 24) ** 2)
    const lean = turned(atIn(turned(g.at, g.way), [SIDE / 2, 0, 0]), g.way, 0, -over)
    f = { ...lean, o: atIn(lean, [-SIDE / 2, 0, 0]) }
  }
  const from = k.n, flop = (s.tick - g.faint - 22) / 60
  jelly(k, sized(f, pop), squash, g.faint ? flops(Math.max(0, flop))
    : sways({ way: [g.to[0] - g.from[0], g.to[2] - g.from[2]], u, land: land / 60, him: [s.ride.at[0] - g.at[0], s.ride.at[2] - g.at[2]], shivers: shiver, now: s.tick / 60, yaw: g.yaw }), g.born)
  coloured(k, from)
}

/** How many he still has to catch stands before it and turns with him: "you need several, but nothing counts them" (a stranger, 2026-12-29). */
export function drawLeft(k: Sink, g: Shy, s: State, left: number): void {
  if (g.faint || s.tick < g.born) return
  const [x, z] = [s.ride.at[0] - g.at[0], s.ride.at[2] - g.at[2]], large = 1 + 1.3 * clamp((Math.hypot(x, z) - 34) / 60)
  const f = turned([g.at[0], g.at[1] + (SIDE / 2) * large, g.at[2]], Math.atan2(x, z))
  write(k, { ...f, o: atIn(f, [0, 0, SIDE * 0.74 * large]) }, String(left), { high: 1.15 * large, colour: white, fat: 0.8, seed: 3 })
}
