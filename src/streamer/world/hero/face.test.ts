import { expect, it } from 'vitest'
import { cross, dot, FLOATS, len, mul, Sink, sub, unit } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { create, step } from '../ride/engine'
import { eyeOf } from '../ride/eye'
import { park } from '../ride/park'
import type { Eye, Input, State, V3, Wheel } from '../types'
import { MARK, STEP } from './bones'
import { shot } from './demo'
import { wheel } from './wheel'

// After a save he turns round and laughs, and that is the picture people take. What one sees of it hangs on three things that do not know of each other: how he leans (ride/), where the
// eye is (ride/eye.ts), and how he holds himself (wheel.ts). To the left one had looked up under his chin, with his tail before his belly and a paw in his face (2026-12-30).

const field = buildNow({ ...park, id: 'field', half: 200, sea: null, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build: undefined, start: { at: [0, 0, 0], yaw: 0 } })

/** How high over the middle of his face the eye is, in radians as he sees it; and how near to that middle a paw or the tail comes that is before it, in heads. */
function face(s: State, e: Eye): { high: number; near: number } {
  const m = new Sink()
  wheel(m, s, s.ride as Wheel, field, { ...shot, ...e })
  const at = (c: number): V3 => [m.data[c * FLOATS]!, m.data[c * FLOATS + 1]!, m.data[c * FLOATS + 2]!]
  let first = 0
  while (Math.abs(m.data[first * FLOATS + 9]! - MARK) > 0.01) first++
  // The bones in the order of rig.ts: head, helmet, ears, chest, two palms, two soles, twelve parts of the limbs, and the tail.
  const o = (bone: number): V3 => at(first + bone * 6)
  const up = mul(sub(at(first + 3), o(0)), 1 / STEP), ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), over = cross(right, ahead)
  const seen = (p: V3): readonly [number, number, number] => { const d = sub(p, e.at), far = dot(d, ahead); return [dot(d, right) / far, dot(d, over) / far, far] }
  const [x, y, far] = seen(o(0)), size = len(up)
  const near = [5, 6, ...Array.from({ length: 19 }, (_, i) => 21 + i)].map((b) => seen(o(b))).filter(([, , f]) => f < far).map(([a, b]) => (Math.hypot(a - x, b - y) * far) / size)
  return { high: Math.asin(dot(unit(up), unit(sub(e.at, o(0))))), near: Math.min(9, ...near) }
}

it('looks into the eye after a save, to either side, with the key held or let go, and nothing is before his face', () => {
  for (const side of [1, -1]) for (const after of [-side, 0]) {
    const s = create(field, { seed: 1, ride: 'wheel', at: field.map.start })
    const r = (): Wheel => s.ride as Wheel
    const go = (n: number, key: Input, until = () => false): void => { for (let i = 0; i < n && !until(); i++) { step(field, s, key); eyeOf(field, s) } }
    go(150, { drive: 1 })
    go(600, { drive: 1, lean: side }, () => r().danger > 0.6)
    go(66, { drive: 1, lean: -side })
    for (let i = 0; i < 36; i++) {
      go(1, { drive: 1, lean: after })
      const { high, near } = face(s, eyeOf(field, s)), when = `saved from ${side}, then ${after}, picture ${i}: he looks ${r().body?.look}`
      if ((r().body?.look ?? 0) < 0.8 || r().danger) continue
      expect(high, when).toBeGreaterThan(-0.35)
      expect(near, when).toBeGreaterThan(0.6)
    }
    expect(r().body?.look, 'he turns round').toBeGreaterThan(0.5)
  }
})
