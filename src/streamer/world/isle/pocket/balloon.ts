import { add, along, atIn, hex, mix3, sub, tube, turned, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, lathe, puff, white } from '../../../roll/props/kit'
import { windAt } from '../../ride/air'
import { wheelFrame } from '../../ride/turns'
import { DT, clamp } from '../../ride/tuning'
import type { Gifts, Sink, State, V3 as P, Wheel, World } from '../../types'
import { gapIn, ways, type Kind } from './kind'

// A balloon on a string. The peg it is tied to sticks across the gap, looks out on both sides and goes round like a crank. He comes down slowly, and
// the wind, which nobody else notices, takes him along.

const LONG = 3.7, LIFT = 11, DRAG = 0.95
/** The wind that goes over the island all day, the way the grass bends (draw/tufts.ts), in metres a second. */
const BREEZE: V3 = [3.4, 0, 2.6]

const skin = hex(0xf0263e), lit = hex(0xff5a63), wood = hex(0xd8904a), tape = hex(0xfff0c9)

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
    v = add(v, n, -out + clamp((LONG - far) / DT, -14, 0) * 0.5)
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
    const [aside, along1] = [off[0] * right[0] + off[2] * right[2], off[0] * ahead[0] + off[2] * ahead[2]]
    c.light = 0.6
    c.falls = 2.3
    c.wind = 2.5
    // It holds him up by the scruff, and swings.
    c.tug = r.air ? 0 : aside * 0.75 - r.lean * 5
    c.heavy = -0.15
    if (!r.air || r.wet) return
    // Over the ground he goes where the wind goes.
    const [x, z] = [BREEZE[0] * right[0] + BREEZE[2] * right[2], BREEZE[0] * ahead[0] + BREEZE[2] * ahead[2]]
    r.side += (x - r.side) * 0.5 * DT
    r.v += (Math.max(Math.abs(r.v) * 0.75, 0) * Math.sign(r.v || 1) + z - r.v) * 0.25 * DT + along1 * 0
  },
  goes(_g, s) {
    s.gifts!.float = null
  },
  draw(sink, f, m) {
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
  puff(s, at(f, [0, 0.06 * k, 0]), [0.98 * k * (1 + wob), 1.12 * k * (1 - wob), 0.98 * k * (1 + wob)], c, 26, 1, 16)
  lathe(s, at(f, [0, -0.72 * k, 0]), [[-0.46, 0.16], [-0.4, 0.075], [-0.34, 0.11], [0, 0.66]].map(([y, r]) => [y! * k, r! * k] as [number, number]), c, 18, 1, 'none')
  puff(s, at(f, [-0.42 * k, 0.55 * k, 0.5 * k], 0.7, 0.5), [0.2 * k, 0.28 * k, 0.05 * k], c === skin ? lit : white, 10, 3)
}
/** Its top towards `y`. */
function upright(o: V3, y: V3): Frame {
  const x = unit([y[1], -y[0], 0]), z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  return { o, x, y, z }
}
