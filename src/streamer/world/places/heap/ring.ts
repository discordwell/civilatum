import { add, cross, hex, mix3, mul, stamp, Sink, turned, unit } from '../../../deadwatch/ending/mesh'
import { kept } from '../../draw/kept'
import { hatOf } from '../../hero/hats'
import { write } from '../../signs'
import type { Frame, State, V3 } from '../../types'
import { HATS, type Gate } from './gate'
import { RING } from './shape'

// The roll of sticky tape that is the gate, and what sticks to it.

const core = hex(0xb9763d), coreDark = hex(0x8f5428), amber = hex(0xf5b83f), deep = hex(0xdb9322), shine = hex(0xffdf8c)
const CORE = 0.32, N = 44

const mid = RING.at[1] + RING.hole - 0.2
/** Its middle; x the way one goes through, z to the right, y up. */
const ringFrame: Frame = turned([RING.at[0], mid, RING.at[2]], RING.yaw)

const on = (a: number, r: number, x: number): V3 => {
  const f = ringFrame
  return add(add(add(f.o, f.z, Math.cos(a) * r), f.y, Math.sin(a) * r), f.x, x)
}
const out = (a: number): V3 => add(mul(ringFrame.z, Math.cos(a)), ringFrame.y, Math.sin(a))

export function roll(s: Sink, n = N): void {
  const { hole, high, half } = RING
  const quad = (a: V3, b: V3, c: V3, d: V3, m: V3, t: typeof core, stuff = 0): void => s.quad(a, b, c, d, m, t, stuff)
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
    const m = (a + b) / 2
    // The bare core inside; the tape outside, a little narrower than the core.
    quad(on(a, hole, -half), on(b, hole, -half), on(b, hole, half), on(a, hole, half), mul(out(m), -1), i % 11 === 3 ? coreDark : core)
    quad(on(a, high, -half + 0.08), on(b, high, -half + 0.08), on(b, high, half - 0.08), on(a, high, half - 0.08), out(m), i % 5 === 2 ? shine : amber, 1)
    for (const side of [-1, 1]) {
      const [x, y] = [side * half, side * (half - 0.08)]
      const face = mul(ringFrame.x, side)
      quad(on(a, hole, x), on(b, hole, x), on(b, hole + CORE, x), on(a, hole + CORE, x), face, core)
      quad(on(a, hole + CORE, y), on(b, hole + CORE, y), on(b, high, y), on(a, high, y), face, amber, 1)
      for (const [r, c] of [[hole + CORE + 0.16, deep], [hole + CORE + 0.42, deep], [high - 0.2, deep]] as const)
        quad(on(a, r, y + side * 0.012), on(b, r, y + side * 0.012), on(b, r + 0.045, y + side * 0.012), on(a, r + 0.045, y + side * 0.012), face, c, 3)
    }
  }
}

/** Its end hangs off on the far side, cut by the teeth of a tape holder, and curls. */
export function loose(s: Sink): void {
  const w = RING.half - 0.08
  const from = Math.PI * 0.2
  const line: V3[] = []
  for (let i = 0; i <= 9; i++) {
    const u = i / 9
    const p = add(on(from, RING.high + 0.02, 0), cross(ringFrame.x, out(from)), u * 3.4)
    line.push(add(p, out(from), 0.1 + 1.25 * u * u + Math.sin(u * 5) * 0.12))
  }
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!]
    const m = unit(cross(ringFrame.x, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]))
    const last = i === line.length - 1
    const p = (o: V3, x: number): V3 => add(o, ringFrame.x, x)
    if (!last) {
      s.quad(p(a, -w), p(a, w), p(b, w), p(b, -w), m, amber, 1)
      s.quad(p(a, -w), p(b, -w), p(b, w), p(a, w), mul(m, -1), shine, 1)
    } else for (let k = 0; k < 6; k++) {
      const [x0, x1] = [-w + (2 * w * k) / 6, -w + (2 * w * (k + 1)) / 6]
      for (const [n, t] of [[m, amber], [mul(m, -1), shine]] as const) {
        s.room(3)
        for (const q of [p(a, x0), p(a, x1), p(b, (x0 + x1) / 2)]) s.corner(q[0], q[1], q[2], n[0], n[1], n[2], t, 1)
      }
    }
  }
}

