import { turned, type V3 } from '../deadwatch/ending/mesh'
import type { State } from './engine'
import { ease, floor, inside } from './course'

export const radius = 12

// Local +x rolls clockwise round the pile, +z points out of it. The whole set is solid in world space.
export function point(x: number, y: number, z = 0): V3 {
  const a = x / radius
  return [Math.sin(a) * (radius + z), y, Math.cos(a) * (radius + z)]
}
export const place = (x: number, h = 0, z = 0, grade = 0) =>
  turned(point(x, floor(x) + h, z), x / radius, 0, Math.atan(grade))

// Both paths have their own centreline. Blend across during the high arc above the cars.
export function lane(s: State) {
  const over = s.high ? 1 : s.air ? ease((s.height - floor(s.x) - 2) / 0.55) : 0
  return s.z + inside(s.x) * over * ease((s.x - 94.35) / 2.9)
}
