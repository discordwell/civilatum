import { add, hex, mul, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { frameOf } from '../../ride/cars'
import { STUFF, type Car, type State, type V3 } from '../../types'
import { hisFrame, huge, sizeOf } from './huge'
import { PLATE } from './lanes'
import { front, KRAFT, PAPER, pen, rect, sheet, stroke, SUN as SUN_PAPER, type Outline, type Point } from './paper'
import { LIGHTS, praise } from './scenes'
import type { Rules } from './state'

// What the game itself puts into the picture: clouds of dust on sticks, and the sign he holds up when he has won.

const BLUE = hex(0x2374de)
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
  const { bug } = s.ride as Car
  if (bug.hole) {
    // The floor is missing here: somebody has selected it.
    const f = { o: [bug.x!, PLATE.top + 0.05, bug.z!] as V3, x: [1, 0, 0] as V3, y: [0, 0, -1] as V3, z: [0, 1, 0] as V3 }
    const h = 4.4
    for (let k = 0; k < 6; k++) for (const [a, b, c, d] of [[1, 0, 0, -1], [1, 0, 0, 1], [0, 1, -1, 0], [0, 1, 1, 0]] as const) {
      const [u, v] = [-h + (k * 2 * h) / 6 + 0.2, -h + ((k + 0.62) * 2 * h) / 6 + 0.2]
      stroke(sink, f, [[a * u + c * h, b * u + d * h], [a * v + c * h, b * v + d * h]], 0.16, BLUE)
    }
  }
  if (r.dark !== null) {
    // Two triangles of yellow paper, held before the lamps.
    const k = ease((s.tick - r.dark - LIGHTS.on + 2) / 14)
    const c = frameOf(s.ride as Car), size = sizeOf(s)
    const level = turned([0, 0, 0], (s.ride as Car).yaw)
    if (k > 0) for (const side of [-1, 1]) {
      // Lying in the air before each lamp: its front looks up, its top goes ahead.
      const f = { o: add(add(add(c.o, c.x, 2.95 * size), c.z, side * 1.1 * size), [0, 1.1 * size, 0]), x: mul(level.y, size), y: mul(level.x, size), z: mul(level.z, -size) }
      sheet(sink, f, [[-0.12, 0], [0.12, 0], [2.1 * k + side * 0.9, 7.4 * k], [-2.1 * k + side * 0.9, 7.4 * k]], 0.05, SUN_PAPER, SUN_PAPER, STUFF.glow)
      if (k > 0.95) pen(sink, front(f, side * 0.66, 5.6, 0.06), 'LIGHT', { high: 0.66, seed: side + 4, long: 1.7 })
    }
  }
  if (!huge(s)) sign(r, sink, s)
}

/** What he holds up when he has won. In front of a car as large as a house it is a part of him, or one would see the car through it. */
export function sign(r: Rules, sink: Sink, s: State): void {
  if (r.scene !== 'won') return
  const t = s.tick - r.since
  const up = ease((t - 40) / 18) + Math.sin(clamp((t - 58) / 20) * Math.PI) * 0.06
  if (up <= 0) return
  const c = hisFrame(s)
  const f = turned(add(add(c.o, c.x, 0.1), [0, 0.9 + up * 2.75, 0]), (s.ride as Car).yaw, 0, 0.06 + Math.sin(t / 23) * 0.02)
  sheet(sink, f, rect(4.6, 2.5), 0.1)
  const [win, sure] = praise(r).split('\n')
  pen(sink, front(f, 0, 1.75, 0.1), win!, { high: 0.72, seed: 2 })
  pen(sink, front(f, 0, 1.02, 0.1), sure!, { high: 0.4, seed: 3 })
  pen(sink, front(f, 0.1, 0.42, 0.1), `${(r.time / 60).toFixed(2)}`, { high: 0.44, seed: 4 })
  stroke(sink, front(f, 0, 0, 0.1), [[-0.62, 0.12], [0.8, 0.16]], 0.03)
}