const made = new Map<string, Sink>()
const partOf = (id: string): Sink => {
  let p = made.get(id)
  if (!p) {
    made.set(id, p = new Sink())
    hatOf(id).draw(p)
  }
  return p
}

/** How long a hat is in the air on its way back to him, in ticks. */
const FLIGHT = 46

/** His hats on it: over the top from the left, one beside the other, each with its opening in the glue. They tug, but it holds; and when
 * he comes back they let go one after the other, and fly. */
export function stuck(s: Sink, me: Gate, st: State): void {
  const t = st.tick / 60
  const { back } = me
  // The first of those that are left lands next.
  const next = back ? back.tick + Math.max(0, Math.ceil((st.tick - back.tick) / HATS)) * HATS : 0
  me.hats.forEach((id, i) => {
    const a = Math.PI * (0.97 - 0.94 * ((i % 12) + 0.5) / 12)
    const row = Math.floor(i / 12)
    const age = (st.tick - me.stuck - i * 3) / 60
    if (age < 0) return
    const tug = Math.exp(-age * 2.2) * Math.sin(age * 26) * 0.32 + Math.sin(t * 2.1 + i * 1.9) * 0.05
    const up = unit(add(out(a), ringFrame.x, -0.28 + tug + row * 0.35))
    const side = unit(cross(up, ringFrame.x))
    const o = on(a, RING.high - 0.05, -0.55 + row * 0.75)
    const left = back ? next + i * HATS - st.tick : FLIGHT + 1
    if (left > FLIGHT) return stamp(s, partOf(id), { o, x: unit(cross(up, side)), y: up, z: side }, 1.05)
    // From here to the top of whatever he has on already.
    const u = 1 - left / FLIGHT
    const to: V3 = [st.ride.at[0], st.ride.at[1] + 3.4 + st.hats.length * 0.8, st.ride.at[2]]
    const far = Math.hypot(to[0] - o[0], to[1] - o[1], to[2] - o[2])
    const p = mix3(o, to, u * u * (3 - 2 * u))
    stamp(s, partOf(id), turned([p[0], p[1] + Math.sin(u * Math.PI) * (2 + far * 0.3), p[2]], u * 13 + i, 0, Math.sin(u * Math.PI * 2) * 0.7), 1.05)
  })
}

/** The beta: a sheet stretched over the hole, and on it two words. It gives, and throws him back. */
export function notYet(s: Sink, me: Gate, st: State): void {
  const age = (st.tick - me.drum) / 60
  const bulge = age < 1.4 ? 1.1 * Math.exp(-age * 4) * Math.cos(age * 22) : 0
  const x = -RING.half - 0.05
  const n = 28, rings = 4
  const at = (a: number, k: number): V3 => on(a, RING.hole * 1.04 * k, x + bulge * (1 - k * k))
  const face = mul(ringFrame.x, -1)
  for (let i = 0; i < n; i++) for (let j = 0; j < rings; j++) {
    const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
    const [k, m] = [j / rings, (j + 1) / rings]
    s.quad(at(a, k), at(b, k), at(b, m), at(a, m), face, (i + j) % 7 ? hex(0xfaf7ee) : hex(0xf0ecdf), 0)
    s.quad(at(a, k), at(a, m), at(b, m), at(b, k), ringFrame.x, hex(0xdedbe8), 0)
  }
  kept(s, () => write(s, { o: on(0.1, 0.2, x + bulge * 0.9 - 0.04), x: mul(ringFrame.z, 1), y: ringFrame.y, z: face }, 'not yet', { high: 1.7, wide: 5.4, seed: 11, fat: 0.66 }))
}
