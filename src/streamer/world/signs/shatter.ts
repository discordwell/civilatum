import { dice, hex, turned, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { toFrame } from '../ride'
import { STUFF, type Loose, type Prop, type World } from '../types'
import { dots } from './bits'

// What becomes of a letter of 1985: it flies apart into the big dots it is made of. They drop, hop twice, blink, and are gone, as
// everything was in 1985. Where a dot is follows from the tick alone, so that hundreds of them cost the state nothing.

/** A letter that has flown apart: when, from where, how fast, and how high the ground lies there. */
export interface Shards { char: string; tick: number; at: V3; q: Loose['q']; v: V3; low: number }

const G = 21, HOPS = 0.4
/** Ticks until the first of them are gone, and for how many of these they blink. */
const LASTS = 120, BLINKS = 36
const YELLOW = hex(0xffff55), RED = hex(0xaa0000), DARK = hex(0x5c0000)

const props = new Map<number, Prop>()
/** One dot, `d` on each side, yellow to the front and to the back. */
function dotOf(d: number): Prop {
  let p = props.get(d)
  if (!p) props.set(d, p = { id: `dot 1985 ${d}`, seen: 200, draw(s: Sink) {
    const h = d / 2
    const side = (n: V3, u: V3, v: V3, c: RGB) => {
      const at = (a: number, b: number): V3 => [0, 1, 2].map((k) => (n[k] + u[k] * a + v[k] * b) * h) as unknown as V3
      s.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), n, c, STUFF.flat)
    }
    side([1, 0, 0], [0, 0, -1], [0, 1, 0], YELLOW)
    side([-1, 0, 0], [0, 0, 1], [0, 1, 0], YELLOW)
    side([0, 0, 1], [1, 0, 0], [0, 1, 0], RED)
    side([0, 0, -1], [-1, 0, 0], [0, 1, 0], RED)
    side([0, 1, 0], [1, 0, 0], [0, 0, -1], RED)
    side([0, -1, 0], [1, 0, 0], [0, 0, 1], DARK)
  } })
  return p
}

export const shatter = (w: World, char: string, l: Loose, tick: number): Shards =>
  ({ char, tick, at: l.at, q: l.q, v: l.v, low: w.solid.under(l.at[0], l.at[1] + 1, l.at[2])?.y ?? l.at[1] - 50 })
export const gone = (p: Shards, tick: number): boolean => tick - p.tick > LASTS + BLINKS

/** How high it is above where it comes to rest, `t` seconds after it was `high` and rose with `v`; and when it touched down first. */
function drop(high: number, v: number, t: number): { up: number; first: number } {
  const first = (v + Math.sqrt(v * v + 2 * G * high)) / G
  if (t < first) return { up: high + v * t - (G / 2) * t * t, first }
  let left = t - first, back = HOPS * (G * first - v)
  for (let i = 0; i < 2; i++, back *= HOPS) {
    const long = (2 * back) / G
    if (left < long) return { up: back * left - (G / 2) * left * left, first }
    left -= long
  }
  return { up: 0, first }
}

/** Every dot of every letter that has flown apart, as copies (Actor.copies). `high`: of a letter. */
export function flying(all: readonly Shards[], high: number, now: number): { prop: Prop; at: Float32Array; n: number }[] {
  const d = high / 9
  const out: number[] = []
  all.forEach((p, i) => {
    const age = now - p.tick, t = age / 60
    if (age < 0 || gone(p, now)) return
    const rows = dots(p.char), f = toFrame(p.q, p.at), yaw = Math.atan2(-f.x[2], f.x[0])
    const from = Math.min(...rows.map((r) => (r.includes(true) ? r.indexOf(true) : 9))), to = Math.max(...rows.map((r) => r.lastIndexOf(true)))
    rows.forEach((row, j) => row.forEach((on, k) => {
      const n = i * 63 + j * 7 + k
      const r = (m: number) => dice(n * 5.3 + p.tick + m * 41) * 2 - 1
      const left = LASTS + BLINKS * 0.5 * r(9) - age
      if (!on || left < -BLINKS * 0.5 || (left < BLINKS * 0.5 && Math.floor(age / 4) % 2)) return
      const [y, z] = [high / 2 - (j + 0.5) * d, ((from + to) / 2 - k) * d]
      const off = [0, 1, 2].map((c) => f.y[c] * y + f.z[c] * z)
      // Out from its middle, and each a little its own way.
      const v = [0, 1, 2].map((c) => p.v[c] * 0.72 + (off[c] / high) * 9 + r(c + 1) * 2.2)
      const { up, first } = drop(Math.max(0, p.at[1] + off[1] - p.low - d / 2), v[1] + 2.4, t)
      const slid = Math.min(t, first) + (t > first ? 0.22 * (1 - Math.exp(-3.2 * (t - first))) : 0)
      // It turns over so often that it lands on one of its sides.
      const u = Math.min(1, t / first), quarter = (Math.PI / 2) * u
      const g = turned([p.at[0] + off[0] + v[0] * slid, p.low + d / 2 + up, p.at[2] + off[2] + v[2] * slid], yaw + r(7) * 1.6 * u, Math.round(r(5) * 3) * quarter, Math.round(r(6) * 2) * quarter)
      out.push(...g.o, ...g.x, ...g.y, ...g.z)
    }))
  })
  return out.length ? [{ prop: dotOf(d), at: Float32Array.from(out), n: out.length / 12 }] : []
}
