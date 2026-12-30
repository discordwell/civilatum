import { rise } from '../../land/noise'
import { onLine, type Line } from '../../ride/rails'
import type { Eye, Lens, State, V3 } from '../../types'
import { find, FROM, on } from './line'

// What one gets to see besides him: more of the water, where the road hangs out over it; and on the way up the mountain behind him, and his face before it.

/** In the two bends over the sea his own eye rises, and looks a little further out: from where to where, how high, how far out. */
const OUT = [{ from: FROM[1]! - 8, to: FROM[2]! - 4, up: 2.3, out: 1.2 }, { from: FROM[5]! - 10, to: FROM[6]! - 2, up: 1.9, out: 1.5 }] as const

export const sea: Lens = {
  id: 'runner.sea', at: [-130, 15, 210], half: [60, 25, 55], blend: 0.9,
  eye(s: State, _shape, own): Eye | null {
    const here = s.fall || s.rail || s.held ? null : find(s.ride.at[0], s.ride.at[2])
    if (!here || Math.abs(s.ride.at[1] - on(here.s).y) > 9) return null
    const k = Math.max(...OUT.map((o) => rise(o.from, o.from + 9, here.s) * (1 - rise(o.to - 9, o.to, here.s))))
    if (k <= 0) return null
    const o = here.s < FROM[3]! ? OUT[0] : OUT[1], p = on(here.s), way = Math.sign(p.wall || 1)
    // Up it goes, and what it looks at goes out: he stays where he is in the picture, for it looks at him from a little further round.
    const side: V3 = [Math.sin(p.yaw) * way, 0, Math.cos(p.yaw) * way]
    return { ...own, at: [own.at[0] - side[0] * o.out * k, own.at[1] + o.up * k, own.at[2] - side[2] * o.out * k] }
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
    const [x0, , z0] = s.ride.at, [c, n] = [Math.cos(a), Math.sin(a)]
    const turned = ([x, y, z]: V3, up = 0): V3 => [x0 + (x - x0) * c + (z - z0) * n, y + up, z0 + (z - z0) * c - (x - x0) * n]
    return { ...own, at: turned(own.at, 0.7 * (Math.max(0, a) / ROUND.far)), aim: turned(own.aim), up: [own.up[0] * c + own.up[2] * n, own.up[1], own.up[2] * c - own.up[0] * n] }
  },
})
