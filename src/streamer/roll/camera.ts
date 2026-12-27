import { dot, turned, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { clamp, ease, floor, mix } from './course'
import { lane, point, radius } from './model'
import type { State } from './engine'

function ortho(f: Frame, width: number, height: number, depth: number, dx = 0, dy = 0) {
  const { x, y, z, o } = f
  const a = 2 / width, b = 2 / height, c = -2 / depth
  return new Float32Array([
    x[0] * a, y[0] * b, z[0] * c, 0,
    x[1] * a, y[1] * b, z[1] * c, 0,
    x[2] * a, y[2] * b, z[2] * c, 0,
    dx - dot(o, x) * a, dy - dot(o, y) * b, -dot(o, z) * c, 1,
  ])
}

export function camera(s: State, aspect: number) {
  const moving = ease(s.x / 4) * (1 - ease((s.x - 169) / 5))
  const fall = s.fall?.time ?? 0
  const wide = Math.sin(fall * Math.PI)
  const x = s.x
  const y = mix(floor(x), s.height, s.fall ? 0.95 : 0.54)
  const o = point(x, y, lane(s) * (0.35 + wide * 0.49))
  const yaw = x / radius
  const view = turned(o, yaw + mix(0.22, -0.4, moving), -mix(0.22, 0.37, moving))
  const light = turned(o, yaw - 0.88, -0.96)
  const size = Math.max(10.5 / aspect, 6.35) + 2.75 * moving + wide * 2.36 + 0.39 * ease((x - 169) / 5)
  const jolt = 0.06 * clamp(1 - (s.tick - s.landed) / 10)
  const aim: V3 = point(x, s.height, lane(s))
  return {
    vp: ortho(view, size * aspect, size, 64, -0.27 - 0.09 * moving + wide * 0.24, -0.41 - jolt + wide * 0.207),
    view, sun: ortho(light, 21, 21, 62), eye: view.z, key: light.z, aim,
  }
}
