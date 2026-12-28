// The cones on the street: they stand until the wheel comes, and then they fly.
import { placeAt } from './course'
import { floorUnder, note, rand, wheelAt } from './state'
import { LEAN, TICK, WHEEL } from './tuning'
import type { RollState } from './types'

export function cones(s: RollState): void {
  if (!s.cones.some((c) => c.up || c.va !== 0)) return
  const w = wheelAt(s)
  for (const c of s.cones) {
    if (c.up) {
      if (s.fall || Math.abs(w.z - c.z) > 1.2 || Math.abs(w.x - c.x) > 0.95 || w.y - 1 > c.y + 0.62) continue
      const v = s.u * placeAt(s.s).tx
      Object.assign(c, {
        up: false,
        vx: v * 1.25 + (rand(s) - 0.5),
        vy: 3.4 + 2 * rand(s),
        vz: 0.6 + 2.6 * rand(s),
        va: -v * 1.4 - 2 + 4 * rand(s),
      })
      if (s.ground) {
        s.leanV += LEAN.cone * s.u
        s.u *= 0.8
      }
      note(s, 'cone', 1, Math.abs(v), c)
      continue
    }
    if (c.va === 0) continue
    c.vy -= WHEEL.gravity * TICK
    c.x += c.vx * TICK
    c.y += c.vy * TICK
    c.z += c.vz * TICK
    c.a += c.va * TICK
    const floor = floorUnder(c.x, c.z)
    if (c.y > floor + 0.18 || c.vy > 0) continue
    c.y = floor + 0.18
    if (Math.abs(c.vy) < 1.6)
      Object.assign(c, { vx: 0, vy: 0, vz: 0, va: 0, a: Math.sign(c.a || 1) * (Math.PI / 2 + 0.2) })
    else Object.assign(c, { vx: c.vx * 0.55, vy: -c.vy * 0.4, vz: c.vz * 0.55, va: c.va * 0.6 })
  }
}
