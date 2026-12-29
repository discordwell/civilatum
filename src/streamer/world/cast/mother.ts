import { at, pink, puff, sides, white, type Frame, type Sink } from './paint'
import { duckling, waddle, type Walk } from './duckling'

export function mother(s: Sink, f: Frame, p: Walk = {}) {
  const body = waddle(s, f, p, false)
  const head = at(body, [0.31, 1.211, 0], p.look ?? 0)
  const bow = at(head, [-0.299, 0.589, 0], 0, 0.268)
  for (const k of sides) puff(s, at(bow, [0, 0, k * 0.228]), [0.121, 0.173, 0.23], pink, p.far ? 4 : 8)
  if (!p.far) puff(s, bow, [0.117, 0.127, 0.137], white)
}
export function duckRow(s: Sink, f: Frame, p: Walk = {}) {
  mother(s, at(f, [3.5, 0, 0]), p)
  for (let i = 1; i <= 5; i++) {
    const late = i === 5
    const g = at(f, [2.743 - i * 1.286 - (late ? 0.367 : 0), 0, 0], late ? -Math.PI * (p.call ?? 0) : 0)
    duckling(s, g, { ...p, look: 0.145, index: i })
  }
}
