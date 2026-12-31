import { add, clamp, cross, hex, lerp, mix3, sub, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { along, whereOn } from '../../places/ring/road'
import { STUFF, type Shot, type State, type World } from '../../types'
import { dart, ease } from './arrow'
import { gap } from './ringroad'
import { FAR, ran, RUNS } from './scroll'
import { grounded, type Play } from './state'

// How one sees that the page is pulled away under him. At the right edge of the picture, as at the edge of every window, stands a scroll bar: the arrow has hold of its handle, and with each
// notch that goes down the ground goes too. And on the ground, all along the way it will run, arrows light up one after the other; they lie there, and rush by under him with the rest of it.

const track: RGB = hex(0xe4e8f0), rim: RGB = hex(0x15131f), button: RGB = hex(0xfafbfd), blue: RGB = hex(0x1b5cff), pale: RGB = hex(0x9db9ff), white: RGB = [1, 1, 1]

/** Metres before the eye at which it hangs: nearer than any bush by the road, or that stood before it for a second at a time (2026-12-30). All else in half heights of the picture: how far from
 * the right edge its middle is, half its width and height, half a button, half the handle. */
const DEEP = 1.15, EDGE = 0.19, WIDE = 0.062, TALL = 0.8, BUTTON = 0.062, HANDLE = 0.15
/** Where the handle is at first and at last: the streamer's face lies over the lower right corner. */
const FROM = 0.5, TO = -0.24
/** Of the picture's height, how long the arrow is that holds it; and so far before it, as a part of DEEP, that none of it goes through the bar. */
const ARROW = 0.36, CLEAR = 0.2

export interface Held { tip: V3; /** Its size there (arrow.ts), for one that is so long as it should be in the picture. */ long: number }
/** Draws the bar, and says where the point of the arrow is that has hold of it. `t` seconds since it came. */
export function pageBar(s: Sink, shot: Shot, t: number): Held {
  const back = unit(sub(shot.at, shot.aim)), right = unit(cross(shot.up, back)), up = cross(back, right)
  const h = DEEP * Math.tan(shot.wide / 2), wide = h * (shot.w / shot.h)
  const shows = ease(t / 0.24) - ease((t - RUNS - 0.12) / 0.26)
  const mid = wide - EDGE * h + (1 - shows) * 0.5 * h
  // What is a little before the rest, by `near` of DEEP, lies right over it for whoever looks, and not a little beside it.
  const p = (x: number, y: number, near: number): V3 => {
    const k = 1 - near
    return add(add(add(shot.at, back, -DEEP * k), right, (mid + x * h) * k), up, y * h * k)
  }
  const face = (x: number, y0: number, y1: number, near: number, c: RGB): void => s.quad(p(-x, y0, near), p(x, y0, near), p(x, y1, near), p(-x, y1, near), back, c, STUFF.arrow)
  const holds = t > 0.35 && t < RUNS + 0.1, y = lerp(FROM, TO, ran(t) / FAR), line = 0.013
  face(WIDE + line, -TALL - line, TALL + line, 0, rim)
  face(WIDE, -TALL, TALL, 0.002, track)
  for (const k of [-1, 1]) {
    const o = k * (TALL - BUTTON)
    face(WIDE, o - BUTTON - line, o + BUTTON + line, 0.004, rim)
    face(WIDE, o - BUTTON + (k > 0 ? 0 : -line), o + BUTTON + (k > 0 ? line : 0), 0.006, button)
    s.room(3)
    for (const [x, v] of [[-0.03, -0.015], [0.03, -0.015], [0, 0.022]] as const) s.corner(...p(x * k, o + v * k, 0.008), ...back, rim, STUFF.arrow)
  }
  face(WIDE, y - HANDLE - line, y + HANDLE + line, 0.004, rim)
  face(WIDE - line * 0.4, y - HANDLE, y + HANDLE, 0.006, holds ? blue : hex(0x8c96ab))
  for (const k of [-1, 0, 1]) face(WIDE * 0.5, y + k * 0.032 - 0.006, y + k * 0.032 + 0.006, 0.008, holds ? white : rim)
  // In a narrow picture it leaves him his room.
  return { tip: p(-0.004, y - HANDLE * 0.45, CLEAR), long: Math.min(ARROW, (0.3 * shot.w) / shot.h) * 2 * h * (1 - CLEAR) }
}
/** From where it was over to the handle, and back into the world when it has done. */
export const holding = (t: number): number => dart((t - 0.08) / 0.24) - ease((t - RUNS - 0.12) / 0.3)

// ---- on the ground

/** From one arrow on the ground to the next, how many there are, and how far ahead of him one sees them. */
const EVERY = 4.4, MANY = 26, SEES = 36
/** One of them: its point, its two ends; half of its width, how far those lie back, and how thick it is. */
const ARM = 2.7, LIES = 1.9, THICK = 1.15, EDGES = 0.24
/** `at(d, side)` is so many metres on from where he was when it began. */
type Way = (d: number, side: number) => V3
const ways = new WeakMap<Play, Map<number, V3[][]>>()
/** The ground under each is looked up once. */
function lies(w: World, p: Play, way: Way, k: number): V3[][] {
  let all = ways.get(p)
  if (!all) ways.set(p, (all = new Map()))
  let mine = all.get(k)
  if (mine) return mine
  const line = (back: number, more: number): V3[] => [-1, -0.5, 0, 0.5, 1].map((u) => grounded(w, way(5 + k * EVERY - LIES * Math.abs(u) + back, u * (ARM + more))))
  mine = [line(EDGES * 1.5, EDGES), line(-THICK - EDGES * 1.5, EDGES), line(0, 0), line(-THICK, 0)]
  all.set(k, mine)
  return mine
}
export function runway(s: Sink, w: World, st: State, p: Play, t: number): void {
  const [x, , z] = st.ride.at
  // On the ring road it follows that, and anywhere else the way he looked.
  const on = p.m === undefined ? null : { s: p.n, way: p.m }
  const [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)]
  const way: Way = (d, side) => {
    if (!on) return [p.at[0] + c * d + n * side, p.at[1], p.at[2] - n * d + c * side]
    const q = along(on.s + on.way * d, side * on.way)
    return [q.x, p.at[1], q.z]
  }
  const his = on ? gap(on.s, whereOn(x, z).s) * on.way : (x - p.at[0]) * c - (z - p.at[2]) * n
  const goes = 1 - ease((t - RUNS - 0.05) / 0.3)
  for (let k = 0; k < MANY; k++) {
    const d = 5 + k * EVERY - his
    if (d < -6 || d > SEES) continue
    // They come one after the other, the nearest first.
    const pop = Math.min(ease((t - 0.3 - k * 0.05) / 0.18), goes)
    if (pop <= 0) continue
    // A light runs along them until it pulls; then all of them are lit.
    const lit = t > 1.5 ? 1 : clamp(1.6 - Math.abs((((t * 15 - k) % 6) + 6) % 6 - 1.5))
    const [a, b, e, f] = lies(w, p, way, k) as [V3[], V3[], V3[], V3[]]
    const o = mix3(e[2]!, f[2]!, 0.5), q = ([u, y, v]: V3, high: number): V3 => [o[0] + (u - o[0]) * pop, y + high, o[2] + (v - o[2]) * pop]
    for (const [front, tail, high, tint] of [[a, b, 0.08, white], [e, f, 0.11, mix3(pale, blue, lit)]] as const) {
      for (let i = 0; i < 4; i++) s.quad(q(tail[i]!, high), q(front[i]!, high), q(front[i + 1]!, high), q(tail[i + 1]!, high), [0, 1, 0], tint, STUFF.arrow)
    }
  }
}
