import type { Sink } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { white } from '../../../roll/props/kit'
import { STUFF, type State, type V3, type World } from '../../types'
import { flying, lands } from './out'

// Where he will come down without the car: a ring on the floor that closes round the point the nearer he is.

export function drawMark(sink: Sink, s: State, w: World): void {
  const f = flying(s)
  if (!f || s.held || f.him.at[1] - (w.solid.under(f.him.at[0], f.him.at[1], f.him.at[2])?.y ?? 0) < 3) return
  const l = lands(w, f, s.input)
  if (!l) return
  const r = 0.7 + clamp(l.in / 2.5) * 1.5, wide = 0.2, y = l.at[1] + 0.09
  const n = 24, turn = s.tick * 0.02
  for (let i = 0; i < n; i++) {
    if (i % 6 > 3) continue
    const [a, b] = [turn + (i / n) * Math.PI * 2, turn + ((i + 1) / n) * Math.PI * 2]
    const p = (t: number, k: number): V3 => [l.at[0] + Math.cos(t) * k, y, l.at[2] + Math.sin(t) * k]
    sink.quad(p(a, r), p(a, r + wide), p(b, r + wide), p(b, r), [0, 1, 0], white, STUFF.flat)
  }
}
