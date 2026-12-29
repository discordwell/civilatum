import { add, box, hex, turned } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride'
import type { Actor, Site, State, V3, Wheel } from '../../../types'
import { ACTS, hard, refereeOf, shove } from './acts'
import { locate } from './route'

// Gusts come across the sand. A second before each all the birds lean into it, one row after the other: whoever does as they do is through.

const K = ACTS.findIndex((a) => a.id === 'gusts')
export const T = { first: 0.35, warns: 0.85, blows: 0.9, calm: 0.6, brakes: 3 }
const EACH = T.warns + T.blows + T.calm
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
  const n = Math.floor(age / EACH)
  const t = age - n * EACH
  const ends = T.warns + T.blows
  return { n, side: WAYS[n % WAYS.length]!, t, lean: ease(t / 0.4) * (1 - ease((t - ends) / 0.35)), blows: ease((t - T.warns) / 0.14) * (1 - ease((t - ends + 0.12) / 0.2)) }
}

/** It pushes him. As soon as he lies in it he lets go of everything, and shows you. */
function blown(s: State, r: Wheel, side: number, k: number): void {
  shove(s, r, side, k)
  r.v -= (Math.min(1, k) * T.brakes * Math.max(0, r.v - 4)) / 60 / 2
  const lies = k > 0.4 && r.lean * side < -0.2 && !r.air && !s.fall
  // It lets go of him all at once: for a moment nobody topples.
  if (k > 0.05 && k < 0.5 && r.help < 26) r.help = 26
  if (lies && !s.act) s.act = { kind: 'sail', tick: s.tick }
  else if (!lies && s.act?.kind === 'sail') s.act = null
}

const gusts: Actor<object> = {
  id: 'heap.way.gusts', at: [0, 25, 0], wakes: 100, seen: 150, begin: () => ({}),
  step(_, s) {
    const r = s.ride
    if (r.kind !== 'wheel') return
    const g = gustOf(s)
    if (g.n < 0) return void (s.act?.kind === 'sail' && (s.act = null))
    if (Math.abs(g.t - T.warns) < 0.5 / 60) say(s, 'gust', 2, r.at, 1)
    const here = locate(r.at)
    if (here && here.d > ACTS[K]!.from - 2 && here.d < ACTS[K]!.to) blown(s, r, g.side * Math.sign(Math.cos(r.yaw - here.yaw) || 1), g.blows * hard(s, K))
  },
  draw(_, sink, s) {
    const g = gustOf(s)
    if (!g.blows) return
    // Grey: streaks of sand.
    const here = s.ride.at
    for (let i = 0; i < 26; i++) {
      const u = ((i * 0.618 + g.t * 2.2) % 1) * 2 - 1
      const yaw = s.ride.yaw
      const right: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
      const p = add(add(add(here, ahead, ((i * 7.3) % 24) - 6), right, u * 9 * g.side), [0, 0.3 + ((i * 3.7) % 4), 0])
      box(sink, turned(p, yaw + Math.PI / 2), [0.9, 0.03, 0.03], hex(0xfff2c8))
    }
  },
}
export const blowing = (site: Site): void => site.actor(gusts)
