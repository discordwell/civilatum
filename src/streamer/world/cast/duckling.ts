import { Sink as Buffer, stamp, WORLD } from '../../deadwatch/ending/mesh'
import { at, gold, line, orange, puff, sides, tau, type Frame, type Sink, type View } from './paint'
import { duck } from './duck'

export interface Walk extends View {
  step?: number
  look?: number
  call?: number
  jump?: number
  index?: number
}
const chick = new Buffer()

export function waddle(s: Sink, f: Frame, p: Walk, small: boolean) {
  const { step = 0, look = 0, call = 0, jump = 0, far } = p
  const t = step * tau, h = Math.sin(t)
  const body = at(f, [0, jump * 0.78 + 0.249 + 0.096 * Math.abs(h), 0], 0, 0.173 * Math.cos(t), 0.079 * h)
  duck(s, body, { far, look, flap: 0.118 + 0.614 * jump, quack: call, nod: 0.314 * call + 0.083 * h })
  for (const k of sides) {
    const foot = at(f, [0.13 + k * Math.cos(t) * 0.311, jump * 0.78 + 0.084 + Math.max(0, k * h) * 0.29,
      k * 0.311], -k * 0.181)
    if (!far) line(s, foot, [-0.117, 0, 0], [-0.083, 0.401, 0], 0.073, orange)
    puff(s, foot, [0.282, 0.097, 0.191], orange, far ? 4 : 7)
  }
  if (small && !far) puff(s, at(body, [0.211, 1.824, 0], 0, 0, -0.826), [0.211, 0.112, 0.121], gold)
  return body
}
export function duckling(s: Sink, f: Frame, p: Walk = {}) {
  const { index = 0, step = 0, jump = 0, call = 0 } = p
  chick.clear()
  const lag = step - 0.216 * index
  waddle(chick, WORLD, { ...p, step: lag, jump: jump * Math.max(0, Math.cos(lag * tau)),
    call: call * (0.52 + 0.46 * Math.sin(lag * tau)) }, true)
  stamp(s, chick, f, index === 5 ? 0.373 : 0.444)
}
