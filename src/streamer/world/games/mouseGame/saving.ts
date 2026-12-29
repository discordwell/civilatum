import { add, atIn, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { framed } from '../../places/plate/framed'
import type { Eye, Frame, State } from '../../types'
import { follow, OFF, sendTo, tk } from './arrow'
import { over } from './first'
import type { Rules } from './rules'
import { onButton, osWindow, popped, type Asked } from './window'

// The end of each round: a window. The arrow stands on Don't save for a second and a half. Then it saves.

const QUESTION: Asked = { text: 'Save "MOUSE GAME (1)"?', buttons: ['Save', "Don't save"] }
/** Seconds after the last green thing has fainted. */
const T = { stands: 0.75, opens: 1.3, stays: 3.5, over: 0.7 }
export const LINGER = 6

const placed = (r: Rules, s: State): Frame => {
  const g = r.greens.at(-1)!.at
  const he = s.fall?.him.at ?? s.ride.at
  // Over the one that lies there, turned to him.
  const yaw = Math.atan2(he[2] - g[2], g[0] - he[0]) || 0
  // So high that his helmet is below its buttons, on whatever step he stands.
  const o: V3 = [g[0] + Math.cos(yaw) * 3.4, Math.max(g[1], s.fall ? he[1] - 0.6 : he[1]) + 4.9, g[2] - Math.sin(yaw) * 3.4]
  const f = turned(o, yaw - Math.PI / 2)
  return { o: add(o, f.x, 2.6), x: f.x, y: f.y, z: f.z }
}
export function step(r: Rules, s: State): void {
  if (!r.won) return
  const t = (s.tick - r.won) / 60
  const a = r.arrow
  // He has what he wanted: he stops by himself.
  if (t < 1.5 && !s.fall && !s.ride.air) s.ride.v *= 0.93
  if (t >= T.stands) r.asks ??= placed(r, s)
  if (Math.abs(t - T.opens) < 1 / 120) {
    if (!a.shown) a.tip = add(r.asks!.o, [12, 14, -8])
    sendTo(a, s, 0.6)
  }
  const f = r.asks
  if (t < T.opens || !f) return
  if (t < T.stays) follow(a, s, onButton(f, 1))
  else {
    if (Math.abs(t - T.stays) < 1 / 120) sendTo(a, s, T.over * 0.6)
    if (t < T.stays + T.over + 0.6) follow(a, s, onButton(f, 0))
    else {
      if (Math.abs(t - T.stays - T.over - 0.6) < 1 / 120) sendTo(a, s, 0.8)
      follow(a, s, OFF(f.o))
    }
    if (Math.abs(t - T.stays - T.over) < 1 / 120) tk(a, s, 'save')
  }
}
export function draw(r: Rules, sink: Sink, s: State): void {
  const t = r.won ? (s.tick - r.won) / 60 : 0
  if (!r.asks || t < T.opens || t > T.stays + T.over + 0.9) return
  osWindow(sink, r.asks, QUESTION, popped(t - T.opens), t < T.stays + T.over * 0.5 ? 1 : 0, Math.exp(-(s.tick - r.arrow.tk) * 0.2))
}
export function eye(r: Rules, s: State, own: Eye, shape: number): Eye | null {
  const f = r.asks
  if (!f) return null
  const before = framed({ at: atIn(f, [-3.2, 0.5, 14.5]), aim: atIn(f, [-1.4, -1.8, 0]), up: [0, 1, 0], wide: 0.8 }, shape)
  return over(own, before, ((s.tick - r.won) / 60 - T.stands) / 1.1)
}
