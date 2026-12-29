import { oxHead } from '../../roll/props/trail'
import { at, gold, halfPi, hex, ink, lathe, line, puff, sides, tau, teal, white,
  type Frame, type Sink, type View } from './paint'

const hide = hex(0xa64827), cream = hex(0xffda99), nose = hex(0xff9982), coffee = hex(0x552035)
interface OxPose extends View {
  step?: number
  run?: number
  graze?: number
  refuse?: number
  chew?: number
  toss?: number
  look?: number
}
export function ox(s: Sink, f: Frame, p: OxPose = {}) {
  const { far, step = 0, run = 0, graze = 0, refuse = 0, chew = 0, toss = 0, look = 0 } = p
  const t = step * tau, motion = (1 - refuse) * (1 - graze)
  const lift = motion * (0.056 + 0.266 * run) * Math.abs(Math.sin(t))
  const g = at(f, [0, lift, 0], 0, 0, refuse * 0.139 + run * motion * Math.sin(t) * 0.077)
  puff(s, at(g, [-0.331, 1.468, 0]), [1.657, 1.119, 1.033], hide, far ? 8 : 12)
  if (!far) puff(s, at(g, [-0.417, 1.044, 0]), [1.286, 0.866, 0.978], cream, 9)
  for (const k of sides) for (const a of sides) {
    const stride = Math.sin(t + k * run * 0.374) * k * a
    const x = a * 0.938 - 0.339 + motion * stride * (0.292 + 0.374 * run) + a * refuse * 0.216
    const h = motion * Math.max(0, k * a * Math.cos(t)) * (0.26 + 0.32 * run)
    const leg = at(f, [x, h, 0.58 * k], 0, k * refuse * 0.148, (x - a * 0.938 + 0.339) * 0.643)
    if (far) lathe(s, leg, [[0, 0.285], [1.4, 0.37]], coffee, 4)
    else lathe(s, leg, [[0, 0.268, coffee], [0.253, 0.241, cream], [0.442, 0.224],
      [1.356 + lift, 0.367]], hide, 7)
  }
  const tail = at(g, [-1.783, 1.672, 0], 0, 0.592 * Math.sin(t) + refuse * 0.69, -0.41 - run)
  const neck = at(g, [0.697, 1.826 - graze * 0.336, 0],
    look + refuse * 0.41 * Math.sin(t), 0, -0.194 - graze * 0.559 + toss * 0.814)
  const head = at(neck, [0.77, 0.221, 0], 0, 0, graze * 0.377)
  if (far) {
    puff(s, head, [0.913, 0.949, 0.989], hide, 7)
    puff(s, at(head, [0.921, -0.391, 0]), [0.586, 0.477, 0.861], nose, 6)
    for (const k of sides) {
      line(s, head, [0, 0.454, k * 0.49], [0.294, 0.803, k * 1.571], 0.205, white, 4)
      line(s, head, [0.294, 0.803, k * 1.571], [0.592, 1.41, k * 1.74], 0.129, white, 3)
      puff(s, at(head, [0.683, 0.164, k * 0.536]), [0.114, 0.213, 0.147], ink, 4, 0, 2)
    }
  } else {
    line(s, tail, [0, 0, 0], [-0.231, -1.006, 0], 0.081, hide)
    puff(s, at(tail, [-0.254, -1.094, 0]), [0.121, 0.251, 0.141], coffee, 6)
    lathe(s, at(neck, [0, 0, 0], 0, 0, -halfPi), [[-0.186, 0.943], [0.167, 0.953]], teal, 11)
    const bell = at(neck, [0, -1.231, 0.4], 0, 0, graze * 0.658)
    lathe(s, bell, [[0, 0.286], [0.318, 0.164]], gold, 7, 1)
    oxHead(s, head, chew)
  }
}
