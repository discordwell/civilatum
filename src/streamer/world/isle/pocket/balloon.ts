import { add, along, atIn, ball, hex, mix3, sub, tube, turned, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, lathe, white } from '../../../roll/props/kit'
import { windAt } from '../../ride/air'
import { say } from '../../ride/moments'
import type { Referee } from '../../places/heap/way/acts'
import { leaning, toQuat, wheelFrame } from '../../ride/turns'
import { DT, clamp } from '../../ride/tuning'
import type { Gifts, Sink, State, Strewn, V3 as P, Wheel, World } from '../../types'
import { gapIn, ways, type Kind } from './kind'

// A balloon on a string. The peg it is tied to sticks across the gap, looks out on both sides and goes round like a crank. He comes down slowly, and
// the wind, which nobody else notices, takes him along.

const WHIZZ = 170
const LONG = 4.7, LIFT = 26, DRAG = 0.7
/** The wind that goes over the island all day, the way the grass bends (draw/tufts.ts), in metres a second. */
const BREEZE: V3 = [3.4, 0, 2.6]

// Not red: as large as he is and beside him, it was the first thing one saw (2026-12-31).
const skin = hex(0x5fa9c4), lit = hex(0x93cfe0), wood = hex(0xd8904a), tape = hex(0xfff0c9)

/** Where the string is tied, on the peg's end to his right. */
const TIED: V3 = [0, 0.8, 0.74]
const end = (s: State, r: Wheel): V3 => atIn(gapIn(within2(wheelFrame(s, r), -r.turn)), [0, TIED[1] * r.radius, TIED[2]])
function within2(f: Frame, roll: number): Frame {
  const g = turned([0, 0, 0], 0, 0, roll)
  const d = (v: P): V3 => [f.x[0] * v[0] + f.y[0] * v[1] + f.z[0] * v[2], f.x[1] * v[0] + f.y[1] * v[1] + f.z[1] * v[2], f.x[2] * v[0] + f.y[2] * v[1] + f.z[2] * v[2]]
  return { o: f.o, x: d(g.x), y: d(g.y), z: d(g.z) }
}

/** Where its middle is, one tick on: it goes up, with the wind, and no further than its string. */
export function floats(b: NonNullable<Gifts['float']>, tied: V3, wind: V3): void {
  let v: V3 = [0, 1, 2].map((k) => b.v[k]! + ((wind[k]! - b.v[k]!) * DRAG + (k === 1 ? LIFT : 0)) * DT) as unknown as V3
  let o = add(b.at, v, DT)
  const d = sub(o, tied), far = Math.hypot(...d)
  if (far > LONG) {
    const n = unit(d)
    o = add(tied, n, LONG)
    const out = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]
    // The string pulls at it; what it was pulled by it keeps.
    v = add(v, n, -out + clamp((LONG - far) / DT, -14, 0) * 0.3)
  }
  b.at = o
  b.v = v
}

export const balloon: Kind = {
  id: 'balloon', says: 'rub', foot: 0.66, mid: 0.8,
  rim: [],
  comes(_g, s, _w, r) {
    const o = add(r.at, [0, 1, 0], 4)
    s.gifts!.float ??= { at: o, v: [0, 0, 0] }
  },
  rides(_g, s, w, r, c) {
    const b = (s.gifts!.float ??= { at: add(r.at, [0, 1, 0], 4), v: [0, 0, 0] })
    const wind = windAt(w, s, b.at)
    floats(b, end(s, r), add(wind, BREEZE))
    const { ahead, right } = ways(r)
    const off = sub(b.at, r.at)
    const aside = off[0] * right[0] + off[2] * right[2]
    // On the road up the mountain there is a wind of its own: there it does not hold him, it only drags at him.
    // As it stands in the state (`refereeOf`): what steps the way up is not here when he begins (places/first.ts).
    const on = (s.cast['heap.way'] as Referee | undefined)?.on, up = on === s.tick || on === s.tick - 1
    c.light = up ? 0.85 : 0.6
    c.falls = up ? 5 : 2.3
    c.wind = 2.5
    // It holds him up by the scruff, and swings.
    c.tug = r.air ? 0 : up ? aside * 1.5 : aside * 0.75 - r.lean * 5
    c.heavy = -0.15
    if (!r.air || r.wet) return
    // Over the ground he goes where the wind goes.
    const [x, z] = [BREEZE[0] * right[0] + BREEZE[2] * right[2], BREEZE[0] * ahead[0] + BREEZE[2] * ahead[2]]
    r.side += (x - r.side) * 0.5 * DT
    if (r.v < 11 || z < 0) r.v += z * 0.3 * DT
  },
  goes(_g, s) {
    s.gifts!.float = null
    say(s, 'whizz', 2, s.ride.at)
  },
  // The knot is open: it flies round and round, and up and down, smaller and smaller, and then there is nothing left of it.
  lasts: WHIZZ + 90,
  away(o, s, w) {
    const t = s.tick - o.tick
    if (t > WHIZZ) {
      o.v = [o.v[0] * 0.96, Math.max(-6, o.v[1] - 9 * DT), o.v[2] * 0.96]
      const y = w.solid.under(o.at[0], o.at[1] + 1, o.at[2])?.y ?? -99
      o.at = [o.at[0] + o.v[0] * DT, Math.max(y + 0.1, o.at[1] + o.v[1] * DT), o.at[2] + o.v[2] * DT]
      return true
    }
    const u = t / WHIZZ, a = t * 0.19 + 3 * Math.sin(t * 0.043), fast = 13 * (1 - 0.55 * u)
    o.v = [Math.cos(a) * fast, 3.2 * Math.sin(t * 0.13 + 1) + 1.6, Math.sin(a) * fast]
    o.at = add(o.at, o.v, DT)
    o.q = toQuat(leaning(-a, 0.6 * Math.sin(t * 0.3)))
    return true
  },
  draw(sink, f, m) {
    if (!m.stuck && 'at' in m.g) return limp(sink, m.g as Strewn, m.s.tick)
    peg(sink, f)
    const b = m.s.gifts?.float
    if (m.stuck && b) string(sink, atIn(f, TIED), b.at, m.t, b.v)
  },
  lies(sink, f, m) {
    const g = at(f, [0, -0.62, 0], 0)
    peg(sink, g)
    const sway = 0.35 + 0.9 * m.glad
    const top: V3 = add(f.o, [0.55 * Math.sin(m.t * 1.3) * sway + 0.7, LONG * 0.94 + 0.2 * Math.abs(Math.sin(m.t * 2.2)) * m.glad, 0.5 * Math.cos(m.t * 1.1) * sway + 0.5])
    string(sink, atIn(g, TIED), top, m.t, [0.6 * Math.cos(m.t * 1.3), 0, 0])
  },
}

