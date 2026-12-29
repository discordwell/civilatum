import { Sink as Buffer, stamp, WORLD } from '../../deadwatch/ending/mesh'
import { localPoint, mounted } from './pose'
import { at, pink, puff, sides, white, type Frame, type Sink, type V3 } from './paint'
import { duckling, waddle, type Walk } from './duckling'

const bird = new Buffer()
export function mother(s: Sink, f: Frame, p: Walk = {}) {
  const flat = p.flat ?? 0
  const scale: V3 = [1 + 0.33 * flat, 1 - 0.94 * flat, 1 + 0.42 * flat]
  bird.clear()
  const { head, crown } = waddle(bird, WORLD, { ...p, target: p.target && localPoint(f, p.target, scale) }, false)
  const bow = at(head, [-0.299, 0.589, 0], 0, 0.268)
  for (const k of sides) puff(bird, at(bow, [0, 0, k * 0.228]), [0.121, 0.173, 0.23], pink, p.far ? 4 : 8)
  if (!p.far) puff(bird, bow, [0.117, 0.127, 0.137], white)
  stamp(s, bird, f, scale)
  return { crown: mounted(f, crown, scale) }
}

export function starterDuck(s: Sink, f: Frame, p: Walk & { push?: number } = {}) {
  const push = p.push ?? 0
  const g = at(f, [0.42 * push, 0.066, 0], 0, 0, -0.487 * push)
  return waddle(s, g, { ...p, call: push * 0.31 }, false)
}
export function duckRow(s: Sink, f: Frame, p: Walk = {}) {
  const line = [mother(s, at(f, [3.5, 0, 0]), p)]
  for (let i = 1; i <= 5; i++) {
    const late = i === 5
    const g = at(f, [2.743 - i * 1.286 - (late ? 0.367 : 0), 0, 0], late ? -Math.PI * (p.call ?? 0) : 0)
    line.push(duckling(s, g, { ...p, look: 0.145, index: i }))
  }
  return line
}
