import { atIn, ball, hex, rod, turned } from '../../../../deadwatch/ending/mesh'
import { block } from '../../../../roll/props/kit'
import type { Actor, Site, V3 } from '../../../types'
import { onTrack } from '../ball'
import { ACTS, hard, shove } from './acts'
import { beside, locate, ROUTE, yawOf } from './route'

// Somebody has put a brick under the inner side of the road. It leans out, gently at first.

const K = ACTS.findIndex((a) => a.id === 'crooked')
/** How crooked it is, 0 to 1: as the banks of the road say (shape.ts). */
export const tilt = (d: number): number => {
  const [from, top, to] = [38, 52, 64]
  return d < from || d > to ? 0 : d < top ? (d - from) / (top - from) : (to - d) / (to - top)
}
/** Marbles that somebody has lost up there: they roll across it and off its edge, and say which way it leans. */
const MARBLES = [[49, 0, 0.42, 0x2374de], [54.5, 0.9, 0.34, 0xef273a], [51.5, 1.7, 0.38, 0x1dc471], [57, 2.3, 0.32, 0xffbd17]] as const
const ROUND = 3
const crooked: Actor<{ t: number }> = {
  id: 'heap.way.crooked', at: [36, 11, 75], wakes: 60, seen: 90, begin: () => ({ t: 0 }),
  step(me, s) {
    me.t = s.tick
    const r = s.ride
    if (r.kind !== 'wheel') return
    const here = locate(r.at)
    if (!here || Math.abs(here.aside) > ACTS[K]!.half + 1) return
    shove(s, r, Math.sign(Math.cos(r.yaw - here.yaw) || 1), tilt(here.d) * 0.62 * hard(s, K), { keeps: 0.75 })
  },
  draw(me, sink) {
    for (const [d, late, r, c] of MARBLES) {
      const t = (((me.t / 60 - late) % ROUND) + ROUND) % ROUND
      const aside = -4.4 + 0.5 * t + 1.7 * t * t
      const lies = aside < 4 ? -Math.max(-3.7, aside) * Math.tan((14 * Math.PI) / 180) * tilt(d) : -0.95 - (aside - 4) * 0.55
      ball(sink, turned(beside(d - t * 0.7, aside, r + lies), 0, 0, 0), [r, r, r], hex(c), 1, 12)
    }
  },
}
/** What it is: a toy brick, half as high as he is, under the inner edge of the plate; and the edge of the plate that lies on it. */
export function brick(site: Site): void {
  site.actor(crooked)
  site.draw((s) => {
    for (const [d, yaw, up, c] of [[51, 0.1, 0, 0xef273a]] as const) {
      const f = turned(beside(d, -5, 0.75 + up), yawOf(onTrack(ROUTE, d).go) + yaw)
      block(s, f, [2.3, 0.95, 1.35], hex(c), 0.1, 1)
      for (const x of [-1.15, 1.15]) for (const z of [-0.65, 0.65]) rod(s, atIn(f, [x, 0.9, z]), atIn(f, [x, 1.25, z]), 0.42, hex(c), 1, 14)
    }
    // The plate is as thick as a hand, and there one sees it.
    const n = 13
    const at = (i: number, aside: number, up: number): V3 => beside(42 + (i / n) * 19, aside, up + 3.75 * Math.tan((14 * Math.PI) / 180) * tilt(42 + (i / n) * 19) * 0.98)
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [at(i, -3.75, 0.05), at(i + 1, -3.75, 0.05), at(i + 1, -3.95, -0.5), at(i, -3.95, -0.5)]
      s.quad(b, a, e, c, [0, 0.3, 0], hex(0x8c96aa), 0)
      s.quad(at(i, -3.2, 0.06), at(i + 1, -3.2, 0.06), b, a, [0, 1, 0], hex(0xe3e8f0), 1)
    }
  }, { seen: 260 })
}
