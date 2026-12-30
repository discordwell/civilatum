import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { fleshed } from '../cast/craft/flesh'
import { hats } from './index'

// A hat balances on a point, sometimes as small as the end of the lightning bolt. A flat brim or the
// face of a box can span that point without having a vertex there. Intersect the axis with each face.
// They are sculpted, so a foot may be a hair above the ground; the tower sinks each two centimetres into the one below it (hero/hats.ts), and nobody sees less.
function contacts(s: Sink, height: number) {
  const d = s.data
  let overhang = 0, foot = Infinity, roof = -Infinity
  for (let i = 0; i < s.n; i += FLOATS) overhang = Math.max(overhang, -d[i + 1], d[i + 1] - height)
  const area = (i: number, j: number) => d[i] * d[j + 2] - d[j] * d[i + 2]
  for (let i = 0; i < s.n; i += 3 * FLOATS) {
    const j = i + FLOATS, k = j + FLOATS
    const a = area(j, k), b = area(k, i), c = area(i, j)
    const sum = a + b + c
    if (Math.abs(sum) < 1e-10 || Math.min(a / sum, b / sum, c / sum) < -1e-6) continue
    const y = (a * d[i + 1] + b * d[j + 1] + c * d[k + 1]) / sum
    foot = Math.min(foot, y)
    roof = Math.max(roof, y)
  }
  return Math.max(overhang, Math.abs(foot), Math.abs(height - roof))
}

it('every hat meets the next at its stated height, even when the moving parts are out', () => {
  const s = new Sink()
  for (const hat of hats) for (const u of [0, 0.33, 0.67, 1]) {
    s.clear()
    if (!u) hat.draw(s)
    else hat.draw(s, u * 2.4, { speed: u * 18, lean: 2 * u - 1, turn: 5 * u, squeak: u, thunk: u })
    expect(contacts(fleshed(s, 2), hat.tall), hat.id).toBeLessThan(0.02)
  }
})
