import { add, atIn, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Frame, State } from '../../types'
import { follow, OFF, sendTo, tk } from './arrow'
import type { Rules } from './rules'
import { onButton, osWindow, popped, type Asked } from './window'

// The end of each round: a window. The arrow stands on Don't save for a second and a half. Then it saves.

const QUESTION: Asked = { text: 'Save "MOUSE GAME (1)"?', buttons: ['Save', "Don't save"] }
/** Seconds after the last green thing has fainted. */
const T = { opens: 1.3, stays: 3.5, over: 0.7 }
export const LINGER = 6

const place = (r: Rules, s: State): Frame => {
  const g = r.greens.at(-1)!.at
  const he = s.fall?.him.at ?? s.ride.at
  // Over the one that lies there, turned to him.
  const yaw = Math.atan2(he[2] - g[2], g[0] - he[0]) || 0
  const o: V3 = [g[0] + Math.cos(yaw) * 3.4, g[1] + 4.6, g[2] - Math.sin(yaw) * 3.4]
  const f = turned(o, yaw - Math.PI / 2)
  return { o: add(o, f.x, 2.6), x: f.x, y: f.y, z: f.z }
}
export function step(r: Rules, s: State): void {
  if (!r.won) return
  const t = (s.tick - r.won) / 60
  const a = r.arrow
  // He has what he wanted: he stops by himself.
  if (t < 1.5 && !s.fall && !s.ride.air) s.ride.v *= 0.93
  if (Math.abs(t - T.opens) < 1 / 120) {
    if (!a.shown) a.tip = add(place(r, s).o, [12, 14, -8])
    sendTo(a, s, 0.6)
  }
  if (t < T.opens) return
  const f = place(r, s)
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
  if (t < T.opens || t > T.stays + T.over + 0.9) return
  osWindow(sink, place(r, s), QUESTION, popped(t - T.opens), t < T.stays + T.over * 0.5 ? 1 : 0, Math.exp(-(s.tick - r.arrow.tk) * 0.2))
}
export function eye(r: Rules, s: State, own: Eye): Eye | null {
  const t = r.won ? (s.tick - r.won) / 60 - 0.8 : -1
  if (t < 0) return null
  const f = place(r, s)
  const u = Math.min(1, t / 1.1)
  const k = u * u * (3 - 2 * u)
  const at = atIn(f, [-3.2, 0.4, 13.5])
  const aim = atIn(f, [-1.4, -1.5, 0])
  const mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
  return { at: mix(own.at, at), aim: mix(own.aim, aim), up: [0, 1, 0], wide: own.wide + (0.8 - own.wide) * k }
}
