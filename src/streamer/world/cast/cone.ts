import { bearing, blink, type Live } from './craft/alive'
import { blank, coned } from './figures/cone'
import { nods } from './habits'
import { at, clamp, sized, tau, type Frame, type Sink, type View } from './paint'
import { aim, type Gaze } from './pose'

interface Cheer extends View, Gaze {
  jump?: number
  roll?: number
  lean?: number
  rain?: number
  beat?: number
  count?: number
  /** How far its mouth is open: it cheers. Left out: as high as it jumps. */
  shout?: number
  live?: Live
}
export function cone(s: Sink, f: Frame, p: Cheer = {}) {
  const { jump = 0, roll = 0, lean = 0, rain = 0, live } = p
  const { yaw, pitch } = aim(at(f, [0, 0.966 + jump, 0]), p), following = p.target || p.look != null
  const g = at(f, [0, jump * 0.91, 0], clamp(yaw, -1.53, 1.53), lean, jump * 0.27)
  // Rubber is always a little late: up in the air its top hangs back, and it bows to a tune only it hears.
  const nod = live ? nods(live) : 0
  // Its eyes are with him before it has turned round; in the air they roll.
  const [left, high] = live?.him && !following ? bearing(at(g, [0, 0.96, 0]), live.him) : [0, 0], sees = !!live?.him && !following && jump < 0.15 && Math.abs(left) < 1.6
  const top = coned(s, g, {
    bend: [0.24 * nod - 0.22 * jump, lean * 0.7], roll: following || sees ? 0 : roll, loose: jump * 0.05,
    mien: { gaze: following ? [clamp(yaw - clamp(yaw, -1.53, 1.53), -1, 1), Math.sin(pitch)] : sees ? [clamp(left / 0.7, -1, 1), clamp(high / 0.6, -1, 1)] : roll ? [0.8, 0] : [0, 0], open: p.shout ?? clamp(jump * 1.3), shut: live ? blink(live.now, live.seed) : 0, seed: live?.seed },
  })
  const crown = at(top, [0, 0.848, 0], 0, 0, -0.09 * rain)
  if (rain) blank(s, sized(crown, 0.64 * rain))
  return { crown: at(crown, [0, 0.872 * rain, 0]) }
}

export function coneCrowd(s: Sink, f: Frame, p: Cheer = {}) {
  const { beat = 0, jump = 1, count = 7 } = p
  const columns = count === 64 ? 16 : count === 32 ? 8 : 7
  const heads = []
  for (let i = 0; i < columns * (columns === 7 ? 1 : 4); i++) {
    const row = Math.floor(i / columns), j = (i % columns) - (columns - 1) / 2
    const t = beat - j * (columns === 7 ? 0.126 : 0.054) - row * 0.085
    const seat = at(f, [-2 * row, 0.8 * row, j * (columns === 7 ? 1.324 : 2)])
    heads.push(cone(s, seat, { ...p, jump: jump * Math.max(0, Math.sin(t * tau)) ** 2,
      roll: t * 2, lean: Math.cos(t * tau) * 0.18 }))
  }
  return heads
}
