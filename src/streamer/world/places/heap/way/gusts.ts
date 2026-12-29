import { add, cross, hex, mul, sub, turned, unit } from '../../../../deadwatch/ending/mesh'
import { flamingo } from '../../../cast'
import { say } from '../../../ride'
import { wrap } from '../../../ride/tuning'
import type { Actor, Site, State, V3, Wheel } from '../../../types'
import { ACTS, hard, pace, refereeOf, shove } from './acts'
import { onTrack } from '../ball'
import { locate, ROUTE, yawOf } from './route'

// Gusts come across the sand. A second before each all the birds lean into it, one row after the other: whoever does as they do is through.

const K = ACTS.findIndex((a) => a.id === 'gusts')
export const T = { first: 0.35, warns: 0.85, blows: 1.1, calm: 0.7, brakes: 3 }
/** Which way each blows: 1 off the mountain, out over the edge; -1 back in. */
const WAYS = [1, 1, -1, 1, -1, 1]
export interface Gust { n: number; side: number; /** Seconds since the birds have begun to lean. */ t: number; /** 0 to 1: how far they lean, how hard it blows. */ lean: number; blows: number }
const NONE: Gust = { n: -1, side: 1, t: 0, lean: 0, blows: 0 }
const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

/** `late`: a bird farther on leans so much later. */
export function gustOf(s: State, late = 0): Gust {
  const me = refereeOf(s)
  if (me?.act !== K || me.off) return NONE
  const age = (s.tick - me.since) / 60 - T.first - late
  if (age < 0) return NONE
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

interface Me { /** The tick at which he was so near its end that no new one comes. */ quiet: number }
const ID = 'heap.way.gusts'
const gusts: Actor<Me> = {
  id: ID, at: [0, 25, 0], wakes: 100, seen: 150, begin: () => ({ quiet: 1e9 }),
  step(me, s) {
    const r = s.ride
    if (r.kind !== 'wheel') return
    const on = locate(r.at)?.d ?? 0
    me.quiet = on < ACTS[K]!.to - 11 || refereeOf(s)?.off ? 1e9 : Math.min(me.quiet, s.tick)
    const g = gustOf(s)
    if (g.n < 0) return void (s.act?.kind === 'sail' && (s.act = null))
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
const sand = hex(0xfbe2ae), light = hex(0xfffaf0)
export const blowing = (site: Site): void => site.actor(gusts)
