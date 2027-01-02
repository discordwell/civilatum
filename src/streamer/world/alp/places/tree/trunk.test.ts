import { expect, it } from 'vitest'
import { axis, FOOT, HOLE, HOLLOW, PEEP, type V3 } from './plan'
import { trunk } from './trunk'
import { backOf } from './vine'

const land = (): number => FOOT[1]
/** How far from the middle of the trunk its outermost wood stands, looking in from `round` at a height; 0: there is none, and one looks right into it. */
function wood(at: Float32Array, order: Uint32Array, h: number): (round: number) => number {
  const [ox, y, oz] = axis(h), cuts: (readonly [number, number, number, number])[] = []
  for (let t = 0; t < order.length; t += 3) {
    const p = [0, 1, 2].map((k) => [0, 1, 2].map((a) => at[order[t + k]! * 3 + a]!) as unknown as V3), on: number[] = []
    for (let k = 0; k < 3; k++) { const [a, b] = [p[k]!, p[(k + 1) % 3]!]; if (a[1] < y !== b[1] < y) { const u = (y - a[1]) / (b[1] - a[1]); on.push(a[0] + (b[0] - a[0]) * u - ox, a[2] + (b[2] - a[2]) * u - oz) } }
    if (on.length === 4) cuts.push(on as unknown as [number, number, number, number])
  }
  return (round) => {
    const c = Math.cos((round * Math.PI) / 180), s = Math.sin((round * Math.PI) / 180)
    let far = 0
    for (const [x1, z1, x2, z2] of cuts) { const a = x1 * s - z1 * c, b = x2 * s - z2 * c; if (a < 0 !== b < 0) { const u = a / (a - b); far = Math.max(far, (x1 + (x2 - x1) * u) * c + (z1 + (z2 - z1) * u) * s) } }
    return far
  }
}

// Beside the hollow the wall was gone: the room in the trunk stood upright in there and the trunk leans, and he laughed before a torn black hole (two art directors, 2027-01-02).
it('has no hole beside its hollow but those somebody has made', () => {
  const grows = trunk(land, backOf(land))
  let step = grows.next()
  while (!step.done) step = grows.next()
  const { at, order } = step.value, torn: string[] = []
  for (let h = 1; h < 8.5; h += 0.5) {
    const far = wood(at, order, h)
    for (let round = 0; round < 360; round += 5) {
      // (Each of them with the lip round it.)
      if ([HOLLOW, PEEP, HOLE].some((o) => Math.hypot((h - o.h) / (o.high + 0.7), Math.atan2(Math.sin(((round - o.round) * Math.PI) / 180), Math.cos(((round - o.round) * Math.PI) / 180)) * 3.4 / (o.wide + 0.9)) < 1)) continue
      if (far(round) < 1) torn.push(`${h} m up, at ${round} degrees: ${far(round).toFixed(2)}`)
    }
  }
  expect(torn).toEqual([])
})
