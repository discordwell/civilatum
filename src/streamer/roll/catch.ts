import { along as rings, atIn, ball, dot, FLOATS, hex, mix3, mul, sub, tube, turned, within, type Frame,
  type Sink } from '../deadwatch/ending/mesh'
import { along, OX, wet } from './arcs'
import { courseOf, floor } from './course'
import { ROOF } from './heap/family'
import { clamp, ease, mix, TAU, wrap } from './math'
import { point, spotAt } from './model'
import { between } from './pose'
import { deckChair, grandma, mattress, ox, tyreStack, umbrella } from './props'
import { at, peg } from './toys'
import { missed, passes } from './tumble'
import type { Catcher, Course, Fall, Spot, State, ThingKind } from './types'

// The silly thing that throws him back in a slip. It comes up from outside and below while he still hangs there, so that one
// sees it coming, takes him and then his cheese, and is gone again.

/** What it is told: `hit` 0 to 1 how deep he is in it now, `throws` 0 to 1 while it throws, both for him and then for the
 * cheese; `t` seconds into the fall. */
interface Now { t: number; hit: number; throws: number; f: Fall }

/** Its frame is the place he comes down on, before it gives: +x up the way, +z outwards. */
const draw: Partial<Record<Catcher, (m: Sink, f: Frame, n: Now) => void>> = {
  // It never stops chewing.
  ox(m, f, { t, throws }) {
    ox(m, at(f, [-1.6, -2.7 + 0.18 * throws, -0.3]), 0.5 + 0.5 * Math.sin(t * 11), throws)
  },
  tyres(m, f, { hit }) {
    tyreStack(m, at(f, [0, -2.15 - 0.12 * hit, 0]), 0.75 * hit)
  },
  spring(m, f, { hit }) {
    const top = -0.62 - 0.8 * hit
    const coil = Array.from({ length: 53 }, (_, i) => atIn(f, [Math.cos(i * TAU / 11) * 0.62, mix(top, -3.5, i / 52), Math.sin(i * TAU / 11) * 0.62]))
    tube(m, rings(coil, () => 0.098, f.y), { c: hex(0x7f8fac), segs: 6 })
    peg(m, at(f, [0, top - 0.12, 0]), 1.289, 0.31, 0xffba1a, 24)
    peg(m, at(f, [0, top + 0.13, 0]), 1.34, 0.31, 0xef3449, 24)
    ball(m, at(f, [0, top + 0.43, 0]), [1.34, 0.32 - 0.21 * hit, 1.34], hex(0xff3546), 1, 20, 0, 0.5)
  },
  mattress(m, f, { hit }) {
    mattress(m, at(f, [0, -1.05 - 0.06 * hit, 0], 0.12), 0.92 * hit)
  },
  umbrella(m, f, { t, hit, f: fall }) {
    const start = m.n
    const foot = at(f, [0, -3.5 - 0.35 * hit, 0])
    umbrella(m, foot, ease((t - 0.1) / 0.16))
    // He goes through it as far as it will let him, and it stays inside out until the cheese has come as well.
    const out = ease((t - fall.hit) / 0.09) * (1 - ease((t - fall.wheel[2].t0) / 0.1))
    if (out > 0) for (let i = start; i < m.n; i += FLOATS) {
      const d = m.data
      const p = sub([d[i], d[i + 1], d[i + 2]], foot.o)
      const [x, y, z] = [dot(p, foot.x), dot(p, foot.y), dot(p, foot.z)]
      if (y < 1 || y > 3.42 || Math.hypot(x, z) < 0.12) continue
      for (const k of [0, 1, 2]) d[i + k] += foot.y[k] * (3.41 - y) * 2.1 * out
    }
  },
}

/** Grandma in her deck chair, `open` 0 to 1: near her roof there is none, and she is as pale as the car (shaders.ts).
 * `reach` holds her arms out to both sides and `clap` 1 has them shut before her. */
function seated(m: Sink, f: Frame, open: number, toss: number, reach = 0, clap = 0, wave = 0) {
  if (open > 0) deckChair(m, scaled(at(f, [0, 0, -0.1], -Math.PI / 2), open), 1)
  const start = m.n
  grandma(m, f, wave, 0.25, mix(toss, 0.42, reach))
  if (open < 0.5) for (let i = start + 9; i < m.n; i += FLOATS) m.data[i] += 20
  if (reach <= 0) return
  // Sideways her arms lie between her lap and her hair: they swing round her shoulders.
  const swing = mix(0.35, 1.95, clap) * reach
  for (let i = start; i < m.n; i += FLOATS) {
    const d = m.data
    const p = sub([d[i], d[i + 1], d[i + 2]], f.o)
    const [x, y] = [dot(p, f.x), dot(p, f.y)]
    const far = Math.abs(x) - 0.42
    if (far < 0 || y < 1.3 || y > 2.1) continue
    const [side, out] = [Math.sign(x) * far * (Math.cos(swing) - 1), far * Math.sin(swing)]
    for (const k of [0, 1, 2]) d[i + k] += f.x[k] * side + f.z[k] * out
  }
}

const scaled = ({ o, x, y, z }: Frame, k: number): Frame => ({ o, x: mul(x, k), y: mul(y, k), z: mul(z, k) })

