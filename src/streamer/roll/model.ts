import { turned, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { floor, ground, STEEP, tilt } from './course'
import type { Course, Spot } from './types'

// From the way to the world: local +x runs up the way round the axis, +z points out of the Heap, y is up.

export const spotAt = ([turn, out, up]: Spot): V3 => [Math.sin(turn) * out, up, Math.cos(turn) * out]
export const point = (c: Course, x: number, y: number, z = 0): V3 => spotAt([c.shape.bearing(x), c.shape.rad(x) + z, y])
/** Stands on the way at x, z, `h` over it, along a slope of `grade` and tilted with the boards. */
export const place = (c: Course, x: number, h = 0, z = 0, grade = 0): Frame =>
  turned(point(c, x, ground(c, x, z) + h, z), c.shape.bearing(x), Math.atan(tilt(c, x) * STEEP), Math.atan(grade))
/** The same without the tilt, for what stands beside the way. */
export const stand = (c: Course, x: number, h = 0, z = 0, yaw = 0): Frame =>
  turned(point(c, x, floor(c, x) + h, z), c.shape.bearing(x) + yaw)
