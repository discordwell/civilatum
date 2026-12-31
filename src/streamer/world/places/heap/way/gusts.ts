import { add, atIn, cross, hex, mul, type Sink, sub, turned, unit } from '../../../../deadwatch/ending/mesh'
import { flamingo } from '../../../cast'
import { say } from '../../../ride'
import { wrap } from '../../../ride/tuning'
import { write } from '../../../signs/hand'
import { STUFF, type Actor, type Site, type State, type V3, type Wheel } from '../../../types'
import { ACTS, hard, pace, refereeOf, shove } from './acts'
import { onTrack } from '../ball'
import { locate, ROUTE, yawOf } from './route'

// Gusts come across the sand. A second before each all the birds lean into it, one row after the other: whoever does as they do is through. Something light flies past him in it before it has him, from the side
// it will push from, and his hats go with it; before the very first one there is twice as much time for that. White lines alone nobody took for wind until the second fall (a stranger, 2026-12-31).

const K = ACTS.findIndex((a) => a.id === 'gusts')
export const T = { first: 0.35, warns: 0.85, blows: 1.1, calm: 0.7, brakes: 3, news: 1.5 }
/** Which way each blows: 1 off the mountain, out over the edge; -1 back in. */
const WAYS = [1, 1, -1, 1, -1, 1]
export interface Gust { n: number; side: number; /** Seconds since the birds have begun to lean. */ t: number; /** 0 to 1: how far they lean, how hard it blows. */ lean: number; blows: number }
const NONE: Gust = { n: -1, side: 1, t: 0, lean: 0, blows: 0 }
const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

/** `late`: a bird farther on leans so much later. */
export function gustOf(s: State, late = 0): Gust {
  const me = refereeOf(s)
  if (me?.act !== K || me.off) return NONE
  const been = (s.tick - me.since) / 60 - T.first - late
  if (been < 0) return NONE
  // The first one of all takes its time to come up.
  const slow = (s.cast[ID] as Me | undefined)?.first === me.since ? T.news : 0
  const age = been < T.warns + slow ? (been * T.warns) / (T.warns + slow) : been - slow
  // In 1.0 the next one is on its way before he has caught himself.
  const calm = T.calm / pace(s) ** 2, each = T.warns + T.blows + calm
  const n = Math.floor(age / each)
  const t = age - n * each
  if (s.tick - t * 60 > ((s.cast[ID] as Me | undefined)?.quiet ?? 1e9)) return NONE
  const ends = T.warns + T.blows
  return { n, side: WAYS[n % WAYS.length]!, t, lean: ease(t / 0.4) * (1 - ease((t - ends) / 0.35)), blows: ease((t - T.warns) / 0.14) * (1 - ease((t - ends + 0.12) / 0.2)) }
}

/** It pushes him. As soon as he lies in it he lets go of everything, and shows you. */
function blown(s: State, r: Wheel, side: number, k: number, road: number): void {
  shove(s, r, side, k, { tips: 0.7, slides: 0.85 })
  r.v -= (Math.min(1, k) * T.brakes * Math.max(0, r.v - 4)) / 60 / 2
  const lies = k > 0.4 && r.lean * side < -0.2 && !r.air && !s.fall
  // Lying in it he goes the way the road goes.
  if (lies && Math.cos(r.yaw - road) > 0.5) r.yaw += (wrap(road - r.yaw) * 1.6) / 60
  // It lets go of him all at once: for a moment nobody topples.
  if (k > 0.05 && k < 0.5 && r.help < 38) r.help = 38
  if (lies && !s.act) s.act = { kind: 'sail', tick: s.tick }
  else if (!lies && s.act?.kind === 'sail') s.act = null
}

