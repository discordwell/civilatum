import type { Pen } from './hand'
import type { Doing } from './him'

// What somebody has drawn for it on the boards, and how it gets over that. All of it is measured in its own size, the wheel 2 high, the wall about 5; x = 0 is the middle of the thing, and whoever rides
// round the park with the wall on his left comes from below nought. Nothing here has a clock: how far it has come says all, so it goes at his speed, stops when he does, and plays backwards for whoever
// comes back.

export interface Thing {
  id: string
  /** Half of its length: from here on it is about this thing. */
  half: number
  /** The drawn road is not there between these. */
  gaps?: readonly (readonly [from: number, to: number])[]
  /** Once it has been through there is nothing left of it that would hold it up; and: it goes down under the road there. */
  once?: true
  sinks?: true
  /** What stands there. `x`: where it is itself, and `dir` the way it looks, 1 or -1; `t` counts the pictures. `done`: it has been through, and what broke stays broken. */
  draw(p: Pen, x: number, dir: 1 | -1, t: number, done: boolean): void
  /** What becomes of it there: `d` is how it rolls along anyway. `on`: how far it has come through, from -half to half whichever way it goes. */
  rides(d: Doing, on: number, dir: 1 | -1, t: number): void
}

export const between = (x: number, a: number, b: number): number => Math.min(1, Math.max(0, (x - a) / (b - a)))
export const soft = (x: number, a: number, b: number): number => { const u = between(x, a, b); return u * u * (3 - 2 * u) }
/** Up and down again between two points. */
export const hill = (x: number, a: number, b: number): number => { const u = between(x, a, b); return 4 * u * (1 - u) }
export const arms = (d: Doing, near: readonly [number, number], far: readonly [number, number], long = 1.15): void => { [d.near[0], d.near[1]] = near; [d.far[0], d.far[1]] = far; d.long = long }
export const CORNERS = { sharp: true } as const
/** Stars round a head that has hit something. */
export function stars(p: Pen, x: number, y: number, t: number, wide = 0.9): void {
  for (let i = 0; i < 3; i++) {
    const a = t * 0.7 + i * 2.1, [sx, sy] = [x + Math.cos(a) * wide, y + Math.sin(a) * 0.22]
    p.line([sx - 0.13, sy - 0.08, sx + 0.13, sy + 0.08, sx, sy, sx - 0.12, sy + 0.1, sx + 0.12, sy - 0.1, sx, sy, sx, sy + 0.16], 1, 1, CORNERS)
  }
}
const panic = (d: Doing): void => { d.eye = 'wide'; d.mouth = 'open'; d.ears = 1; d.tail = 1 }

// ---- a loop. Round it with its arms up; at the top it falls off, and its wheel comes round and fetches it. The other way about it stands there with its arms folded and its eyes shut.
const R = 2.36
const loop: Thing = {
  id: 'loop', half: 4,
  draw(p) {
    p.bow(0, R + 0.06, R, -1.45, 4.6, 2)
    p.bow(0, R + 0.04, R + 0.17, -1.2, 4.3, 1, 0.6)
    p.line([-0.3, 0, 0.6, 0.02, 1.4, 0.14], 1.2, 0.8)
    for (const k of [-1, 1]) { p.line([k * 2.42, 2.3, k * 2.9, 0], 1.3, 0.8, CORNERS); p.line([k * 1.9, 0.86, k * 2.76, 0.7], 1, 0.6, CORNERS) }
  },
  rides(d, on, dir) {
    const u = between(on, -1.5, 1.5), a = u * Math.PI * 2
    if (u <= 0 || u >= 1) { if (on > 0 && dir > 0) { d.eye = 'gone'; d.nod = 0.25 * Math.sin(on * 6); d.legs = 'sits' } else if (dir > 0) { d.eye = 'wide'; d.bend = 0.2 } return }
    d.along = Math.sin(a) * R - on
    d.up = R * (1 - Math.cos(a)) + 0.04
    d.tilt = a
    d.legs = 'stands'
    if (dir < 0) { d.eye = 'shut'; d.mouth = 'flat'; return arms(d, [-0.2, 2.4], [0, 2.3], 0.9) }
    panic(d)
    arms(d, [2, 0.3], [1.1, 0.3], 1.4)
    if (u < 0.5) return
    // Off the top, onto its head; and there it sits until its wheel is round.
    const falls = soft(u, 0.5, 0.68), back = soft(u, 0.86, 1), y = 2.36 * 2 - 0.3 - falls * 4.3 + back * 2
    // Where it is in the loop, seen from the wheel, which stands on its head there.
    const [x, h] = [0.3 * falls - Math.sin(a) * R, y - d.up], [c, s] = [Math.cos(a), Math.sin(a)]
    const turn = Math.PI * (1 + falls) - a
    d.heX = x * c + h * s; d.heY = -x * s + h * c - 2
    d.heTurn = turn
    d.legs = falls < 1 ? 'hangs' : 'sits'
    if (falls === 1) { d.eye = 'gone'; d.mouth = 'flat'; arms(d, [-1.2, 0.4], [-0.6, 0.2]) }
  },
}

