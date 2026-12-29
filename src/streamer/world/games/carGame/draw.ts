import { add, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { frameOf } from '../../ride/cars'
import { STUFF, type Car, type State } from '../../types'
import { front, KRAFT, PAPER, pen, rect, sheet, stroke, SUN as SUN_PAPER, type Outline, type Point } from './paper'
import { praise, type Rules } from './rules'

// What the game itself puts into the picture: clouds of dust on sticks, and the sign he holds up when he has won.

const DUST: Outline = [[-1.9, 1.4], [-1, 1.05], [0.2, 1.2], [1.2, 1], [2, 1.5], [2.3, 2.3], [1.7, 2.9], [1, 2.8], [0.6, 3.5], [-0.4, 3.6], [-0.9, 3], [-1.7, 3.1], [-2.3, 2.3]]

export function draw(r: Rules, sink: Sink, s: State): void {
  for (const { at, tick, size } of r.dust) {
    const t = (s.tick - tick) / 60
    if (t < 0) continue
    const k = ease(t * 7) * (1 - ease((t - 1.1) / 0.35))
    if (k <= 0) continue
    // Held up from below, and shaken, by nobody.
    const f = turned(add(at, [0, (k - 1) * 3.4, 0]), Math.PI + Math.sin(t * 9 + at[2]) * 0.14, 0, Math.sin(t * 13 + at[0]) * 0.1)
    const g = { ...f, x: f.x.map((v) => v * size) as never, y: f.y.map((v) => v * size) as never, z: f.z.map((v) => v * size) as never }
    sheet(sink, g, DUST, 0.12, PAPER, PAPER, STUFF.paper)
    pen(sink, front(g, 0, 2.2, 0.12), 'DUST', { high: 0.95 * size, seed: 3 })
    stroke(sink, front(g, 0, 0, 0.1), [[0, 0], [0.05, 1.3]], 0.08, KRAFT)
  }
  if (r.dark !== null) {
    // Two triangles of yellow paper, held before the lamps.
    const k = ease((s.tick - r.dark - 42) / 14)
    const c = frameOf(s.ride as Car)
    if (k > 0) for (const side of [-1, 1]) {
      const f = turned(add(add(add(c.o, c.x, 2.95), c.z, side * 0.95), [0, 1.25, 0]), (s.ride as Car).yaw - side * 0.1, side * 0.05, Math.PI / 2 - 0.12)
      sheet(sink, f, [[-0.1, 0], [0.1, 0], [1.5 * k, -6.4 * k], [-1.5 * k, -6.4 * k]].map(([x, y]): Point => [x!, -y!]), 0.05, SUN_PAPER, SUN_PAPER, STUFF.glow)
      if (k > 0.9) pen(sink, { ...front(f, 0, 4.7, 0.06) }, 'LIGHT', { high: 0.72, seed: side + 4 })
    }
  }
  if (r.scene === 'won') {
    const t = s.tick - r.since
    const up = ease((t - 40) / 18) + Math.sin(clamp((t - 58) / 20) * Math.PI) * 0.06
    if (up <= 0) return
    const c = frameOf(s.ride as Car)
    const f = turned(add(add(c.o, c.x, 0.1), [0, 0.9 + up * 2.75, 0]), (s.ride as Car).yaw, 0, 0.06 + Math.sin(t / 23) * 0.02)
    sheet(sink, f, rect(4.6, 2.5), 0.1)
    const [win, sure] = praise(r).split('\n')
    pen(sink, front(f, 0, 1.75, 0.1), win!, { high: 0.72, seed: 2 })
    pen(sink, front(f, 0, 1.02, 0.1), sure!, { high: 0.4, seed: 3 })
    pen(sink, front(f, 0.1, 0.42, 0.1), `${(r.time / 60).toFixed(2)}`, { high: 0.44, seed: 4 })
    stroke(sink, front(f, 0, 0, 0.1), [[-0.62, 0.12], [0.8, 0.16]], 0.03)
  }
}
