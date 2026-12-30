import { add, cross, hex, mix3, mul, stamp, Sink, turned, unit } from '../../../deadwatch/ending/mesh'
import { hatOf } from '../../hero/hats'
import { write } from '../../signs'
import { STUFF, type Frame, type State, type V3 } from '../../types'
import { HATS, type Gate } from './gate'
import { RING } from './shape'

// The roll of sticky tape that is the gate, and what sticks to it.

const core = hex(0xaaa195), coreDark = hex(0x918780), amber = hex(0xebae51), deep = hex(0xca8033), shine = hex(0xffd178)
const CORE = 0.32, N = 56

const mid = RING.at[1] + RING.hole - 0.2
/** Its middle; x the way one goes through, z to the right, y up. */
const ringFrame: Frame = turned([RING.at[0], mid, RING.at[2]], RING.yaw)

const on = (a: number, r: number, x: number): V3 => {
  const f = ringFrame
  return add(add(add(f.o, f.z, Math.cos(a) * r), f.y, Math.sin(a) * r), f.x, x)
}
const out = (a: number): V3 => add(mul(ringFrame.z, Math.cos(a)), ringFrame.y, Math.sin(a))

/** The film follows the curve all the way to the teeth. Shared normals at each bend keep a
 * reflection running across it. Narrow strips put the stretch lines along the tape. */
function film(s: Sink, a: V3, b: V3, na: V3, nb: V3, back = false, torn = false): void {
  const w = RING.half - 0.08, n = torn ? 10 : 7
  const at = (p: V3, x: number, normal: V3) => add(add(p, ringFrame.x, x), normal, back ? -0.012 : 0)
  for (let j = 0; j < n; j++) {
    const x = w * (2 * j / n - 1), y = w * (2 * (j + 1) / n - 1)
    const paint = back ? shine : j === 2 || j === 6 ? mix3(amber, shine, 0.19) : amber
    const left = at(a, x, na), right = at(a, y, na)
    const u = back ? mul(na, -1) : na, v = back ? mul(nb, -1) : nb
    s.room(torn ? 3 : 6)
    s.corner(...left, ...u, paint, STUFF.tape)
    s.corner(...right, ...u, paint, STUFF.tape)
    if (torn) s.corner(...at(b, (x + y) / 2, nb), ...v, paint, STUFF.tape)
    else {
      const tip = at(b, y, nb)
      s.corner(...tip, ...v, paint, STUFF.tape)
      s.corner(...left, ...u, paint, STUFF.tape)
      s.corner(...tip, ...v, paint, STUFF.tape)
      s.corner(...at(b, x, nb), ...v, paint, STUFF.tape)
    }
  }
}

export function roll(s: Sink, n = N): void {
  const { hole, high, half } = RING
  const quad = (a: V3, b: V3, c: V3, d: V3, m: V3, t: typeof core, stuff: number): void =>
    s.quad(a, b, c, d, m, t, stuff)
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
    const m = (a + b) / 2
    // The bare core inside; the tape outside, a little narrower than the core.
    if (n === N) {
      s.room(6)
      for (const [t, w] of [[a, -half], [a, half], [b, half], [a, -half], [b, half], [b, -half]])
        s.corner(...on(t, hole, w), ...mul(out(t), -1), core, STUFF.liner)
      film(s, on(a, high, 0), on(b, high, 0), out(a), out(b))
    } else {
      quad(on(a, hole, -half), on(b, hole, -half), on(b, hole, half),
        on(a, hole, half), mul(out(m), -1), core, STUFF.liner)
      const w = half - 0.08
      quad(on(a, high, -w), on(b, high, -w), on(b, high, w), on(a, high, w), out(m), amber, STUFF.tape)
    }
    for (const side of [-1, 1]) {
      const [x, y] = [side * half, side * (half - 0.08)]
      const face = mul(ringFrame.x, side)
      quad(on(a, hole, x), on(b, hole, x), on(b, hole + CORE, x), on(a, hole + CORE, x), face, core, STUFF.liner)
      quad(on(a, hole + CORE, x), on(b, hole + CORE, x), on(b, hole + CORE, y), on(a, hole + CORE, y),
        out(m), coreDark, STUFF.liner)
      const wraps = n === N ? 15 : 1
      for (let j = 0; j < wraps; j++) {
        const radius = (k: number) => hole + CORE + (high - hole - CORE) * k / wraps
        const r = radius(j), v = radius(j + 1)
        const paint = mix3(deep, shine, 0.5 + 0.14 * Math.sin(j * 42) + 0.09 * Math.sin(j * 7))
        quad(on(a, r, y), on(b, r, y), on(b, v, y), on(a, v, y), face, paint, STUFF.gloss)
      }
      // The grey tube is a little too long. A few plies have come away from the cut lip.
      if (n === N && Math.sin(i * 1.63) > 0.72) {
        const tip = on(m, hole - 0.045, x + side * (0.035 + 0.054 * Math.abs(Math.cos(i * 5))))
        s.room(3)
        for (const p of [on(m - 0.019, hole + 0.13, x), tip, on(m + 0.023, hole + 0.12, x)])
          s.corner(...p, ...face, hex(0xbfb39e), STUFF.liner)
      }
    }
  }
}

/** Its end hangs off on the far side, cut by the teeth of a tape holder, and curls. */
export function loose(s: Sink): void {
  // Start right on a pair of vertices of the roll, tangent to the last wrap.
  const from = (6 / N) * 2 * Math.PI
  const start = on(from, RING.high, 0), radial = out(from), go = cross(ringFrame.x, radial)
  const point = (u: number) => add(add(start, go, u * 3.4), radial, 1.25 * u * u)
  const normal = (u: number) => unit(add(radial, go, -2.5 * u / 3.4))
  const n = 9
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n
    for (const back of [false, true]) film(s, point(a), point(b), normal(a), normal(b), back, i === n - 1)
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
    s.quad(at(a, k), at(b, k), at(b, m), at(a, m), face, (i + j) % 7 ? hex(0xfaf7ee) : hex(0xf0ecdf), STUFF.paper)
    s.quad(at(a, k), at(a, m), at(b, m), at(b, k), ringFrame.x, hex(0xdedbe8), STUFF.paper)
  }
  write(s, { o: on(0.1, 0.2, x + bulge * 0.9 - 0.04), x: mul(ringFrame.z, 1), y: ringFrame.y, z: face }, 'not yet', { high: 1.7, wide: 5.4, seed: 11, fat: 0.66 })
}
