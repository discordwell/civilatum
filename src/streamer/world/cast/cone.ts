import { cone as traffic } from '../../roll/props/road'
import { at, box, clamp, ink, lathe, orange, piece, puff, sides, tau, white,
  type Frame, type Sink, type View } from './paint'
import { aim, type Gaze } from './pose'

const shell = piece(traffic)
const simple = piece((s, g) => {
  box(s, at(g, [0, 0.077, 0]), [0.536, 0.084, 0.536], ink)
  lathe(s, g, [[0.154, 0.464], [0.49, 0.365, white], [0.713, 0.301], [1.382, 0.108]], orange, 6, 0, 'top')
})
interface Cheer extends View, Gaze {
  jump?: number
  roll?: number
  lean?: number
  rain?: number
  beat?: number
  count?: number
}
export function cone(s: Sink, f: Frame, p: Cheer = {}) {
  const { jump = 0, roll = 0, lean = 0, far, rain = 0 } = p
  const light = far || (p.count ?? 0) >= 32
  const { yaw, pitch } = aim(at(f, [0, 0.966 + jump, 0]), p)
  const following = p.target || p.look != null
  const g = at(f, [0, jump * 0.91, 0], clamp(yaw, -1.53, 1.53), lean, jump * 0.27)
  const paint = light ? simple : shell
  paint(s, g)
  for (const k of sides) {
    const socket = at(g, [0.216, 0.958 + k * jump * 0.083, k * 0.212], -k * 0.34)
    puff(s, socket, [0.187, 0.221, 0.222], white, light ? 5 : 10)
    const t = roll * tau * k
    const dy = following ? Math.sin(pitch) * 0.12 : Math.sin(t) * 0.076
    const dz = following ? -Math.sin(yaw) * 0.061 - k * 0.034 : Math.cos(t) * 0.087
    puff(s, at(socket, [0.165, dy, dz]), [0.073, 0.115, 0.101], ink, light ? 4 : 8)
  }
  const crown = at(g, [0, 1.348, 0], 0, 0, -0.09 * rain)
  if (rain) paint(s, crown, 0.64 * rain)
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
