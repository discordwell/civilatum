import { at, gold, hex, ink, lathe, line, oak, pink, puff, red, sides, tau, white, type Frame, type Sink } from './paint'
import { aim } from './pose'
import { exit, type FamilyPose } from './doll'

const fur = hex(0xcb682a)
export function dog(s: Sink, f: Frame, p: FamilyPose = {}) {
  const { out = 0, lean = 0, sleep = 0, point = 0, wave = 0, far, scream = 0, step = 0, run = 0,
    carry = 0, getOut = 0 } = p
  const talk = Math.max(scream, p.talk ?? 0), stride = Math.sin(step * tau) * run
  const g = at(exit(f, getOut), [0, 0.084 + Math.abs(stride) * 0.162, out * 0.892], -0.852 * out, lean + out * 0.57)
  const root = at(g, [0.097, 1.348, 0])
  const { yaw, pitch } = aim(root, p)
  const head = at(root, [0, 0, 0], yaw, 0.24 * sleep + 0.177 * point, talk * 0.164 - sleep * 0.563 + pitch)
  const frames = { head, crown: at(head, [0, 0.597, 0]), load: at(g, [0.063, 2.137, 0]) }
  const n = far ? 6 : 10
  puff(s, at(g, [0, 0.521, 0]), [0.492, 0.65, 0.474], fur, n)
  puff(s, head, [0.642, 0.619, 0.67], fur, far ? 7 : 14)
  for (const k of sides) {
    const ear = at(head, [-0.25, 0.193, k * 0.522], 0, -k * (0.392 + talk * 0.743), -0.29 - out * 0.87)
    puff(s, at(ear, [0, -0.344, 0]), [0.263, 0.556, 0.195], oak, n)
    puff(s, at(head, [0.558, -0.144, k * 0.145]), [0.324, 0.224, 0.234], white, far ? 5 : 8)
    const eye = at(head, [0.53, 0.115, k * 0.304], -0.61 * k)
    puff(s, eye, [0.079, 0.146 - sleep * 0.119, 0.095], ink, far ? 4 : 8)
    const foot = at(g, [0.133 + k * stride * 0.447, 0.076 + Math.max(0, stride * k) * 0.35, k * 0.259])
    puff(s, foot, [0.347, 0.156, 0.195], fur, far ? 5 : 8)
    if (run) line(s, g, [0, 0.496, k * 0.26], [0.133 + k * stride * 0.447, 0.172, k * 0.259], 0.131, fur)
    if (far && !carry) {
      continue
    }
    if (sleep < 0.68) puff(s, at(eye, [0.063, 0.049, 0.017]), [0.024, 0.039, 0.027], white, 5, 3)
    const swing = 1.49 * (k > 0 ? point : wave) - 0.595 - k * stride * 0.641
    const paw = at(g, [0.26, 0.594, 0.297 * k], 0, 0, swing * (1 - carry) + carry * 1.69)
    const length = 0.73 + carry * 0.671
    line(s, paw, [0, 0, 0], [length, 0, k * (0.102 + carry * 0.38)], 0.148, fur)
    puff(s, at(paw, [length, 0, k * (0.098 + carry * 0.38)]), [0.198, 0.16, 0.165], white)
  }
  puff(s, at(head, [0.865, -0.016, 0]), [0.143, 0.141, 0.215], ink, n, 1)
  if (far) return frames
  if (scream) puff(s, at(head, [0.629, -0.443, 0]), [0.131, 0.24 * scream, 0.292], ink)
  const chin = at(head, [0.539, -0.231, 0], 0, 0, -talk * 0.693)
  puff(s, at(chin, [0.127, -0.07, 0]), [0.203, 0.116, 0.243], ink)
  puff(s, at(chin, [0.189, -0.204 - 0.119 * talk, 0]), [0.125, 0.149 + talk * 0.133, 0.139], pink)
  lathe(s, at(g, [0, 0.741, 0]), [[0, 0.488], [0.149, 0.443]], red, 10)
  puff(s, at(g, [0.486, 0.706, 0]), [0.051, 0.122, 0.107], gold, 8)
  puff(s, at(g, [-0.485, 0.411, 0.219], wave * 1.47 - 0.74, 0, -0.641), [0.558, 0.149, 0.136], oak)
  return frames
}
