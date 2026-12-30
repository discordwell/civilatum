import { at, box, clamp, halfPi, hex, ink, lathe, line, pink, puff, red, sides, tau, white,
  type Frame, type RGB, type Sink, type V3, type View } from './paint'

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
}
export const skin = hex(0xffb483)
const shoe = hex(0xb61c44)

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

export function doll(s: Sink, f: Frame, p: FamilyPose, dress: RGB, hair: RGB, child = false) {
  const { sleep = 0, far, scream = 0 } = p
  const pose = poseOf(f, p, child), { chest, head, limbs, leg, point, talk } = pose
  if (far) {
    puff(s, at(chest, [0, 0.254, 0]), [0.463, 0.53, 0.51], dress, 7, 0, 3)
    puff(s, head, [0.568, 0.586, 0.59], skin, 7, 0, 4)
    puff(s, at(head, [-0.159, 0.233, 0]), [0.557, 0.514, 0.672], hair, 7, 0, 3)
    for (const k of sides)
      puff(s, at(head, [0.49, 0, k * 0.243]), [0.076, 0.139 - sleep * 0.091, 0.088], ink, 4, 0, 2)
    puff(s, at(head, [0.483, -0.246, 0]), [0.051, 0.052 + 0.083 * talk + scream * 0.088, 0.113 + scream * 0.123], ink, 4, 0, 2)
  } else {
    lathe(s, chest, [[-0.119, 0.401, white], [-0.071, 0.439], [0.298, 0.397],
      [child ? 0.44 : 0.532, 0.318], [0.649, 0.186]], dress, 12)
    puff(s, head, [0.548, 0.579, 0.596], skin, 14)
    puff(s, at(head, [-0.153, 0.135, 0]), [0.573, 0.573, 0.634], hair, 12)
    for (const k of sides) {
      if (!child) puff(s, at(head, [0.281, 0.453, k * 0.231], 0, -k * 0.392), [0.206, 0.182, 0.369], hair, 8)
      puff(s, at(head, [0.039, -0.12, k * 0.572]), [0.118, 0.138, 0.096], skin, 6)
      const eye = at(head, [0.493, -0.009, k * 0.244], -k * 0.421)
      puff(s, eye, [0.056, 0.113 - 0.086 * sleep + 0.033 * scream, 0.072 + 0.038 * sleep], ink, 7)
      if (sleep < 0.7) puff(s, at(eye, [0.051, 0.042, 0]), [0.015, 0.026, 0.021], white, 5, 3)
      puff(s, at(eye, [-0.023, -0.171, k * 0.081]), [0.041, 0.068, 0.121], pink, 6)
      if (child) box(s, at(eye, [0.004, 0.161, 0], 0, -k * 0.274), [0.029, 0.024, 0.094], ink)
    }
    puff(s, at(head, [0.534, -0.111, 0]), [0.114, 0.087, 0.102], skin, 7)
    const mouth = at(head, [0.479, -0.291, 0], 0, 0, -0.49)
    puff(s, mouth, [0.063, 0.041 + 0.117 * talk + sleep * 0.06 + 0.08 * scream,
      0.14 - 0.074 * sleep + 0.127 * scream], ink, 8)
    if (talk > 0.18) puff(s, at(mouth, [0.045, 0.049 * talk, 0]), [0.027, 0.036, 0.115 + 0.055 * scream], white, 6)
  }
  for (const { k, thigh, knee, foot, arm, length, hand } of limbs) {
    if (!far) {
      line(s, thigh, [0, 0, 0], [0, -0.563 * leg, 0], 0.123, dress)
      line(s, knee, [0, 0.034, 0], [0, -0.476 * leg, 0], 0.102, white)
      lathe(s, knee, [[-0.154, 0.106], [-0.084, 0.106]], pink, 7, 0, 'none')
      puff(s, at(foot, [0.064, 0.012, 0]), [0.244, 0.124, 0.14], child ? red : shoe, 8, 1)
      puff(s, at(arm, [0, -0.115, 0]), [0.162, 0.241, 0.155], dress)
      line(s, arm, [0, -0.182, 0], [0, -length, 0], 0.101, skin)
      puff(s, hand, [0.149, 0.172, 0.139], skin, 7)
      puff(s, at(hand, [0.083, -0.094 - (k > 0 ? point * 0.096 : 0), 0]),
        [0.079, 0.114 + (k > 0 ? point * 0.097 : 0), 0.072], skin, 6)
    } else {
      box(s, at(thigh, [0.037, -0.252, 0]), [0.114, 0.32, 0.119], red)
      line(s, arm, [0, 0, 0], [0, -length, 0], 0.129, dress, 3)
    }
  }
  return pose
}
