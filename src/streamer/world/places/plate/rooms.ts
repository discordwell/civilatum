import { greyBoard, staple, strip, whiteBoard } from '../../things/packing'
import { add, atIn, hex, mix3, mul, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { STUFF, type LooseKind, type Site, type State } from '../../types'
import { board, card, carton, page, rough, sheet, word } from './card'
import { flat, type FlatDef } from './flat'
import { TOP } from './ground'
import { cutout, round, type P2 } from './shape'

// What the rooms of CAR GAME (1) are made of. The game sets them down in its lanes, the island where the arrow has swept them
// together: the same functions.

// ---- the wall

/** Boxes with a word on them, 1.6 wide, 1.2 high, 1.2 deep, their front to +x. */
export const BOX: V3 = [0.6, 0.6, 0.8]
export const box = (text: string, seed = 0, mass = 0.1): LooseKind => ({
  id: `box ${text} ${seed}`, shape: 'box', half: BOX, mass, bounce: 0.14, noise: 'card', back: 25,
  draw(s) {
    const tint: RGB = seed === 1 ? greyBoard : seed === 2 ? whiteBoard : card
    carton(s, [BOX[0] - 0.01, BOX[1] - 0.01, BOX[2] - 0.01], tint)
    const f = turned([0, 0, 0], 0)
    for (const back of [false, true]) word(s, turn(page(f, [back ? -BOX[0] - 0.002 : BOX[0] + 0.002, -0.05, 0], back), (seed - 1) * 0.05), text, 0.42, undefined, 1.3)
  },
})
/** A page turned a little, as a tired hand holds it. */
export const turn = (f: ReturnType<typeof page>, a: number): ReturnType<typeof page> => {
  const [c, n] = [Math.cos(a), Math.sin(a)]
  return { ...f, x: add(mul(f.x, c), f.y, n), y: add(mul(f.y, c), f.x, -n) }
}
export const BRICKS: readonly LooseKind[] = [box('BRICK', 0), box('BRICK', 1), box('BRICK', 2)]

/**
 * A wall of boxes, its middle at (x, z), looking along `yaw`: `wide` boxes across and `high` up. `other` puts another box in a
 * place of its own, counted from the bottom left.
 */
export function wall(site: Site, x: number, z: number, yaw: number, { wide = 10, high = 4, y = TOP, other = () => null }: {
  wide?: number; high?: number; y?: number; other?: (across: number, up: number) => LooseKind | null
} = {}): void {
  const f = turned([x, y, z], yaw)
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    const at = atIn(f, [0, 0, -(i - (wide - 1) / 2) * BOX[2] * 2])
    const k = (i * 7 + j * 5) % 3
    site.loose(other(i, j) ?? BRICKS[k], at[0], at[2], { abs: true, y: y + BOX[1] * (2 * j + 1), yaw })
  }
}

// ---- the water

