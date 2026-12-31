import { atIn, box, cross, hex, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, line, red, sides, wheat, white } from '../../../roll/props/kit'
import { write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { gone, HIGH, HOUSE, LAWN, missing, SQUARE } from './ground'
import { garage, house, kennel, PAINTWORK } from './house'
import { dustbin, letterbox } from './roadside'

// The house in Maple Drive, and the line up to which it is still there. Behind it is only its plan: rooms in pencil, a stair
// into nothing, the squares of the paper, and where squares have dropped out, the paper under everything.

export const houseFrame: Frame = turned([...HOUSE.at], HOUSE.yaw)
export const KENNEL_AT: Frame = at(houseFrame, [8.6, 0, -11.8], 0.35)
const pencil = hex(0x6b5b8f), faint = hex(0xbcb2d2)

export function* home(site: Site): Generator<void, void, void> {
  const f = houseFrame
  site.draw((s) => house(s, f, PAINTWORK[0], 1, true), { seen: 500 })
  site.draw((s) => {
    box(s, at(f, [2.7, 2.75, 0]), [2.54, 2.75, 6.24], white)
    // Its half roof is a slope one can roll on, and falls off behind.
    const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
    const n = unit(cross(sub(p(6, 5.5, 6), p(6, 5.5, -6)), sub(p(0.8, 8.4, 0), p(6, 5.5, -6))))
    s.quad(p(6, 5.5, 6.9), p(6, 5.5, -6.9), p(0.8, 8.45, -6.9), p(0.8, 8.45, 6.9), n[1] < 0 ? [-n[0], -n[1], -n[2]] : n, white, 0)
    box(s, at(f, [6, 0.15, 0]), [0.9, 0.15, 2.1], white)
    for (const z of sides) box(s, at(f, [6.15, 2.2, 1.7 * z]), [0.12, 2.2, 0.12], white)
  }, { solid: 'only', floor: 'wood' })
  site.draw((s) => rooms(s, f))
  yield
  const g = at(f, [3.2, 0, 12.6])
  site.draw((s) => {
    garage(s, g, PAINTWORK[0], 0.72)
    dustbin(s, at(g, [4.4, 0, 3.6]))
    dustbin(s, at(g, [4.1, 0, 5]))
  }, { solid: true, floor: 'wood', seen: 260 })
  site.draw((s) => {
    kennel(s, KENNEL_AT)
    // Who lives here: on a board over the door.
    const b = at(KENNEL_AT, [1.52, 2.1, 0], Math.PI / 2, 0, 0.05)
    block(s, at(b, [0, 0, -0.04]), [0.86, 0.24, 0.04], wheat, 0.02)
    write(s, b, 'storm (1)', { high: 0.25, colour: ink, fat: 0.65, middle: true, seed: 4 })
  }, { solid: true, floor: 'wood' })
  yield
  garden(site)
  yield
  yield* plan(site)
  yield
  yield* squares(site)
}

/** Where it is cut through one sees what they had on their walls. */
function rooms(s: Sink, f: Frame) {
  const x = 0.17
  const paper: readonly (readonly [z0: number, z1: number, wall: RGB, stripe: RGB])[] = [
    [-6.05, -1.85, hex(0xffc7a8), hex(0xffb48e)], [-1.75, 2.05, hex(0xffe39a), hex(0xffd576)], [2.15, 6.05, hex(0xa9d3e8), hex(0x92c3dd)]]
  for (const [z0, z1, wall, stripe] of paper) {
    const m = (z0 + z1) / 2, w = (z1 - z0) / 2
    box(s, at(f, [x, 2.95, m]), [0.03, 2.35, w], wall)
    for (let z = z0 + 0.35; z < z1 - 0.1; z += 0.7) box(s, at(f, [x - 0.012, 2.95, z]), [0.03, 2.35, 0.13], stripe)
    box(s, at(f, [x - 0.03, 0.78, m]), [0.04, 0.17, w], white)
  }
  // The cut itself: the boards in the walls, seen from their ends.
  for (const z of [-6.13, -1.8, 2.1, 6.13]) box(s, at(f, [x - 0.02, 2.9, z]), [0.06, 2.6, 0.08], wheat)
  box(s, at(f, [x - 0.02, 5.42, 0]), [0.08, 0.1, 6.2], wheat)
  // In the kitchen a clock and two pans, in the hall the way to the front door and a coat, by the bed a picture of a beach.
  const wallAt = (y: number, z: number, tilt = 0) => at(f, [x - 0.05, y, z], -Math.PI / 2, 0, tilt)
  const clock = wallAt(3.9, -5)
  for (const [r, c, d] of [[0.42, ink, 0], [0.35, white, 0.02]] as const) box(s, at(clock, [0, 0, d]), [r, r, 0.03], c)
  box(s, at(clock, [0, 0.12, 0.06]), [0.03, 0.15, 0.01], ink)
  box(s, at(clock, [0.09, 0, 0.06]), [0.1, 0.03, 0.01], ink)
  box(s, wallAt(1.85, 0.1), [0.75, 1.25, 0.03], hex(0x8247b5))
  box(s, wallAt(1.85, 0.1), [0.85, 1.35, 0.02], white)
  box(s, at(wallAt(1.85, 0.1), [-0.5, 0, 0.05]), [0.06, 0.06, 0.05], gold)
  box(s, wallAt(2.9, 1.5), [0.08, 0.08, 0.06], ink)
  box(s, wallAt(2.2, 1.5, 0.03), [0.32, 0.7, 0.06], red)
  const beach = wallAt(3.3, 4.1, 0.07)
  box(s, beach, [0.95, 0.65, 0.04], gold)
  box(s, at(beach, [0, 0.16, 0.03]), [0.85, 0.39, 0.02], hex(0x9fdcf2))
  box(s, at(beach, [0, -0.2, 0.03]), [0.85, 0.12, 0.02], hex(0x35a9d6))
  box(s, at(beach, [0, -0.42, 0.03]), [0.85, 0.12, 0.02], hex(0xffe0a0))
  box(s, at(beach, [0.45, 0.28, 0.045]), [0.14, 0.14, 0.02], gold)
}

function garden(site: Site) {
  const f = houseFrame
  const { to, left, right } = LAWN
  site.draw((s) => {
    // A white fence with a gap for the path, and the picket everybody has lost.
    const run = (a: readonly [number, number], b: readonly [number, number]) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      const yaw = Math.atan2(a[1] - b[1], b[0] - a[0])
      const m = at(f, [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], yaw)
      for (const y of [0.38, 0.82]) box(s, at(m, [0, y, -0.06]), [l / 2, 0.06, 0.035], white)
      const n = Math.round(l / 0.55)
      for (let i = 0; i <= n; i++) {
        if (i === 5) continue
        const x = (i / n - 0.5) * l
        box(s, at(m, [x, 0.5, 0], 0, 0, Math.sin(i * 7) * 0.02), [0.13, 0.5, 0.035], white)
        s.room(6)
        for (const k of sides) {
          const p = (u: number, y: number): V3 => atIn(m, [x + u, y, k * 0.035])
          for (const q of [p(-0.13, 1), p(0.13, 1), p(0, 1.2)]) s.corner(...q, ...(k > 0 ? m.z : [-m.z[0], -m.z[1], -m.z[2]] as V3), white, 0)
        }
      }
    }
    run([to, left], [to, -1.6])
    run([to, 1.6], [to, right])
    run([5.6, left], [to, left])
    letterbox(s, at(f, [to + 0.7, 0, 2.3], 0.1), red)
  }, { solid: true, floor: 'wood', seen: 260 })
  site.draw((s) => {
    for (let i = 0; i < 5; i++) {
      const g = at(f, [7.7 + i * 1.12, 0.03, Math.sin(i * 2.1) * 0.16], i * 0.7)
      block(s, g, [0.5, 0.05, 0.62], hex(0xe7d7c4), 0.04)
    }
    // Two stripes of the lawn are mown.
    for (const z of [-4.4, -7.6]) s.quad(atIn(f, [6.2, 0.04, z - 0.8]), atIn(f, [to - 0.5, 0.04, z - 0.8]), atIn(f, [to - 0.5, 0.04, z + 0.8]), atIn(f, [6.2, 0.04, z + 0.8]), [0, 1, 0], hex(0xb4d273), STUFF.grass)
  }, { seen: 260 })
}

