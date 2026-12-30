import type { Live } from './craft/alive'
import { carved, KID, MOM, type Carved } from './figures/doll'
import { at, clamp, halfPi, sides, tau, type Frame, type Sink, type V3, type View } from './paint'
import { aim, type Gaze } from './pose'

export interface FamilyPose extends View, Gaze {
  talk?: number
  sleep?: number
  scream?: number
  getOut?: number
  run?: number
  step?: number
  carry?: number
  pointAt?: V3
  kick?: number
  reach?: number
  recline?: number
  knit?: number
  lean?: number
  out?: number
  point?: number
  sit?: number
  wave?: number
  /** Arms straight out to the sides, as she comes out of the box. */
  tee?: number
  live?: Live
}

// From a passenger frame, over the sill to the road. Either side of the car.
export function exit(f: Frame, amount: number) {
  const t = Math.abs(amount)
  return at(f, [0.277 * Math.sin(t * Math.PI), 0.41 * Math.sin(t * Math.PI) - 1.719 * t * t,
    2.264 * amount], -0.716 * amount)
}

/** Where everything of somebody is, whatever he is made of. Right (1) comes after left (-1), as `sides` has them. */
export function poseOf(f: Frame, p: FamilyPose, child = false) {
  const { sleep = 0, lean = 0, out = 0, wave = 0, getOut = 0, run = 0, step = 0, scream = 0, carry = 0, kick = 0, pointAt } = p
  const point = pointAt ? 1 : p.point ?? 0
  const talk = Math.max(p.talk ?? 0, scream)
  const sit = getOut ? 1 - Math.abs(getOut) : p.sit ?? 0
  const stride = Math.sin(step * tau) * run
  const leg = child ? 0.436 : 0.631
  const waist = at(exit(f, getOut), [0, leg * (1 - sit) + 0.119 * Math.abs(stride), out * 0.318])
  const chest = at(waist, [0, 0.094, 0.598 * out], -out * 0.671,
    lean + out * 0.684, 0.073 - 0.283 * sleep - run * 0.12 + (p.recline ?? 0))
  const root = at(chest, [0.047, child ? 0.918 : 1.134, 0])
  const { yaw, pitch } = aim(root, p)
  const head = at(root, [0, 0, 0], yaw, 0.413 * sleep - lean * 0.41 - out * 0.269,
    -0.46 * sleep + 0.085 * talk + 0.047 + clamp(pitch, -0.91, 0.93))
  const load = at(chest, [0, child ? 2.199 : 2.361, 0])
  const limbs = sides.map((k) => {
    const thigh = at(waist, [0.016, 0.089, k * 0.209], 0, 0, 1.54 * sit + 0.262 * k * lean + k * stride * 0.969)
    const knee = at(thigh, [0, -0.52 * leg, 0], 0, 0, -sit * 1.27 + (k > 0 ? kick * 1.355 : 0) - run * 0.56 * (1 - k * stride))
    const foot = at(knee, [0, -0.47 * leg, 0])
    const gesture = k > 0 ? point : wave
    const shoulder = at(chest, [0, child ? 0.361 : 0.47, k * 0.332])
    const bearing = aim(shoulder, { target: pointAt })
    const direct = k > 0 && pointAt
    const stitch = p.knit == null ? 0 : Math.sin(tau * p.knit) * k * 0.084
    const swing = (k > 0 ? 1.717 * gesture + 0.172 : 2.261 * gesture + 0.314) - k * stride * 0.824
    const arm = p.knit != null ? at(shoulder, [0, 0, 0], -k * 0.086, 0, 1.379 + stitch)
      : direct ? at(shoulder, [0, 0, 0], bearing.yaw, 0, halfPi + bearing.pitch)
      : p.tee ? at(shoulder, [0, 0, 0], 0, -k * halfPi * p.tee, 0)
      : at(shoulder, [0, 0, 0], (k < 0 ? 1.146 : p.reach ?? -0.217) * (1 - carry),
        k * (-0.135 + 0.418 * carry),
        swing * (1 - carry) + Math.PI * carry)
    const rest = (child ? 0.568 : 0.744) + 0.178 * gesture + (direct ? 0.231 : 0)
    const length = (1 - carry) * rest + carry * (child ? 1.774 : 1.82)
    return { k, thigh, knee, foot, arm, length, hand: at(arm, [0, -length, 0]) }
  })
  return { waist, chest, head, load, limbs, left: limbs[0]!.hand, right: limbs[1]!.hand, crown: at(head, [0, 0.68, 0]), sit, talk, leg, point }
}

/** Everything of somebody carved, as `poseOf` has it; his head is where he has turned it by himself. */
export function doll(s: Sink, f: Frame, p: FamilyPose, who: typeof MOM, more: Partial<Carved> = {}) {
  const { sleep = 0, scream = 0 } = p, pose = poseOf(f, p, who === KID)
  const mien = { shut: sleep, wide: scream, open: Math.max(pose.talk > 0.12 ? pose.talk * 0.8 : 0, sleep * 0.16), ...more.mien }
  const head = carved(s, who, { ...pose, live: p.live, ...more, pony: more.pony, mien })
  return { ...pose, head, crown: at(head, [0, 0.68, 0]) }
}