export interface Cloth { id: string; x0: number; x1: number; z0: number; z1: number; y?: number }
export const sea: RGB = hex(0x3f8fe6)
const foam: RGB = hex(0xcfe6fb)
/** How high the cloth lies there, now: somebody shakes it at one end. */
export const wave = (c: Cloth, x: number, z: number, t: number): number => {
  const edge = Math.min(1, (x - c.x0) / 1.5, (c.x1 - x) / 1.5, (z - c.z0) / 1.2, (c.z1 - z) / 1.2)
  return 0.05 + Math.max(0, edge) * (0.1 + 0.09 * Math.sin(x * 0.7 - t * 2.1 + Math.sin(z * 0.6)) + 0.05 * Math.sin(x * 1.7 + z * 0.9 - t * 3.3))
}
/** A blue cloth, laid on the plate, with its word on it. `inside` says whether somebody is in it. */
export function water(site: Site, c: Cloth, text = 'WATER'): void {
  const y = c.y ?? TOP
  site.draw((s) => s.quad([c.x0, y + 0.03, c.z0], [c.x0, y + 0.03, c.z1], [c.x1, y + 0.03, c.z1], [c.x1, y + 0.03, c.z0], [0, 1, 0], sea, 0), { solid: 'only', floor: 'cloth' })
  const mid: V3 = [(c.x0 + c.x1) / 2, y, (c.z0 + c.z1) / 2]
  site.actor<{ in: number }>({
    id: c.id, at: mid, wakes: Math.max(90, (c.x1 - c.x0) / 2 + 60), seen: 320,
    begin: () => ({ in: 0 }),
    step: (me, s) => wade(me, c, s),
    draw(_, sink, s) { cloth(sink, c, y, s.tick / 60, text) },
  })
}
export const inside = (c: Cloth, s: State): boolean => {
  const [x, y, z] = s.ride.at
  return x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < (c.y ?? TOP) + 0.5 && !s.fall && !s.ride.air
}
/** Nobody can go fast in water, and he holds his breath: it says WATER on it. */
function wade(me: { in: number }, c: Cloth, s: State): void {
  const r = s.ride
  const was = me.in
  me.in = inside(c, s) ? me.in + 1 : 0
  if (me.in) {
    r.v -= Math.sign(r.v) * Math.max(0, Math.abs(r.v) - 3) * 0.075
    if (!was) say(s, 'splash', 1, r.at, Math.min(1, Math.abs(r.v) / 8), 'cloth')
    if (me.in > 6 && !s.act) s.act = { kind: 'breath', tick: s.tick }
  } else if (was && s.act?.kind === 'breath') {
    s.act = null
    say(s, 'haah', 2, r.at, Math.min(1, was / 300))
  }
}
function cloth(s: Sink, c: Cloth, y: number, t: number, text: string): void {
  const [nx, nz] = [Math.round((c.x1 - c.x0) / 1), Math.max(4, Math.round((c.z1 - c.z0) / 1.3))]
  const p = (i: number, j: number): V3 => {
    const [x, z] = [c.x0 + ((c.x1 - c.x0) * i) / nx, c.z0 + ((c.z1 - c.z0) * j) / nz]
    return [x, y + wave(c, x, z, t), z]
  }
  s.room(nx * nz * 6)
  // Each point of it once, though six corners meet there: place, normal, colour.
  const e = 0.3, points = Array.from({ length: (nx + 1) * (nz + 1) }, (_, k): readonly [V3, V3, RGB] => {
    const i = Math.floor(k / (nz + 1)), j = k % (nz + 1), q = p(i, j)
    const [dx, dz] = [(wave(c, q[0] + e, q[2], t) - wave(c, q[0] - e, q[2], t)) / (2 * e), (wave(c, q[0], q[2] + e, t) - wave(c, q[0], q[2] - e, t)) / (2 * e)]
    const l = Math.hypot(dx, 1, dz)
    // A white hem all round, and lighter where it bulges.
    const hem = i * j === 0 || i === nx || j === nz
    return [q, [-dx / l, 1 / l, -dz / l], hem ? foam : mix3(sea, foam, Math.max(0, (q[1] - y - 0.17) * 1.6))]
  })
  const put = (i: number, j: number): void => {
    const [q, n, c] = points[i * (nz + 1) + j]!
    s.corner(q[0], q[1], q[2], n[0], n[1], n[2], c, STUFF.cloth)
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) put(i + a, j + b)
  // The word lies on it and goes up and down with it.
  const from = s.n
  word(s, { o: [(c.x0 + c.x1) / 2, 0, (c.z0 + c.z1) / 2], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }, text, Math.min(4, (c.z1 - c.z0) * 0.5), hex(0x123a78))
  for (let i = from; i < s.n; i += 10) s.data[i + 1] = y + 0.07 + wave(c, s.data[i], s.data[i + 2], t)
}

// ---- the town