/** When she is back on her roof. */
const home = (f: Fall) => missed(f) ? f.leaves : f.wheel[2].t1 + 0.5
/** She is wherever he falls: then she is not on her roof. The same for the ox and the river. */
export const away = ({ fall: f }: State, kind: ThingKind) => !!f
  && (kind === 'ox' ? f.by === 'ox' : kind === 'grandma' && (f.by === 'grandma' || missed(f)) && f.time < home(f))

/** From her roof to where he comes down, round the outside of the Heap: `there` 0 to 1. */
function leaps(c: Course, to: Spot, yaw: number, there: number, lean = 0) {
  const far = wrap(c.shape.bearing(ROOF.x) - to[0])
  const turn = mix(to[0] + far, to[0], there)
  const out = mix(c.shape.rad(ROOF.x) + ROOF.z, to[1], there) + 2 * Math.sin(Math.PI * there) * clamp(Math.abs(far))
  const up = mix(floor(c, ROOF.x) + ROOF.up, to[2], there)
  return turned(spotAt([turn, out, up]), turn + mix(ROOF.yaw, yaw, there), lean * there)
}

/** The ox of the river: it wades over to where he fell in, ducks under him, and wades back. */
function wades(m: Sink, s: State, f: Fall, throws: number) {
  const c = courseOf(s)
  const t = f.time
  const home = c.things.find((k) => k.kind === 'ox')!
  const from = point(c, home.x + home.long / 2, floor(c, home.x + home.long / 2) + OX, home.z)
  const p = along(f.mouse, f.hit)
  const under = within(turned(spotAt([p.turn, p.out, 0]), p.turn), turned([-1.6, 0, -0.3], 0)).o
  const there = ease((t - f.hit) / 0.22) * (1 - ease((t - f.wheel[2].t1 - 0.06) / 0.5))
  const him = along(f.mouse, Math.min(Math.max(t, f.hit), f.leaves)).up - 2.75 - 0.74 * throws
  const deep = ease((t - f.hit + 0.16) / 0.16) * (1 - ease((t - f.leaves) / 0.1))
  const stands = floor(c, f.from) + OX
  const o = mix3(from, [under[0], mix(stands, clamp(him, stands - 0.9, stands), deep), under[2]], there)
  ox(m, turned(o, mix(c.shape.bearing(home.x) - 0.19, p.turn, there)), 0.5 + 0.5 * Math.sin(t * 11), throws)
}

export function catcher(m: Sink, s: State, f: Fall) {
  const t = f.time
  if (missed(f)) {
    const met = passes(f)
    const p = along(f.mouse, met)
    if (t >= home(f)) return
    const there = ease(t / 0.3) * (1 - ease((t - f.hit) / (f.leaves - f.hit)))
    // Her arms are open; she claps them shut; she leans over to look after him; and she waves.
    const late = t - met - 0.1
    const clap = ease(late / 0.08) * (1 - ease((late - 0.2) / 0.08))
    const looks = ease((late - 0.12) / 0.2)
    const waves = ease((late - 0.2) / 0.12)
    const chair = leaps(courseOf(s), [p.turn, p.out - 1.7, p.up - 1], -0.1, there, 0.22 * looks)
    seated(m, chair, there, 0.1, 1 - waves, clap, waves * (0.5 + 0.3 * Math.sin(t * 17)))
    return
  }
  const make = draw[f.by]
  const her = f.by === 'grandma'
  if (!make && !her) return
  const p = along(f.mouse, f.hit)
  // It has done its work when the cheese has gone as well.
  const [met, off] = [f.wheel[2].t0, f.wheel[2].t1]
  const q = 1 - ease((t + 0.04) / 0.24) + ease((t - off - 0.1) / 0.4)
  const river = wet(courseOf(s), f)
  if (q >= 1 && !river && !her) return
  /** How deep something is in it that comes at `a` and goes at `b`; and it swings on a little. */
  const give = (a: number, b: number) => {
    if (t < a) return 0
    if (t > b) return -0.3 * Math.sin((t - b) * 38) * Math.exp(-(t - b) * 11)
    const u = (t - a) / (b - a)
    return u < 0.5 ? Math.sin(Math.PI * u) : 1 - ease(2 * u - 1)
  }
  const throws = Math.max(ease((t - f.hit - 0.03) / (f.leaves - f.hit)) * (1 - ease((t - f.leaves) / 0.16)), between(t, met, off + 0.02, 0.07))
  if (river) return wades(m, s, f, throws)
  if (her) {
    if (t >= home(f)) return
    const there = ease(t / 0.32) * (1 - ease((t - off - 0.1) / 0.4))
    return seated(m, leaps(courseOf(s), [p.turn, p.out - 1.5, p.up - 1.15], 0, there), there, 0.14 * there + 0.86 * throws)
  }
  const o = spotAt([p.turn, p.out + 9 * q, p.up - 6 * q ** 3])
  make?.(m, turned(o, p.turn, 0, 0.1 * q), { t, f, throws, hit: give(f.hit, f.leaves) + 0.8 * Math.max(0, t > met ? give(met, off) : 0) })
}
