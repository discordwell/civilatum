import { atIn, turned, type V3 } from '../../../deadwatch/ending/mesh'
import type { Bird } from '../../places/coast/flock'
import { say } from '../../ride/moments'
import { NOTES } from '../../noise/tune'
import type { Actor, Body, Site, State } from '../../types'
import type { LiftMe } from '../lift'
import { clamp, smooth } from './sums'

// Grandma has a hill, a chair and the sea. Once she sits there the flamingos come: in rows behind her chair, as at the opera, with an aisle in the middle for whoever comes up the path. And down the
// other side of the hill they stand in two lines and bow, one after the other and from both sides, so that he rolls down over their necks. She shows him the way with her parasol, asleep.

/** From the top of the hill to where the path begins: x, height, z. Nowhere steeper than nineteen degrees. */
const DOWN: readonly V3[] = [[-80.4, 8.56, -283.6], [-79.4, 8.42, -281], [-78.8, 7.95, -278.4], [-78.2, 7.2, -275.6], [-77.3, 6.1, -272.6], [-76.1, 4.95, -269.4], [-74.7, 3.8, -266.2], [-73.2, 2.75, -263.1], [-71.6, 1.95, -260.4], [-69.8, 1.35, -258], [-67.9, 0.98, -255.9]]
const MANY = 27, TIPS = 1.22
/** Metres along it from him at which they begin to bow, and behind him at which they are up again; and how far beside it he may be. */
const AHEAD = 7.5, BEHIND = 3, BESIDE = 3.4
/** At size 1: how far over its feet the middle of its neck is. */
const NECK = 2.02

interface Point { at: V3; yaw: number }
const long = DOWN.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - DOWN[i - 1]![0], p[2] - DOWN[i - 1]![2]) : 0), 0)
function along(d: number): Point {
  let i = 1, left = clamp(d, 0, long - 1e-6)
  for (;; i++) {
    const [a, b] = [DOWN[i - 1]!, DOWN[i]!], l = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (left <= l || i === DOWN.length - 1) {
      const u = left / l
      return { at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) }
    }
    left -= l
  }
}
/** How far down it a point is, and how far beside it. */
function near(x: number, z: number): { d: number; off: number } {
  let [best, gone] = [{ d: 0, off: Infinity }, 0]
  for (let i = 1; i < DOWN.length; i++) {
    const [a, b] = [DOWN[i - 1]!, DOWN[i]!], [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(dx, dz)
    const u = ((x - a[0]) * dx + (z - a[2]) * dz) / (l * l), k = clamp(u), off = Math.hypot(x - a[0] - dx * k, z - a[2] - dz * k)
    if (off < best.off) best = { d: gone + l * (i === 1 && u < 0 ? u : i === DOWN.length - 1 && u > 1 ? u : k), off }
    gone += l
  }
  return best
}

/** Each of them: where its feet are, which way it looks, how large it is, and how far it has to go down for its neck to lie where he rolls. */
interface Guard { feet: V3; yaw: number; size: number; tip: number; d: number }
export interface GuardMe { bow: number[]; on: boolean }
const ID = 'coast.guard'

export function guard(site: Site): { more(s: State, out: Bird[]): void } {
  const all: Guard[] = Array.from({ length: MANY }, (_, i) => {
    const d = 1.2 + (i / (MANY - 1)) * (long - 2.6), { at, yaw } = along(d), side = i % 2 ? 1 : -1
    let [off, size, tip] = [2, 1.2, TIPS]
    // How high the way is over the ground its feet are on says how large it is; and that says where its feet are.
    let feet: V3 = at
    for (let k = 0; k < 5; k++) {
      const [x, z] = [at[0] + Math.sin(yaw) * off * side, at[2] + Math.cos(yaw) * off * side], y = site.land(x, z)
      const over = Math.max(0.35, at[1] - 0.12 - y)
      size = clamp(1.05 + over * 0.36, 1.1, 2.5)
      tip = Math.min(TIPS, Math.acos(clamp(over / (NECK * size), 0.05, 0.95)))
      off = NECK * size * Math.sin(tip)
      feet = [x, y - 0.04, z]
    }
    return { feet, yaw: yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2), size, tip, d }
  })
  const mid = along(long / 2).at
  // What he rolls on is one smooth thing, whether they are down or not: nobody falls through a neck.
  const plank: Body[] = []
  const pieces = 15
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [along((i / pieces) * long).at, along(((i + 1) / pieces) * long).at], flat = Math.hypot(b[0] - a[0], b[2] - a[2])
    const f = turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.atan2(a[2] - b[2], b[0] - a[0]), 0, Math.atan2(b[1] - a[1], flat))
    plank.push({ shape: 'box', f: { ...f, o: atIn(f, [0, -0.16, 0]) }, half: [Math.hypot(flat, b[1] - a[1]) / 2 + 0.09, 0.16, 1.8], floor: 'rubber' })
    // Left and right are their breasts: whoever comes against them is pushed back onto the necks.
    for (const side of [-1, 1]) plank.push({ shape: 'box', f: { ...f, o: atIn(f, [0, 0.45, side * 2]) }, half: [flat / 2 + 0.05, 0.5, 0.14], floor: 'rubber', gives: true })
  }
  site.actor({
    id: ID, at: mid, wakes: 90, seen: 1,
    begin: (): GuardMe => ({ bow: all.map(() => 0), on: false }),
    step(me, s) {
      me.on = !!(s.cast['coast.hill'] as { full?: boolean } | undefined)?.full
      if (!me.on) return
      const p = s.fall?.him.at ?? s.ride.at, he = near(p[0], p[2])
      all.forEach((g, i) => {
        const left = g.d - he.d, to = he.off < BESIDE && left < AHEAD && left > -BEHIND ? 1 : 0, was = me.bow[i]!
        // Down as fast as somebody bows who has waited for it; up again with dignity.
        me.bow[i] = Math.round(clamp(was + (to ? 1 / 15 : -1 / 46)) * 1000) / 1000
        if (to && !was) say(s, 'plastic', 1, g.feet, 0.6, String(NOTES[i % NOTES.length]))
      })
    },
    body: (me) => (me.on ? plank : []),
    draw() {},
  } satisfies Actor<GuardMe>)
  site.way({ id: 'necks', pull: 2.6, points: DOWN })
  site.spot('necks', DOWN[0]![0] - 1.2, DOWN[0]![2] - 4.6, -Math.PI / 2 + 0.18)
  return {
    more(s, out) {
      const me = s.cast[ID] as GuardMe | undefined
      all.forEach((g, i) => {
        const b = me?.bow[i] ?? 0, u = b < 1 ? smooth(b) * 1.06 : 1
        out.push({ at: g.feet, yaw: g.yaw, size: g.size, tip: g.tip * u, nod: g.tip * u * 0.75, stiff: b > 0.1, seed: i + 30 })
      })
    },
  }
}

