import { mix3, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { nameTag } from '../../world/places/trail/west'
import { measure } from '../../world/signs'
import type { Shot } from '../../world/types'
import { SHEET } from '../sheet'

// A viewer's name, in the show: one reads all of it, or it is not there.

/** How high its letters are, for a metre of the island (west.ts); less than so many pixels nobody can read. */
const HIGH = 0.3, LEAST = 8
/** What lies over the island on LaunchShow's sheet: the title in its corner, and the counter. And your face, in shares of the picture's width from
 * its lower right corner. */
const TAKEN = [{ x0: 36, y0: 34, x1: 384, y1: 292 }, { x0: 40, y0: 352, x1: 662, y1: 600 }] as const
const FACE = { w: 0.31, h: 0.34 }

/** The name over somebody at `o`, or with `left` beside him: so many metres to the left of it, and the longer it is the farther. */
export function called(sink: Sink, o: V3, name: string, shot: Shot, left?: number): void {
  const at = shot.see(o)
  if (!at) return
  const metre = shot.h / (2 * Math.tan(shot.wide / 2) * at.far)
  const k = Math.max(1, Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2]) / 11)
  const [w, h] = [measure(name, HIGH).w * k * metre, 1.5 * HIGH * k * metre]
  if (HIGH * k * metre < LEAST) return
  // At the edge of the picture it goes a little to the side, so that it is in it.
  const x = left === undefined ? Math.min(at.x, shot.w - w / 2 - 6) : at.x - left * metre - w / 2
  const box = { x0: x - w / 2, y0: at.y - h / 2, x1: x + w / 2, y1: at.y + h / 2 }
  if (box.x0 < 4 || box.y0 < 4 || at.x > shot.w) return
  if (box.x1 > shot.w * (1 - FACE.w) && box.y1 > shot.h - shot.w * FACE.h) return
  const { m, y } = SHEET.at(shot.w, shot.h)
  if (TAKEN.some((b) => box.x1 > b.x0 * m && box.x0 < b.x1 * m && box.y1 > y + b.y0 * m && box.y0 < y + b.y1 * m)) return
  const by = (x - at.x) / metre
  const right: V3 = [shot.vp[0]!, shot.vp[4]!, shot.vp[8]!], long = Math.hypot(...right)
  // Nearer to the eye than he is with his hat, on the line on which one sees it.
  nameTag(sink, mix3([o[0] + (right[0] / long) * by, o[1] + (right[1] / long) * by, o[2] + (right[2] / long) * by], shot.at, 0.12), name, shot)
}