/** The back half as an architect draws it, on the ground, and a little of it already standing up in wire. */
function* plan(site: Site): Generator<void, void, void> {
  const f = at(houseFrame, [0, 0.03, 0])
  site.draw((s) => {
    const mark = (a: readonly [number, number], b: readonly [number, number], w = 0.09, c = pencil) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const [u, v] = [((b[1] - a[1]) / l) * w, (-(b[0] - a[0]) / l) * w]
      s.quad(atIn(f, [a[0] - u, 0, a[1] - v]), atIn(f, [b[0] - u, 0, b[1] - v]), atIn(f, [b[0] + u, 0, b[1] + v]), atIn(f, [a[0] + u, 0, a[1] + v]), [0, 1, 0], c, 0)
    }
    const wall = (a: readonly [number, number], b: readonly [number, number]) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const [u, v] = [((b[1] - a[1]) / l) * 0.17, (-(b[0] - a[0]) / l) * 0.17]
      mark([a[0] - u, a[1] - v], [b[0] - u, b[1] - v], 0.05)
      mark([a[0] + u, a[1] + v], [b[0] + u, b[1] + v], 0.05)
    }
    const arc = (x: number, z: number, r: number, from: number, to: number, n = 9) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
        mark([x + Math.cos(a) * r, z + Math.sin(a) * r], [x + Math.cos(b) * r, z + Math.sin(b) * r], 0.035)
      }
    }
    // Outer walls, a hall, three rooms, their doors.
    wall([0, -6], [-5.4, -6])
    wall([-5.4, -6], [-5.4, 6])
    wall([-5.4, 6], [0, 6])
    wall([-5.4, -1.8], [-1.6, -1.8])
    wall([-5.4, 2.1], [-3.2, 2.1])
    wall([-1.7, 2.1], [0, 2.1])
    mark([-1.7, 2.1], [-1.7, 3.6], 0.05)
    arc(-1.7, 2.1, 1.5, Math.PI / 2, Math.PI)
    mark([-1.6, -1.8], [-1.6, -0.3], 0.05)
    arc(-1.6, -1.8, 1.5, 0, Math.PI / 2)
    // A bed with two pillows, a bath, a table with four chairs, as they are drawn in every plan.
    const room = (x0: number, z0: number, x1: number, z1: number) => {
      mark([x0, z0], [x1, z0], 0.045)
      mark([x1, z0], [x1, z1], 0.045)
      mark([x1, z1], [x0, z1], 0.045)
      mark([x0, z1], [x0, z0], 0.045)
    }
    room(-5, -5.6, -2.4, -3.6)
    room(-4.9, -5.5, -4.2, -4.7)
    room(-4.9, -4.5, -4.2, -3.7)
    mark([-3.9, -5.6], [-3.9, -3.6], 0.035)
    room(-5.1, 4.2, -3, 5.6)
    arc(-3.7, 4.9, 0.5, -Math.PI / 2, Math.PI / 2)
    room(-4.4, -0.8, -2.8, 1.1)
    for (const [x, z] of [[-4.9, -0.2], [-4.9, 0.8], [-2.3, -0.2], [-2.3, 0.8]]) arc(x!, z!, 0.3, 0, 6.2832, 8)
    // How long it was, with little arrows.
    mark([-6.6, -6], [-6.6, 6], 0.03, faint)
    for (const k of sides) for (const e of sides) mark([-6.6, 6 * k], [-6.6 + 0.25 * e, 5.6 * k], 0.03, faint)
  }, { seen: 260 })
  yield
  // What of it still stands: the corner posts, dashed; the stair into nothing; the frame of the kitchen door.
  site.draw((s) => {
    for (const [x, z, h] of [[-5.4, -6, 5.5], [-5.4, 6, 5.5], [-5.4, 0, 3.4]] as const)
      for (let y = 0.2; y < h; y += 0.8) line(s, houseFrame, [x, y, z], [x, Math.min(h, y + 0.45), z], 0.05, pencil, 4)
    for (const z of sides) for (let x = -5.2; x < 0.2; x += 0.9) line(s, houseFrame, [x, 5.5, 6 * z], [x + 0.5, 5.5, 6 * z], 0.045, pencil, 4)
    for (let i = 0; i < 7; i++) {
      const u = i / 7
      line(s, houseFrame, [0.2 - u * 5.6, 8.6 - u * 3.1, 6 * (i % 2 ? 1 : -1)], [0.2 - (u + 0.07) * 5.6, 8.6 - (u + 0.07) * 3.1, 6 * (i % 2 ? 1 : -1)], 0.045, pencil, 4)
    }
  }, { seen: 260 })
  yield
  site.draw((s) => {
    for (let i = 0; i < 11; i++) {
      const g = at(houseFrame, [-0.6 - i * 0.62, 0.3 * (i + 1) - 0.15, 0.6 + 2.9])
      block(s, g, [0.36, 0.15, 1.15], i < 8 ? white : hex(0xe3ddf0), 0.03, STUFF.paper)
      if (i > 8) continue
      line(s, g, [0, 0.1, 1.05], [0, 1.1, 1.05], 0.03, pencil, 4)
    }
  }, { solid: true, floor: 'paper', seen: 260 })
  yield
  const door = at(houseFrame, [-0.35, 0, -3.1])
  site.draw((s) => {
    for (const z of sides) box(s, at(door, [0, 1.6, 1.05 * z]), [0.2, 1.6, 0.13], white)
    box(s, at(door, [0, 3.25, 0]), [0.2, 0.13, 1.18], white)
    // Where a family marks how tall it is.
    const m = at(door, [-0.215, 0, 1.05], -Math.PI / 2)
    box(s, at(m, [-0.47, 1.85, -0.004]), [0.46, 1.02, 0.006], white, STUFF.paper)
    const tall: readonly (readonly [string, number])[] = [['GRANDMA', 2.62], ['MOM', 2.42], ['KID', 1.72], ['DOG', 1.02], ['DAD', 1.3]]
    for (const [name, y] of tall) {
      box(s, at(m, [0, y, 0.004], 0, 0, 0.04), [0.12, 0.012, 0.004], red)
      write(s, at(m, [-0.14 - name.length * 0.055, y + 0.05, 0.006]), name, { high: 0.13, colour: ink, fat: 0.55, middle: true, seed: name.length })
    }
  }, { solid: true, floor: 'wood' })
}

