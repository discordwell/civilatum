import { cone as traffic } from '../../roll/props/road'
import { at, box, ink, lathe, orange, piece, puff, sides, tau, white, type Frame, type Sink, type View } from './paint'
const shell = piece(traffic)
interface Cheer extends View {
  jump?: number
  roll?: number
  lean?: number
}
export function cone(s: Sink, f: Frame, p: Cheer = {}) {
  const { jump = 0, roll = 0, lean = 0, far } = p
  const g = at(f, [0, jump * 0.91, 0], 0, lean, jump * 0.27)
  if (!far) shell(s, g)
  else {
    box(s, at(g, [0, 0.077, 0]), [0.536, 0.084, 0.536], ink)
    lathe(s, g, [[0.154, 0.464], [1.382, 0.108]], orange, 7)
  }
  for (const k of sides) {
    const socket = at(g, [0.216, 0.958 + k * jump * 0.083, k * 0.212], -k * 0.34)
    puff(s, socket, [0.187, 0.221, 0.222], white, far ? 5 : 10)
    const t = roll * tau * k
    puff(s, at(socket, [0.165, Math.sin(t) * 0.076, Math.cos(t) * 0.087]),
      [0.073, 0.115, 0.101], ink, far ? 4 : 8)
  }
}
export function coneCrowd(s: Sink, f: Frame, p: Cheer & { beat?: number } = {}) {
  const { beat = 0, jump = 1 } = p
  for (let i = -3; i <= 3; i++) {
    const t = beat - i * 0.126
    cone(s, at(f, [0, 0, i * 1.324]), { ...p, jump: jump * Math.max(0, Math.sin(t * tau)) ** 2,
      roll: t * 2, lean: Math.cos(t * tau) * 0.18 })
  }
}
