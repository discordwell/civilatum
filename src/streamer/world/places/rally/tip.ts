import { add, mul, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { rise } from '../../land/noise'
import { STUFF, type Actor, type State } from '../../types'
import { CREAM, GIANT, LONG, ORANGE, radiusAt, RUBBER, warm } from './giant'
import { trackAt, trackNear, TUNNEL } from './line'

// The thin half of the giant cone is rubber: whoever goes through it can be seen from outside as a bulge, as in a snake that
// has eaten. It hangs on to him, longer and longer, and then: plop. After that it wobbles.

/** From so many metres along the cone it is drawn anew each frame. */
export const SOFT = 20

/** What goes through it: how far along, and how thick it makes it. */
export interface Bulge { along: number; big: number }
export interface Tip { out: number; bulges: Bulge[] }
export const TIP = 'rally.tip'

const END = trackAt(TUNNEL.tip).at
/** How far a point of the track is into the cone, and how big somebody there makes it. */
export function bulgeAt(at: V3, wide: number): Bulge | null {
  if (Math.hypot(at[0] - END[0], at[2] - END[2]) > LONG) return null
  const { s, side } = trackNear(at[0], at[2], at[1])
  const along = s - TUNNEL.mouth
  if (along < SOFT - 4 || along > LONG + 2.5 || Math.abs(side) > 6 || at[1] > trackAt(s).at[1] + 6) return null
  return { along, big: wide }
}

/** `others`: who else goes through it besides him. `loaded`: the platform of the way up lies on its back (ridge.ts). */
export const tip = (others: (s: State) => readonly { at: V3; wide: number }[], loaded: boolean): Actor<Tip> => ({
  id: TIP, at: trackAt(TUNNEL.tip).at, wakes: 800, seen: 800,
  begin: () => ({ out: -1e6, bulges: [] }),
  step(me, s) {
    const was = me.bulges.length ? Math.max(...me.bulges.map((b) => b.along)) : 0
    const all = [...others(s), { at: s.ride.at, wide: s.ride.kind === 'car' ? 1 : 0.75 }]
    me.bulges = all.flatMap(({ at, wide }) => bulgeAt(at, wide) ?? [])
    // One that was in its end a tick ago and is no more has popped out.
    if (was > LONG - 1.5 && !me.bulges.some((b) => b.along >= was - 0.5 && b.along <= LONG + 0.6)) me.out = s.tick
  },
  draw(me, sink, s, shot) {
    const far = Math.hypot(shot.at[0] - GIANT.o[0], shot.at[2] - GIANT.o[2])
    rubber(sink, me, (s.tick - me.out) / 60, far > 90 ? 22 : 44, far > 90 ? 1.6 : 0.8, loaded)
  },
})

const STRIPES = [[27, 33]] as const
/** How low the edges of the road lie in it, as part of its radius. */
const ROAD = -0.4
function rubber(s: Sink, { bulges }: Tip, since: number, around: number, step: number, loaded: boolean): void {
  // After the plop it swings, wide and narrow, for a second.
  const swing = since < 1.6 ? Math.sin(since * 27) * Math.exp(-since * 3.4) : 0
  const pull = bulges.reduce((m, b) => Math.max(m, b.big * Math.exp(-(((b.along - LONG) / 2.2) ** 2))), 0)
  const swells = (u: number) => {
    let r = 0
    for (const b of bulges) r = Math.max(r, b.big * 1.05 * Math.exp(-(((u - b.along) / 2.1) ** 2)) * Math.min(1, Math.max(0, (6.9 - radiusAt(u)) / 2.2)))
    return r + swing * 0.75 * ((u - SOFT) / (LONG - SOFT)) ** 3
  }
  const thick = (u: number) => radiusAt(u) + swells(u)
  // The end is drawn out while somebody sticks in it.
  const stretch = (u: number) => u + (pull * 1.3 - swing * 0.8) * Math.max(0, (u - SOFT) / (LONG - SOFT)) ** 6
  const cuts: number[] = []
  // A hand's width of it lies under the part that never moves, so that no light comes through between them.
  cuts.push(SOFT - 0.12)
  for (let u = SOFT; u < LONG - 0.01; u += step) cuts.push(u)
  for (const [a, b] of STRIPES) for (const c of [a, b]) if (!cuts.some((v) => Math.abs(v - c) < 0.05)) cuts.push(c)
  cuts.push(LONG)
  cuts.sort((a, b) => a - b)
  const dirs = Array.from({ length: around + 1 }, (_, i) => {
    const a = (i / around) * Math.PI * 2
    return add(mul(GIANT.y, Math.cos(a)), GIANT.z, Math.sin(a))
  })
  // Where it lies against the road it keeps still, or the road's edge would come through; and under the platform, for the same reason.
  const at = (u: number, d: V3, more: number): V3 => {
    const up = d[0] * GIANT.y[0] + d[1] * GIANT.y[1] + d[2] * GIANT.y[2]
    const gives = rise(ROAD, ROAD + 0.55, up) * (loaded ? 1 - rise(0.45, 0.93, up) : 1)
    return add(add(GIANT.o, GIANT.x, u + (stretch(u) - u) * gives), d, radiusAt(u) + swells(u) * gives + more)
  }
  for (const [more, way] of [[RUBBER, 1], [0, -1]] as const) for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]], mid = (a + b) / 2
    const white = way > 0 ? STRIPES.some(([p, q]) => mid > p && mid < q) : Math.floor(mid / 6) * 6 + 1.4 > mid
    const [na, nb] = [a, b].map((u) => (thick(u - 0.3) - thick(Math.min(LONG, u + 0.3))) / 0.6)
    // Inside, one shade for each step round: it is lit from above.
    const c = (k: number): RGB => (way > 0 ? (white ? CREAM : ORANGE) : warm(mid, Math.cos((k / around) * Math.PI * 2), white))
    const stuff = way > 0 ? STUFF.gloss : STUFF.glow
    s.room(around * 6)
    for (let k = 0; k < around; k++) {
      const [d, e] = [dirs[k], dirs[k + 1]]
      const [l, m0] = [c(k), c(k + 1)]
      for (const [u, q, n, paint] of [[a, d, na, l], [a, e, na, m0], [b, e, nb, m0], [a, d, na, l], [b, e, nb, m0], [b, d, nb, l]] as const) {
        const p = at(u, q, more), m = unit(add(q, GIANT.x, n))
        s.corner(p[0], p[1], p[2], m[0] * way, m[1] * way, m[2] * way, paint, stuff)
      }
    }
  }
  for (let k = 0; k < around; k++) s.quad(at(LONG, dirs[k], 0), at(LONG, dirs[k], RUBBER), at(LONG, dirs[k + 1], RUBBER), at(LONG, dirs[k + 1], 0), GIANT.x, [0.8, 0.27, 0.06], STUFF.matt)
}
