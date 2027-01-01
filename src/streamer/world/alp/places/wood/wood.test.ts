import { expect, it } from 'vitest'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { TRUNKS } from './plan'

/** From where, which way, and the key to the side: ten of four thousand who had got in. */
const CAME: readonly (readonly [x: number, z: number, yaw: number, lean: number])[] = [
  [-199.75, -261.25, -2.36, 1], [-199.12, -256.57, 0.39, 1], [-201.03, -261.19, 0.05, 0], [-200.2, -264.5, -0.17, -1], [-280, -231.4, 1.57, 0], [-256, -294.5, 1.57, 0], [-256.93, -293.69, 1.51, 0], [-260.24, -294.28, -2.42, 1],
  [-208.56, -334.09, -0.95, 0], [-236.84, -210.17, -1.79, 1],
]
// A stranger had ridden into a spruce and stood in it, bark all round him (2027-01-01): in the corner between two roots the trunk, solid as it is drawn, let him in.
it('lets nobody into a trunk', () => {
  const w = buildNow(MAPS.alp!), inside: string[] = []
  for (const [x, z, yaw, lean] of CAME) {
    const s = create(w, { ride: 'wheel', at: { at: [x, w.solid.under(x, 130, z)!.y, z], yaw }, seed: 1 })
    s.saves = 99
    for (let i = 0; i < 540; i++) {
      step(w, s, { drive: 1, lean })
      const t = s.fall || s.held ? undefined : TRUNKS.find((o) => Math.hypot(s.ride.at[0] - o.x, s.ride.at[2] - o.z) < o.r * 0.55)
      if (t) { inside.push(`${t.x} ${t.z} after ${i} ticks, from ${x} ${z}`); break }
    }
  }
  expect(inside).toEqual([])
}, 120_000)