export const HOUSES = ['HOUSE', 'HOUSE', 'SHOP', 'HOUSE', 'OTHER SHOP', 'HOUSE', 'HOUSE', 'HOUSE', 'HOUSE', 'HOUSE', 'HOUSE'] as const
const pen = hex(0x4a3d52)
/** The front of a house: a gable, and its word; what else a house has is drawn on with the same pen. */
export function houseFront(s: Sink, wide: number, high: number, text: string, seed = 0, door?: { wide: number; high: number }): void {
  const f = turned([0, 0, 0], 0)
  const eaves = high * 0.7
  const [r, l] = [wide / 2, -wide / 2]
  const top: P2[] = seed % 3 === 1 ? [[r, high], [l, high]] : seed % 3 === 2 ? [[r, high], [0.2, high], [0.1, eaves + 0.4], [l, eaves + 0.4]] : [[r, eaves], [0, high], [l, eaves]]
  const hole: P2[] | null = door ? [[door.wide / 2, 0], [door.wide / 2, door.high], [-door.wide / 2, door.high], [-door.wide / 2, 0]] : null
  const outline: P2[] = hole ? [[l, 0], hole[3], hole[2], hole[1], hole[0], [r, 0], ...top] : [[l, 0], [r, 0], ...top]
  board(s, f, outline, [], mul(card, 1 - 0.032 * (seed % 3)))
  const front = page(f, [0.132, eaves - 0.64, -r + 0.76])
  strip(s, front, 1.54, 0.61, 'left')
  strip(s, { ...f, o: [0, eaves - 0.64, -r - 0.006], x: mul(f.x, -1), z: mul(f.z, -1) }, 0.264, 0.61, 'none')
  strip(s, page(f, [-0.132, eaves - 0.64, -r + 0.26], true), 0.54, 0.61, 'right')
  staple(s, page(f, [0.128, eaves - 0.65, r - 0.38]))
  for (const back of [false, true]) word(s, page(f, [back ? -0.13 : 0.13, eaves * (door ? 0.72 : 0.5), 0], back), text, Math.min(1.5, wide / text.length), undefined, wide * 0.9)
  // Two windows, coloured in with the marker pen; at night somebody has a light on behind them.
  if (!door) for (const x of [-wide * 0.2, wide * 0.2]) for (const back of [false, true]) {
    const g = page(f, [back ? -0.14 : 0.14, eaves * 0.8, -x], back), [a, b] = [wide * 0.075, wide * 0.09]
    const p = (u: number, v: number): V3 => atIn(g, [u * a, v * b, 0])
    s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), g.z, pen, STUFF.window)
    for (const [u, v] of [[a, 0.05], [0.05, b]] as const) s.quad(atIn(g, [-u, -v, 0.01]), atIn(g, [u, -v, 0.01]), atIn(g, [u, v, 0.01]), atIn(g, [-u, v, 0.01]), g.z, rough, STUFF.card)
  }
  // What holds it up, on its back: a strut, with tape.
  for (const x of door ? [-wide * 0.4, wide * 0.4] : [-wide * 0.32, wide * 0.32]) {
    const strut = turned([-0.18, 0, -x], -Math.PI / 2)
    cutout(s, strut, [[0, 0], [-high * 0.19, 0], [-0.1, high * 0.55], [0, high * 0.55]], { thick: 0.1, front: rough, edge: rough, stuff: STUFF.liner, side: STUFF.card })
    for (const y of [0.2, 0.42]) tapeOn(s, page(f, [-0.135, high * y, -x], true), 1.5, 0.4, y - 0.3)
  }
}
/** Its door, hinged at the origin. */
export function doorLeaf(s: Sink, wide: number, high: number): void {
  const f = turned([0, 0, 0], 0)
  board(s, f, [[0.05, 0.05], [wide - 0.05, 0.05], [wide - 0.05, high - 0.05], [0.05, high - 0.05]])
  for (const back of [false, true]) word(s, page(f, [back ? -0.13 : 0.13, high * 0.55, -wide / 2], back), 'DOOR', 0.8, undefined, wide * 0.75)
}
/** A strip of tape on a page, across its middle. */
function tapeOn(s: Sink, f: ReturnType<typeof page>, long: number, wide: number, a: number): void {
  const g = turn(f, a)
  strip(s, { ...g, o: atIn(g, [0, 0, 0.006]) }, long, wide)
}
/** One house after the other along a line: each takes the next one with it, and the last one `last`. */
export function town(site: Site, id: string, at: readonly { x: number; z: number; yaw: number }[], last?: FlatDef['next'], more: Partial<FlatDef> = {}): void {
  at.forEach(({ x, z, yaw }, i) => {
    const next = at[i + 1]
    const text = HOUSES[i % HOUSES.length]
    site.actor(flat({
      id: `${id}.${i}`, at: [x, TOP, z], yaw, wide: 7, high: 8, draw: (s) => houseFront(s, 7, 8, text, i), stop: Math.PI / 2 - 0.02,
      ...(next ? { next: { id: `${id}.${i + 1}`, far: Math.hypot(next.x - x, next.z - z) } } : last && { next: last }), ...more,
    }))
  })
}

// ---- the sun

/** A disc of cardboard, 9 m across; `bite` 1: the shark has had its share. */
export function sunDisc(s: Sink, f = turned([0, 0, 0], 0), bite = 0): void {
  const gold = hex(0xffc52e)
  const whole = round(0, 0, 4.5, 28)
  const a = bite ? whole.filter(([x, y]) => !(Math.hypot(x - 3.6, y - 2.4) < 2)) : whole
  cutout(s, f, a, { thick: 0.3, front: gold, back: card, edge: hex(0xfff0c4), stuff: STUFF.liner, side: STUFF.card })
  for (let i = 0; i < 12; i++) {
    const [c, n] = [Math.cos(i * 0.5236 + 0.2), Math.sin(i * 0.5236 + 0.2)]
    if (bite && Math.hypot(c * 5.3 - 3.6, n * 5.3 - 2.4) < 2.6) continue
    const p = (r: number, w: number): P2 => [c * r - n * w, n * r + c * w]
    cutout(s, f, [p(4.75, -0.55), p(6, 0), p(4.75, 0.55)], { thick: 0.2, front: hex(0xff9d1f), edge: hex(0xfff0c4), stuff: STUFF.liner, side: STUFF.card })
  }
  word(s, page(f, [0.16, 0, 0]), 'SUN', 1.9)
}

// ---- walls, signs, trees

/** A flat with nothing but its word on it. */
export function wallFlat(site: Site, id: string, at: V3, yaw: number, wide: number, high: number, text = 'WALL', more: Partial<FlatDef> = {}): void {
  const outline = sheet(wide, high, at[0] * 3 + at[2])
  site.actor(flat({ id, at, yaw, wide, high, ...more, draw(s) {
    const f = turned([0, 0, 0], 0)
    board(s, f, outline)
    for (const back of [false, true]) word(s, page(f, [back ? -0.13 : 0.13, high * 0.5, 0], back), text, Math.min(high * 0.4, wide / text.length), undefined, wide * 0.85)
  } }))
}
