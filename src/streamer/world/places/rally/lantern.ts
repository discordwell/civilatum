import { add, dot, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, rise } from '../../land/noise'
import { STUFF, type Actor, type State } from '../../types'
import { fill, type P2 } from '../plate/shape'
import { GIANT, LONG, radiusAt, RUBBER, STRIPES } from './giant'
import { trackNear, TUNNEL } from './line'
import type { Who } from './racerdraw'
import { swollen, TIP, type Tip } from './tip'

// THE CONE IS A LANTERN. The sun stands low behind it and shines through the rubber, and whoever drives through it is seen from outside as his shadow: a duck
// in a bathtub, as large as a house, that gets thinner and thinner, and then: plop.

const [x, z] = [GIANT.x, GIANT.z]

/** What drives through, from its left side: metres ahead of its middle, and up from the road. The first outline is the body, and all of them are one shadow. */
const round = (cx: number, cy: number, r: number, n = 12, squash = 1): P2[] => Array.from({ length: n }, (_, i): P2 => [cx + Math.cos((i / n) * 6.2832) * r, cy + Math.sin((i / n) * 6.2832) * r * squash])
const duckOn = (dx: number, y: number, k = 1): readonly (readonly P2[])[] => [
  // Breast, back and a tail that points up; the head; the bill, open.
  ([[-0.85, 0.52], [-0.5, 0.1], [0.45, 0.05], [0.72, 0.4], [0.62, 0.8], [0.2, 0.95], [-0.35, 0.72], [-0.95, 0.98]] as P2[]).map(([a, b]): P2 => [dx + a * k, y + b * k]),
  round(dx + 0.36 * k, y + 1.32 * k, 0.5 * k, 14),
  ([[0.72, 1.42], [1.28, 1.52], [0.84, 1.3]] as P2[]).map(([a, b]): P2 => [dx + a * k, y + b * k]),
  ([[0.72, 1.28], [1.22, 1.12], [0.7, 1.1]] as P2[]).map(([a, b]): P2 => [dx + a * k, y + b * k]),
]
const SHAPES: Readonly<Record<Who | 'mouse', readonly (readonly P2[])[]>> = {
  one: [[[-1.35, 0.3], [1.3, 0.25], [1.75, 0.5], [0.8, 0.85], [-1.1, 0.95], [-1.6, 1.3], [-1.75, 1.3], [-1.6, 0.6]], round(-0.95, 0.38, 0.4), round(1, 0.36, 0.38), ...duckOn(-0.2, 0.6, 0.98)],
  tub: [[[-1.5, 0.45], [1.45, 0.45], [1.85, 1.35], [2.1, 1.45], [2.05, 1.6], [-2.05, 1.6], [-2.1, 1.45], [-1.85, 1.35]], round(-1.15, 0.3, 0.32, 8), round(1.15, 0.3, 0.32, 8),
    [[1.55, 1.5], [1.7, 1.5], [1.7, 2.35], [1.2, 2.35], [1.2, 2.05], [1.32, 2.05], [1.32, 2.22], [1.55, 2.22]], round(-1.2, 1.85, 0.36, 8), round(-0.75, 1.75, 0.28, 8), ...duckOn(0, 1.1)],
  shoe: [[[-1.9, 0.12], [2, 0.12], [2.1, 0.5], [1.6, 0.95], [0.6, 1.15], [0, 1.95], [-1.75, 2.1], [-1.95, 1.2]], [[-1.8, 2], [-1.5, 2.55], [-1.35, 2.5], [-1.5, 2]], [[0.05, 1.8], [0.55, 2.3], [0.62, 2.18], [0.2, 1.62]], ...duckOn(-0.75, 1.55, 0.95)],
  trolley: [[[-1.25, 0.95], [1.05, 1.15], [1.5, 2.1], [-1.5, 2.1]], [[-1.1, 0.5], [1.1, 0.5], [1.1, 0.62], [-1.1, 0.62]], [[-1.15, 0.55], [-1.02, 0.55], [-1.2, 1], [-1.33, 1]], [[-1.45, 2.05], [-1.95, 2.5], [-1.85, 2.6], [-1.35, 2.15]],
    round(-1, 0.25, 0.24, 8), round(1, 0.25, 0.24, 8), [[0.6, 2], [1.35, 2], [1.02, 2.95], [0.93, 2.95]], ...duckOn(-0.3, 1.6, 0.95)],
  cabinet: [[[-1, 0.3], [0.95, 0.3], [0.95, 2.4], [-1, 2.4]], [[0.9, 1.75], [1.75, 1.75], [1.75, 2.2], [0.9, 2.2]], [[-0.95, 0.75], [-1.5, 0.75], [-1.5, 1.2], [-0.95, 1.2]], round(-0.7, 0.18, 0.18, 8), round(0.7, 0.18, 0.18, 8), ...duckOn(-0.05, 2.25, 0.9)],
  // He: a wheel with a piece missing, a pear, a helmet and an ear one knows anywhere.
  mouse: [[[0, 1.02], ...Array.from({ length: 15 }, (_, i): P2 => [Math.cos(0.9 + i * 0.353), 1 + Math.sin(0.9 + i * 0.353)])], [[-0.38, 1.95], [0.32, 1.95], [0.3, 2.6], [-0.22, 2.6]], round(0.08, 2.88, 0.42, 12), round(-0.34, 3.18, 0.32, 12),
    [[0.4, 2.98], [0.86, 2.8], [0.4, 2.66]], [[-0.3, 2.05], [-1.1, 2.2], [-1.4, 2.7], [-1.3, 2.72], [-1, 2.32], [-0.3, 2.2]]],
}
/** Cut into pieces small enough to lie on something round. */
const pieces = new Map<Who | 'mouse', readonly P2[]>()
function cutUp(who: Who | 'mouse'): readonly P2[] {
  const known = pieces.get(who)
  if (known) return known
  const out: P2[] = []
  const split = (a: P2, b: P2, c: P2, deep: number): void => {
    const long = [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1])], most = Math.max(...long)
    if (most < 0.75 || deep > 5) return void out.push(a, b, c)
    const half = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    if (most === long[0]) { const m = half(a, b); split(a, m, c, deep + 1); split(m, b, c, deep + 1) }
    else if (most === long[1]) { const m = half(b, c); split(a, b, m, deep + 1); split(a, m, c, deep + 1) }
    else { const m = half(c, a); split(a, b, m, deep + 1); split(m, b, c, deep + 1) }
  }
  for (const line of SHAPES[who]) { const t = fill(line); for (let i = 0; i < t.length; i += 3) split(t[i]!, t[i + 1]!, t[i + 2]!, 0) }
  pieces.set(who, out)
  return out
}

