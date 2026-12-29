// The family's station wagon with everything they own on it: the boot one looks into all the way, four of them at its windows, he on
// his books, and the tower. All of it is drawn out of plain numbers.
import { atIn, box, dirIn, hex, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { chassis, rubber } from '../../cast/car'
import { piece } from '../../cast/paint'
import { at, block, gold, ink, lathe, line, metal, oak, orange, red, sides, tau, teal, wheat, white } from '../../../roll/props/kit'
import { STUFF, type Car } from '../../types'
import { CARS, REST } from '../../ride/cars'
import { CELL } from '../../places/exit/luggage'

/** The roof rack: where the tower stands. */
export const ROOF: V3 = [-0.95, 4.42, 0]
/** The boot: its lower left corner as one sees it from behind, inside, and how deep it is. */
export const BOOT = { x: -3.62, y: 1.62, left: -3 * CELL, deep: 1.5 }
/** Mom, the kid, Grandma, the dog: where they sit. Dad's seat is the chassis's. */
export const SEATS = { mom: [1.0, 1.74, -0.86], kid: [-0.92, 1.92, 0.9], grandma: [-0.95, 1.74, -0.9], dog: [-1.62, 1.62, 0.02] } as const
const SPEC = { x: 2.641, z: 1.768, r: 0.67, seat: [1.0, 2.42, 0.86] as V3 }

const pane = hex(0x86cce7), lamp = hex(0xffe08a), shadowy = hex(0x5b4a5f)
const Z = 1.72
const tyre = rubber(0.67, 0.31, metal)

const shell = piece((s, f) => {
  // The lower half: teal, a strip of wood, white bumpers.
  block(s, at(f, [0, 0.98, 0]), [3.86, 0.57, 1.766], teal, 0.178, 1)
  block(s, at(f, [2.95, 1.6, 0]), [0.92, 0.32, 1.72], teal, 0.16, 1)
  for (const k of sides) {
    block(s, at(f, [3.86 * k, 0.72, 0]), [0.17, 0.15, 1.82], white)
    box(s, at(f, [-0.9, 1.66, Z * k]), [2.86, 0.5, 0.05], teal, 1)
    box(s, at(f, [-0.86, 1.5, 1.782 * k]), [2.86, 0.32, 0.027], oak)
    for (const y of [1.2, 1.8]) box(s, at(f, [-0.86, y, 1.8 * k]), [2.88, 0.045, 0.024], wheat)
    for (const x of [-1.85, 0.12]) box(s, at(f, [x, 1.96, k * 1.8]), [0.2, 0.05, 0.05], white)
    lathe(s, at(f, [3.82, 1.42, k * 1.3], 0, 0, -tau / 4), [[0, 0.3], [0.1, 0.3, lamp], [0.12, 0.2]], white, 14)
    for (const y of [1.05, 1.5]) box(s, at(f, [-3.87, y, k * 1.52]), [0.04, 0.18, 0.17], y > 1.2 ? red : orange, STUFF.glow)
    // What holds the roof up.
    line(s, f, [2.55, 1.8, k * 1.66], [1.7, 4.08, k * 1.58], 0.085, teal, 6)
    line(s, f, [0.02, 2.1, k * 1.7], [0.02, 4.1, k * 1.6], 0.08, teal, 6)
    line(s, f, [-2.0, 2.1, k * 1.7], [-2.0, 4.1, k * 1.6], 0.09, teal, 6)
    line(s, f, [-3.72, 1.6, k * 1.7], [-3.72, 4.1, k * 1.6], 0.09, teal, 6)
    // The pane beside the boot does not open.
    box(s, at(f, [-2.86, 2.95, k * 1.7]), [0.8, 0.95, 0.02], pane, STUFF.glass)
    // Seats.
    for (const x of [1.0, -0.94]) {
      block(s, at(f, [x, 1.66, k * 0.86]), [0.74, 0.13, 0.78], orange, 0.1)
      if (x < 0 || k < 0) block(s, at(f, [x - 0.72, 2.16, k * 0.86], 0, 0, 0.14), [0.14, 0.52, 0.66], red, 0.1)
    }
  }
  box(s, at(f, [0, 1.56, 0]), [3.7, 0.04, 1.7], shadowy)
  box(s, at(f, [3.86, 1.36, 0]), [0.026, 0.24, 0.8], ink)
  for (const y of [1.25, 1.45]) box(s, at(f, [3.9, y, 0]), [0.038, 0.034, 0.74], metal)
  // The dashboard, and a roof with a rack on it.
  block(s, at(f, [2.18, 2.02, 0]), [0.2, 0.2, 1.62], hex(0x6b3a2e), 0.08)
  block(s, at(f, [-1.0, 4.2, 0]), [2.86, 0.1, 1.7], white, 0.09)
  block(s, at(f, [-1.0, 4.1, 0]), [2.8, 0.06, 1.66], teal, 0.02)
  for (const z of [-1.42, 1.42]) {
    for (const x of [-3.4, -1.7, 0.2, 1.5]) line(s, f, [x, 4.28, z], [x, 4.46, z], 0.06, ink, 5)
    line(s, f, [-3.6, 4.46, z], [1.7, 4.46, z], 0.055, metal, 6)
  }
  for (const x of [-2.9, -0.9, 1.1]) line(s, f, [x, 4.42, -1.42], [x, 4.42, 1.42], 0.045, metal, 5)
  // The tail below the boot.
  block(s, at(f, [-3.8, 1.3, 0]), [0.1, 0.36, 1.36], teal, 0.06, 1)
  box(s, at(f, [-3.915, 1.24, 0]), [0.025, 0.17, 0.42], gold)
  // What one sees round the boot from behind.
  for (const k of sides) box(s, at(f, [-3.0, 2.8, k * 1.66]), [0.7, 1.2, 0.015], shadowy)
  box(s, at(f, [-2.1, 1.98, 0]), [0.05, 0.38, 1.6], shadowy)
})
/** The door of the boot, hinged at the roof: its frame, and glints on the glass. */
const hatch = piece((s, f) => {
  for (const k of sides) line(s, f, [0, 0, k * 1.6], [0, -2.36, k * 1.62], 0.085, teal, 6)
  line(s, f, [0, 0, -1.6], [0, 0, 1.6], 0.1, teal, 6)
  line(s, f, [0, -2.36, -1.62], [0, -2.36, 1.62], 0.1, teal, 6)
  box(s, at(f, [-0.05, -2.36, 0]), [0.07, 0.06, 0.34], white)
  const glint = (z: number, wide: number) => {
    const p = (y: number, d: number): V3 => atIn(f, [-0.03, y, z + d])
    s.quad(p(-0.14, 0.5), p(-0.14, 0.5 + wide), p(-1.1, wide - 0.1), p(-1.1, -0.1), [-f.x[0], -f.x[1], -f.x[2]], hex(0xd8f3ff), 0)
  }
  glint(0.7, 0.12)
  glint(0.42, 0.05)
})

/** The mouse's cheese, whole, 1 m from its middle to its rim: nobody has bitten into it yet. It stands upright, its axle along z. */
export const wholeCheese = piece((s, f) => {
  const n = 40, wax = hex(0xff293c), lip = hex(0xff6640)
  const p = (a: number, r: number, z: number): V3 => atIn(f, [Math.sin(a) * r, -Math.cos(a) * r, z])
  for (const k of sides) for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * tau, ((i + 1) / n) * tau]
    s.room(6)
    // The colour of a cheese's face says where on it one is: the painter puts the holes there.
    for (const [t, r] of [[a, 0.9], [b, 0.9], [b, 0], [a, 0.9], [b, 0], [a, 0]] as const) {
      const [u, v] = [Math.sin(t) * r, -Math.cos(t) * r]
      s.corner(...p(t, r, 0.485 * k), ...(dirIn(f, [0, 0, k])), [u, v, k], STUFF.cheese)
    }
    const out = (t: number, z: number): V3 => dirIn(f, [Math.sin(t) * Math.sqrt(1 - z * z), -Math.cos(t) * Math.sqrt(1 - z * z), z])
    s.quad(p(a, 0.9, 0.49 * k), p(b, 0.9, 0.49 * k), p(b, 1, 0.42 * k), p(a, 1, 0.42 * k), out((a + b) / 2, 0.6 * k), lip, STUFF.gloss)
    if (k > 0) s.quad(p(a, 1, 0.42), p(b, 1, 0.42), p(b, 1, -0.42), p(a, 1, -0.42), out((a + b) / 2, 0), wax, STUFF.gloss)
  }
})

