// How the ground rushes by: what is near the eye and stands still in the world leaves a streak as long as the eye goes while the shutter is open (film.ts). He goes along with the
// eye and stays sharp. It is his speed one shall see: an eye that swings round him draws nothing out, nor does one that stands and looks after him, and when time runs slower for him it is less.
import { dot, type V3 } from '../../deadwatch/ending/mesh'
import type { State } from '../types'
import type { View } from './eye'

/** From so many m/s on, and from which on all of it; ticks the shutter is open then; and farther than this in a tick the eye has not gone there but cut. */
const RUSH = { from: 4, all: 13, open: 1.25, cut: 0.9 }

/** To the right, up and ahead, in the measure of the picture (view.wide, view.high) and in metres. */
export type Rush = readonly [number, number, number]
const NONE: Rush = [0, 0, 0]

export function rushing() {
  let last: { s: State; tick: number; at: V3; by: V3 } | null = null
  return (s: State, view: View): Rush => {
    const gone = last?.s === s ? s.tick - last.tick : -1
    if (!last || gone < 0 || gone > 12) last = { s, tick: s.tick, at: view.at, by: [0, 0, 0] }
    else if (gone > 0) {
      const by = [0, 1, 2].map((k) => (view.at[k]! - last!.at[k]!) / gone) as unknown as V3
      // One picture alone does not say it: half of what it was before.
      const k = Math.hypot(...by) > RUSH.cut ? 0 : 0.5
      last = { s, tick: s.tick, at: view.at, by: [0, 1, 2].map((i) => last!.by[i]! * 0.5 + by[i]! * k) as unknown as V3 }
    }
    const { by } = last, goes = Math.hypot(...by) * 60, r = s.ride
    const his = s.fall ? 0 : Math.hypot(r.v, r.vy) * (r.kind === 'wheel' && r.blink ? r.blink.rate : 1), v = Math.min(goes, his)
    const much = RUSH.open * Math.min(1, Math.max(0, (v - RUSH.from) / (RUSH.all - RUSH.from))) * (v / (goes || 1))
    return much <= 0 ? NONE : [(dot(by, view.right) * much) / view.wide, (dot(by, view.up) * much) / view.high, dot(by, view.ahead) * much]
  }
}
