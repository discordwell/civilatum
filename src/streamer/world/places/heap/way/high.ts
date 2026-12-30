import { add, box, hex, rod, type Sink, turned } from '../../../../deadwatch/ending/mesh'
import type { Actor, Site, State, V3 } from '../../../types'
import { ACTS, hard, pace, rampHalf, refereeOf, shove } from './acts'
import { locate, ROUTE, yawOf } from './route'
import { onTrack } from '../ball'
import { gateOf } from '../gate'

// The ramp: a plank without an edge, two places where a piece of it is missing, and the whole island under him. A breeze comes and goes; the scraps of
// paper that fly over the plank say from where, a moment before.

const K = ACTS.findIndex((a) => a.id === 'ramp')
const FROM = 260.5, STEP = 0.45
/** Metres along the way at which a piece is missing. */
export const HOLES = [[277.6, 278.5], [282.6, 283.5]] as const
const planks = [0xe89a4c, 0xd98740, 0xf0ab5c].map(hex), post = hex(0x8f4a34)

/** Its boards, one every 45 cm; under them a post here and there. */
export function boards(s: Sink): void {
  for (let i = 0, d = FROM; d < ROUTE.long; d = FROM + ++i * STEP) {
    const mid = d + STEP / 2
    if (HOLES.some(([a, b]) => mid > a && mid < b)) continue
    const { at, go } = onTrack(ROUTE, mid)
    const [yaw, nose] = [yawOf(go), Math.asin(go[1])]
    box(s, turned([at[0], at[1] - 0.03, at[2]], yaw, 0, nose), [STEP / 2 + 0.05, 0.12, rampHalf(mid) + ((i % 3) - 1) * 0.05], planks[i % 3]!)
    if (i % 9 === 3 && at[1] > 41.5 && Math.hypot(at[0], at[2]) > 27.5) rod(s, [at[0], 39.5, at[2]], [at[0], at[1] - 0.2, at[2]], 0.26, post, 0, 6)
  }
}

export const T = { every: 3.1, warns: 0.7, blows: 1.5, most: 0.9 }
const WAYS = [1, -1, -1, 1, -1, 1, 1, -1]
interface Breeze { side: number; blows: number; scraps: number; t: number }
const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
export function breezeOf(s: State): Breeze {
  const me = refereeOf(s)
  if (me?.act !== K || me.off) return { side: 1, blows: 0, scraps: 0, t: 0 }
  const age = (s.tick - me.since) / 60 - 0.3
  const every = T.warns + T.blows + (T.every - T.warns - T.blows) / pace(s) ** 2
  const n = Math.max(0, Math.floor(age / every)), t = age - n * every
  const end = T.warns + T.blows
  return { side: WAYS[n % WAYS.length]!, t, scraps: ease(t / 0.2) * (1 - ease((t - end + 0.2) / 0.3)), blows: ease((t - T.warns) / 0.35) * (1 - ease((t - end) / 0.4)) }
}
/** He is out there. */
export function aloft(s: State): boolean {
  const me = refereeOf(s)
  return me?.act === K && !gateOf(s)?.climb && s.ride.at[1] > 39 && Math.hypot(s.ride.at[0] + 31, s.ride.at[2] + 2) < 16
}
const breeze: Actor<object> = {
  id: 'heap.way.breeze', at: [-29, 43, -4], wakes: 50, seen: 90, begin: () => ({}),
  step(_, s) {
    const r = s.ride
    const here = r.kind === 'wheel' ? locate(r.at) : null
    if (r.kind !== 'wheel' || !here || here.d < ACTS[K]!.from || here.d > ACTS[K]!.to || Math.abs(here.aside) > 4.4) return
    const { side, blows } = breezeOf(s)
    shove(s, r, side * Math.sign(Math.cos(r.yaw - here.yaw) || 1), blows * T.most * hard(s, K), { keeps: 0.85, slides: 0.5, tips: 0.6 })
  },
  draw(_, sink, s) {
    const g = breezeOf(s)
    if (!g.scraps) return
    const { at, yaw } = s.ride
    const right: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
    for (let i = 0; i < 9; i++) {
      const u = ((i * 0.618 + g.t * 1.1) % 1) * 2 - 1
      const p = add(add(add(at, ahead, ((i * 5.3) % 13) + 1), right, u * 8 * g.side), [0, 0.6 + ((i * 1.7) % 3) + Math.sin(g.t * 5 + i) * 0.4, 0])
      box(sink, turned(p, g.t * 6 + i, g.t * 8 + i, g.t * 5), [0.22, 0.01, 0.16], hex(0xfffdf2))
    }
  },
}
export const breezy = (site: Site): void => site.actor(breeze)
