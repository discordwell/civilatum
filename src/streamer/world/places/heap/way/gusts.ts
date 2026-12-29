import { add, box, hex, turned } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride'
import type { Actor, Site, State, V3, World } from '../../../types'
import { ACTS, hard, refereeOf, shove } from './acts'
import { beside, locate, routeOf } from './route'

// Gusts come across the sand. A second before each all the birds lean into it, one row after the other: whoever does as they do is through.

const K = ACTS.findIndex((a) => a.id === 'gusts')
const T = { first: 0.5, warns: 0.95, blows: 0.95, calm: 0.75 }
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

const gusts: Actor<{ w: number }> = {
  id: 'heap.way.gusts', at: [0, 25, 0], wakes: 100, seen: 150, begin: () => ({ w: 0 }),
  step(_, s, w: World) {
    const t = routeOf(w)
    const r = s.ride
    if (!t || r.kind !== 'wheel') return
    const g = gustOf(s)
    if (g.n < 0) return
    if (Math.abs(g.t - T.warns) < 0.5 / 60) say(s, 'gust', 2, r.at, 1)
    const here = locate(t, r.at)
    if (here && here.d > ACTS[K]!.from - 2 && here.d < ACTS[K]!.to) shove(s, r, g.side * Math.sign(Math.cos(r.yaw - here.yaw) || 1), g.blows * hard(s, K))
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
void beside
export const blowing = (site: Site): void => site.actor(gusts)
