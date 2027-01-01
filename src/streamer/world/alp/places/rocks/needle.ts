import { add, along, box, cross, dice, mul, sub, tube, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../../land/noise'
import type { Site, State } from '../../../types'
import { bell, GREAT } from '../../bells'
import { lamp as lampLit, told } from '../../now'
import { ALP } from '../../stuff'
import { lump, lumps, pieces, skin, stone } from './skin'
import { beam } from './timber'

// The needle: a tower of gneiss that has stayed when everything round it went, and on it a chapel as large as a dog's kennel, with the great bell under its porch.

export const NEEDLE = { x: 352, z: -196, y: 82 } as const
/** Which way the chapel looks: back over the wire. */
const FRONT = unit([256 - NEEDLE.x, 0, -246 - NEEDLE.z]) as V3
const F: Frame = { o: [NEEDLE.x - FRONT[0] * 2.4, NEEDLE.y, NEEDLE.z - FRONT[2] * 2.4], x: FRONT, y: [0, 1, 0], z: cross(FRONT, [0, 1, 0]) }
const at = (x: number, y: number, z: number): V3 => add(add(add(F.o, F.x, x), F.y, y), F.z, z)
const STONE: RGB = [0.53, 0.51, 0.485], LIME: RGB = [0.79, 0.77, 0.73], SHINGLE: RGB = [0.45, 0.42, 0.38]

/** How far out the rock is at an angle and a height: seven faces that have broken off in steps, each at a height of its own. */
function out(a: number, y: number): number {
  const base = mix(mix(34, 21, rise(-70, -6, y)), mix(17, 10.6, rise(6, 72, y)), rise(-14, 14, y))
  let sum = 0
  for (let i = 0; i < 9; i++) {
    const way = i * 0.698 + 0.5 * dice(i + 3), k = Math.cos(a - way)
    if (k <= 0) continue
    // Each face stands back a little at every ledge.
    const h = y / 11 + i * 0.37, step = Math.floor(h), soft = rise(0.86, 1, h - step), far = mix(dice(step * 7 + i * 13), dice(step * 7 + 7 + i * 13), soft)
    sum += (k / (0.8 + 0.3 * far)) ** 16
  }
  return base * sum ** (-1 / 16)
}
const rock = (a: number, y: number): V3 => {
  const lean = 0.03 * (NEEDLE.y - y), p: V3 = [Math.cos(a) * 9, y, Math.sin(a) * 9], worn = rise(NEEDLE.y - 3.4, NEEDLE.y, y), r = out(a, y) - worn * worn * (0.9 + 1.5 * lump(p[0] / 2.6, 0.5, p[2] / 2.6, 14)) + worn * 0.5 * lumps(p, 1.5, 15) + 1.2 * lumps(p, 8, 3) + 0.8 * (lump((y + 0.2 * p[0]) * 0.42, 1, 0.5, 8) - 0.5)
  return [NEEDLE.x + Math.cos(a) * r + lean, y, NEEDLE.z + Math.sin(a) * r + 0.4 * lean]
}

export function* needle(site: Site): Generator<void> {
  const N = 84
  for (const [from, to, rows, wide] of [[-62, -8, 14, 42], [-8, 24, 30, 84], [24, 54, 46, N], [54, NEEDLE.y, 50, N]] as const) {
    const points: V3[] = []
    for (let j = 0; j <= rows; j++) { for (let i = 0; i <= wide; i++) points.push(rock((i / wide) * Math.PI * 2, mix(from, to, j / rows))); if (j % 6 === 5) yield }
    for (const part of pieces(rows, 8)) site.draw((s) => skin(s, points, wide + 1, (p, n) => { const k = 0.86 + 0.16 * lumps(p, 9, 6) + 0.1 * n[1]; return [STONE[0] * k, STONE[1] * k, STONE[2] * k] }, ALP.rock, { round: true, turn: true, rows: part }), { seen: 1600 })
    if (to > 30) site.draw((s) => skin(s, points.filter((_, q) => !(q % (wide + 1) % 4) && !(Math.floor(q / (wide + 1)) % 5)), wide / 4 + 1, STONE, ALP.rock, { round: true, turn: true }), { solid: 'only', floor: 'stone' })
    yield
  }
  // Its top: bare in the middle, and round it what has found a hold.
  const top: V3[] = []
  for (let j = 0; j <= 9; j++) for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, edge = rock(a, NEEDLE.y - 0.15), u = j / 9, x = mix(edge[0], NEEDLE.x, u), z = mix(edge[2], NEEDLE.z, u)
    top.push([x, NEEDLE.y + 0.3 * rise(0, 0.35, u) + (0.12 * hills(x / 1.7, z / 1.7, 61) + 0.2 * hills(x / 5, z / 5, 62)) * rise(0, 0.3, u) * (1 - 0.7 * rise(0.4, 0.8, u)), z])
  }
  site.draw((s) => skin(s, top, N + 1, (p) => { const g = rise(0.05, 0.5, hills(p[0] / 3.1, p[2] / 3.1, 63)); return [mix(STONE[0], 0.34, g), mix(STONE[1], 0.42, g), mix(STONE[2], 0.17, g)] }, ALP.rock, { round: true, turn: true }), { solid: true, floor: 'stone', seen: 900 })
  // Smaller ones beside it, that did not hold out so long, and what lies on the ledges.
  for (const [i, [a, far, high, r]] of ([[0.9, 21, 34, 6.5], [2.5, 24, 12, 8], [4.1, 19, 47, 4.6], [5.4, 22, 25, 7]] as const).entries()) site.draw((s) => {
    stone(s, { seed: 500 + i * 9, r: [r, 42, r * 0.8], round: 11, rough: 0.55 }, 22, STONE, ALP.rock, [NEEDLE.x + Math.cos(a) * far, high - 40, NEEDLE.z + Math.sin(a) * far])
  }, { seen: 1600 })
  yield
  chapel(site)
}

