import { add, clamp, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { hourglassIn } from '../../places/plate/pointer'
import type { Body, State, World } from '../../types'
import { go } from './hand'
import { stop } from './plays'
import { DOWN, flat, grounded, secs, type Cursor } from './state'

// Too much at once: three things on its mind, and it freezes. It is an hourglass now, and one can push it over; and the world holds its breath with it.

const LONG = 4.6
/** Everybody else moves only every so many ticks. */
const HOLDS = 5
const HALF = 2.3, ROUND = 1.45, SIZE = 1.12

/** `sulks`: only it stands still, and nobody else does; so it takes it when he is not to be had. */
export function freeze(me: Cursor, s: State, w: World, sulks = false): void {
  if (me.glass) return
  stop(me, s)
  const at = grounded(w, me.at)
  me.glass = { tick: s.tick, at, yaw: 0, tilt: 0, tiltV: 0, v: 0, till: s.tick + LONG * 60, ...(sulks && { sulks }) }
  me.pokes = []
  // It knocks the wind out of whatever it was doing.
  say(s, sulks ? 'tock' : 'frozen', sulks ? 2 : 4, at)
}
export function stepGlass(me: Cursor, s: State, w: World): void {
  const g = me.glass
  if (!g) return
  if (s.tick >= g.till) {
    me.glass = null
    me.at = add(g.at, [0, 1, 0], 2)
    me.over = DOWN + 3
    go(me, s, add(g.at, [0, 1, 0], 7), 0, 0.5)
    say(s, 'thaws', 2, g.at)
    return
  }
  const n = g.sulks ? 1 : HOLDS + 1
  if (!g.sulks) s.frozen = HOLDS
  for (const b of me.boxes) if (b.till && !g.sulks) b.till += n
  for (let i = 0; i < n; i++) {
    if (g.tiltV || g.tilt) {
      g.tiltV += (g.tilt > 0 ? 9 : 0) * Math.sin(clamp(g.tilt, 0, 1.5)) / 60 + (g.tilt >= 1.5 ? 0 : 0)
      g.tilt += g.tiltV / 60
      if (g.tilt >= 1.5) {
        if (g.tiltV > 1.2) say(s, 'can', 2, g.at, clamp(g.tiltV / 5))
        g.tilt = 1.5
        g.tiltV *= -0.28
        if (Math.abs(g.tiltV) < 0.25) g.tiltV = 0
      }
    }
    g.v *= 0.985
    const [x, z] = [g.at[0] + (Math.cos(g.yaw) * g.v) / 60, g.at[2] - (Math.sin(g.yaw) * g.v) / 60]
    g.at = [x, w.solid.under(x, g.at[1] + 1.5, z)?.y ?? g.at[1], z]
  }
  // He runs into it, and over it goes.
  const r = s.ride, far = flat(g.at, r.at)
  if (!s.fall && !s.held && far < ROUND + 1.15 && Math.abs(r.at[1] - g.at[1]) < 4 && Math.abs(r.v) > 1.2 && !g.tiltV && g.v < 1) {
    g.yaw = Math.atan2(r.at[2] - g.at[2], g.at[0] - r.at[0])
    if (g.tilt < 0.1) Object.assign(g, { tilt: 0.12, tiltV: 0.9 + Math.abs(r.v) * 0.18 })
    g.v = Math.abs(r.v) * 0.85
    say(s, 'tonk', 3, g.at, 1)
  }
}
export function glassBody(me: Cursor): Body | null {
  const g = me.glass
  if (!g || g.tilt > 0.05) return null
  return { shape: 'post', f: { o: add(g.at, [0, 1, 0], HALF), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, half: [ROUND * 0.8, HALF, ROUND * 0.8], floor: 'glass' }
}
export function drawGlass(sink: Sink, s: State, me: Cursor): void {
  const g = me.glass!
  const t = secs(s, g.tick), lies = Math.sin(g.tilt)
  const f = turned([0, 0, 0], g.yaw, 0, -g.tilt)
  // It stands on its foot, and lies on its side, and rolls about that.
  const mid: V3 = add(g.at, [0, 1, 0], HALF * Math.cos(g.tilt) + ROUND * lies)
  const pop = 1 + 0.35 * Math.exp(-t * 9) * Math.cos(t * 30)
  hourglassIn(sink, { ...f, o: add(mid, f.x, HALF * lies * 0.6) }, clamp(t / LONG), SIZE * pop)
}
