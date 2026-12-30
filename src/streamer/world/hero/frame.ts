import { add, atIn, cross, dot, FLOATS, len, mul, Sink, sub, turned, unit, within, WORLD } from '../../deadwatch/ending/mesh'
import { bodyOf, headOf } from '../../roll/mouse'
import type { Pose } from '../../roll/pose'
import type { Frame, Shot, Tumbler, V3 } from '../types'

export const size = 0.65
export const zero = WORLD.o
/** The plane of his steering wheel, seen from the seat: y out of it and away from him, x down, z to his right. */
const COLUMN = turned(zero, 0, 0, -Math.PI / 2 - 0.51)
/** How far the rim has turned, in radians; and his hands, who go along for 40 degrees: from there on it runs through them. */
const turns = (steer: number) => steer * 1.5
const HANDS = 0.7
export const rimOf = (steer: number) => within(COLUMN, turned(zero, turns(steer)))
/** Where on the rim a hand is, as a direction from its middle (at a quarter to three, a little above), and how it lies there: fingers over it and round it, thumb up. */
export function gripOf(steer: number, d: number): Frame {
  const { x, z } = turned(zero, Math.max(-HANDS, Math.min(HANDS, turns(steer))))
  const out = unit(add(mul(z, d * Math.cos(0.14)), x, -Math.sin(0.14))), away = WORLD.y
  const fingers = add(mul(out, 0.6), away, 0.8), back = add(mul(out, 0.8), away, -0.6)
  return within(COLUMN, { o: out, x: fingers, y: back, z: cross(fingers, back) })
}
export const scale = (f: Frame, k: number): Frame =>
  ({ o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) })

/** His head sits on a neck: it nods and tilts about its foot and not about its own middle, or looking up his throat becomes a post. */
const NECK = 0.34
export function headOn(foot: Frame, p: Pose): Frame {
  const head = headOf(foot, p), chest = bodyOf(foot, p)
  return { ...head, o: add(add(head.o, head.y, NECK), chest.y, -NECK) }
}

/** Rigid pieces are drawn once. Keep only the portion of the scratch Sink that was filled. */
export function part(draw: (s: Sink) => void, s = new Sink()) {
  draw(s)
  s.data = s.data.slice(0, s.n)
  return s
}

export function ground(at: V3, yaw: number, up: V3): Frame {
  const flat = turned(at, yaw)
  const y = len(up) > 0.001 ? unit(up) : flat.y
  const right = cross(flat.x, y)
  const z = unit(len(right) < 0.001 ? cross(flat.y, y) : right)
  return { o: at, x: cross(y, z), y, z }
}

export function tumbling({ at, q: [i, j, k, w] }: Tumbler): Frame {
  const a = 2 / (i * i + j * j + k * k + w * w || 1)
  return {
    o: at,
    x: [1 - a * (j * j + k * k), a * (i * j + k * w), a * (i * k - j * w)],
    y: [a * (i * j - k * w), 1 - a * (i * i + k * k), a * (j * k + i * w)],
    z: [a * (i * k + j * w), a * (j * k - i * w), 1 - a * (i * i + j * j)],
  }
}

/** Viewer's bearing in the mouse's frame. Keep the turn on the same shoulder at dead aft. */
export function bearing(f: Frame, shot: Shot) {
  const d = unit(sub(shot.at, atIn(f, [0, 0.75, 0])))
  const z = dot(f.z, d)
  return Math.atan2(Math.abs(z) < 0.03 ? -0.03 : -z, dot(f.x, d))
}

export function relative(f: Frame, point: V3): V3 {
  const d = sub(point, f.o)
  const k = dot(f.x, f.x)
  return [dot(d, f.x) / k, dot(d, f.y) / k, dot(d, f.z) / k]
}

/** All that was written since `from` becomes longer, higher and wider by these, along the axes of a frame: he and his car in the tip of the giant cone. */
export function squash(sink: Sink, from: number, { o, x, y, z }: Frame, [long, high, wide]: V3): void {
  const d = sink.data
  for (let i = from; i < sink.n; i += FLOATS) {
    const [a, b, c] = [d[i]! - o[0], d[i + 1]! - o[1], d[i + 2]! - o[2]]
    const u = (a * x[0] + b * x[1] + c * x[2]) * (long - 1), v = (a * y[0] + b * y[1] + c * y[2]) * (high - 1)
    const w = (a * z[0] + b * z[1] + c * z[2]) * (wide - 1)
    for (let k = 0; k < 3; k++) d[i + k]! += x[k]! * u + y[k]! * v + z[k]! * w
  }
}
