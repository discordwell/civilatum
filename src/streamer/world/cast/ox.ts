import { along, at, atIn, clamp, gold, halfPi, hex, ink, lathe, line, pink, puff, sides, stamp, tau, teal,
  tube, white, WORLD, type Frame, type Sink, type V3, type View } from './paint'
import { Sink as Buffer } from '../../deadwatch/ending/mesh'
import { aim, mounted, type Gaze } from './pose'

const hide = hex(0xa64827), cream = hex(0xffda99), nose = hex(0xff9982), coffee = hex(0x552035)
export interface OxPose extends View, Gaze {
  step?: number
  run?: number
  graze?: number
  refuse?: number
  chew?: number
  toss?: number
  sit?: number
  flat?: number
  leap?: number
  ears?: number
  sleep?: number
  eat?: number
  sneeze?: number
  swell?: number
  daisy?: number
  tongue?: number
  /** Nothing under him: his legs go on, each in its turn, 0 to 1. */
  swim?: number
}

const face = new Buffer()
function oxFace(s: Sink, head: Frame, p: OxPose, shut: number, chew: number, flick: number) {
  const { daisy = 1, tongue = 0, eat = 0, sneeze = 0 } = p
  if (p.far) {
    puff(s, head, [0.913, 0.949, 0.989], hide, 7)
    puff(s, at(head, [0.921, -0.391, 0]), [0.586, 0.477, 0.861], nose, 6)
    for (const k of sides) {
      const horn = [[0, 0.454, 0.49], [0.294, 0.803, 1.571], [0.592, 1.41, 1.74]]
      tube(s, along(horn.map(([x, y, z]) => atIn(head, [x, y, k * z])), u => 0.255 - 0.22 * u, head.x),
        { c: white, segs: 4, caps: false })
      puff(s, at(head, [0.683, 0.164, k * 0.536]), [0.114, 0.213 - 0.164 * shut, 0.147], ink, 4, 0, 2)
    }
    return
  }
  puff(s, head, [0.85, 0.92, 0.94], hide, 14)
  puff(s, at(head, [0.64, 0.28, 0]), [0.24, 0.56, 0.29], cream)
  for (const side of sides) {
    const ear = at(head, [-0.13, 0.24, side * 0.98], side * 0.23, side * (0.36 - flick * 0.991))
    puff(s, ear, [0.23, 0.235, 0.52], coffee)
    puff(s, at(ear, [0.125, 0, 0]), [0.124, 0.136, 0.38], pink, 6)
    const horn = [[0, 0.52, 0.48], [0, 0.59, 1.03], [0.17, 0.72, 1.44], [0.43, 1.01, 1.66],
      [0.62, 1.48, 1.75]].map(([x, y, z]) => atIn(head, [x, y, z * side]))
    tube(s, along(horn, u => 0.28 - u ** 1.6 * 0.266, head.x), { c: white, segs: 9 })
    const eye = at(head, [0.64, 0.16, side * 0.52], -0.73 * side)
    if (shut > 0.75) {
      puff(s, eye, [0.124, 0.042, 0.21], ink, 7)
      continue
    }
    puff(s, eye, [0.135, 0.236 - shut * 0.17, 0.19], white, 8)
    puff(s, at(eye, [0.109, -0.016, side * 0.024]), [0.069, 0.132 - shut * 0.1, 0.101], ink, 8)
    puff(s, at(eye, [0.159, 0.04, 0.046]), [0.024, 0.04, 0.03], white, 5, 3)
    puff(s, at(eye, [0.013, 0.205, 0], 0, -side * 0.22), [0.153, 0.068, 0.24], coffee, 6)
  }
  const jaw = at(head, [0.85, -0.68 - chew * 0.13 - sneeze * 0.21, chew * 0.14])
  puff(s, jaw, [0.5, 0.235, 0.67], cream, 10)
  puff(s, at(jaw, [0.024, 0.103, 0]), [0.51, 0.146, 0.66], coffee)
  puff(s, at(head, [0.91, -0.32, 0]), [0.57, 0.44, 0.84], nose, 14)
  for (const side of sides)
    puff(s, at(head, [1.416, -0.27, side * 0.32], -side * 0.32, side * 0.32), [0.048, 0.142, 0.089], coffee)
  lathe(s, at(head, [1.464, -0.558, 0], 0, 0, -Math.PI / 2),
    [[-0.045, 0.224], [0.045, 0.224], [0.045, 0.139], [-0.045, 0.139]], gold, 12, 1, 'loop')
  if (tongue) puff(s, at(jaw, [0.473, 0, -0.24], 0, 0, -1.16), [0.39 * tongue, 0.105, 0.18], pink)
  if (!daisy || eat >= 0.99) return
  const stem = at(jaw, [0.24 - eat * 0.61, 0.14, 0.4 - eat * 0.48], -0.72, 0, 0.26 - 0.49 * chew)
  line(s, stem, [0, 0, 0], [0.94, 0, 0], 0.033, teal)
  const flower = at(stem, [0.94, 0, 0], 1.22)
  for (let i = 0; i < 3; i++)
    puff(s, at(flower, [0, 0, 0], 0, 0, i * tau / 6), [0.26, 0.09, 0.042], white, 6)
  puff(s, at(flower, [0, 0, 0.05]), [0.092, 0.092, 0.071], gold, 6)
}

