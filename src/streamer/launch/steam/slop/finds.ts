import { add, box, hex, Sink as Draft, stamp, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { cone, duck, flamingo } from '../../../world/cast'
import { hatOf } from '../../../world/hero/hats'
import { board } from '../../../world/signs'
import { STUFF } from '../../../world/types'

// What the check finds first, on the grass before the mountain: they stand there side by side, are framed one after the other, and are the first that go.

export interface Find {
  /** Metres to the right of the middle, away from the eye, and how it is turned, in degrees to the left of looking at the eye. */
  x: number
  z: number
  turn: number
  /** How high it stands off the ground, and the box round it: half as wide, and as high. */
  up?: number
  half: number
  high: number
  size?: number
  draw(s: Sink, f: Frame, t: number): void
}

const cube = new Draft()
const cubed = (s: Sink, f: Frame): void => {
  if (!cube.n) hatOf('cube').draw(cube)
  stamp(s, cube, f)
}
const signs = board('SIGNS AHEAD', 'card', { high: 0.62, wide: 3.4, post: 2.5 })
const teal = hex(0x23b9b0), dark = hex(0x22313a), light = hex(0xaef7ee), pink = hex(0xff5fa8)
/** Somebody has put a vape there, for a ramp. */
function vape(s: Sink, f: Frame): void {
  const g = turned([0, 0, 0], 0, 0, 0.3), at = (p: V3): Frame => ({ o: add(add(add(f.o, f.x, p[0] * g.x[0] + p[1] * g.y[0]), f.y, 0.55 + p[0] * g.x[1] + p[1] * g.y[1]), f.z, p[2]),
    x: add(add([0, 0, 0], f.x, g.x[0]), f.y, g.x[1]), y: add(add([0, 0, 0], f.x, g.y[0]), f.y, g.y[1]), z: f.z })
  box(s, at([0, 0, 0]), [2.3, 0.34, 0.95], teal, STUFF.gloss)
  box(s, at([-0.2, 0.36, 0]), [1.5, 0.03, 0.6], light, STUFF.gloss)
  box(s, at([2.62, 0.02, 0]), [0.4, 0.2, 0.42], dark, STUFF.gloss)
  box(s, at([-2.12, 0.36, 0]), [0.1, 0.04, 0.32], pink, STUFF.glow)
}

/** In the order of the list (content/steam.ts). */
export const FINDS: readonly Find[] = [
  { x: -6.2, z: 1.6, turn: 40, half: 1.1, high: 3.5, draw: (s, f, t) => void flamingo(s, f, { seed: 1, nod: 0.06 * Math.sin(t * 2.1), left: 0.4 }) },
  { x: -4.3, z: 3.6, turn: -24, half: 1.1, high: 3.5, draw: (s, f, t) => void flamingo(s, f, { seed: 4, nod: 0.05 * Math.sin(t * 1.7 + 2), turn: 0.5 }) },
  { x: -3.1, z: -0.4, turn: 0, half: 0.62, high: 1.5, draw: (s, f) => void cone(s, f) },
  { x: -1.1, z: 1.5, turn: 24, half: 1.25, high: 1.95, size: 2.2, draw: cubed },
  { x: 1.7, z: 4, turn: -14, up: 1.1, half: 1.6, high: 2.5, size: 2.8, draw: cubed },
  { x: 4.7, z: 7.4, turn: -6, half: 1.9, high: 4.5, draw: (s, f) => stamp(s, boarded(), f) },
  { x: -1.6, z: 7.6, turn: 112, half: 2.6, high: 1.9, draw: vape },
  { x: -1.5, z: -2.7, turn: 26, half: 0.95, high: 1.9, draw: (s, f, t) => void duck(s, f, { nod: 0.08 * Math.sin(t * 3) }) },
  { x: 0.5, z: -1.9, turn: -22, half: 0.95, high: 1.9, draw: (s, f, t) => void duck(s, f, { nod: 0.08 * Math.sin(t * 3 + 1), style: 3 }) },
  { x: 2.7, z: 0.1, turn: -34, half: 0.95, high: 1.9, draw: (s, f, t) => void duck(s, f, { nod: 0.08 * Math.sin(t * 3 + 2), style: 1 }) },
]
const sign = new Draft()
const boarded = (): Sink => {
  if (!sign.n) signs.draw(sign)
  return sign
}