// ---- a shark. In at one end; one sees it go through; and out at a little door in the back.
const JAW = [-1.6, 3.3, -2.4, 3.2, -3.4, 2.7], shark: Thing = {
  id: 'shark', half: 5,
  draw(p, x, dir, t) {
    const inside = x > -2.9 && x < 2.6, comes = dir > 0 ? soft(x, -7, -4.2) * (1 - soft(x, -3, -2.6)) : soft(-x, 0.4, 2.2) * (1 - soft(-x, 3.4, 4.4)), gape = Math.max(comes, 0.08)
    // Its back goes up over whoever is in it, and its belly down.
    const swells = (at: number): number => (inside ? 0.75 * Math.exp(-((at - x) ** 2) / 0.9) : 0), up = (at: number, y: number): number[] => [at, y + swells(at)]
    p.line([...up(-1.6, 3.3), ...up(-0.6, 3.36), ...up(0.4, 3.2), ...up(1.4, 2.8), ...up(2.4, 2.3), ...up(3.4, 1.9), 4.1, 1.74], 2)
    p.line([-0.9, 3.38 + swells(-0.4), -0.2, 4.5 + swells(-0.2) * 0.4, 0.1, 4.4, 0.36, 3.22 + swells(0.3)], 1.9)
    p.line([4.1, 1.74, 4.9, 3.2, 4.72, 1.6, 4.96, 0.5, 4.06, 1.36], 1.9)
    p.line([...up(4.06, 1.36), 3, 0.76, 1.6, 0.4, 0, 0.26, -1.6, 0.36], 2)
    // Its nose goes up, its chin down.
    p.push(-1.6, 1.9, 0.14 - gape * 0.62)
    p.line(JAW.map((v, i) => (i % 2 ? v - 1.9 : v + 1.6)), 2)
    p.line([-1.8, 0.8, -1.5, 0.5, -1.2, 0.86, -0.9, 0.52, -0.6, 0.6, -0.3, 0.2, 0, 0.1], 1.4, 1, CORNERS)
    p.line([-1.8, 0.8, -0.8, 0.3, 0, 0], 1.6)
    p.pop()
    p.push(-1.6, 1.9, gape * 0.62 - 0.16)
    p.line([0, 0, -0.6, -0.26, -1.5, -0.4], 1.6)
    p.line([-1.5, -0.4, -1.3, 0, -1, -0.3, -0.8, 0.06, -0.5, -0.2, -0.3, 0.06, 0, 0], 1.4, 1, CORNERS)
    p.line([-1.5, -0.4, -1.3, -0.9, 0, -1.54], 2)
    p.pop()
    // It watches it go by inside, and is not well.
    const out = dir > 0 ? x > 2.2 : x < -3
    if (inside) { p.bow(-1.2, 2.72, 0.24, 0, 6.4, 1.4); p.dot(-1.2 + Math.max(-0.1, Math.min(0.12, x * 0.08)), 2.7, 0.08) }
    else if (out) { p.line([-1.4, 2.5, -1, 2.9], 1.8, 1, CORNERS); p.line([-1.4, 2.9, -1, 2.5], 1.8, 1, CORNERS) }
    else p.line([-1.5, 2.84, -1, 2.64], 1.8, 1, CORNERS), p.dot(-1.2, 2.6, 0.1)
    for (let i = 0; i < 3; i++) p.line([-0.3 + i * 0.26, 2.3, -0.42 + i * 0.26, 1.9, -0.3 + i * 0.26, 1.5], 1.1, 0.7)
    // The door: there it says goodbye.
    const open = hill(x, 1.4, 5)
    p.line([2, 0.62, 2, 1.7, 2.9, 1.7, 2.9, 0.84], 1.2, 0.8, CORNERS)
    if (open > 0.05) p.line([2, 1.7, 2 - open * 0.7, 1.9, 2 - open * 0.7, 0.44, 2, 0.62], 1.5, 1, CORNERS)
    p.dot(open > 0.05 ? 2 - open * 0.6 : 2.74, 1.14, 0.06)
    if (out && Math.abs(x) < 7) p.bow(-3.7 - 0.1 * (t % 4), 2.4 + 0.16 * (t % 4), 0.2, 0, 6.3, 1)
  },
  rides(d, on, dir) {
    const [from, to] = dir > 0 ? [-2.7, 2.2] : [-2.4, 2.7]
    if (on > from && on < to) return void (d.only = 'none')
    if (on <= from && dir > 0) { panic(d); d.bend = -0.35 * soft(on, -5, -3.2); arms(d, [2.2, 0.4], [0.9, 0.5], 1.3) }
    // It lifts its helmet.
    if (on >= to) { d.eye = 'shut'; arms(d, [1.9, 0.5 * Math.sin(on * 4)], [-0.4, 0.6], 1.6) }
  },
}

