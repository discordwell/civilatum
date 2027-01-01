import { expect, test } from 'vitest'
import { T } from '../../../roll/tuning'
import { half } from '../dairy'
import { POCKETS, type Face, type Pocket } from './pockets'

const [s, c] = [Math.sin(T.wedge), Math.cos(T.wedge)]
/** As `ballOf` has it in the shader: where the middle of a hole is in the wheel, and how large the ball. */
function ball([u, v, wide, over]: Pocket, face: Face): number[] {
  const up = over * wide, r = wide * Math.hypot(1, over), e = face === 'CUT_B' ? -1 : 1
  return face === 'SIDE' || face === 'BACK' ? [u, v, (face === 'SIDE' ? 1 : -1) * (half + up), r] : [e * s * u - e * c * up, -c * u - s * up, v, r]
}
const near = (a: number[], b: number[]): boolean => a.every((x, i) => Math.abs(x - b[i]!) < 1e-3)

test('a hole that the knife has opened is one ball, seen from the flat side and seen from the cut', () => {
  const sides = (['SIDE', 'BACK'] as const).flatMap((f) => POCKETS[f].map((p) => ball(p, f)))
  for (const f of ['CUT_A', 'CUT_B'] as const) {
    const open = POCKETS[f].filter(([, z, wide]) => Math.abs(z) + wide > half).map((p) => ball(p, f))
    expect(open.length).toBe(2)
    for (const b of open) expect(sides.some((a) => near(a, b)), `${f} ${b}`).toBe(true)
  }
})
test('no hole goes under the wax, where there would be an edge without a rim', () => {
  for (const f of ['SIDE', 'BACK'] as const) for (const [x, y, wide] of POCKETS[f]) expect(Math.hypot(x, y) + wide).toBeLessThan(0.9)
})
