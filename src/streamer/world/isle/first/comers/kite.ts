import { atIn, hex, mul, turned, unit, cross, type Sink } from '../../../../deadwatch/ending/mesh'
import { line } from '../../../../roll/props/kit'
import { leapUp } from '../../../ride/fling'
import { say } from '../../../ride/moments'
import { clamp } from '../../../ride/tuning'
import { write } from '../../../signs'
import { STUFF, type Frame, type State, type V3 } from '../../../types'
import type { Comer, ComerKind } from '../comers'
import { byHim, isFree } from '../feet'
import { now, secs } from './move'

// A kite that somebody has made of a newspaper. It swoops down over him, flies along beside him with its tail on the ground, and whoever rolls over the tail it takes up with it for a moment.

const LONG = 7.5, BIG = 1.35, HEADS = ['MOUSE\nSEEN', 'NO NEWS', 'WIND.', 'CHEESE\nUP 2%'] as const
const news = hex(0xe9e2cf), print = hex(0x4a4650), stick = hex(0xa87a48), bow = hex(0xd6392f)

/** Where it wants to be now. */
function goal(c: Comer, s: State): V3 {
  const t = secs(c, s), k = c.side
  if (c.does === 'comes') return byHim(s, 9 - t * 1.2, (3.4 + 7 * Math.max(0, 1 - t)) * k, 5.4 + 9 * Math.max(0, 1 - t) ** 2)
  if (c.does === 'goes') return byHim(s, 14 + t * 8, (4 + t * 9) * k, 6 + t * t * 9)
  // Along beside him; and every now and then right across before him.
  return byHim(s, 9.5 + Math.sin(t * 1.3) * 1.4, Math.cos(t * 0.95) * 3.6 * k, 5.1 + Math.sin(t * 2.3) * 0.8)
}
export const kite: ComerKind = {
  can: (s, w) => s.ride.v > 2 && s.ride.at[1] < 40 && !w.solid.ray([s.ride.at[0], s.ride.at[1] + 3, s.ride.at[2]], byHim(s, 12, 0, 14)),
  begin(c, s) {
    c.side = 1
    Object.assign(c, { does: 'comes', at: byHim(s, 16, 11 * c.side, 17) })
    say(s, 'whoosh', 2, byHim(s, 8, 3 * c.side, 5), 0.6)
  },
  step(c, s) {
    const t = secs(c, s), to = goal(c, s), u = c.does === 'goes' ? 0.05 : 0.09
    const was = c.at
    c.at = [was[0] + (to[0] - was[0]) * u, was[1] + (to[1] - was[1]) * u, was[2] + (to[2] - was[2]) * u]
    if (c.does === 'comes' && t > 1.3) now(c, s, 'along')
    if (c.does === 'along') {
      if (Math.floor(t * 1.1) !== c.m) {
        c.m = Math.floor(t * 1.1)
        say(s, 'flap', 1, c.at, 0.5)
      }
      // The end of its tail lies in his way.
      const e = c.at, r = s.ride
      if (isFree(s) && !r.air && t > 0.8 && Math.hypot(e[0] - r.at[0], e[2] - r.at[2]) < 3.2 + r.v * 0.25 && Math.abs(Math.cos(t * 0.95)) < 0.3) {
        leapUp(s, 2.3)
        if (r.kind === 'wheel') Object.assign(r, { soft: true, help: 90 })
        say(s, 'whee', 3, r.at, 0.8)
        now(c, s, 'goes')
      } else if (t > 8 || !isFree(s)) now(c, s, 'goes')
    }
    return c.does !== 'goes' || t < 3
  },
  draw(c, sink, s) {
    const t = s.tick / 60, small = c.does === 'goes' ? clamp(3 - secs(c, s)) * BIG : BIG
    if (small <= 0) return
    // Its face to him, its nose up into the wind.
    const back = unit([Math.cos(s.ride.yaw) * 0.86, -0.42, -Math.sin(s.ride.yaw) * 0.86]), x = unit(cross([0, 1, 0], [-back[0], -back[1], -back[2]])), y = cross([-back[0], -back[1], -back[2]], x)
    const roll = Math.sin(t * 2.3) * 0.22 + 0.12 * Math.sin(t * 5.1), [cs, n] = [Math.cos(roll), Math.sin(roll)]
    const f: Frame = { o: c.at, x: [x[0] * cs + y[0] * n, x[1] * cs + y[1] * n, x[2] * cs + y[2] * n], y: [y[0] * cs - x[0] * n, y[1] * cs - x[1] * n, y[2] * cs - x[2] * n], z: [-back[0], -back[1], -back[2]] }
    paper(sink, { ...f, x: mul(f.x, small), y: mul(f.y, small) }, c)
    tail(sink, atIn(f, [0, -1.75 * small, 0]), t, small)
  },
}
/** A diamond of newspaper over two sticks, bent by the wind; its columns printed, its headline to be read. */
function paper(s: Sink, f: Frame, c: Comer): void {
  const top: V3 = [0, 1.25, 0], low: V3 = [0, -1.75, 0], l: V3 = [-1.25, 0.25, 0.26], r: V3 = [1.25, 0.25, 0.26]
  const p = (v: V3): V3 => atIn(f, v)
  for (const [a, b, d, k] of [[top, l, low, -0.18], [top, low, r, 0.18]] as const) {
    const n = unit([f.z[0] + f.x[0] * k, f.z[1] + f.x[1] * k, f.z[2] + f.x[2] * k])
    s.quad(p(a), p(b), p(d), p(a), n, news, STUFF.paper)
    s.quad(p(a), p(d), p(b), p(a), mul(n, -1), mul(news, 0.86), STUFF.paper)
  }
  const mid = { ...f, o: atIn(f, [0, 0.42, 0.13]) }
  write(s, mid, HEADS[c.n % HEADS.length]!, { high: 0.32, wide: 1.5, colour: print })
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
    const v = -0.12 - i * 0.17, half = Math.max(0.06, 0.27 - i * 0.035)
    const q = (u: number, h: number): V3 => atIn(f, [side * 0.36 * (1 - i * 0.1) + u, v + h, 0.075 + 0.055 * (1 - i * 0.12)])
    s.quad(q(-half, -0.035), q(half, -0.035), q(half, 0.035), q(-half, 0.035), f.z, mul(print, 1.5), STUFF.paper)
  }
  line(s, f, [0, 1.3, -0.03], [0, -1.8, -0.03], 0.035, stick, 5)
  line(s, f, [-1.28, 0.25, 0.22], [1.28, 0.25, 0.22], 0.035, stick, 5)
}
function tail(s: Sink, from: V3, t: number, small: number): void {
  const at = (u: number): V3 => [from[0] + Math.sin(t * 3 - u * 5) * 0.55 * u, from[1] - u * LONG * 0.46 * small, from[2] + Math.cos(t * 2.6 - u * 4.4) * 0.55 * u]
  const g = turned([0, 0, 0], 0), n = 10
  for (let i = 0; i < n; i++) line(s, g, at(i / n), at((i + 1) / n), 0.022, stick, 4)
  for (let i = 1; i < 5; i++) {
    const o = at(i / 5 + 0.05), a = t * 4 + i
    for (const k of [-1, 1]) {
      const e: V3 = [o[0] + Math.cos(a) * 0.3 * k, o[1] + 0.05, o[2] + Math.sin(a) * 0.3 * k]
      s.quad(o, [e[0], e[1] + 0.13, e[2]], [e[0], e[1] - 0.13, e[2]], o, [0, 0, 1], bow, STUFF.cloth)
      s.quad(o, [e[0], e[1] - 0.13, e[2]], [e[0], e[1] + 0.13, e[2]], o, [0, 0, -1], bow, STUFF.cloth)
    }
  }
}
