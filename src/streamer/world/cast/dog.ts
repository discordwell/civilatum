import type { V3 } from '../../deadwatch/ending/mesh'
import { exit, type FamilyPose } from './doll'
import { pup } from './figures/pup'
import { at, tau, type Frame, type Sink } from './paint'
import { aim } from './pose'

export function dog(s: Sink, f: Frame, p: FamilyPose = {}) {
  const { out = 0, lean = 0, sleep = 0, point = 0, wave = 0, scream = 0, step = 0, run = 0, carry = 0, getOut = 0, live } = p
  const talk = Math.max(scream, p.talk ?? 0), stride = Math.sin(step * tau) * run
  const g = at(exit(f, getOut), [0, 0.084 + Math.abs(stride) * 0.162, out * 0.892], -0.852 * out, lean + out * 0.57)
  const root = at(g, [0.097, 1.348, 0])
  const { yaw, pitch } = aim(root, p)
  const fore = (k: number) => {
    const swing = 1.49 * (k > 0 ? point : wave) - 0.595 - k * stride * 0.641
    // They stand a little apart.
    return { f: at(g, [0.26, 0.594, 0.297 * k], -k * (0.14 + carry * 0.13), 0, swing * (1 - carry) + carry * 1.69), long: 0.73 + carry * 0.671 }
  }
  const foot = (k: number): V3 => [0.133 + k * stride * 0.447, 0.076 + Math.max(0, stride * k) * 0.35, k * 0.259]
  const head = pup(s, {
    body: g, head: at(root, [0, 0, 0], yaw, 0.24 * sleep + 0.177 * point, talk * 0.164 - sleep * 0.563 + pitch),
    fore: [fore(1), fore(-1)], feet: [foot(1), foot(-1)], runs: run > 0, tail: at(g, [-0.485, 0.411, 0.219], wave * 1.47 - 0.74 + (live && !wave ? 0.4 * Math.sin(live.now * 9) : 0), 0, -0.641),
    ears: [0.392 + talk * 0.743 - 0.12, -0.29 - out * 0.87], talk, mien: { shut: sleep > 0.05 ? Math.min(1, sleep * 1.05) : 0, wide: scream }, live,
  })
  return { head, crown: at(head, [0, 0.597, 0]), load: at(g, [0.063, 2.137, 0]) }
}
