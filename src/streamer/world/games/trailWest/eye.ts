import { clamp, wrap } from '../../../roll/math'
import { DT } from '../../ride/tuning'
import type { Car, Eye, State, V3, World } from '../../types'
import { WATER } from './map'
import type { Run } from './run'
import { TALL } from './tower'

// The eye of Trail West: behind the wagon, high, and round to its left, so that he and his hat stand beside the canvas and
// not behind it. On the river it goes back and up for every ox, and looks at the middle of the tower. It never tilts.

const ROUND = 0.72
interface Cam { tick: number; yaw: number; at: [number, number, number]; high: number; far: number }
const cams = new WeakMap<object, Cam>()

export function eyeOf(r: Run, s: State, w: World): Eye {
  const c = s.ride as Car
  const wet = r.now === 'floats' || r.now === 'sits' || r.now === 'looks'
  const n = r.tower.length
  const want = {
    yaw: c.yaw,
    at: [c.at[0], wet ? WATER : c.at[1], c.at[2]] as [number, number, number],
    high: wet ? 2.7 + 0.42 * TALL * n : 3.2,
    far: wet ? 13.2 + 1.45 * n : 14.5,
  }
  if (r.now === 'floats') {
    // The wagon goes round and round: the eye does not.
    const mid = c.at
    
    want.at = [mid[0] - Math.sin(c.yaw) * Math.sin(c.roll) * -1.95, WATER, mid[2] + Math.cos(c.yaw) * Math.sin(c.roll) * 1.95]

  }
  let m = cams.get(s)
  const gone = m ? s.tick - m.tick : -1
  if (!m || gone < 0 || gone > 240) cams.set(s, (m = { tick: s.tick, ...want }))
  else {
    const to = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-gone * DT * k))
    m.yaw += wrap(want.yaw - m.yaw) * (1 - Math.exp(-gone * DT * 1.6))
    m.at = [to(m.at[0], want.at[0], 9), to(m.at[1], want.at[1], 5), to(m.at[2], want.at[2], 9)]
    m.high = to(m.high, want.high, 1.5)
    m.far = to(m.far, want.far, 1.5)
    m.tick = s.tick
  }
  const a = m.yaw - ROUND
  const back: V3 = [-Math.cos(a), 0, Math.sin(a)]
  const aim: V3 = [m.at[0], m.at[1] + m.high, m.at[2]]
  const up = 4.2 + m.high * 0.75
  const o: V3 = [aim[0] + back[0] * m.far, m.at[1] + up, aim[2] + back[2] * m.far]
  const g = w.solid.under(o[0], o[1] + 3, o[2])?.y ?? -99
  const eye: V3 = [o[0], Math.max(o[1], g + 2.5), o[2]]
  // He stands in the left half: the streamer's face lies over the lower right.
  const right: V3 = [-back[2], 0, back[0]].map((v) => -v) as unknown as V3
  const off = m.far * 0.17
  return { at: eye, aim: [aim[0] + right[0] * off, aim[1], aim[2] + right[2] * off], up: [0, 1, 0], wide: 0.86 }
}
void clamp