// ---- two holes. Into one, and out of the other with the wheel on its head.
const holes: Thing = {
  id: 'holes', half: 4.6, sinks: true, gaps: [[-3.1, -1.2], [1.2, 3.1]],
  draw(p, x, _dir, t) {
    for (const k of [-2.15, 2.15]) { p.bow(k, 0, 0.98, 0.2, 6.6, 1.8, 1, 0.26); p.scribble(k - 0.7, -0.12, 1.4, 0.24, 6, 1, 0.45) }
    if (Math.abs(x) < 1.6) {
      // The ground goes up over it, as over a mole.
      p.line([x - 1, 0.02, x - 0.4, 0.4, x, 0.52, x + 0.4, 0.4, x + 1, 0.02], 1.9)
      for (const k of [-1, 1]) p.line([x + k * 0.5, 0.66, x + k * 0.7, 0.9 + (t % 2) * 0.1], 1, 0.8, CORNERS)
    }
  },
  rides(d, on) {
    if (Math.abs(on) < 1.6) return void (d.only = 'none')
    if (on < 0) {
      const in_ = soft(on, -3, -1.7)
      d.up = -in_ * 5; d.tilt = -in_ * 0.7
      if (on > -3.4) { panic(d); arms(d, [1.9, 0.2], [1.2, 0.2], 1.4) }
      return
    }
    // On its own feet, and the wheel on top.
    const out = soft(on, 1.6, 2.7), flips = soft(on, 3.7, 4.6)
    d.up = -(1 - out) * 4.6
    d.heY = -2 * (1 - flips); d.wheelY = 2.2 * (1 - flips); d.wheelX = 1.3 * hill(on, 3.7, 4.6)
    d.legs = 'runs'; d.stride = on * 5
    d.mouth = 'grit'; d.eye = flips ? 'open' : 'narrow'
    arms(d, [1.9, -0.4], [1.2, 0.4], 1.5)
  },
}