/** The squares on the paper that are still there, and the paper under all of it. */
function* squares(site: Site): Generator<void, void, void> {
  const y = HIGH + 0.02
  site.draw((s) => {
    const strip = (x0: number, z0: number, x1: number, z1: number, w: number, c: RGB) => {
      const flat = x0 === x1
      s.quad([x0 - (flat ? w : 0), y, z0 - (flat ? 0 : w)], [x1 + (flat ? w : 0), y, z0 - (flat ? 0 : w)], [x1 + (flat ? w : 0), y, z1 + (flat ? 0 : w)], [x0 - (flat ? w : 0), y, z1 + (flat ? 0 : w)],
        [0, 1, 0], c, 0)
    }
    for (let i = -76; i <= -46; i++) for (let j = -40; j <= -14; j++) {
      const [x, z] = [i * SQUARE, j * SQUARE]
      // Where the land goes down to the sea its lines would hang in the air.
      const there = (a: number, b: number) => gone(a, b) > 0 && !missing(a, b) && site.land(a, b) > HIGH - 0.6
      const h = SQUARE / 2
      const here = there(x, z)
      if (here) {
        strip(x, z - h, x, z + h, 0.022, faint)
        strip(x - h, z, x + h, z, 0.022, faint)
      }
      // Each edge once; darker where the next one is not there any more.
      if (here || there(x + SQUARE, z)) strip(x + h, z - h, x + h, z + h, here && there(x + SQUARE, z) ? 0.045 : 0.1, here && there(x + SQUARE, z) ? faint : pencil)
      if (here || there(x, z + SQUARE)) strip(x - h, z + h, x + h, z + h, here && there(x, z + SQUARE) ? 0.045 : 0.1, here && there(x, z + SQUARE) ? faint : pencil)
    }
  }, { seen: 260 })
  yield
  site.draw((s) => {
    // The paper itself: nothing is on it.
    const pale: RGB = [1, 0.985, 0.95]
    for (let i = -76; i <= -46; i++) for (let j = -40; j <= -14; j++) {
      const [x, z] = [i * SQUARE, j * SQUARE]
      // It goes on a little under the sand: one looks through the holes at a slant.
      if (gone(x, z) < -16) continue
      // But not where the land goes down to the sea: there it would hang out over the beach.
      if ([[-2, -2], [2, -2], [2, 2], [-2, 2]].some(([a, b]) => site.land(x + a, z + b) < HIGH - 1.8)) continue
      s.quad([x - 2, HIGH - 2.2, z - 2], [x + 2, HIGH - 2.2, z - 2], [x + 2, HIGH - 2.2, z + 2], [x - 2, HIGH - 2.2, z + 2], [0, 1, 0], pale, STUFF.flat)
    }
  }, { seen: 500 })
}
