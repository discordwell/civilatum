// What the island is here before anything has been set down on it: places/first.ts.
import { mix, rise } from '../../land/noise'
import type { Bare, RGB, Weather } from '../../types'
import { asphalt } from './asphalt'
import { CANVAS, edge, F, LIP } from './plan'

const pit: RGB = [0.16, 0.09, 0.22]
/** Under the canvas it is hollow, or it could not sag. */
const under = (x: number, z: number): boolean => Math.abs(x - CANVAS.x) < CANVAS.half[0] - 1.5 && Math.abs(z - CANVAS.z) < CANVAS.half[1] - 1.5

/** The last ten minutes of a summer day, for ever. */
export const EVENING: Partial<Weather> = { top: [0.42, 0.36, 0.78], low: [1, 0.62, 0.36], glow: [1.14, 0.95, 0.76], shade: [0.5, 0.42, 0.74], sun: [0.79, 0.574, -0.2],
  // The disc stands lower than its light: over the sea, a little to the left of straight ahead from the deck.
  disc: [0.973, 0.156, -0.171] }
/** Years later it has got stuck farther to the north, and the sun is all but gone: whoever comes in at the gate sees the last of it through the loop, all the way to the canvas. It is the blue hour, deep
 * blue above and a pale band over the sea, and nowhere else on the island is it: what is yellow here is he, and what is white is under the masts (flood.ts). */
export const STUCK: Partial<Weather> = { top: [0.05, 0.19, 0.52], low: [0.56, 0.73, 0.98], glow: [0.6, 0.47, 0.45], shade: [0.47, 0.6, 0.93], sun: [0.471, 0.503, -0.725], disc: [0.545, 0.062, -0.839], clouds: 0.2, haze: [70, 460] }

export const bareFlips: Bare = {
  id: 'flips', file: 'fliplot final FINAL 2', x: 194, z: -152, rx: 72, rz: 64,
  land(x, z, y) {
    const e = edge(x, z)
    if (e < LIP + 1.5) return under(x, z) ? F - 1.3 : F
    // Outside its rim the grass comes up to it, and never over it.
    return mix(Math.min(Math.max(y, F - 0.5), F + 1.4), y, rise(LIP + 2, LIP + 14, e))
  },
  paint(x, z) {
    if (edge(x, z) > LIP) return null
    if (under(x, z)) return { floor: 'road', tint: pit }
    return { floor: 'road', tint: asphalt(x, z) }
  },
  timeless: true, light: STUCK,
}