/** Its measures: half as wide as it is, where its walls begin and end, how high they are; how high the ridge is, and how far the porch comes forward. */
const C = { half: 4.9, back: -4.6, front: 1.5, wall: 8.8, ridge: 17, porch: 7.4 } as const
/** Where the great bell hangs from, and how large it is: its yoke lies on two posts of its own under the porch. */
const CROWN = { x: 4.4, y: 9.3, size: 5 } as const
const slope = (C.ridge - C.wall) / C.half
function chapel(site: Site): void {
  // A foot of flat stones, and a sill on which one comes to land.
  const flat = (i: number, r: V3, o: V3, rough: number, k: number): void => site.draw((s) => stone(s, { seed: 700 + i, r, round: 15, rough }, 5, mul(STONE, k) as unknown as RGB, ALP.rock, o), { seen: 900 })
  for (let i = 0; i < 26; i++) flat(i, [0.95 + 0.4 * dice(i), 0.4, 0.8 + 0.3 * dice(i + 5)], at(-5.6 + (13.5 * i) / 26, 0.12, (i % 2 ? 1 : -1) * (C.half + 0.35)), 0.5, 0.9 + 0.2 * dice(i + 9))
  for (let i = 0; i < 12; i++) flat(40 + i, [1.35, 0.3, 1.2], at(2.7 + 2.2 * Math.floor(i / 3), 0.16, (i % 3 - 1) * 2.3 + 0.3 * (dice(i) - 0.5)), 0.3, 0.94 + 0.16 * dice(i + 19))
  site.draw((s) => box(s, { ...F, o: at(4.4, 0.05, 0) }, [3, 0.38, 3.6], STONE, ALP.rock), { solid: 'only', floor: 'stone' })
  // Where the wire ends somebody has laid boards out over the edge, with a beam along each side, so that no can rolls off.
  const jetty = (s: Sink): void => {
    for (let i = 0; i < 4; i++) box(s, { ...F, o: at(6.8 + i * 1.72, 0.36 + 0.03 * (i % 2), 0.12 * (dice(i + 33) - 0.5)) }, [0.8, 0.14, 3.2 + 0.25 * dice(i + 31)], mul(SHINGLE, 0.95 + 0.2 * dice(i + 32)) as unknown as RGB, ALP.board)
    for (const z of [-1, 1]) {
      beam(s, at(5.9, 0.75, z * 2.85), at(12.9, 0.78, z * 2.85), 0.6, 0.75, 81 + z)
      beam(s, at(7.4, -3.6, z * 1.9), at(12.2, 0.05, z * 2.5), 0.7, 0.7, 84 + z)
    }
    beam(s, at(11.9, 0, -3), at(11.9, 0, 3), 0.7, 0.6, 88, undefined, F.x)
  }
  site.draw(jetty, { seen: 900 })
  site.draw(jetty, { solid: 'only', floor: 'wood' })
  // Whitewashed by hand, every few years, over stones: no wall is even.
  const wall = (a: V3, b: V3, high: (u: number) => number, open?: (u: number, y: number) => boolean): void => site.draw((s) => {
    const [n, m] = [22, 26], points: V3[] = [], way = unit(sub(b, a)), side = cross(way, [0, 1, 0])
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const u = i / n, y = (high(u) * j) / m, p = add(add(a, sub(b, a), u), [0, 1, 0], y)
      points.push(add(p, side, 0.12 * lumps(p, 1.9, 71) + 0.05 * lumps(p, 0.6, 72)))
    }
    skin(s, points, n + 1, (p) => { const k = 1 - 0.16 * (1 - rise(0, 1.6, p[1] - NEEDLE.y)) + 0.05 * lumps(p, 1.4, 73); return [LIME[0] * k, LIME[1] * k, LIME[2] * k * (0.97 + 0.03 * k)] }, ALP.clay, { keep: open && ((i, j) => !open((i + 0.5) / n, (high((i + 0.5) / n) * (j + 0.5)) / m)) })
  }, { seen: 1200 })
  const gable = (u: number): number => C.wall + (C.ridge - 0.5 - C.wall) * (1 - Math.abs(u * 2 - 1))
  // The door is round at its top; a small window in each side.
  const door = (u: number, y: number): boolean => { const z = (u - 0.5) * 2 * C.half; return Math.abs(z) < 1.55 && y < 4.1 + Math.sqrt(Math.max(0, 1.55 ** 2 - z * z)) }
  const pane = (u: number, y: number): boolean => Math.abs(u - 0.5) * (C.front - C.back) < 0.6 && y > 3 && y < 5
  wall(at(C.front, 0, C.half), at(C.front, 0, -C.half), gable, door)
  wall(at(C.back, 0, -C.half), at(C.back, 0, C.half), gable)
  wall(at(C.back, 0, C.half), at(C.front, 0, C.half), () => C.wall, pane)
  wall(at(C.front, 0, -C.half), at(C.back, 0, -C.half), () => C.wall, pane)
  site.draw((s) => {
    const [mid, x] = [(C.back + C.front) / 2, (C.front - C.back) / 2]
    for (const z of [-1, 1]) box(s, { ...F, o: at(mid, C.wall / 2, z * C.half) }, [x, C.wall / 2, 0.3], LIME, ALP.clay)
    box(s, { ...F, o: at(C.back, C.wall / 2, 0) }, [0.3, C.wall / 2, C.half], LIME, ALP.clay)
    // The door stands open a hand's breadth: light comes out, and nobody goes in.
    box(s, { ...F, o: at(C.front + 0.3, C.wall / 2, 0) }, [0.5, C.wall / 2, C.half], LIME, ALP.clay)
    // The posts of the porch, the frame the bell hangs in, and the roof: whoever looks for a view of the bell (games/alp/struck.ts) has to know that they stand before it.
    const leg = (a: V3, b: V3, r: number): void => { const y = unit(sub(b, a)); box(s, { o: add(a, sub(b, a), 0.5), x: unit(cross(y, F.z)), y, z: F.z }, [r, Math.hypot(...sub(b, a)) / 2, r], STONE, ALP.beam) }
    for (const z of [-1, 1]) {
      const out = 0.71 * CROWN.size * z, high = CROWN.y - 0.5
      leg(at(C.porch - 0.5, 0, z * 4.35), at(C.porch - 0.5, C.wall, z * 4.35), 0.43)
      leg(at(CROWN.x, 0, out), at(CROWN.x, high, out), 0.38)
      for (const k of [-1, 1]) leg(at(CROWN.x + k * 2.1, 0, out), at(CROWN.x + k * 0.25, high - 2, out), 0.22)
      const wide = C.half + 1.2, down = unit(add(mul(F.z, z), [0, 1, 0], -slope)), up = unit(add(mul(F.z, z * slope), [0, 1, 0]))
      box(s, { o: at((C.back + C.porch - 0.2) / 2, C.ridge + 0.1 - (wide * slope) / 2, (z * wide) / 2), x: F.x, y: up, z: down }, [(C.porch - C.back + 2) / 2, 0.16, Math.hypot(wide, wide * slope) / 2], STONE, ALP.shingle)
    }
  }, { solid: 'only', floor: 'stone' })
  site.draw((s) => {
    // Dark inside, and a door of three boards that has stood open since the last time.
    box(s, { ...F, o: at((C.back + C.front) / 2, 0.1, 0) }, [(C.front - C.back) / 2, 0.1, C.half - 0.2], [0.2, 0.17, 0.14], ALP.board)
    for (const [z, n] of [[-C.half + 0.35, 1], [C.half - 0.35, -1]] as const) s.quad(at(C.back + 0.3, 0, z), at(C.front - 0.3, 0, z), at(C.front - 0.3, C.wall, z), at(C.back + 0.3, C.wall, z), mul(F.z, n), [0.36, 0.31, 0.26], ALP.clay)
    s.quad(at(C.back + 0.35, 0, -C.half), at(C.back + 0.35, 0, C.half), at(C.back + 0.35, C.wall, C.half), at(C.back + 0.35, C.wall, -C.half), F.x, [0.36, 0.31, 0.26], ALP.clay)
    const hinge = at(C.front + 0.28, 0, -1.55), swung = turned([0, 0, 0], Math.atan2(-F.z[2], F.z[0]) + 0.42)
    for (let i = 0; i < 3; i++) box(s, { o: add(add(hinge, swung.x, 0.52 + i * 1.02), [0, 1, 0], 2.45 + 0.35 * (i % 2)), x: [0, 1, 0], y: swung.x, z: swung.z }, [2.35 + 0.35 * (i % 2), 0.49, 0.13], mul(SHINGLE, 0.95 + 0.12 * dice(i)) as unknown as RGB, ALP.board)
    for (const y of [1.2, 3.9]) box(s, { o: add(add(add(hinge, swung.x, 1.5), swung.z, 0.17), [0, 1, 0], y), x: swung.x, y: [0, 1, 0], z: swung.z }, [1.35, 0.13, 0.05], [0.16, 0.14, 0.13], ALP.iron)
    // The porch: two posts, a beam across from which the bell hangs, and the ridge over everything.
    for (const z of [-1, 1]) {
      beam(s, at(C.porch - 0.5, 0.2, z * 4.35), at(C.porch - 0.5, C.wall + 0.3, z * 4.35), 0.85, 0.85, 31 + z, undefined, F.x)
      beam(s, at(C.back - 0.9, C.wall + 0.1, z * C.half), at(C.porch + 0.7, C.wall + 0.1, z * C.half), 0.7, 0.8, 33 + z)
      beam(s, at(C.porch - 0.5, C.wall - 2.1, z * 4.35), at(C.porch - 0.5, C.wall + 1.9, z * 2.4), 0.5, 0.5, 35 + z, undefined, F.x)
      for (const x of [C.back - 0.6, C.front + 0.4, C.porch]) beam(s, at(x, C.wall, z * (C.half + 0.9)), at(x, C.ridge - 0.25, 0), 0.5, 0.6, 37 + z + x, undefined, F.x)
    }
    beam(s, at(C.back - 0.9, C.ridge - 0.4, 0), at(C.porch + 0.7, C.ridge - 0.4, 0), 0.7, 0.7, 41)
    for (const z of [-1, 1]) {
      const x = CROWN.x, y = CROWN.y + 0.11 * CROWN.size - 0.15, out = 0.71 * CROWN.size * z
      beam(s, at(x, 0.1, out), at(x, y - 0.35, out), 0.75, 0.8, 91 + z, undefined, F.x)
      // On each a block with a groove, black with grease.
      beam(s, at(x - 0.75, y - 0.2, out), at(x + 0.75, y - 0.2, out), 0.6, 0.42, 94 + z, [0.3, 0.25, 0.2])
      for (const k of [-1, 1]) beam(s, at(x + k * 2.1, 0.1, out + z * 0.1), at(x + k * 0.25, y - 2.4, out), 0.45, 0.5, 97 + z + k, undefined, F.x)
    }
  }, { seen: 900 })
  site.draw((s) => {
    // Shingles split from larch: each a little different, the lower edge ragged, moss where it stays wet.
    const [x0, x1] = [C.back - 1.1, C.porch + 0.9], length = Math.hypot(C.half + 1.2, (C.half + 1.2) * slope), rows = 6, every = length / rows
    for (const k of [-1, 1]) for (let j = 0; j <= rows; j++) for (let x = x0, i = 0; x < x1; i++) {
      const id = i * 31 + j * 7 + (k > 0 ? 400 : 0), wide = Math.min(1.1 + 0.9 * dice(id), x1 - x + 0.1), l = every * 1.5, d = Math.min(length - 0.1, every * (j + 0.35) + 0.16 * (dice(id + 1) - 0.5)), n = unit(add(mul(F.z, k * slope), [0, 1, 0]))
      const down = unit(add(mul(F.z, k), [0, 1, 0], -slope)), o = add(add(at(x + wide / 2, C.ridge + 0.1, 0), down, d - l * 0.12), n, 0.16 + 0.05 * dice(id + 2)), g = 0.78 + 0.36 * dice(id + 3), moss = rise(0.72, 0.95, dice(id + 4)) * (j / rows)
      const tip = unit(add(down, n, 0.055)), up = unit(cross(F.x, tip))
      box(s, { o, x: tip, y: up[1] > 0 ? up : mul(up, -1), z: F.x }, [l / 2, 0.07, wide / 2 - 0.035], [mix(SHINGLE[0] * g, 0.3, moss), mix(SHINGLE[1] * g, 0.36, moss), mix(SHINGLE[2] * g, 0.16, moss)], ALP.shingle)
      x += wide
    }
    for (let x = x0, i = 0; x < x1; x += 1.7, i++) box(s, { ...turned(at(x + 0.85, C.ridge + 0.34, 0), Math.atan2(-F.x[2], F.x[0]), 0, 0.03 * (dice(i) - 0.5)) }, [0.95, 0.09, 0.55], mul(SHINGLE, 0.95) as unknown as RGB, ALP.board)
    // A turret, no larger than a jug, and a cross that has been bent by the wind.
    const t = (y: number): V3 => at(-1.6, C.ridge + y, 0)
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) beam(s, add(add(t(-0.6), F.x, x * 0.8), F.z, z * 0.8), add(add(t(2.6), F.x, x * 0.8), F.z, z * 0.8), 0.24, 0.24, 51 + x + z * 2)
    const roof = [[2.5, 1.35], [3.3, 0.95], [4.6, 0.3], [5.3, 0.03]] as const
    tube(s, roof.map(([y, r]) => ({ o: t(y), x: F.x, z: F.z, rx: r, rz: r })), { c: SHINGLE, stuff: ALP.shingle, segs: 4, square: 2, caps: true })
    beam(s, t(5.1), t(7), 0.14, 0.14, 57, [0.18, 0.16, 0.15])
    beam(s, add(t(6.3), F.z, -0.55), add(t(6.36), F.z, 0.55), 0.13, 0.13, 58, [0.18, 0.16, 0.15])
  }, { seen: 1200 })
  bell(site, { id: GREAT, at: at(CROWN.x, CROWN.y, 0), note: 0, size: CROWN.size, yaw: Math.atan2(-F.z[2], F.z[0]) })
  lamp(site)
}
/** Where the upper rope is tied: to the ridge of the porch. */
export const TIED: V3 = at(C.porch + 0.9, C.ridge - 0.45, 0)
/** How dark it has to be before somebody lights it: 0 by day to 1. Nobody has ever seen who. */
export const lampOf = (s: State): number => {
  const { hour, eve } = told(s), dark = rise(0.05, 0.5, s.night ?? 0)
  // While the game is played there it goes on before his eyes, when all twelve have rung (games/alp/evening.ts), and not with the sun.
  if (eve && eve.is !== 'night') return lampLit(s)
  return Math.max(dark, hour === undefined || told(s).bells ? 0 : rise(0.6, 0.68, hour))
}
function lamp(site: Site): void {
  const o = at(-1.2, 3.5, 0)
  site.actor<Record<string, never>>({
    id: 'rocks.lamp', at: [NEEDLE.x, NEEDLE.y, NEEDLE.z], wakes: 500, seen: 1200, begin: () => ({}), step() {},
    draw(_me, sink: Sink, s) {
      const on = lampOf(s), t = s.tick / 60, flick = on * (0.92 + 0.05 * Math.sin(t * 7.1) + 0.04 * Math.sin(t * 11.7)), c = (k: number): RGB => [mix(0.28, 1, on) * k, mix(0.26, 0.62, on) * k, mix(0.24, 0.2, on) * k]
      tube(sink, ([[-0.8, 0.5], [-0.7, 0.62], [0.6, 0.55], [0.75, 0.3]] as const).map(([y, r]) => ({ o: add(o, [0, 1, 0], y), x: F.x, z: F.z, rx: r, rz: r })), { c: c(on ? flick : 1), stuff: on > 0.02 ? ALP.glow : ALP.glass, segs: 10 })
      tube(sink, along([add(o, [0, 1, 0], 0.75), add(o, [0, 1, 0], 6)], () => 0.05), { c: [0.2, 0.18, 0.16], stuff: ALP.iron, segs: 5 })
      if (on < 0.02) return
      // What one sees of it from over there: the door and the two windows, lit from inside.
      const inner = (a: V3, b: V3, e: V3, d: V3, n: V3, k: number): void => sink.quad(a, b, e, d, n, c(k * flick), ALP.glow)
      inner(at(C.back + 0.5, 0.3, -2.6), at(C.back + 0.5, 0.3, 2.6), at(C.back + 0.5, 5.6, 2.6), at(C.back + 0.5, 5.6, -2.6), F.x, 0.62)
      // Through the gap of the door, and a round hole over it.
      inner(at(C.front - 0.4, 0.3, -1.5), at(C.front - 0.4, 0.3, 1.5), at(C.front - 0.4, 5.4, 1.5), at(C.front - 0.4, 5.4, -1.5), F.x, 1)
      tube(sink, [[-0.02, 0.62], [0.02, 0.62]].map(([d, r]) => ({ o: at(C.front + 0.16 + d!, 12.4, 0), x: F.y, z: F.z, rx: r!, rz: r! })), { c: c(flick), stuff: ALP.glow, segs: 14 })
      for (const z of [-1, 1]) inner(at(-2.7, 3, z * (C.half - 0.25)), at(-1.3, 3, z * (C.half - 0.25)), at(-1.3, 5, z * (C.half - 0.25)), at(-2.7, 5, z * (C.half - 0.25)), mul(F.z, z), 0.85)
    },
    shines: (_me, s) => (lampOf(s) > 0.3 ? [{ at: at(1, 3.4, 0), way: [F.x[0], F.x[2]], reach: 20 }] : []),
    lights: (_me, s) => { const k = lampOf(s); return k > 0.05 ? [{ at: at(4.6, 0.4, 0), r: 5, high: 5.5, hue: [1.1 * k, 0.62 * k, 0.24 * k], air: 0.05 }] : [] },
  })
}
