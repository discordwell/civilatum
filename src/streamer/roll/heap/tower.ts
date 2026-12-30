import type { Sink } from '../../deadwatch/ending/mesh'
import { courseOf } from '../course'
import { ease } from '../math'
import { publishButton, greenPad } from '../props/summit'
import { Distant } from '../props/kit'
import { door, ladder, surfboard, towerSign } from '../props/tower'
import { at } from '../toys'
import { STUFF, type Course, type Look, type State, type Thing } from '../types'
import { lying, slab, type Part } from './draw'
import { fit, model, put, toy } from './fit'

const boards = { door: [door, 0.29], ladder: [ladder, 0.332], sign: [towerSign, 0.26],
  surf: [surfboard, 0.25] } as const
const pairs = new Map<Thing, Float32Array[]>()

export function press(s: State, look: Look) {
  if (s.pressed === null) return 0
  const age = (s.tick - s.pressed) / 60
  return ease(age / 0.14) * (look.lit ? 1 : 1 - ease((age - 0.7) / 0.14))
}

function board(c: Course, t: Thing, bend: number) {
  const [make, height] = boards[t.look as keyof typeof boards]
  return fit(c, t.x + t.long / 2, model(make), (x, y, z) => {
    const u = x / 2.7, dx = u * t.long / 2
    const curl = t.look === 'surf' ? 0.21 * u ** 4 : 0
    const bow = 0.13 * ease((t.long / 2 - Math.abs(dx)) / 1.2)
    // Flatten the decorative panels. They still catch light, without throwing him off at the edges.
    const face = t.look === 'door' && y < 0.35 ? 0.268 + (y - 0.268) * (y < 0.268 ? 1 : 0.56) : y
    return [dx, face - height - curl - bow * bend, z]
  })
}

export const tower: Part = {
  id: 'tower',
  way(m, c, a, b) {
    // Narrow joints between the four boards.
    const cuts = c.things.filter(t => t.kind === 'board')
    let start = a
    for (const t of cuts) {
      if (t.x >= b || t.x + t.long <= a) continue
      if (start < t.x) slab(m, c, start, t.x, -1.19, 1.19, 0, 0.24, 0x4b5066, undefined, STUFF.metal)
      start = t.x + t.long
    }
    if (start < b && start < 255.7) slab(m, c, start, b, -1.19, 1.19, 0, 0.24, 0x4b5066, undefined, STUFF.metal)
  },
  things: {
    board: { rests: (l, s, t) => s.tick - l.hit > 102 && (s.x < t.x || s.x > t.x + t.long), draw(m, _f, t, l, s) {
      const c = courseOf(s)
      let p = pairs.get(t)
      if (!p) pairs.set(t, p = [board(c, t, 0), board(c, t, 1)])
      const dist = Math.min(s.x - t.x, t.x + t.long - s.x)
      const on = !s.fall && !s.air && dist >= 0
      const age = (s.tick - l.hit) / 60
      const bend = on ? 1 : ease(1 + dist / 0.74) * (1 - ease(age / 1.7))
      put(m, p[0], p[1], bend)
    } },
    // Only what it lies on: one can press it from the island too (world/places/heap/awake.ts).
    button: { still: true, draw(m, f) {
      toy(m, model(greenPad, m instanceof Distant), at(f, [0, -0.82, 0]), [0.62, 0.75, 0.72])
    } },
  },
}

const caps = new Map<string, Float32Array>()
const cap = (lit: boolean, down: 0 | 1, distant: boolean): Float32Array => {
  const key = `${lit} ${down} ${distant}`
  let mesh = caps.get(key)
  if (!mesh) caps.set(key, mesh = model(q => publishButton(q, undefined, +lit, down), distant))
  return mesh
}
/** The button at the end of the way, so far down, 0 to 1. */
export function button(m: Sink, c: Course, lit: boolean, down: number, distant: boolean) {
  const t = c.things.find(k => k.kind === 'button')!
  const f = at(lying(c, t.x + t.long / 2, 0, t.z), [0, -0.33, 0])
  const [a, b] = [cap(lit, 0, distant), cap(lit, 1, distant)]
  toy(m, down === 0 ? a : down === 1 ? b : model(q => put(q, a, b, down), distant), f, 0.65)
}
