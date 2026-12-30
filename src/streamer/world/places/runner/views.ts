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

/** On the belt: from the front and beside it, so that the mountain with its light stands behind him; and round behind him again before the top, where the sea comes up. */
const FACE = { from: 9, to: 50 }
export const face = (l: Line): Lens => ({
  id: 'runner.face', at: onLine(l, l.long / 2).at, half: [60, 30, 60], blend: 1.1,
  eye(s: State): Eye | null {
    if (s.rail?.id !== 'runner.belt' || s.rail.along < FACE.from || s.rail.along > FACE.to) return null
    const { at, go } = onLine(l, s.rail.along), flat = Math.hypot(go[0], go[2]) || 1, f: V3 = [go[0] / flat, 0, go[2] / flat], r: V3 = [-f[2], 0, f[0]]
    const tall = Math.min(4, s.hats.length * 0.5), u = (s.rail.along - FACE.from) / (FACE.to - FACE.from), away = 7.2 + tall * 1.3
    const eye: V3 = [at[0] + f[0] * away + r[0] * (3.4 - u * 1.6), at[1] + 3.6 + u * 1.2, at[2] + f[2] * away + r[2] * (3.4 - u * 1.6)]
    // He to the left of the middle, as ever: the streamer's face lies over the lower right.
    return { at: eye, aim: [at[0] - r[0] * -1.9, at[1] + 2.5 + tall * 0.4, at[2] - r[2] * -1.9], up: [0, 1, 0], wide: 0.86 }
  },
})
