import { atIn, box, dice, hex, turned, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { cone } from '../../../roll/props/road'
import { sides, white } from '../../../roll/props/kit'
import { write } from '../../signs'
import { STUFF, type Site } from '../../types'

// What has happened to the folder of this place (it is set up by places/ring/gates.ts): somebody has driven over it, twice; it has been clamped, ticketed and passed by the
// scrutineers; and out of its top look two cones, for that is what was in it.

const FACE = 0.68, TILT = 0.075, HIGH = 9, YAW = Math.atan2(82, -161)
const INK = hex(0x2c2638), RED = hex(0xd8202f), TAPE = hex(0xf0dcae), RUBBER: RGB = [0.13, 0.12, 0.16], YELLOW = hex(0xffc21a), GREEN = hex(0x1d9a58)

export function wornFolder(site: Site): void {
  const f = turned([161, site.land(161, 82) || 0, 82], YAW)
  /** A point of its front, as one reads it who comes: across to the right, and up; or of its back. */
  const page = (x: number, y: number, turn = 0): Frame => within(within(f, turned([FACE + y * TILT, y, 0], Math.PI / 2, TILT)), turned([x, 0, 0], 0, 0, turn))
  const back = (x: number, y: number, turn = 0): Frame => within(within(f, turned([-0.735 - y * 0.02, y, 0], -Math.PI / 2, 0.02)), turned([x, 0, 0], 0, 0, turn))
  const flat = (s: Sink, g: Frame, x: number, y: number, w: number, h: number, c: RGB, up = 0.012, stuff: number = STUFF.paper): void => {
    const p = (u: number, v: number): V3 => atIn(g, [x + u * w, y + v * h, up])
    s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), g.z, c, stuff)
  }
  site.draw((s) => {
    // Two tyres, straight across, up one side and down the other.
    for (const [x0, y0, turn, n] of [[-7.1, 2.2, 0.16, 24], [4.4, 6.0, -0.14, 21]] as const) for (const k of [0, 0.62]) for (let i = 0; i < n; i++) {
      const g = page(x0 + i * 0.112 * Math.cos(turn) - k * Math.sin(turn), y0 + i * 0.112 * Math.sin(turn) + k * Math.cos(turn), turn)
      if (dice(i + k * 9 + x0) > 0.12) { flat(s, g, 0, 0.09, 0.034, 0.08, RUBBER); flat(s, g, 0.035, -0.09, 0.034, 0.08, RUBBER) }
    }
    // A ticket behind an elastic band, and what the scrutineers think of it.
    const ticket = page(-5.75, 5.6, -0.12)
    flat(s, ticket, 0, 0, 0.72, 1.0, white, 0.02)
    flat(s, ticket, 0, 0.78, 0.72, 0.2, YELLOW, 0.026)
    write(s, within(ticket, turned([0, 0.77, 0.032], 0)), 'PARKED', { high: 0.24, colour: INK, seed: 2 })
    write(s, within(ticket, turned([0, 0.02, 0.032], 0)), 'on: the race\nsince: always', { high: 0.2, colour: INK, seed: 4, wide: 1.3 })
    const passed = page(5.75, 2.6, 0.14)
    for (const [w, h, c, up] of [[1.12, 0.62, GREEN, 0.014], [1.02, 0.52, white, 0.018]] as const) flat(s, passed, 0, 0, w, h, c, up)
    write(s, within(passed, turned([0, 0.14, 0.024], 0)), 'PASSED', { high: 0.4, colour: GREEN, seed: 6, fat: 0.62 })
    write(s, within(passed, turned([0, -0.28, 0.024], 0)), '(nobody looked)', { high: 0.2, colour: INK, seed: 7 })
    // Chequered tape along its foot, on both sides of the door.
    for (const a of sides) for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) flat(s, page(a * (4.35 + i * 0.235), 0.62 + j * 0.235), 0, 0, 0.1175, 0.1175, (i + j) % 2 ? INK : white, 0.013, STUFF.tape)
    // Whoever leaves reads this.
    flat(s, back(-5.7, 5.4, 0.05), 0, 0, 1.45, 0.85, TAPE, 0.014)
    flat(s, back(5.75, 2.3, -0.06), 0, 0, 1.5, 0.68, white, 0.014)
    write(s, within(back(-5.7, 5.4, 0.05), turned([0, 0, 0.02], 0)), 'still racing', { high: 0.5, colour: INK, wide: 2.6, seed: 9 })
    write(s, within(back(5.75, 2.3, -0.06), turned([0, 0, 0.02], 0)), 'no refunds for cones', { high: 0.4, colour: RED, wide: 2.6, seed: 10 })
    for (const [x, y, turn, l] of [[6.3, 7.4, 0.8, 1.1], [-6.6, 7.9, -0.7, 1], [-4.9, 1.5, 0.3, 0.9]] as const) flat(s, page(x, y, turn), 0, 0, l, 0.2, TAPE, 0.016, STUFF.tape)
  }, { seen: 75 })
  site.draw((s) => {
    cone(s, within(f, turned([0.05, HIGH - 0.75, -5.2], 0.4, 0.16)), 1.5)
    cone(s, within(f, turned([-0.1, HIGH - 0.9, 5.3], 1, -0.22)), 1.9)
    // A flag that was folded too often.
    const g = within(f, turned([0.05, HIGH + 0.2, 2.1], Math.PI / 2, 0, 0.16))
    box(s, within(g, turned([-0.75, 0.3, 0], 0)), [0.05, 1.5, 0.05], [0.86, 0.66, 0.42], STUFF.wood)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const z = (u: number): number => 0.12 * Math.sin(u * 1.9), p = (u: number, v: number): V3 => atIn(g, [-0.7 + u * 0.36, 0.5 + v * 0.32, z(u)])
      s.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), g.z, (i + j) % 2 ? INK : white, STUFF.cloth)
    }
  }, { seen: 320 })
}
