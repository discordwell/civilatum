import { Sink, stamp, turned, type Frame } from '../../deadwatch/ending/mesh'
import { pair, standing, type Pose } from '../../roll/pose'
import { hatOf } from '../../world/hero/hats'
import { mouse } from '../../world/hero/mouse'
import type { State } from '../../world/types'

// Whoever else plays it: the whole mouse that he is, with a hat of his own.

/** hero/ draws him for this size of his soles. */
const SOLE = 0.65
const sized = (f: Frame, k: number): Frame => ({ o: f.o, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k, f.y[1] * k, f.y[2] * k], z: [f.z[0] * k, f.z[1] * k, f.z[2] * k] })
const work = new Sink(), hatWork = new Sink()
/** A mouse in this frame, `k` times his size, with his soles at its origin. */
export function whole(sink: Sink, s: State, f: Frame, p: Pose, k: number, hat: string): void {
  work.clear()
  const alone: State = { ...s, act: null, acting: undefined, fall: null, foot: null, hats: [], gear: { head: 'helmet' } }
  const lid = sized(mouse(work, alone, turned([0, 0, 0], 0), p, 1), 1 / SOLE)
  hatWork.clear()
  hatOf(hat).draw(hatWork, s.tick / 60, {})
  stamp(work, hatWork, lid)
  stamp(sink, work, f, k)
}

/** Arms in the air, legs still running. */
export function falls(t: number): Pose {
  const w = Math.sin(t * 21), k = Math.sin(t * 27)
  return { ...standing(), yaw: 0, turn: 0, up: 0.95, nod: 0.3, hands: pair(-0.1, 1.25 + 0.14 * w, 1.05), arms: 0.92, feet: [[0.4 * k, 0.24, -0.4], [-0.4 * k, 0.24, 0.4]], toes: [0.4, -0.4],
    wide: 1, mouth: 0.9, ears: 1, curl: 0.3, lift: -0.6, wag: 1, shell: 0.12 }
}
