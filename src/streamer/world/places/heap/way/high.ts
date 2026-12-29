import { add, box, hex, rod, type Sink, turned } from '../../../../deadwatch/ending/mesh'
import type { Actor, Site, State, V3 } from '../../../types'
import { ACTS, hard, lively, PIN, PIN_R, refereeOf, shove } from './acts'
import { beside, locate, ROUTE, yawOf } from './route'
import { onTrack } from '../ball'

// The ramp: a plank without an edge, two places where a piece of it is missing, and the whole island under him. A breeze comes and goes; the scraps of
// paper that fly over the plank say from where, a moment before.

const K = ACTS.findIndex((a) => a.id === 'ramp')
const FROM = 260.5, NARROW = [263, 292] as const, STEP = 0.6
/** Metres along the way at which a piece is missing. */
export const HOLES = [[270.2, 271.4], [286.4, 287.6]] as const
const planks = [0xe89a4c, 0xd98740, 0xf0ab5c].map(hex), post = hex(0x8f4a34)

/** Its boards, one every 60 cm; under them a post here and there. */
export function boards(s: Sink): void {
  pin(s)
  for (let i = 0, d = FROM; d < ROUTE.long; d = FROM + ++i * STEP) {
    const mid = d + STEP / 2
    if (HOLES.some(([a, b]) => mid > a && mid < b)) continue
    const { at, go } = onTrack(ROUTE, mid)
    if (Math.hypot(at[0] - PIN[0], at[2] - PIN[2]) < PIN_R - 0.2) continue
    const [yaw, nose] = [yawOf(go), Math.asin(go[1])]
    const half = mid < NARROW[0] ? 3.2 - (mid - FROM) * 0.9 : mid < NARROW[1] ? 1.05 + (i % 3) * 0.05 : 2
    box(s, turned([at[0], at[1] - 0.12, at[2]], yaw, 0, nose), [STEP / 2 + 0.05, 0.12, Math.max(1.05, half)], planks[i % 3]!)
    if (i % 7 === 3 && at[1] > 41.5 && Math.hypot(at[0], at[2]) > 27.5) rod(s, [at[0], 39.5, at[2]], [at[0], at[1] - 0.2, at[2]], 0.26, post, 0, 6)
  }
}

/** Where it bends: a drawing pin as large as a table holds both planks. */
function pin(s: Sink): void {
  const [x, y, z] = PIN
  const brass = hex(0xffbd17), dark = hex(0xb97f12)
  rod(s, [x, y - 0.42, z], [x, y - 0.03, z], PIN_R, brass, 1, 28)
  rod(s, [x, y - 0.75, z], [x, y - 0.4, z], 1.5, dark, 1, 18)
  rod(s, [x, 34, z], [x, y - 0.7, z], 0.3, hex(0x9ab0c9), 1, 10)
}
const T = { every: 3.1, warns: 0.7, blows: 1.5, most: 0.42 }
const WAYS = [1, -1, -1, 1, -1, 1, 1, -1]
interface Breeze { side: number; blows: number; scraps: number; t: number }
const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
export function breezeOf(s: State): Breeze {
  const me = refereeOf(s)
  if (me?.act !== K || me.off) return { side: 1, blows: 0, scraps: 0, t: 0 }
  const age = (s.tick - me.since) / 60 - 0.3
  const n = Math.max(0, Math.floor(age / T.every)), t = age - n * T.every
  const end = T.warns + T.blows
  return { side: WAYS[n % WAYS.length]!, t, scraps: ease(t / 0.2) * (1 - ease((t - end + 0.2) / 0.3)), blows: ease((t - T.warns) / 0.35) * (1 - ease((t - end) / 0.4)) }
}
const breeze: Actor<object> = {
  id: 'heap.way.breeze', at: [-29, 43, -4], wakes: 50, seen: 90, begin: () => ({}),
  step(_, s) {
    const r = s.ride
    const here = r.kind === 'wheel' ? locate(r.at) : null
    if (r.kind !== 'wheel' || !here || here.d < ACTS[K]!.from || here.d > ACTS[K]!.to || Math.abs(here.aside) > 3.6) return
    lively(s, r, 0.5)
    const { side, blows } = breezeOf(s)
    shove(s, r, side * Math.sign(Math.cos(r.yaw - here.yaw) || 1), blows * T.most * hard(s, K), 0.85)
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
