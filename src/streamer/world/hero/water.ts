import { along, atIn, dirIn, Sink as Mesh, stamp, tube as pipe, turned } from '../../deadwatch/ending/mesh'
import { clamp, mix } from '../../roll/math'
import { puff, sides, tau } from '../../roll/props/kit'
import { crook, PINK } from '../places/coast/bird'
import { SEA } from '../ride/tuning'
import type { Frame, Sink, State, V3, Wheel } from '../types'

const head = new Mesh()
const FEATHER = [0.89, 0.12, 0.46] as const, TAIL = Math.PI / 2

/** A swimming ring, flat on the water even while the wheel turns and leans. It is a flamingo, of course, with the face of all the others. */
export function buoy(m: Sink, road: Frame, r: Wheel, tick: number) {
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
    for (let j = 0; j < across; j++) {
      const k = (j + 1) % across
      for (const { p, normal } of [prev[j], prev[k], cur[j], cur[j], prev[k], cur[k]])
        m.corner(...p, ...normal, PINK, 1)
    }
    prev = cur
  }
  // The neck comes up as the air goes in, and nods a little with the waves.
  const R = r.radius * air
  if (air < 0.1) return
  const top = (draft + 0.07) * r.radius
  const p = (x: number, y: number, z = 0): V3 => atIn(road, [center * r.radius + x * R, top + y * R, z * R])
  const nod = 0.07 * Math.sin(tick / 23)
  pipe(m, along([p(-0.02, 0.05), p(0.3, 0.32), p(0.44, 0.66), p(0.3 + nod * 0.4, 1.02)], (u) => (0.27 - u * 0.12) * R, road.z), { c: PINK, stuff: 1, segs: 9, caps: false })
  if (!head.n) crook(head)
  stamp(m, head, turned(p(0.3 + nod * 0.4, 1), r.yaw, 0, -nod), 1.32 * R)
  // On each side a wing of three feathers, as the mould has pressed it, and a tail.
  const out = (a: number, side: number, far: number, y: number): V3 => atIn(road, [-Math.sin(a) * far * r.radius, top + y * R, Math.cos(a) * far * side * r.radius])
  for (const side of sides) for (const [k, long] of [0.62, 0.52, 0.4].entries()) {
    const y = 0.27 - k * 0.13, a = 0.1 + k * 0.05
    puff(m, turned(out(a, side, center + 0.16 + k * 0.07, y), r.yaw + side * a, 0, -0.16), [long * R, 0.085 * R, 0.12 * R], FEATHER, 7, 1, 4)
  }
  pipe(m, along([out(TAIL, 1, center, 0.08), out(TAIL, 1, center + 0.3, 0.36), out(TAIL, 1, center + 0.5, 0.86)], (u) => (0.3 - u * 0.28) * R, road.z), { c: PINK, stuff: 1, segs: 7, caps: false })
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
