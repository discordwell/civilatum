import { add, ball, clamp, cross, hex, mul, smooth, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { lathe, line } from '../../../../roll/props/kit'
import { FACES } from '../../../hero/faces'
import { wears } from '../../../hero/worn'
import { beats, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { regard } from '../../../ride/regard'
import { STUFF, type Actor, type Site, type State } from '../../../types'

// What every child knows about a plastic slide: one comes off it charged. His hair stands on end, and his helmet on that, until it goes to earth. The second time three balloons have smelt it, and stick to him.

const ID = 'rally.slide.last', ZAP = 82, DOWN = 14, STICK = [10, 26, 42] as const
const theirs = (s: State): Beat | undefined => s.cast[ID] as Beat | undefined
const since = (s: State): number => { const m = theirs(s); return m && m.n > 0 && !s.fall && s.ride.kind === 'wheel' ? s.tick - m.tick : -1 }
/** How charged he is. */
const charge = (t: number): number => (t < 0 ? 0 : t < ZAP ? smooth(t / 9) : 1 - smooth((t - ZAP) / DOWN))

export function charged(site: Site, id: string, at: V3): void {
  const me: Actor<Beat> = {
    id: ID, at, wakes: 80, seen: 1,
    begin: quiet,
    step(m, s) {
      const r = s.ride, t = s.tick - m.tick
      if (r.kind === 'wheel' && !s.fall && s.moments.some((o) => o.tick === s.tick && o.kind === 'off' && o.what === id)) beats(m, s)
      if (t > 160 || s.fall || r.kind !== 'wheel') return
      if (t > 4 && t < ZAP && t % 13 === 5) say(s, 'buzz', 1, r.at, 0.7)
      if (which(m, 2) === 1 && (STICK as readonly number[]).includes(t - 6)) say(s, 'rub', 2, r.at, 1)
      if (t === ZAP) say(s, 'zap', 3, r.at, 1), which(m, 2) === 1 && say(s, 'crackers', 2, r.at, 0.8)
      if (t === ZAP + 6) say(s, 'lid', 1, r.at, 0.6), regard(r)
    },
    draw() {},
  }
  site.actor(me)
}

const SMOKE = hex(0x6d6878), HAIR = hex(0xb06a30), TIP = hex(0xf3cf9a), BOLT = hex(0xfff6b0), BLUE = hex(0xbfe4ff)
/** Which way each hair stands, on the ball of his head: up under the helmet, round the back, and off his cheeks. */
const HAIRS: readonly V3[] = Array.from({ length: 64 }, (_, i): V3 => { const y = 1 - (2 * (i + 0.5)) / 64, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] })
  .filter(([x, y, z]) => y > -0.45 && !(x > 0.35 && y < 0.42) && !(Math.abs(z) > 0.8 && y < 0.5 && y > -0.1))
wears(ID, {
  pose(p, s) {
    const t = since(s), k = charge(t)
    if (!k) return
    p.shell += 0.74 * k + 0.03 * Math.sin(t * 2.1) * k
    p.slip += 0.05 * Math.sin(t * 1.7) * k
    p.lift += 0.8 * k
    p.curl *= 1 - k
    p.splay = k
    Object.assign(p, t < ZAP ? { ...FACES.alarm, ears: 1, wide: 0.9 } : { ...FACES.ouch, ears: 1 })
  },
  draw(sink, s, { head, body }) {
    const m = theirs(s), t = since(s), k = charge(t)
    if (!m || t < 0 || t > ZAP + DOWN + 22) return
    const dir = (v: V3, f: Frame): V3 => add(add(mul(f.x, v[0]), f.y, v[1]), f.z, v[2])
    if (k > 0.02) {
      for (const [i, v] of HAIRS.entries()) {
        const long = (v[1] > 0.4 ? 0.8 : 0.52) * k * (0.85 + 0.3 * ((i * 0.618) % 1)), shakes = 0.05 * Math.sin(t * 1.9 + i * 2.3), d = unit([v[0] + shakes, v[1], v[2] + shakes])
        hair(sink, add(head.o, dir([d[0] * 0.55, d[1] * 0.5 - 0.02, d[2] * 0.57], head)), dir(d, head), long, 0.12)
      }
      for (let i = 0; i < 22; i++) { const v = HAIRS[(i * 7) % HAIRS.length]!, d = unit([Math.min(0.1, v[0]) - 0.35, v[1] * 0.8, v[2]]); hair(sink, add(body.o, dir([d[0] * 0.3, d[1] * 0.36, d[2] * 0.34], body)), dir(d, body), 0.3 * k, 0.07) }
      for (let i = 0; i < 4; i++) {
        const seed = Math.floor(t / 4) * 5 + i, r = (n: number): number => { const q = Math.sin(seed * 12.99 + n * 78.2) * 43758.5; return q - Math.floor(q) }
        const a = add(head.o, dir([(r(1) - 0.6) * 1.3, r(2) * 1.7 - 0.2, (r(3) - 0.5) * 1.9], head)), b = add(a, [(r(4) - 0.5) * 1.3, (r(5) - 0.3) * 0.9, (r(6) - 0.5) * 1.3])
        zig(sink, a, b, 0.02, i % 2 ? BOLT : BLUE, seed)
      }
    }
    if (t >= ZAP && t < ZAP + 9) {
      const { at, yaw } = s.ride, c = Math.cos(yaw), n = -Math.sin(yaw), o: V3 = [at[0] + c * 2.6 - n * 2.2, at[1], at[2] + n * 2.6 + c * 2.2], from = add(head.o, dir([0.3, 0.5, 0.3], head))
      for (let i = 0; i < 3; i++) zig(sink, from, add(o, [Math.sin(i * 9) * 0.5, 0, Math.cos(i * 7) * 0.5]), 0.075 * (1 - (t - ZAP) / 12), i ? BLUE : BOLT, t * 3 + i, 7)
    }
    if (t >= ZAP && t < ZAP + 34) {
      // Where it has gone to earth: a flash, and a little smoke.
      const { at, yaw } = s.ride, c = Math.cos(yaw), n = -Math.sin(yaw), u = (t - ZAP) / 34, gone = s.ride.v * (t - ZAP) / 60, o: V3 = [at[0] + c * (2.6 - gone) - n * 2.2, at[1], at[2] + n * (2.6 - gone) + c * 2.2]
      if (u < 0.35) for (let i = 0; i < 7; i++) { const a = i * 0.9 + t; zig(sink, add(o, [0, 1, 0], 0.1), add(o, [Math.cos(a) * 0.9, 0.35 + 0.5 * ((i * 0.618) % 1), Math.sin(a) * 0.9]), 0.05, i % 2 ? BOLT : BLUE, i + t, 2) }
      for (let i = 0; i < 4; i++) { const r = (0.16 + 0.3 * u) * (1 - u) ** 0.5; ball(sink, turned(add(o, [Math.sin(i * 2) * 0.3, 0.2 + (0.9 + 0.4 * i) * u, Math.cos(i * 2.6) * 0.3]), i), [r, r, r], SMOKE, STUFF.matt, 9) }
    }
    if (which(m, 2) === 1) for (const [i, at] of STICK.entries()) { const u = (t - at) / 8, pops = ZAP + i * 5; if (t < pops) sticks(sink, head, body, u, i, t); else if (t < pops + RAGS) bursts(sink, head, i, t - pops) }
  },
})
function hair(s: Sink, o: V3, d: V3, long: number, w: number): void {
  const e = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), g = cross(e, d), tip = add(o, d, long), at = [0, 1, 2].map((i) => add(add(o, e, Math.cos(i * 2.094) * w), g, Math.sin(i * 2.094) * w))
  s.room(9)
  for (let i = 0; i < 3; i++) { const p = at[i]!, q = at[(i + 1) % 3]!, n = unit(add(add(p, q), o, -2)); for (const [v, c] of [[p, HAIR], [q, HAIR], [tip, TIP]] as const) s.corner(v[0], v[1], v[2], n[0], n[1], n[2], c, STUFF.fur) }
}
function zig(s: Sink, a: V3, b: V3, r: number, c: RGB, seed: number, n = 4): void {
  let last = a
  for (let i = 1; i <= n; i++) {
    const u = i / n, j = i < n ? 0.36 : 0, k = (m: number): number => { const q = Math.sin(seed * 3.7 + i * 11.3 + m * 5.1) * 9173.3; return (q - Math.floor(q) - 0.5) * j }
    const p: V3 = [a[0] + (b[0] - a[0]) * u + k(1), a[1] + (b[1] - a[1]) * u + k(2), a[2] + (b[2] - a[2]) * u + k(3)]
    line(s, turned([0, 0, 0], 0), last, p, r, c, 4, STUFF.glow)
    last = p
  }
}
/** One after the other they burst: there are rags in the air for so many ticks. */
const RAGS = 16
function bursts(s: Sink, head: Frame, i: number, t: number): void {
  const p = PLACES[i]!, o = add(add(add(head.o, head.x, p[0]), head.y, p[1]), head.z, p[2]), u = t / RAGS
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4 + i, b = ((j * 0.618) % 1) * 2 - 1, d = unit([Math.cos(a) * (1 - b * b), b, Math.sin(a) * (1 - b * b)]), f = add(add(o, d, 0.45 + 1.5 * (1 - (1 - u) ** 2)), [0, 1, 0], -1.1 * u * u), r = 0.26 * (1 - u), e = unit(cross(d, [0.3, 1, 0.2])), g = cross(e, d)
    s.room(3)
    for (const v of [add(f, e, r), add(f, g, r * 1.4), add(add(f, e, -r), g, -r * 0.6)]) s.corner(v[0], v[1], v[2], d[0], d[1], d[2], SKINS[i]!, STUFF.gloss)
  }
}
const SKINS = [0xffc531, 0xff6fa8, 0x46c7e8].map(hex)
/** From somewhere on his right, and on it is: one on his helmet, one on his cheek, one behind. */
const PLACES: readonly V3[] = [[0.15, 1.62, 0.5], [-0.35, 0.1, 1.2], [-0.95, 0.75, -0.75]]
function sticks(s: Sink, head: Frame, body: Frame, u: number, i: number, t: number): void {
  if (u < -1.4) return
  const k = smooth(clamp((u + 1.4) / 2)), p = PLACES[i]!, d: V3 = [p[0], p[1], p[2]], home = add(add(add(head.o, head.x, d[0]), head.y, d[1]), head.z, d[2]), from = add(add(add(body.o, head.x, 3.5 - i), [0, 1, 0], 2.6 - i * 0.8), head.z, 4.5), o: V3 = [0, 1, 2].map((a) => from[a]! + (home[a]! - from[a]!) * k) as unknown as V3
  const f = turned(o, i * 2 + 0.05 * Math.sin(t * 0.8), 0.3 * Math.sin(i * 2 + t * 0.1), 0.2), r = 0.52 + (k === 1 ? 0.05 * Math.exp(-u / 2) * Math.sin(u * 5) : 0)
  ball(s, f, [r, r * 1.16, r], SKINS[i]!, STUFF.gloss, 16)
  lathe(s, { ...f, o: add(f.o, f.y, -r * 1.16) }, [[-0.09, 0.09], [0.05, 0.02]], SKINS[i]!, 8, 1, 'none')
}
