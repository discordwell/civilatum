import { rod, type Sink } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { red, white } from '../../../roll/props/kit'
import { heart } from '../../ride/cars'
import { STUFF, type Car, type State, type V3, type World } from '../../types'
import { GONE, YANK } from './lead'
import { flying, lands } from './out'
import type { Evening } from './state'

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

/** At the very end: his seat belt, up to where the car has gone. It hangs loose, until it is at its end. */
export function drawBelt(sink: Sink, r: Evening, s: State): void {
  if (r.phase !== 'won' || !s.fall || r.t < 30) return
  const a = s.fall.him.at, b = heart(s.ride as Car), high = Math.max(1, b[1] - a[1])
  // For the first six metres of a fall hero/ draws it.
  if (s.tick < s.fall.still && Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 6) return
  const tight = ease((r.t - GONE - YANK + 26) / 24), n = 14
  const at = (i: number): V3 => {
    const u = i / n, slack = Math.sin(Math.PI * Math.min(1, u * Math.max(1, high / 26))) * 1.7 * (1 - tight)
    const shakes = tight * Math.sin(r.t * 2.3 + i) * 0.05
    return [a[0] + (b[0] - a[0]) * u + slack * 0.7 + shakes, a[1] - 0.1 + high * u, a[2] + (b[2] - a[2]) * u + slack + shakes]
  }
  for (let i = 0; i < n; i++) rod(sink, at(i), at(i + 1), 0.07, red, 0, 5)
}
