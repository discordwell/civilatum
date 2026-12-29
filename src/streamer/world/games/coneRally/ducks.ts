import { CARS, type CarSpec } from '../../ride/cars'
import type { CarModel, V3 } from '../../types'

// The five who take it seriously, as numbers: how big what they sit in is, how it drives, and what is wrong with it.

export type Who = 'one' | 'tub' | 'shoe' | 'trolley' | 'cabinet'
export const WHO: readonly Who[] = ['one', 'tub', 'shoe', 'trolley', 'cabinet']

export interface Kind {
  /** Half its length, height and width, and how high its foot is. */
  half: V3
  low: number
  mass: number
  /** m/s on each lap, and what it holds in a bend to the left and to the right, m/s². */
  top: readonly [number, number, number]
  left: number
  right: number
  /** How hard it brakes, how near to the best line it drives (0 the middle of the road), and how it gets going. */
  brake: number
  line: number
  pull: number
}

export const KINDS: Record<Who, Kind> = {
  one: { half: [1.3, 0.9, 0.7], low: 0.12, mass: 2, top: [30, 30, 30], left: 18, right: 18, brake: 17, line: 1, pull: 9 },
  tub: { half: [2.1, 0.8, 1.1], low: 0.2, mass: 5, top: [26, 28, 30], left: 12, right: 12, brake: 10, line: 0.7, pull: 8 },
  shoe: { half: [2.2, 0.8, 0.9], low: 0.1, mass: 3, top: [27, 27, 27], left: 11, right: 11, brake: 11, line: 0.6, pull: 9.5 },
  trolley: { half: [1.5, 0.95, 0.9], low: 0.25, mass: 1.5, top: [29, 29, 29], left: 20, right: 9, brake: 12, line: 0.85, pull: 9 },
  cabinet: { half: [1.1, 1.1, 0.9], low: 0.25, mass: 6, top: [28, 28, 28], left: 15, right: 15, brake: 16, line: 0.35, pull: 8.5 },
}

/** Each as a car of job `car`: the racer's body, made as long and as wide as this one. */
const specOf = (who: Who): CarSpec => {
  const k = KINDS[who], [x, y, z] = k.half, r = CARS.racer
  const ball = Math.min(0.62, z * 0.62)
  return {
    ...r,
    wheels: [[x * 0.72, 0.32, -z * 0.86], [x * 0.72, 0.32, z * 0.86], [-x * 0.72, 0.32, -z * 0.86], [-x * 0.72, 0.32, z * 0.86]],
    hull: [[x - ball, 0.95, -(z - ball), ball], [x - ball, 0.95, z - ball, ball], [ball - x, 0.95, -(z - ball), ball], [ball - x, 0.95, z - ball, ball], [0, y * 1.7, 0, 0.5]],
    heavy: 0.8, lazy: [Math.max(0.9, z * 1.1), Math.max(1.2, x * 0.95), Math.max(1.2, x * 0.95)], mass: k.mass,
    top: 30, pull: k.pull, brake: 22, bend: [5, 20], hands: 14, hold: 40, grip: 10, hop: [0.4, 0.4], crash: 99, travel: 0.5,
    lean: who === 'one' ? 0.004 : who === 'cabinet' ? 0.012 : 0.0075,
  }
}
export const SPECS = Object.fromEntries(WHO.map((w) => [w, specOf(w)])) as Record<Who, CarSpec>
// Until a car can bring numbers of its own, theirs lie beside the five of job `car`.
Object.assign(CARS, Object.fromEntries(WHO.map((w) => [`duck.${w}`, SPECS[w]])))
export const modelOf = (who: Who) => `duck.${who}` as CarModel
