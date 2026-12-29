import { at, box, gold, halfPi, hex, ink, line, metal, orange, puff, sides, white,
  type Frame, type Sink, type View } from './paint'

interface Gull extends View { flap?: number, look?: number, steal?: number, prize?: number }
export function seagull(s: Sink, f: Frame, p: Gull = {}) {
  const { far, flap = 0, look = 0, steal = 0, prize = 0 } = p
  const g = at(f, [0, 0.641 + 0.66 * flap, 0], 0, 0, -steal * 0.43)
  const head = at(g, [0.47 + 0.191 * steal, 0.504 - 0.295 * steal, 0], look)
  puff(s, g, [0.816, 0.44, 0.484], white, far ? 6 : 12)
  puff(s, head, [0.437, 0.438, 0.434], white, far ? 6 : 12)
  puff(s, at(head, [0.481, -0.071, 0]), [0.428, 0.121, 0.138], orange, far ? 5 : 9)
  const bill = at(head, [0.751, -0.15, 0])
  if (!far) {
    puff(s, at(head, [0.463, -0.154, 0], 0, 0, -steal * 0.379), [0.333, 0.063, 0.133], gold)
    puff(s, at(g, [-0.752, 0.098, 0], 0, 0, -0.311), [0.49, 0.093, 0.253], metal)
  }
  for (const k of sides) {
    const wing = at(g, [-0.184, 0.124, k * 0.326], k * (1 - flap) * -0.837, k * (flap * 1.72 - 0.91))
    puff(s, at(wing, [0, 0, k * 0.438]), [0.372, 0.122, 0.631], metal, far ? 5 : 9)
    puff(s, at(wing, [-0.158, 0.015, k * 1.086], -k * 0.449, k * 0.391),
      [0.193, 0.066, 0.451], ink, far ? 4 : 8)
    const eye = at(head, [0.31, 0.063, k * 0.272], -k * 0.724)
    puff(s, eye, [0.064, 0.097, 0.082], ink, far ? 4 : 7)
    if (far) continue
    puff(s, at(eye, [0.048, 0.028, 0]), [0.021, 0.034, 0.027], white, 5, 3)
    box(s, at(eye, [0.029, 0.099, 0], 0, -0.426 * k), [0.053, 0.034, 0.137], ink)
    line(s, g, [0, -0.222, k * 0.177], [-0.066, -0.559, k * 0.177], 0.066, orange)
    puff(s, at(g, [0.026, -0.574, k * 0.177]), [0.191, 0.068, 0.104], orange, 6)
  }
  if (prize) {
    const fry = at(bill, [0, 0.017, 0], 0, 0.311, halfPi)
    box(s, fry, [0.074, 0.078, 0.538], gold)
    box(s, at(fry, [0, 0, 0.514]), [0.079, 0.082, 0.096], hex(0xe42e31))
  }
  return { bill }
}
