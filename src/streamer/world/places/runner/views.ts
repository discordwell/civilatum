import { rise } from '../../land/noise'
import { onLine, type Line } from '../../ride/rails'
import { wrap } from '../../ride/tuning'
import type { Eye, Lens, State, V3 } from '../../types'
import { find, FROM, LONG, on } from './line'

// What one gets to see: his cheek, on all of the road; more of the water, where it hangs out over that; and on the way up the mountain behind him, and his face before it.

/** So far round to his right it stands on the road, that one sees his cheek: his own eye goes straight behind him on the belt, and stays there. */
const CHEEK = 0.5
/** In the two bends over the sea it rises, and looks a little further out: from where to where, how high, how far out. */
const OUT = [{ from: FROM[1]! - 8, to: FROM[2]! - 4, up: 2.3, out: 1.2 }, { from: FROM[5]! - 10, to: FROM[6]! - 2, up: 1.9, out: 1.5 }] as const

/** All of an eye, turned about him to his right. */
function round(own: Eye, [x0, , z0]: V3, a: number, up = 0): Eye {
  const [c, n] = [Math.cos(a), Math.sin(a)]
  const turned = ([x, y, z]: V3, more = 0): V3 => [x0 + (x - x0) * c + (z - z0) * n, y + more, z0 + (z - z0) * c - (x - x0) * n]
  return { ...own, at: turned(own.at, up), aim: turned(own.aim), up: [own.up[0] * c + own.up[2] * n, own.up[1], own.up[2] * c - own.up[0] * n] }
}

export const road: Lens = {
  id: 'runner.road', at: [-122, 17, 205], half: [62, 25, 58], blend: 0.9,
  eye(s: State, _shape, own): Eye | null {
    const { at, yaw } = s.ride, here = s.fall || s.rail || s.held ? null : find(at[0], at[2])
    if (!here || here.s <= 0 || here.s >= LONG - 1 || Math.abs(at[1] - on(here.s).y) > 9) return null
    const p = on(here.s), aside = wrap(Math.atan2(at[2] - own.at[2], own.at[0] - at[0]) - yaw - Math.PI)
    // Round the bend with the high wall on that side it stays where it is, until it is past the end of the tyre.
    const free = 1 - rise(FROM[3]! - 5, FROM[3]! + 2, here.s) * (1 - rise(FROM[4]! + 7, FROM[4]! + 16, here.s))
    const eye = round(own, at, Math.max(0, Math.min(0.55, CHEEK - aside)) * rise(0, 10, here.s) * (1 - rise(LONG - 12, LONG - 2, here.s)) * free)
    const k = Math.max(...OUT.map((o) => rise(o.from, o.from + 9, here.s) * (1 - rise(o.to - 9, o.to, here.s)))), o = here.s < FROM[3]! ? OUT[0] : OUT[1], way = Math.sign(p.wall || 1)
    return { ...eye, at: [eye.at[0] - Math.sin(p.yaw) * way * o.out * k, eye.at[1] + o.up * k, eye.at[2] - Math.cos(p.yaw) * way * o.out * k] }
  },
}

/** On the belt his eye goes round him: first to where the mountain with its light stands behind his face, and then, while the belt bends at the top, all the way back, over the sea to the road that lies
 * before him. Beside its lower half a tyre is in the way on his right: there it keeps to his left. Metres along the belt, and how far round. */
const ROUND = { left: 0.8, from: 33, there: 49, stays: 58, back: 80, far: 1.72 } as const
export const face = (l: Line): Lens => ({
  id: 'runner.face', at: onLine(l, l.long * 0.6).at, half: [40, 25, 45], blend: 0.25,
  eye(s: State, _shape, own): Eye | null {
    if (s.rail?.id !== 'runner.belt') return null
    const d = s.rail.along, a = ROUND.far * rise(ROUND.from, ROUND.there, d) * (1 - rise(ROUND.stays, ROUND.back, d)) - ROUND.left * rise(9, 21, d) * (1 - rise(ROUND.from - 2, ROUND.from + 7, d))
    if (!a) return null
    return round(own, s.ride.at, a, 0.7 * (Math.max(0, a) / ROUND.far))
  },
})
