import { at, box, gold, hex, ink, lathe, line, pink, puff, red, sides, white,
  type Frame, type RGB, type Sink, type View } from './paint'

export interface FamilyPose extends View {
  talk?: number
  sleep?: number
  look?: number
  lean?: number
  out?: number
  point?: number
  sit?: number
  wave?: number
}
export const skin = hex(0xffb483)
const shoe = hex(0xb61c44)

export function doll(s: Sink, f: Frame, p: FamilyPose, dress: RGB, hair: RGB, child = false) {
  const { talk = 0, sleep = 0, look = 0, lean = 0, out = 0, point = 0, wave = 0, sit = 0, far } = p
  const leg = child ? 0.436 : 0.631
  const waist = at(f, [0, leg * (1 - sit), 0])
  const chest = at(waist, [0, 0.094, 0.478 * out], -out * 0.671,
    lean + out * 0.628, 0.073 - 0.283 * sleep)
  const head = at(chest, [0.047, child ? 0.918 : 1.134, 0], look, 0.413 * sleep - lean * 0.41,
    -0.46 * sleep + 0.085 * talk + 0.047)
  if (far) {
    puff(s, at(chest, [0, 0.254, 0]), [0.463, 0.53, 0.51], dress, 7, 0, 3)
    puff(s, head, [0.568, 0.586, 0.59], skin, 7, 0, 4)
    puff(s, at(head, [-0.159, 0.233, 0]), [0.557, 0.514, 0.672], hair, 7, 0, 3)
    for (const k of sides)
      puff(s, at(head, [0.49, 0, k * 0.243]), [0.076, 0.139 - sleep * 0.091, 0.088], ink, 4, 0, 2)
    puff(s, at(head, [0.483, -0.246, 0]), [0.051, 0.052 + 0.083 * talk, 0.113], ink, 4, 0, 2)
  } else {
    lathe(s, chest, [[-0.119, 0.401, white], [-0.071, 0.439], [0.298, 0.397],
      [child ? 0.44 : 0.532, 0.318], [0.649, 0.186]], dress, 12)
    puff(s, head, [0.548, 0.579, 0.596], skin, 14)
    puff(s, at(head, [-0.153, 0.135, 0]), [0.573, 0.573, 0.634], hair, 12)
    for (const k of sides) {
      if (!child) puff(s, at(head, [0.281, 0.453, k * 0.231], 0, -k * 0.392), [0.206, 0.182, 0.369], hair, 8)
      puff(s, at(head, [0.039, -0.12, k * 0.572]), [0.118, 0.138, 0.096], skin, 6)
      const eye = at(head, [0.493, -0.009, k * 0.244], -k * 0.421)
      puff(s, eye, [0.056, 0.113 - 0.086 * sleep, 0.072 + 0.038 * sleep], ink, 7)
      if (sleep < 0.7) puff(s, at(eye, [0.051, 0.042, 0]), [0.015, 0.026, 0.021], white, 5, 3)
      puff(s, at(eye, [-0.023, -0.171, k * 0.081]), [0.041, 0.068, 0.121], pink, 6)
      if (child) box(s, at(eye, [0.004, 0.161, 0], 0, -k * 0.274), [0.029, 0.024, 0.094], ink)
    }
    puff(s, at(head, [0.534, -0.111, 0]), [0.114, 0.087, 0.102], skin, 7)
    const mouth = at(head, [0.479, -0.291, 0], 0, 0, -0.49)
    puff(s, mouth, [0.053, 0.041 + 0.117 * talk + sleep * 0.06, 0.14 - 0.074 * sleep], ink, 8)
    if (talk > 0.18) puff(s, at(mouth, [0.045, 0.049 * talk, 0]), [0.027, 0.036, 0.115], white, 6)
  }
  for (const k of sides) {
    const thigh = at(waist, [0.016, 0.089, k * 0.209], 0, 0, 1.54 * sit + 0.262 * k * lean)
    const knee = at(thigh, [0, -0.52 * leg, 0], 0, 0, -sit * 1.27)
    const foot = at(knee, [0, -0.47 * leg, 0])
    if (!far) {
      line(s, thigh, [0, 0, 0], [0, -0.563 * leg, 0], 0.123, dress)
      line(s, knee, [0, 0.034, 0], [0, -0.476 * leg, 0], 0.102, white)
      lathe(s, knee, [[-0.154, 0.106], [-0.084, 0.106]], pink, 7, 0, 'none')
      puff(s, at(foot, [0.064, 0.012, 0]), [0.244, 0.124, 0.14], child ? red : shoe, 8, 1)
    } else box(s, at(thigh, [0.037, -0.252, 0]), [0.114, 0.32, 0.119], red)
    const gesture = k > 0 ? point : wave
    const arm = at(chest, [0, child ? 0.361 : 0.47, k * 0.332], k < 0 ? 1.146 : -0.217, -k * 0.135,
      k > 0 ? 1.717 * gesture + 0.172 : 2.261 * gesture + 0.314)
    const length = (child ? 0.568 : 0.744) + 0.178 * gesture
    const hand = at(arm, [0, -length, 0])
    if (far) line(s, arm, [0, 0, 0], [0, -length, 0], 0.129, dress, 3)
    else {
      puff(s, at(arm, [0, -0.115, 0]), [0.162, 0.241, 0.155], dress)
      line(s, arm, [0, -0.182, 0], [0, -length, 0], 0.101, skin)
      puff(s, hand, [0.149, 0.172, 0.139], skin, 7)
      puff(s, at(hand, [0.083, -0.094 - (k > 0 ? point * 0.096 : 0), 0]),
        [0.079, 0.114 + (k > 0 ? point * 0.097 : 0), 0.072], skin, 6)
    }
  }
  return { chest, head }
}