export function ox(s: Sink, f: Frame, p: OxPose = {}) {
  const { far, step = 0, run = 0, graze = 0, refuse = 0, chew = 0, toss = 0, flat = 0, leap = 0,
    sleep = 0, sneeze = 0, ears = 0, eat = 0, swim = 0 } = p
  const sit = Math.max(p.sit ?? 0, flat), fat = clamp((p.swell ?? 1) - 1, 0, 1.2)
  const t = step * tau, motion = (1 - refuse) * (1 - graze) * (1 - sit) * (1 - leap)
  const lift = motion * (0.056 + 0.266 * run) * Math.abs(Math.sin(t))
  const g = at(f, [0, lift, 0], 0, 0, (refuse * 0.139 + run * motion * Math.sin(t) * 0.077) * (1 - sit))
  const h = 1.468 - 0.593 * sit - 0.5 * flat + fat * 0.78
  const rx = 1.657 - 0.19 * sit + 0.39 * fat, rz = 1.033 + 0.172 * sit + fat
  const ry = 1.119 - 0.244 * sit - 0.5 * flat + fat * 0.87
  const middle = at(g, [-0.331, h, 0])
  // Push the shoulders out into a flat table at both ends of the sit.
  if (sit) {
    const latitudes = far ? [-1, -0.6, 0.6, 1] : [-1, -0.89, -0.61, 0, 0.61, 0.89, 1]
    tube(s, latitudes.map(v => {
      const r = Math.sqrt(Math.max(0.005, 1 - v * v)) * (1 - sit) + (1 - 0.33 * v ** 6) * sit
      return { x: g.x, z: g.z, o: atIn(middle, [0, v * ry, 0]), rx: rx * r, rz: rz * r,
        c: v < -0.61 ? cream : hide }
    }), { c: hide, square: 2 + sit * 1.2, segs: far ? 7 : 12 })
  } else puff(s, middle, [rx, ry, rz], hide, far ? 8 : 12)
  if (!far && !sit) puff(s, at(middle, [-0.086, -0.424, 0]), [1.286, 0.866, 0.978], cream, 9)
  const spread = Math.max(leap, flat)
  for (const k of sides) for (const a of sides) {
    const stride = Math.sin(t + k * run * 0.374) * k * a
    const dx = motion * stride * (0.292 + 0.374 * run) + a * refuse * 0.216
    const x = a * (0.938 - (sit - flat) * 0.148 + fat * 0.19 + 1.17 * spread) - 0.339 + dx
    const y = motion * Math.max(0, k * a * Math.cos(t)) * (0.26 + 0.32 * run)
    const kick = swim * 0.74 * Math.sin(t + (k > 0 ? 0 : Math.PI) + (a > 0 ? 0 : 1.9))
    const leg = at(f, [x, y + 0.24 * sit + 0.116 * flat + 1.22 * leap + 0.37 * fat, k * (0.58 + 0.27 * sit + 0.48 * flat + fat * 0.58)],
      0, k * (refuse * 0.148 + (sit - flat) * 0.42), dx * 0.643 + kick + a * (1.44 * spread + 0.13 * flat - 0.83 * (sit - flat)))
    const length = 1.356 + lift - 0.64 * (sit - flat)
    if (far) lathe(s, leg, [[0, 0.285], [length, 0.37]], coffee, 4)
    else lathe(s, leg, [[0, 0.268, coffee], [0.253, 0.241, cream], [0.442, 0.224], [length, 0.367]], hide, 7)
  }
  if (!far) {
    const tail = at(middle, [-rx * 0.865, ry * 0.18, 0], 0, 0.592 * Math.sin(t) + refuse * 0.69,
      -0.41 - run - leap + sit * 0.79 - flat * 1.79)
    line(s, tail, [0, 0, 0], [-0.231, -0.986 + sit * 0.62, 0], 0.081, hide)
    puff(s, at(tail, [-0.254, -1.039 + sit * 0.62, 0]), [0.121, 0.216, 0.141], coffee, 6)
  }
  const down = Math.max(graze, 0.91 * Math.sin(eat * Math.PI)) * (1 - sit)
  const root = at(g, [0.697 + fat * 0.56, h + 0.358 - down * 0.336 - sit * 0.386, 0])
  const { yaw, pitch } = aim(root, p)
  const turn = clamp(yaw + refuse * 0.41 * Math.sin(t), -1.92, 1.92)
  const nod = (-0.194 - down * 0.559 - sleep * 0.32 + toss * 0.814 - sneeze * 0.48) * (1 - sit)
  const neck = at(root, [0.15 * Math.abs(turn), 0, -0.45 * Math.sin(turn)], turn, 0,
    nod + clamp(pitch, -0.53, 0.66))
  const head = at(neck, [0.77 - sit * 0.405 + flat * 0.26, 0.221 - sit * 0.21, 0], 0, 0, down * 0.377)
  if (!far && sit < 0.7) {
    lathe(s, at(neck, [0, 0, 0], 0, 0, -halfPi), [[-0.186, 0.943], [0.167, 0.953]], teal, 11)
    const bell = at(neck, [0, -1.231 + sit * 0.61, 0.4], 0, 0, down * 0.658)
    lathe(s, bell, [[0, 0.286], [0.318, 0.164]], gold, 7, 1)
  }
  const scale: V3 = [1 - 0.323 * sit, 1 - 0.41 * sit - 0.332 * flat, 1 - 0.092 * sit]
  face.clear()
  oxFace(face, WORLD, p, Math.max(sleep, sneeze), Math.max(chew, Math.abs(Math.sin(eat * 13))), ears - sneeze)
  stamp(s, face, head, scale)
  return { crown: mounted(head, at(WORLD, [0, 0.884, 0]), scale), neck, back: at(middle, [0, ry, 0]) }
}