/** What is left of it, its end first; and its air behind it. */
function limp(s: Sink, o: Strewn, tick: number): void {
  const t = tick - o.tick, u = Math.min(1, t / WHIZZ), k = 0.9 * (1 - u) + 0.16
  const x = unit(o.v), z = unit([-x[2], 0, x[0] || 0.01]), y: V3 = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]
  const f: Frame = { o: o.at, x, y, z }
  const wag = 0.1 * Math.sin(tick * 1.7)
  if (u < 1) ball(s, at(f, [0.2 * k, 0, 0]), [1.25 * k, 0.8 * k, 0.8 * k], skin, 1, 18)
  else ball(s, at(f, [0, 0, 0]), [0.42, 0.05, 0.26], skin, 1, 10)
  lathe(s, at(f, [-1.05 * k, 0, 0], 0, 0, -Math.PI / 2 + wag * 4), [[-0.2 * k - 0.05, 0.1 + 0.08 * k], [0, 0.05], [0.45 * k, 0.42 * k]], skin, 12, 1, 'none')
  if (u < 1) for (let i = 0; i < 6; i++) {
    const d = 1.4 * k + ((tick * 0.21 + i * 0.37) % 1) * 1.3
    ball(s, at(f, [-d, 0.14 * Math.sin(i * 5 + tick), 0.14 * Math.cos(i * 7 + tick)]), [0.14, 0.012, 0.012], white, 3, 4)
  }
}

/** A clothes line's peg would be too thin: a bit of a broom, with the string wound round it. */
function peg(s: Sink, f: Frame): void {
  const g = at(f, [0, TIED[1], 0], 0, Math.PI / 2)
  lathe(s, g, [[-0.82, 0.1, wood], [-0.8, 0.15], [0.8, 0.15], [0.82, 0.1]], wood, 14, 0)
  for (const y of [0.66, 0.715, 0.77]) lathe(s, at(g, [0, y, 0]), [[-0.027, 0.15], [0, 0.185], [0.027, 0.15]], tape, 14, 0, 'none')
}

/** From the peg up to it, slack where it has room, and the balloon at its end. */
export function string(s: Sink, from: V3, top: V3, t: number, v: P, c: RGB = skin, k = 1): void {
  const up = unit(sub(top, from))
  const neck = add(top, up, -1.24 * k)
  const slack = Math.max(0, LONG - 1.24 - Math.hypot(...sub(neck, from))) * 0.5
  const points: V3[] = []
  for (let i = 0; i <= 10; i++) {
    const u = i / 10
    points.push(add(add(mix3(from, neck, u), [0, -1, 0], slack * 4 * u * (1 - u)), [Math.sin(t * 6 + u * 7) * 0.04, 0, Math.cos(t * 5 + u * 6) * 0.04], Math.sin(u * Math.PI)))
  }
  tube(s, along(points, () => 0.028, [1, 0, 0]), { c: tape, segs: 5, caps: false })
  const f = upright(top, up)
  // Pulled along it is a little flatter in front.
  const wob = 0.035 * Math.sin(t * 7) * clamp(Math.hypot(...v) / 6)
  ball(s, at(f, [0, 0.06 * k, 0]), [0.98 * k * (1 + wob), 1.12 * k * (1 - wob), 0.98 * k * (1 + wob)], c, 1, 26)
  lathe(s, at(f, [0, -0.72 * k, 0]), [[-0.46, 0.16], [-0.4, 0.075], [-0.34, 0.11], [0, 0.66]].map(([y, r]) => [y! * k, r! * k] as [number, number]), c, 18, 1, 'none')
  ball(s, at(f, [-0.42 * k, 0.55 * k, 0.5 * k], 0.7, 0.5), [0.2 * k, 0.28 * k, 0.05 * k], c === skin ? lit : white, 3, 10)
}
/** Its top towards `y`. */
function upright(o: V3, y: V3): Frame {
  const x = unit([y[1], -y[0], 0]), z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  return { o, x, y, z }
}
