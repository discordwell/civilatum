// The family's station wagon with everything they own on it: the boot one looks into all the way, four of them at its windows, he on
// his books, and the tower. All of it is drawn out of plain numbers.
import { atIn, dirIn, hex, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, sides, tau } from '../../../roll/props/kit'
import { familyCar } from '../../cast'
import { piece } from '../../cast/paint'
import { CELL } from '../../places/exit/luggage'
import { CARS, REST } from '../../ride/cars'
import { toFrame } from '../../ride/turns'
import { STUFF, type Car } from '../../types'

/** The roof rack: where the tower stands. */
export const ROOF: V3 = [-0.95, 4.52, 0]
/** The boot: its lower left corner as one sees it from behind, inside. */
export const BOOT = { x: -3.62, y: 1.65, left: -3 * CELL }
/** Mom, the kid, Grandma, the dog: where they sit. Dad's seat is the car's. */
export const SEATS = { mom: [1.0, 1.72, -0.86], kid: [-0.78, 1.9, 0.9], grandma: [-0.82, 1.72, -0.9], dog: [-1.3, 1.62, 0.02] } as const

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

/** What is special about it just now. `door` 1: the boot stands open; `doors`: how far each side door is, front left, front right, back left, back right. */
export interface Fittings { door: number; doors?: readonly [number, number, number, number]; /** Which one is held on with tape, 1 to 4. */ taped?: number; /** The one that has come off, and how far. */ off?: { i: number; off: number } | null }
/** Draws the car and says where in it things are. `lean`: how far they hang out, over to the right. */
export function wagon(s: Sink, foot: Frame, c: Car, { door, doors, taped = 0, off }: Fittings, lean: number) {
  const k = CARS.family, steer = -c.steer * k.lock, tilt = at(foot, [0, 0, 0], 0, lean * 0.05)
  const open = doors ? Math.max(...doors) : 0
  // The doors are said one at a time: whichever stands open the farthest.
  const which = off ? off.i : open > 0.01 ? doors!.indexOf(open) + 1 : taped
  const { body, seat, wheel } = familyCar(s, tilt, { closed: 1, bags: 0, hatch: door, steer, part: 5, open: off ? 0 : open, door: which || undefined, off: off?.off ?? 0, tape: taped && which === taped ? 1 : 0, burst: c.burst })
  familyCar(s, tilt, { closed: 1, bags: 0, hatch: door, part: 6, burst: c.burst })
  familyCar(s, tilt, { closed: 1, bags: 0, steer, part: 7, burst: c.burst })
  c.wheels.forEach(({ press, turn }, i) => {
    // One that has come off rolls where it likes (the bug wheelsOff).
    const gone = c.lost[i], [x, y, z] = k.wheels[i]!
    if (gone) familyCar(s, at(toFrame(gone.q, gone.at), [-x, -y, -z]), { closed: 1, bags: 0, part: i + 1 })
    else familyCar(s, at(foot, [0, (press - REST) * k.travel, 0]), { closed: 1, bags: 0, steer, turn, part: i + 1, burst: c.burst })
  })
  return { body, seat, wheel, roof: at(body, ROOF) }
}
/** The corner of a cell of the boot, `x` from the left as one sees it from behind and `y` from below, as a frame that faces the one who looks. */
export const cell = (body: Frame, x: number, y: number, out = 0): Frame => at(body, [BOOT.x + 0.1 - out, BOOT.y + y * CELL, BOOT.left + x * CELL], -tau / 4)
