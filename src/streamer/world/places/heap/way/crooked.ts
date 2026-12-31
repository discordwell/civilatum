import { atIn, ball, hex, rod, turned } from '../../../../deadwatch/ending/mesh'
import { block } from '../../../../roll/props/kit'
import { STUFF, type Actor, type Site, type V3 } from '../../../types'
import { onTrack } from '../ball'
import { knock, say } from '../../../ride'
import { ACTS, hard, JOY, refereeOf, shove } from './acts'
import { beside, locate, ROUTE, yawOf } from './route'

// Somebody has put a brick under the inner side of the road. It leans out, gently at first; and along its outside runs a kerb (kerb.ts), so that nobody goes over it.

const K = ACTS.findIndex((a) => a.id === 'crooked')
/** How crooked it is, 0 to 1: as the banks of the road say (shape.ts). */
export const tilt = (d: number): number => {
  const [from, top, to] = [38, 52, 64]
  return d < from || d > to ? 0 : d < top ? (d - from) / (top - from) : (to - d) / (to - top)
}
/** Marbles that somebody has lost up there: they roll across it and off its edge, and say which way it leans. Whom one hits it takes a little way along. */
const MARBLES = [[49, 0, 0.62, 0x2374de], [54.5, 0.9, 0.5, 0xef273a], [51.5, 1.7, 0.56, 0x1dc471], [57, 2.3, 0.48, 0xffbd17]] as const
const ROUND = 3, KICK = 3.6, LEANS = 1.1
/** So much of that for whoever comes up for the first time: it sways him, and the road has him all the same. */
const SWAYS = 0.4
interface Me { t: number; /** The tick at which each hit him last. */ hit?: number[] }
/** Where marble `i` is, and since when it has been on its way. */
function marble(i: number, tick: number, hit: number): { at: V3; t: number } {
  const [d, late, r] = MARBLES[i]!
  const t = (((tick / 60 - late) % ROUND) + ROUND) % ROUND
  // Off him it is quicker.
  const since = (tick - hit) / 60
  const aside = -4.4 + 0.5 * t + 1.7 * t * t + (since < t ? since * 4 : 0)
  const lies = aside < 4 ? -Math.max(-3.7, aside) * Math.tan((14 * Math.PI) / 180) * tilt(d) : -0.95 - (aside - 4) * 0.55
  // Over the kerb it hops, and is gone.
  const u = (aside - 2.7) / 3.4
  return { at: beside(d - t * 0.7, aside, r + lies + (u > 0 && u < 1 ? 6.4 * u * (1 - u) : 0)), t }
}
const crooked: Actor<Me> = {
  id: 'heap.way.crooked', at: [36, 11, 75], wakes: 60, seen: 90, begin: () => ({ t: 0 }),
  step(me, s) {
    me.t = s.tick
    const r = s.ride
    if (r.kind !== 'wheel') return
    const here = locate(r.at)
    if (!here || Math.abs(here.aside) > ACTS[K]!.half + 1) return
    const out = Math.sign(Math.cos(r.yaw - here.yaw) || 1)
    shove(s, r, out, tilt(here.d) * ((refereeOf(s)?.best ?? 0) > JOY.to ? LEANS : SWAYS) * hard(s, K), { keeps: 0.75 })
    if (r.air || s.fall || s.held) return
    const hit = (me.hit ??= MARBLES.map(() => -1e4))
    MARBLES.forEach(([, , size], i) => {
      const { at, t } = marble(i, s.tick, hit[i]!)
      if ((s.tick - hit[i]!) / 60 < t + 0.3 || Math.abs(at[1] - size - r.at[1]) > 1.2 || Math.hypot(at[0] - r.at[0], at[2] - r.at[2]) > size + 0.6) return
      hit[i] = s.tick
      knock(s, r, out * KICK * hard(s, K), 0.96)
      say(s, 'marble', 2, at, 0.7)
    })
  },
  draw(me, sink) {
    MARBLES.forEach(([, , r, c], i) => ball(sink,
      turned(marble(i, me.t, me.hit?.[i] ?? -1e4).at, 0, 0, 0), [r, r, r], hex(c), STUFF.gloss, 14))
  },
}
/** What it is: a toy brick, half as high as he is, under the inner edge of the plate; and the edge of the plate that lies on it. */
export function brick(site: Site): void {
  site.actor(crooked)
  site.draw((s) => {
    for (const [d, yaw, up, c] of [[51, 0.1, 0, 0xef273a]] as const) {
      const f = turned(beside(d, -5, 0.75 + up), yawOf(onTrack(ROUTE, d).go) + yaw)
      block(s, f, [2.3, 0.95, 1.35], hex(c), 0.1, STUFF.gloss)
      for (const x of [-1.15, 1.15]) for (const z of [-0.65, 0.65])
        rod(s, atIn(f, [x, 0.9, z]), atIn(f, [x, 1.25, z]), 0.42, hex(c), STUFF.gloss, 14)
    }
    // The plate is as thick as a hand, and there one sees it.
    const n = 13
    const at = (i: number, aside: number, up: number): V3 => beside(42 + (i / n) * 19, aside, up + 3.75 * Math.tan((14 * Math.PI) / 180) * tilt(42 + (i / n) * 19) * 0.98)
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [at(i, -3.75, 0.05), at(i + 1, -3.75, 0.05), at(i + 1, -3.95, -0.5), at(i, -3.95, -0.5)]
      s.quad(b, a, e, c, [0, 0.3, 0], hex(0x8c96aa), STUFF.metal)
      s.quad(at(i, -3.2, 0.06), at(i + 1, -3.2, 0.06), b, a, [0, 1, 0], hex(0xe3e8f0), STUFF.metal)
    }
  }, { seen: 260 })
}
