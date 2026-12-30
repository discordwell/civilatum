import { Sink as Buffer, stamp, WORLD } from '../../deadwatch/ending/mesh'
import { at, sides, tau, type Frame, type Sink, type V3, type View } from './paint'
import { localPoint, mounted, type Gaze } from './pose'
import { scorePaddle } from './paddle'
import { duck } from './duck'
import type { Live } from './craft/alive'
import type { Mien } from './craft/figure'

export interface Walk extends View, Gaze {
  step?: number
  flat?: number
  call?: number
  jump?: number
  index?: number
  score?: number
  lift?: number
  mien?: Mien
  live?: Live
  /** As `Bird.squash`. */
  squash?: number
}
const chick = new Buffer()

export function waddle(s: Sink, f: Frame, p: Walk, small: boolean) {
  const { step = 0, look = 0, call = 0, jump = 0 } = p
  const t = step * tau, h = Math.sin(t)
  const body = at(f, [0, jump * 0.78 + 0.249 + 0.096 * Math.abs(h), 0], 0, 0.173 * Math.cos(t), 0.079 * h)
  const foot = (k: number) => at(f, [0.13 + k * Math.cos(t) * 0.311, jump * 0.78 + 0.084 + Math.max(0, k * h) * 0.29,
    k * 0.311], -k * 0.181, 0, 0.5 * Math.max(0, k * h))
  const frames = duck(s, body, { look, target: p.target, flap: 0.118 + 0.614 * jump, quack: call, nod: 0.314 * call + 0.083 * h,
    feet: [foot(1), foot(-1)], small, mien: p.mien, live: p.live, squash: p.squash })
  return { body, ...frames }
}
export function duckling(s: Sink, f: Frame, p: Walk = {}) {
  const { index = 0, step = 0, jump = 0, call = 0 } = p
  chick.clear()
  const lag = step - 0.216 * index
  const r = index === 5 ? 0.373 : 0.444
  const flat = p.flat ?? 0
  const scale: V3 = [r * (1 + 0.33 * flat), r * (1 - 0.94 * flat), r * (1 + 0.42 * flat)]
  const own = p.live && { ...p.live, him: p.live.him && localPoint(f, p.live.him, scale) }
  const pose = waddle(chick, WORLD, { ...p, live: own, target: p.target && localPoint(f, p.target, scale),
    step: lag, jump: jump * Math.max(0, Math.cos(lag * tau)),
    call: call * (0.52 + 0.46 * Math.sin(lag * tau)) }, true)
  if (p.score != null) {
    const hand = at(pose.body, [0.341, 0.561, 0.755], 1.39, 1.42 * (1 - (p.lift ?? 1)), 0.278)
    scorePaddle(chick, hand, p.score, 0, 0.59)
  }
  stamp(s, chick, f, scale)
  return { crown: mounted(f, pose.crown, scale) }
}