/** The light that throws them hangs low at the far wall and goes along with each: so his shadow is larger than he is, and lies in the middle of the wall and not at its foot. */
const LAMP = { off: 1.12, low: 1.35 } as const
const DARK: RGB = [0.27, 0.05, 0.035], DIM: RGB = [0.5, 0.115, 0.045], DARK_ON_WHITE: RGB = [0.37, 0.2, 0.15], DIM_ON_WHITE: RGB = [0.68, 0.42, 0.29]

/** One of them on its western wall. `f`: how he stands in there. */
export function shadowOf(s: Sink, who: Who | 'mouse', f: Frame, along: number, bulge: (along: number, high: number) => number): void {
  const at = clamp(along, 0, LONG), r0 = radiusAt(at)
  const floor = sub(f.o, GIANT.o), low = dot(floor, GIANT.y)
  // It comes into the picture and leaves it as he does.
  const there = rise(-1, 2.5, along) * (1 - rise(LONG - 1.5, LONG + 0.5, along))
  if (there <= 0.02) return
  // The rubber squeezes him, and so his shadow, long and thin.
  const thin = 1 + 0.35 * rise(LONG - 13, LONG - 3, along)
  const lamp: V3 = add(add(add(GIANT.o, x, along), z, -r0 * LAMP.off), GIANT.y, low - LAMP.low)
  const all = cutUp(who)
  for (const [k, over, dim] of [[1.07, 0.07, true], [1, 0.12, false]] as const) {
    s.room(all.length)
    for (const [a, up] of all) {
      const p = add(add(add(lamp, x, a * thin * k * there), GIANT.y, LAMP.low + (up / thin - 1.2) * k * there + 1.2), z, r0 * LAMP.off)
      const way = sub(p, lamp)
      // Out to the wall, and once more, for it is thinner or thicker there.
      let t = 1.4
      for (let i = 0; i < 6; i++) {
        const q = add(sub(lamp, GIANT.o), way, t), u = dot(q, x), y = dot(q, GIANT.y), w = dot(q, z), r = Math.hypot(y, w)
        const goal = radiusAt(clamp(u, 0, LONG)) + RUBBER + over + bulge(u, y / r)
        t += (goal - r) / Math.max(1.2, (dot(way, GIANT.y) * y + dot(way, z) * w) / r)
      }
      const q = add(lamp, way, t), d = sub(q, GIANT.o), u = dot(d, x), n = unit(add(d, x, -u))
      const white = STRIPES.some(([p0, p1]) => u >= p0 && u <= p1)
      s.corner(...q, ...n, white ? (dim ? DIM_ON_WHITE : DARK_ON_WHITE) : dim ? DIM : DARK, STUFF.glow)
    }
  }
}

export interface Passing { who: Who | 'mouse'; f: Frame }
/** Everybody's shadow. */
export const shadows = (passing: (s: State) => readonly Passing[]): Actor<null> => ({
  id: 'rally.shadows', at: add(GIANT.o, x, LONG / 2), wakes: 420,
  begin: () => null,
  step() {},
  draw(_me, sink, s) {
    const tip = s.cast[TIP] as Tip | undefined
    const bulge = tip ? swollen(tip, (s.tick - tip.out) / 60) : () => 0
    for (const { who, f } of passing(s)) {
      const { s: at, side } = trackNear(f.o[0], f.o[2], f.o[1]), along = at - TUNNEL.mouth
      if (along < -1.5 || along > LONG + 1 || Math.abs(side) > 7) continue
      shadowOf(sink, who, f, along, bulge)
    }
  },
})
