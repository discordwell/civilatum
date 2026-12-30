import { along as rings, atIn, ball, dot, FLOATS, hex, mix3, mul, sub, tube, turned, within, type Frame,
  type Sink } from '../deadwatch/ending/mesh'
import { along, missed, OX, passes, water, wet } from './arcs'
import { courseOf, floor } from './course'
import { ROOF } from './heap/family'
import { clamp, ease, mix, TAU, wrap } from './math'
import { spotAt } from './model'
import { between } from './pose'
import { deckChair, grandma, mattress, ox, tyreStack, umbrella } from './props'
import { at, peg } from './toys'
import { STAGE } from './types'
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
  grandma(m, f, wave, 0.25 * (1 - open), mix(toss, 0.42, reach))
  if (open < 0.5) for (let i = start + 9; i < m.n; i += FLOATS) m.data[i] += STAGE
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

/** She sits behind him as one sees it, and faces us, so that her face is over him all the time. */
const HERS = (him: { turn: number; out: number; up: number }): Spot => [him.turn + 0.72 / him.out, him.out - 1.75, him.up - 0.7]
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

/** The ox that stands in the river comes over to him, and goes back again. Where he fell in it stops short of him, ducks under
 * the water and comes up again with him on its horns; further down it takes him out of the air. */
function wades(m: Sink, s: State, f: Fall, throws: number) {
  const c = courseOf(s)
  const t = f.time
  const home = c.things.find((k) => k.kind === 'ox')!
  const p = along(f.mouse, f.hit)
  const river = wet(f)
  const stands = floor(c, f.from) + OX
  const at = home.x + home.long / 2
  /** Round the Heap from its place to his, `short` of him. */
  const go = (u: number, short: number): Spot => [mix(c.shape.bearing(at), p.turn - (1.6 + short) / p.out, u),
    mix(c.shape.rad(at) + home.z, p.out - 0.3, u), mix(floor(c, at) + OX, river ? stands : p.up - 2.7, u)]
  const back = 1 - ease((t - f.wheel[2].t1 - 0.06) / 0.5)
  const comes = ease((t - 0.02) / (f.hit - 0.26))
  const [turn, out, up] = go(comes * back, river ? 1.8 * (1 - ease((t - f.hit - 0.05) / 0.13)) : 0)
  // Under him all the way up.
  const deep = river ? ease((t - f.hit + 0.1) / 0.14) * (1 - ease((t - f.leaves) / 0.1)) : 0
  const him = along(f.mouse, clamp(t, f.hit, f.leaves)).up - 2.75 - 0.74 * throws
  const foot = mix(up, clamp(him, stands - 3.2, stands), deep)
  // The deeper it goes the further it keeps off the basket's side, and once it is gone it is not there: its feet would come
  // out through the wires.
  if (foot + 2.9 < water(c, f.from)) return
  const o = spotAt([turn, out - 1.3 * clamp((up - foot) / 2.2), foot])
  ox(m, turned(o, mix(c.shape.bearing(at) - 0.19, p.turn, comes * back)), 0.5 + 0.5 * Math.sin(t * 11), throws)
}
/** From so near it comes on foot. */
const NEAR = 46

export function catcher(m: Sink, s: State, f: Fall) {
  const t = f.time
  if (missed(f)) {
    const met = passes(f)
    const p = along(f.mouse, met)
    if (t >= home(f)) return
    const there = ease(t / 0.3) * (1 - ease((t - f.hit) / (f.leaves - f.hit)))
    // Her arms are open; she claps them shut; she leans over to look after him; and she waves.
    const late = t - met - 0.06
    const claps = ease(late / 0.07)
    const looks = ease((late - 0.1) / 0.15)
    const waves = ease((late - 0.16) / 0.1)
    const chair = leaps(courseOf(s), HERS(p), -0.5, there, 0.22 * looks)
    seated(m, chair, there, mix(0.8 * there, 0.1, claps), claps * (1 - waves), 1, waves * (0.75 + 0.25 * Math.sin(t * 19)))
    return
  }
  const make = draw[f.by]
  const her = f.by === 'grandma'
  if (!make && !her) return
  const p = along(f.mouse, f.hit)
  // It has done its work when the cheese has gone as well.
  const [met, off] = [f.wheel[2].t0, f.wheel[2].t1]
  const q = 1 - ease((t + 0.04) / 0.24) + ease((t - off - 0.1) / 0.4)
  const wading = f.by === 'ox' && f.from > NEAR
  if (q >= 1 && !wading && !her) return
  /** How deep something is in it that comes at `a` and goes at `b`; and it swings on a little. */
  const give = (a: number, b: number) => {
    if (t < a) return 0
    if (t > b) return -0.3 * Math.sin((t - b) * 38) * Math.exp(-(t - b) * 11)
    const u = (t - a) / (b - a)
    return u < 0.5 ? Math.sin(Math.PI * u) : 1 - ease(2 * u - 1)
  }
  // What throws him goes up with him.
  const [low, high] = [f.mouse[2].from[2], f.mouse[2].to[2]]
  const lifts = t < f.hit ? 0
    : clamp((along(f.mouse, Math.min(t, f.leaves)).up - low) / (high - low || 1)) * (1 - ease((t - f.leaves) / 0.16))
  const throws = Math.max(lifts, between(t, met, off + 0.02, 0.07))
  if (wading) return wades(m, s, f, throws)
  if (her) {
    if (t >= home(f)) return
    const there = ease(t / 0.32) * (1 - ease((t - off - 0.1) / 0.4))
    // She holds up her arms to him, has him in them, and up he goes again.
    const has = ease((t - f.hit + 0.04) / 0.08) * (1 - ease((t - f.leaves) / 0.1))
    const chair = leaps(courseOf(s), HERS(p), -0.5, there)
    return seated(m, chair, there, mix(there * mix(0.8, 0.42, has), 1, throws), has * (1 - throws), 0.8)
  }
  const o = spotAt([p.turn, p.out + 9 * q, p.up - 6 * q ** 3])
  make?.(m, turned(o, p.turn, 0, 0.1 * q), { t, f, throws, hit: give(f.hit, f.leaves) + 0.8 * Math.max(0, t > met ? give(met, off) : 0) })
}
