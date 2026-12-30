import { turned } from '../../../deadwatch/ending/mesh'
import { marked, pointer } from '../../places/plate/pointer'
import { headway } from '../../ride/splat'
import type { Fall, Shot, Sink, State } from '../../types'
import { from, ramp, sides, type MeetsMe } from '.'

/** The arrow points at him, all the way down, in case somebody has not seen him; and marks him, as one marks a file one is about to put somewhere. */
export function arrow(m: Sink, _s: State, me: MeetsMe, f: Fall, shot: Shot, t: number): void {
  const { a, b } = sides(f, me.side), comes = ramp(t, 0, 20)
  // It dabs at him now and then.
  const dabs = 0.22 * Math.max(0, Math.sin(t * 0.21)) ** 3
  const tip = from(f.him.at, a, -0.15 - 5 * (1 - comes), b, 0.95 + 0.25 - dabs + 7 * (1 - comes), 0.55 + 3 * (1 - comes))
  const box = ramp(t, 34, 46)
  if (box > 0) marked(m, turned(f.him.at, headway(f)), [1.15 * box, 0.8 * box, 1.25 * box], t / 60, undefined, 0.045)
  pointer(m, tip, shot, { size: 0.62, press: dabs * 3, ground: me.floor })
}
