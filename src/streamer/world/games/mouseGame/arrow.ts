import { add, clamp, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gone, pointer } from '../../places/plate/pointer'
import { TOP } from '../../places/plate/ground'
import { say } from '../../ride/moments'
import type { Shot, State } from '../../types'
import type { Arrow, Rules } from './rules'

// The arrow's hand: it shoots off, is a little too far, and comes back.

export const newArrow = (tip: V3): Arrow => ({ tip, from: tip, since: 0, long: 1, tk: -99, shown: false })
export function sendTo(a: Arrow, s: State, seconds: number): void {
  Object.assign(a, { from: a.tip, since: s.tick, long: Math.max(1, Math.round(seconds * 60)), shown: true })
}
/** One tick on the way to `to`, which may itself be moving. True when it is there. */
export function follow(a: Arrow, s: State, to: V3): boolean {
  const u = clamp((s.tick - a.since) / a.long)
  const k = 1 - (1 - u * u * (3 - 2 * u)) ** 1.7
  const far = Math.hypot(to[0] - a.from[0], to[2] - a.from[2])
  const over = Math.sin(u * Math.PI) * 0.1 * Math.min(10, far)
  a.tip = [a.from[0] + (to[0] - a.from[0]) * k, a.from[1] + (to[1] - a.from[1]) * k + over, a.from[2] + (to[2] - a.from[2]) * k]
  return u >= 1
}
export function tk(a: Arrow, s: State, what?: string): void {
  a.tk = s.tick
  say(s, 'tk', 2, a.tip, 1, what)
}
export const leaves = (r: Rules, s: State, o: V3, yaw: number, half: V3): void => {
  r.traces = [...r.traces.filter((t) => s.tick - t.tick < 180), { o, yaw, half, tick: s.tick }].slice(-14)
}
export function drawArrow(k: Sink, r: Rules, s: State, shot: Shot): void {
  for (const t of r.traces) gone(k, turned(t.o, t.yaw), t.half, (s.tick - t.tick) / 180)
  if (r.arrow.shown) pointer(k, r.arrow.tip, shot, { press: Math.exp(-(s.tick - r.arrow.tk) * 0.28), ground: TOP })
}
/** Nobody has touched a key yet: after two seconds the arrow comes by itself, and taps on `o` until somebody does. */
export function waits(a: Arrow, s: State, o: V3): void {
  const t = s.tick - 120
  if (t < 0) return
  if (t === 0) {
    a.tip = OFF(o)
    sendTo(a, s, 0.8)
  }
  const there = follow(a, s, add(o, [0, 0.35 * Math.sin(t / 19), 0.5 * Math.sin(t / 31)]))
  if (there && t % 210 < 30 && t % 14 === 0) tk(a, s)
}
/** Up and away over the edge of the picture. */
export const OFF = (o: V3): V3 => add(o, [26, 24, -30])
