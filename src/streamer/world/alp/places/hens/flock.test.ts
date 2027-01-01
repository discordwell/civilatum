import { expect, it } from 'vitest'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { person } from '../../../ride/people'
import type { Wheel } from '../../../types'
import { flockOf } from './flock'
import { FLIGHT, WAY_IN } from './plan'

// They had kept the distance of smaller hens: more than half of the chase they ran with their heads in each other.
it('three hens run after him one behind the other, and not in each other', () => {
  const w = buildNow(MAPS.alp!), [a, b] = [WAY_IN[0]!, WAY_IN[1]!]
  const s = create(w, { seed: 2, ride: 'wheel', at: { at: [a[0], w.solid.under(a[0], 26, a[1])!.y, a[1]], yaw: Math.atan2(a[1] - b[1], b[0] - a[0]) } })
  ;(s.ride as Wheel).v = 4
  const go = person('average', 2, { points: [...WAY_IN.map(([x, z]): [number, number] => [x, z]), ...FLIGHT.map(([x, , z]): [number, number] => [x, z])], leaps: [], loop: false })
  let [chase, mixed] = [0, 0]
  for (let i = 0; i < 3600; i++) {
    step(w, s, go(s))
    const me = flockOf(s)
    if (me?.ended) break
    if (!me?.alarm) continue
    chase++
    const bodies = me.hens.map((h) => [-1.5, -0.5, 0.5, 1.5].map((u) => [h.x + Math.cos(h.yaw) * u, h.y, h.z - Math.sin(h.yaw) * u] as const))
    if (bodies.some((p, i) => bodies.some((q, k) => k < i && p.some((c) => q.some((d) => Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) < 2))))) mixed++
  }
  expect(chase).toBeGreaterThan(300)
  expect(mixed / chase).toBeLessThan(0.2)
}, 60000)