interface Me { /** The tick at which he was so near its end that no new one comes. */ quiet: number; /** The tick at which he came to his first one, by the referee; 0 before. */ first?: number }
const ID = 'heap.way.gusts'
const gusts: Actor<Me> = {
  id: ID, at: [0, 25, 0], wakes: 100, seen: 150, begin: () => ({ quiet: 1e9 }),
  step(me, s) {
    const r = s.ride
    if (r.kind !== 'wheel') return
    const on = locate(r.at)?.d ?? 0
    me.quiet = on < ACTS[K]!.to - 11 || refereeOf(s)?.off ? 1e9 : Math.min(me.quiet, s.tick)
    const ref = refereeOf(s)
    if (!me.first && ref?.act === K && !ref.off) me.first = ref.since
    const g = gustOf(s)
    if (g.n < 0) return void (s.act?.kind === 'sail' && (s.act = null))
    // His hats feel it before he does.
    if (g.lean > 0.05) s.swayV.forEach((v, i) => { v[1] += g.side * g.lean * (0.05 + 0.03 * i) * Math.sign(Math.cos(r.yaw - (locate(r.at)?.yaw ?? r.yaw)) || 1) })
    if (Math.abs(g.t - T.warns) < 0.5 / 60) say(s, 'gust', 2, r.at, 1)
    const here = locate(r.at)
    if (here && here.d > ACTS[K]!.from - 2 && here.d < ACTS[K]!.to) blown(s, r, g.side * Math.sign(Math.cos(r.yaw - here.yaw) || 1), g.blows * hard(s, K), yawOf(onTrack(ROUTE, here.d + 2).go))
  },
  draw(_, sink, s, shot) {
    const g = gustOf(s)
    if (g.n < 0) return
    const here = locate(s.fall ? s.fall.from.at : s.ride.at)
    if (!here) return
    const right: V3 = unit([-here.go[2], 0, here.go[0]]), ahead: V3 = [here.go[0], here.go[1], here.go[2]]
    news(sink, here.at, right, ahead, g, here.yaw)
    // One of them has not held on.
    const t = g.t - T.warns
    if (t > 0 && t < 1.5) {
      const from = add(add(here.at, ahead, 5 + (g.n % 3) * 1.5), right, -g.side * 7)
      const p = add(add(from, right, g.side * (13 * t + 4 * t * t)), [0, 1.4 + 4.4 * t - 2.6 * t * t, 0])
      flamingo(sink, turned(p, here.yaw + t * 5, t * 6 * g.side, t * 9), { wobble: Math.sin(t * 40) * 0.3, nod: Math.sin(t * 30) * 0.4 })
    }
    if (!g.blows) return
    // Sand and what lies about on a beach, in long lines across the road.
    const across = mul(right, g.side)
    for (let i = 0; i < 34; i++) {
      const u = ((i * 0.618 + g.t * (1.5 + (i % 5) * 0.12)) % 1) * 2 - 1
      const thin = Math.sin((u + 1) * Math.PI * 0.5) * g.blows
      const y = 0.12 + ((i * 0.37) % 1) ** 2 * 4.6
      const mid = add(add(add(here.at, ahead, ((i * 7.31) % 30) - 7), right, u * 9 * g.side), [0, y + 0.25 * Math.sin(u * 5 + i), 0])
      const long = 0.9 + (i % 4) * 0.45
      const [a, b] = [add(mid, across, -long), add(mid, across, long)]
      const up = unit(cross(across, unit(sub(shot.at, mid))))
      const w = 0.035 + 0.02 * (i % 3)
      sink.room(6)
      for (const [p, k] of [[a, 0], [b, 1], [b, -1], [a, 0], [b, -1], [b, 1]] as const) {
        const q = add(p, up, k * w * thin)
        sink.corner(q[0], q[1], q[2], 0, 1, 0, i % 4 ? sand : light, 3)
      }
    }
  },
}
/** A sheet of newspaper, right across the road before him, over and over; what it says one can read as it comes round. */
function news(sink: Sink, at: V3, right: V3, ahead: V3, g: Gust, yaw: number): void {
  const u = (g.t - 0.06) / (T.warns + 0.35)
  if (u <= 0 || u >= 1) return
  const across = g.side * (u * 17 - 9.5)
  const o = add(add(add(at, ahead, 7.5), right, across), [0, 2.3 + 1.1 * Math.sin(u * 5) + 1.6 * u, 0])
  // It faces him most of the time, and rocks as paper does.
  const f = turned(o, yaw + Math.PI + 0.45 * Math.sin(u * 9), 0.5 * Math.sin(u * 7 + 1) * g.side, 0.35 * Math.cos(u * 8))
  const [n, wide, high] = [5, 1.5, 1.05], bend = (x: number): number => 0.34 * Math.sin((x / wide) * 2.2 + u * 14)
  const p = (x: number, y: number, off: number): V3 => atIn(f, [bend(x) + off, y, x])
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / n) * 2 * wide - wide) as [number, number]
    sink.quad(p(a, -high, 0), p(a, high, 0), p(b, high, 0), p(b, -high, 0), f.x, sheet, STUFF.paper)
    sink.quad(p(a, -high, -0.02), p(b, -high, -0.02), p(b, high, -0.02), p(a, high, -0.02), mul(f.x, -1), mul(sheet, 0.85), STUFF.paper)
    for (let k = 0; k < 3; k++) for (const y of [-0.25 - k * 0.24]) sink.quad(p(a + 0.08, y - 0.05, 0.02), p(a + 0.08, y + 0.05, 0.02), p(b - 0.08, y + 0.05, 0.02), p(b - 0.08, y - 0.05, 0.02), f.x, mul(print, 1.7), STUFF.paper)
  }
  write(sink, { o: atIn(f, [0.42, 0.42, 0]), x: mul(f.z, -1), y: f.y, z: f.x }, 'WIND', { high: 0.62, wide: 2.8, colour: print, stuff: STUFF.paper })
}
const sheet = hex(0xf4efe0), print = hex(0x2c2833)
const sand = hex(0xfbe2ae), light = hex(0xfffaf0)
export const blowing = (site: Site): void => site.actor(gusts)