// ---- stairs. Bump, bump, bump, bump, and then there are no more of them. From the other side it goes straight up the wall.
const HIGH = 0.36, WIDE = 0.86, FOOT = -2.4
const treads = [FOOT, 0]
for (let i = 0; i < 4; i++) treads.push(FOOT + i * WIDE, (i + 1) * HIGH, FOOT + (i + 1) * WIDE, (i + 1) * HIGH)
treads.push(FOOT + 4 * WIDE, 0)
const END = FOOT + 4 * WIDE, stairs: Thing = {
  id: 'stairs', half: 3.8,
  draw(p) {
    p.line(treads, 2, 1, CORNERS)
    for (let i = 0; i < 4; i++) p.line([FOOT + (i + 0.3) * WIDE, 0.06, FOOT + (i + 0.9) * WIDE, (i + 1) * HIGH - 0.06], 0.9, 0.5, CORNERS)
  },
  rides(d, on, dir) {
    const x = on * dir
    if (dir > 0) {
      if (x > FOOT - 0.4 && x < END) {
        const n = (x - FOOT + 0.4) / WIDE, i = Math.floor(n), u = n - i
        d.up = Math.min(4, i + soft(u, 0, 0.35)) * HIGH + 0.16 * hill(u, 0.1, 0.6)
        d.bend = 0.3 * hill(u, 0, 0.7); d.crouch = 0.5 * hill(u, 0.4, 1); d.mouth = 'grit'; d.eye = u < 0.5 ? 'shut' : 'open'; d.ears = u < 0.5 ? 1 : -0.6
      } else if (x >= END) {
        const falls = soft(x, END, END + 0.9), flat = hill(x, END + 0.7, END + 2)
        d.up = 4 * HIGH * (1 - falls * falls)
        d.flat = flat; d.crouch = flat; d.high = 1 - flat * 0.25; d.wide = 1 + flat * 0.25
        if (falls < 1) { panic(d); d.legs = 'hangs'; d.off = 0.4 * hill(x, END, END + 1) }
      }
      return
    }
    // It has not looked, and rolls up the upright side of it as if that were a road.
    if (x > END + 1.6) return
    if (x > END) {
      const up = soft(-x, -END - 1.6, -END - 0.2)
      d.along = -(END + 0.02 - x) * between(up, 0, 0.4); d.along = Math.max(0, x - END) * between(up, 0, 0.35)
      d.up = up * 4 * HIGH; d.tilt = (Math.PI / 2) * soft(up, 0, 0.35) * (1 - soft(up, 0.8, 1)); d.eye = 'narrow'; d.bend = 0.3
      return
    }
    if (x > FOOT - 0.2) {
      const n = (END - x) / WIDE, i = Math.floor(n), u = n - i
      d.up = Math.max(0, 4 - i - soft(u, 0.75, 1)) * HIGH
      d.crouch = 0.7 * hill(u, 0, 0.4); d.mouth = 'grit'; d.eye = u < 0.4 ? 'shut' : 'open'; d.off = 0.2 * hill(u, 0.7, 1)
    }
  },
}

// ---- here nobody has drawn the road any farther, so it does that itself.
const gap: Thing = {
  id: 'gap', half: 3.8, once: true, gaps: [[-2.7, 2.7]],
  draw(p, x, dir, _t, done) {
    for (const k of [-1, 1]) {
      p.line([k * 2.7, 0, k * 2.6, -0.3, k * 2.76, -0.6], 1.6)
      for (let i = 0; i < 3; i++) p.line([k * (2.8 + i * 0.34), -0.04, k * (2.66 + i * 0.34), -0.34], 1, 0.6, CORNERS)
    }
    const [from, to] = done ? [-2.7, 2.7] : dir > 0 ? [-2.7, Math.min(2.7, x + 1.5)] : [Math.max(-2.7, x - 1.5), 2.7]
    if (to - from > 0.3) p.line(Array.from({ length: 9 }, (_, i) => { const at = from + ((to - from) * i) / 8; return [at, 0.05 * Math.sin(at * 5)] }).flat(), 2.4)
  },
  rides(d, on) {
    if (on < -3.4 || on > 2) return
    // With its tongue between its teeth, and the chalk just ahead of the wheel.
    d.bend = 0.95; d.nod = -0.3; d.eye = 'narrow'; d.mouth = 'flat'; d.tail = 1; d.ears = -0.2; d.off = 0
    arms(d, [-0.75 + 0.12 * Math.sin(on * 9), 0.1], [-0.4, 0.5], 2.5)
  },
}

export const first = { loop, shark, holes, stairs, gap } as const