/** So many in each half of each row, and how far behind her chair the first one is. */
const ROWS = [3, 3, 4] as const, FIRST = 2.3, NEXT = 1.45, AISLE = 1.75, SEAT = 0.92
/** `chair`: hers, looking the way she looks. */
export function audience(site: Site, chair: { x: number; z: number; yaw: number }): (out: Bird[]) => void {
  const f = turned([chair.x, 0, chair.z], chair.yaw)
  const all: Bird[] = ROWS.flatMap((n, row) => [-1, 1].flatMap((side) => Array.from({ length: n }, (_, k): Bird => {
    const p = atIn(f, [-FIRST - row * NEXT, 0, side * (AISLE + k * SEAT + (row % 2) * 0.4)]), i = row * 8 + k + (side > 0 ? 4 : 0)
    // The one behind the largest has to look past it.
    return { at: [p[0], site.land(p[0], p[2]), p[2]], yaw: chair.yaw + (side * -0.05 * (k + 1)), size: row === 0 && k === 0 && side > 0 ? 0.86 : 0.6 + ((i * 5) % 3) * 0.05, roll: row === 1 && k === 0 && side > 0 ? 0.34 : 0, stiff: true, id: `opera-${i}`, seed: i }
  })))
  return (out) => out.push(...all)
}

/** What her arm does while she sleeps: 0 on the armrest, 1 straight up; and from 1 on, down to where he has to go. */
export interface Waves { waves: number }
export function shows(me: LiftMe, s: State): void {
  const own = (me.own ??= {}) as Partial<Waves>, was = own.waves ?? 0, [x, , z] = s.ride.at, he = near(x, z), top = Math.hypot(x - DOWN[0]![0], z - DOWN[0]![2])
  const to = he.off < BESIDE && he.d > -1 && he.d < 9 ? 2 : top < 15 && he.d < 3 ? 1 + 0.35 * Math.max(0, Math.sin(s.tick * 0.09)) : 0
  own.waves = Math.round((was + (to - was) * 0.1) * 1000) / 1000
}
