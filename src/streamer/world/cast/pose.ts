import { dot, sub, within, type Frame, type V3 } from '../../deadwatch/ending/mesh'

export interface Gaze {
  look?: number
  target?: V3
}

// A point in the caller's space, even when riding on a banked car.
export function aim(f: Frame, p: Gaze) {
  if (!p.target) return { yaw: p.look ?? 0, pitch: 0 }
  const d = sub(p.target, f.o), x = dot(d, f.x), z = dot(d, f.z)
  const r = Math.hypot(x, z)
  return { yaw: r < 1e-6 ? 0 : Math.atan2(-z, x), pitch: Math.atan2(dot(d, f.y), r) }
}

export interface Crown { crown: Frame }
export function headOf(who: Crown | readonly Crown[], index = 0): Frame {
  return 'crown' in who ? who.crown : who[index].crown
}

// stamp scales the positions, but a hat needs unit axes even on a squashed duck.
export function mounted(f: Frame, local: Frame, [x, y, z]: V3) {
  const [a, b, c] = local.o
  return within(f, { ...local, o: [a * x, b * y, c * z] })
}
export function localPoint(f: Frame, point: V3, [x, y, z]: V3 = [1, 1, 1]): V3 {
  const d = sub(point, f.o)
  return [dot(d, f.x) / x, dot(d, f.y) / y, dot(d, f.z) / z]
}