/** Draws the car and says where in it things are. `door` 1: the boot stands open. `lean`: how far they hang out, over to the right. */
export function wagon(s: Sink, foot: Frame, c: Car, door: number, lean: number) {
  const k = CARS.family
  const { body, seat, wheel } = chassis(s, at(foot, [0, 0, 0], 0, lean * 0.05), { steer: -c.steer * k.lock, part: 7 }, SPEC)
  shell(s, body)
  hatch(s, at(body, [-3.72, 4.08, 0], 0, 0, -door * 1.9))
  c.wheels.forEach(({ press, turn }, i) => {
    const [x, y, z] = k.wheels[i]!, out = Math.sign(z)
    const f = at(foot, [x, y + (press - REST) * k.travel, 1.7 * out], i < 2 ? -c.steer * k.lock : 0, 0, -turn)
    tyre(s, out < 0 ? at(f, [0, 0, 0], Math.PI) : f)
  })
  return { body, seat, wheel, roof: at(body, ROOF) }
}
/** The corner of a cell of the boot, `x` from the left as one sees it from behind and `y` from below, as a frame that faces the one who looks. */
export const cell = (body: Frame, x: number, y: number, out = 0): Frame => at(body, [BOOT.x + 0.1 - out, BOOT.y + y * CELL, BOOT.left + x * CELL], -tau / 4)
