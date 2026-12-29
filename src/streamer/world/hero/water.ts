import { atIn, dirIn, turned } from '../../deadwatch/ending/mesh'
import { clamp, mix } from '../../roll/math'
import { red, tau, white } from '../../roll/props/kit'
import { SEA } from '../ride/tuning'
import type { Frame, Sink, State, V3, Wheel } from '../types'

/** A striped inner tube, flat on the water even while the wheel turns and leans. */
export function buoy(m: Sink, road: Frame, r: Wheel) {
  const air = clamp(r.ring ?? 0)
  const draft = mix(SEA.draft, SEA.ring, air)
  const tube = 0.042 + air * 0.276
  const center = 1.07 + tube
  const n = 48, across = 10
  const point = (i: number, j: number) => {
    const a = tau * i / n, b = tau * j / across
    const u = Math.cos(a), v = Math.sin(a), c = Math.cos(b), h = Math.sin(b)
    const d = (center + c * tube) * r.radius
    const y = (draft + 0.07 + tube * h) * r.radius
    const p = atIn(road, [d * u, y, d * v])
    const normal = dirIn(road, [c * u, h, c * v])
    return { p, normal }
  }
  m.room(n * across * 6)
  let prev = Array.from({ length: across }, (_, j) => point(0, j))
  for (let i = 1; i <= n; i++) {
    const cur = Array.from({ length: across }, (_, j) => point(i, j))
    const colour = (i - 1) % 12 < 8 ? red : white
    for (let j = 0; j < across; j++) {
      const k = (j + 1) % across
      for (const { p, normal } of [prev[j], prev[k], cur[j], cur[j], prev[k], cur[k]])
        m.corner(...p, ...normal, colour, 1)
    }
    prev = cur
  }
}

/** Lay each out behind him like ducklings. The waterline follows the draft as the ring fills. */
export function swimming(s: State, r: Wheel, i: number, k: number, tall: number, trail: number): Frame {
  const a = s.tick / 16 - i * 0.93
  const side = 0.18 * Math.sin(a) + 0.25 * Math.sin(i * 0.67)
  const back = (r.ring ? 1.71 : 1.04) * r.radius + trail
  const depth = mix(SEA.draft, SEA.ring, r.ring ?? 0) * r.radius
  const y = depth + 0.028 * Math.cos(a) - Math.min(0.083, tall * k * 0.26)
  const o: V3 = atIn(turned(r.at, r.yaw), [-back, y, side])
  return turned(o, r.yaw + 0.4 * Math.sin(i * 2), 0.19 * Math.cos(a), 0.15 * Math.sin(a))
}
