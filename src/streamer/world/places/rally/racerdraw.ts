import { add, dice, hex, turned, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { bathDuck, cabinetDuck, shoeDuck, tinyDuck, trolleyDuck, type RacePose } from '../../cast'
import { clamp, rise } from '../../land/noise'
import { STUFF } from '../../types'

// The five ducks as one sees them race: on the road, squeezed in the tip of the giant cone, and in the air, where each is himself.

export type Who = 'one' | 'tub' | 'shoe' | 'trolley' | 'cabinet'
export const WHO: readonly Who[] = ['one', 'tub', 'shoe', 'trolley', 'cabinet']
/** Half its length and its width, its height, and which side of the road it likes. */
export const SIZES: Record<Who, readonly [long: number, wide: number, high: number, side: number]> = {
  one: [1.7, 1, 1.2, -1.6], tub: [1.85, 1.05, 1.5, 1.4], shoe: [1.9, 0.95, 1.6, 2.4], trolley: [1.6, 0.9, 1.9, -2.6], cabinet: [1.15, 0.9, 2.4, 0.4],
}
const FIGURES = { one: tinyDuck, tub: bathDuck, shoe: shoeDuck, trolley: trolleyDuck, cabinet: cabinetDuck }

export interface RacerPose extends RacePose {
  /** Seconds, for whatever flaps. */
  t: number
  /** How far through a great jump: 0 at the lip, 1 on the ground again; null on the road. */
  fly?: number | null
  /** Cones in the trolley. */
  bag?: number
  /** What is left in the bathtub, 1 to 0.3: he sits lower in it. */
  water?: number
}

export function drawRacer(s: Sink, who: Who, f: Frame, { fly = null, t, bag, water = 1, ...p }: RacerPose): void {
  const pose: RacePose = { cones: who === 'trolley' ? bag : 0, ...p }
  // With nobody in it nothing opens and nobody waves.
  if (fly !== null && !p.part) {
    // Everything comes apart on the way up and together again just before the ground.
    pose.air = rise(0, 0.3, fly) * (1 - rise(0.72, 0.98, fly))
    if (who === 'one') Object.assign(pose, { look: -1.2 * pose.air, wave: pose.air })
    if (who === 'cabinet') papers(s, f, t, pose.air)
  }
  if (who === 'tub' && water < 1 && !pose.air && !p.part) {
    bathDuck(s, f, { ...pose, part: 1 })
    bathDuck(s, within(f, turned([0, (water - 1) * 0.7, 0], 0)), { ...pose, part: 2 })
    return
  }
  FIGURES[who](s, f, pose)
}

const PAPER: RGB = hex(0xfffaf0)
/** What was filed flutters behind it, for as long as it flies. */
function papers(s: Sink, f: Frame, t: number, out: number): void {
  if (out < 0.1) return
  for (let i = 0; i < 9; i++) {
    const age = (t * 0.9 + dice(i)) % 1, sway = Math.sin(t * 6 + i * 2)
    const g = within(f, turned([-1.6 - age * 7, 1.8 + dice(i + 4) * 1.2 + age * 0.9 + sway * 0.3, (dice(i + 8) - 0.5) * 2 + sway * 0.5], i, t * 5 + i, sway))
    const k = 0.36 * clamp(out * 2) * (1 - age * 0.4)
    const p = (a: number, b: number): V3 => add(add(g.o, g.x, a * k), g.z, b * k * 0.75)
    s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), g.y, PAPER, STUFF.paper)
  }
}
