// A piece of country to paint on until there is an island, and to see each style, each light and each material side by
// side afterwards: hills with a road, a lake, the sea, some hundred things, and the Heap far away.
import { atIn, clamp, dice, hex, mix3, smooth, turned, type Frame, type RGB, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { cheese } from '../../roll/cheese'
import { create } from '../../roll/engine'
import { mouse } from '../../roll/mouse'
import * as P from '../../roll/props'
import { STUFF, type Block, type Copies, type Eye, type MapDef, type Place, type Prop, type Put, type State, type World } from '../types'
import { LIGHTS } from './light'
import { FLOORS, SOIL } from './paintwork'
import { clampTint, summit, THINGS } from './samplethings'

const HALF = 200, CELL = 2, SEA = 0
const HEAP: V3 = [96, 0, -92]

const lattice = (i: number, j: number, seed: number) => dice(i * 57.3 + j * 131.7 + seed * 17.1)
/** Soft hills, 0 to 1. */
function hills(x: number, z: number, seed: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [u, v] = [smooth(x - i), smooth(z - j)]
  const row = (k: number) => lattice(i, j + k, seed) * (1 - u) + lattice(i + 1, j + k, seed) * u
  return row(0) * (1 - v) + row(1) * v
}

/** The road, in points: from the coast in the south-west round the lake to the foot of the Heap. */
const ROAD: readonly (readonly [number, number])[] = [[-150, 96], [-118, 74], [-84, 66], [-52, 48], [-30, 16], [-2, -4], [26, -20], [44, -46], [62, -62]]
const along = (t: number): [number, number] => {
  const n = ROAD.length - 1
  const u = clamp(t) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i
  const p = (k: number) => ROAD[Math.min(n, Math.max(0, i + k))]!
  const at = (c: 0 | 1) => {
    const [a, b, d, e] = [p(-1)[c], p(0)[c], p(1)[c], p(2)[c]]
    return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)))
  }
  return [at(0), at(1)]
}
const WAY = Array.from({ length: 400 }, (_, i) => along(i / 399))
const LONG = WAY.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - WAY[i]![0], z - WAY[i]![1]), 0)
function toRoad(x: number, z: number): { far: number; t: number } {
  let far = Infinity, t = 0
  for (let i = 0; i < 399; i++) {
    const [a, b] = WAY[i]!, [c, d] = WAY[i + 1]!
    const u = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))
    const k = (a + (c - a) * u - x) ** 2 + (b + (d - b) * u - z) ** 2
    if (k < far) [far, t] = [k, (i + u) / 399]
  }
  return { far: Math.sqrt(far), t }
}
const LAKE = { x: -8, z: 58, y: 3.4 }
const inLake = (x: number, z: number) => Math.hypot((x - LAKE.x) / 34, (z - LAKE.z) / 22) < 1.15

const wild = (x: number, z: number): number => {
  const far = Math.hypot(x, z)
  const coast = 172 + 26 * (hills(Math.atan2(z, x) * 2.2 + 9, 3, 5) - 0.5) + 14 * (hills(x / 30, z / 30, 8) - 0.5)
  let y = 3 + 9 * hills(x / 62 + 5, z / 62 + 2, 1) + 3.4 * hills(x / 23, z / 23, 2) + 0.7 * hills(x / 8, z / 8, 3)
  // A cliff to the north, a beach everywhere else.
  const cliff = smooth((-z - 40) / 80)
  y += cliff * 7
  const lake = Math.hypot((x - LAKE.x) / 34, (z - LAKE.z) / 22)
  y = y + (LAKE.y - 2.6 - y) * smooth((1.25 - lake) / 0.6)
  const heap = Math.hypot(x - HEAP[0], z - HEAP[2])
  const lump = 0.82 + 0.36 * hills(Math.atan2(z - HEAP[2], x - HEAP[0]) * 1.9 + 7, heap / 19, 11)
  y += 50 * smooth(clamp(1.05 - heap / 72)) ** 1.2 * lump
  const fall = smooth((coast - far) / (6 + 34 * (1 - cliff)))
  return -7 + (y + 7) * fall
}
const roadHeight = WAY.map(([x, z]) => wild(x, z))
for (let k = 0; k < 40; k++) for (let i = 1; i < roadHeight.length - 1; i++)
  roadHeight[i] = (roadHeight[i - 1]! + roadHeight[i]! * 2 + roadHeight[i + 1]!) / 4
const height = (x: number, z: number): number => {
  const y = wild(x, z)
  const { far, t } = toRoad(x, z)
  if (far > 16) return y
  return y + (roadHeight[Math.round(t * 399)]! - 0.12 - y) * smooth((16 - far) / 12)
}

const field = (id: string, file: string, x: number, z: number, rx: number, rz: number, light?: Place['light']): Place =>
  ({ id, file, x, z, rx, rz, light, build() {} })
export const PLACES = [
  field('meadow', 'meadow', -112, 62, 62, 56), field('lake', 'lake', 0, 40, 50, 60), field('heap', 'heap', 96, -92, 90, 84),
  field('coast', 'coast', -90, -80, 90, 80),
]

const map: MapDef = {
  id: 'sample', half: HALF, sea: SEA, weather: LIGHTS.trash, places: PLACES, land: height,
  paint: (x, z) => {
    const y = height(x, z)
    const { far } = toRoad(x, z)
    if (far < 3.6) return { floor: 'road' }
    if (far < 4.9) return { floor: 'dirt' }
    if (y < 1.5 + 0.8 * hills(x / 9, z / 9, 21)) return { floor: 'sand' }
    if (inLake(x, z) && y < LAKE.y + 0.5) return { floor: 'sand' }
    if (Math.abs(x + 112) < 13 && Math.abs(z - 34) < 9) return { floor: 'plate' }
    const heap = Math.hypot(x - HEAP[0], z - HEAP[2])
    if (heap < 50) return { floor: hills(x / 14, z / 14, 31) > 0.5 ? 'paper' : 'card' }
    const gold = smooth((x + z + 70) / 130 + (hills(x / 40, z / 40, 41) - 0.5))
    return { floor: 'grass', tint: mix3(hex(0x86d24c), hex(0xf2cf55), gold * 0.8) }
  },
  start: { at: [WAY[30]![0], 0, WAY[30]![1]], yaw: 0 },
}

/** Everything, set down. The same every time. */
export function sample(): World {
  const side = (2 * HALF) / CELL + 1
  const land = { half: HALF, side, cell: CELL, y: new Float32Array(side * side), floor: new Uint8Array(side * side),
    tint: new Float32Array(side * side * 3), place: new Uint8Array(side * side) }
  const whose = (x: number, z: number) => {
    const i = PLACES.findIndex((p) => Math.abs(x - p.x) < p.rx && Math.abs(z - p.z) < p.rz)
    return i < 0 ? 255 : i
  }
  for (let j = 0, k = 0; j < side; j++) for (let i = 0; i < side; i++, k++) {
    const [x, z] = [i * CELL - HALF, j * CELL - HALF]
    land.y[k] = height(x, z)
    const { floor, tint } = map.paint(x, z, land.y[k]!, 0)
    land.floor[k] = FLOORS.indexOf(floor)
    land.tint.set(tint ?? SOIL[floor][1], k * 3)
    land.place[k] = whose(x, z)
  }
  const ground = (x: number, z: number) => {
    const [u, v] = [clamp((x + HALF) / CELL, 0, side - 1.001), clamp((z + HALF) / CELL, 0, side - 1.001)]
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const p = (a: number, b: number) => land.y[(j + b) * side + i + a]!
    return (p(0, 0) * (1 - u + i) + p(1, 0) * (u - i)) * (1 - v + j) + (p(0, 1) * (1 - u + i) + p(1, 1) * (u - i)) * (v - j)
  }

  const puts = new Map<Prop, { f: number[]; place: number[] }>()
  let seed = 0
  const die = () => dice(++seed * 3.7)
  const put = (prop: Prop, x: number, z: number, how: Put = {}) => {
    const k = how.size ?? 1
    const f = turned([x, (how.abs ? 0 : ground(x, z)) + (how.y ?? 0), z], how.yaw ?? 0, how.tilt?.[0] ?? 0, how.tilt?.[1] ?? 0)
    if (!puts.has(prop)) puts.set(prop, { f: [], place: [] })
    const to = puts.get(prop)!
    to.f.push(...f.o, ...f.x.map((v) => v * k), ...f.y.map((v) => v * k), ...f.z.map((v) => v * k), ...(how.tint ?? [1, 1, 1]))
    to.place.push(whose(x, z))
  }
  const clear = (x: number, z: number, least: number) => toRoad(x, z).far > least && ground(x, z) > 2.2 && !inLake(x, z)
    && Math.hypot(x - HEAP[0], z - HEAP[2]) > 60 && !(Math.abs(x + 112) < 17 && Math.abs(z - 34) < 13)
  const greens: RGB[] = [hex(0x5cc443), hex(0x7bd146), hex(0x36ad58), hex(0xffa53a)]
  // Woods in groups, so that there is open land between them.
  for (let i = 0; i < 420; i++) {
    const [x, z] = [(die() - 0.5) * 340, (die() - 0.5) * 340]
    if (hills(x / 30, z / 30, 61) < 0.56 || !clear(x, z, 9)) continue
    const tall = hills(x / 50, z / 50, 77) > 0.5
    put(tall ? THINGS.pine : THINGS.round, x, z, { yaw: die() * 6, size: 0.8 + die() * 0.7,
      tint: clampTint(tall ? greens[2]! : greens[Math.floor(die() * 3.3)]!, 0.9 + die() * 0.2) })
  }
  for (let i = 0; i < 170; i++) {
    const [x, z] = [(die() - 0.5) * 330, (die() - 0.5) * 330]
    if (!clear(x, z, 6)) continue
    const which = die()
    put(which < 0.42 ? THINGS.bush : which < 0.68 ? THINGS.stone : THINGS.flowers, x, z, { yaw: die() * 6, size: 0.7 + die() * 0.8,
      tint: which < 0.42 ? greens[Math.floor(die() * 2)]! : which < 0.68 ? [1, 1, 1] : [[1, 0.42, 0.5], [1, 1, 1], [0.72, 0.5, 1]][Math.floor(die() * 3)] as unknown as RGB })
  }
  // Along the road: a fence, signs, and what has fallen off somebody's cart.
  const beside = (t: number, off: number): [x: number, z: number, yaw: number] => {
    const i = Math.min(398, Math.floor(t * 399)), [a, b] = [WAY[i]!, WAY[i + 1]!]
    const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
    return [a[0] + Math.sin(yaw) * off, a[1] + Math.cos(yaw) * off, yaw]
  }
  for (let i = 0; i < 26; i++) {
    const [x, z, yaw] = beside(0.13 + i * 0.0105, -6.4)
    put(THINGS.fence, x, z, { yaw })
  }
  const roadside: [Prop, number, number, Put?][] = [
    [THINGS.sign, 0.2, 5.4], [THINGS.cone, 0.23, 2.9], [THINGS.cone, 0.236, 2.3, { yaw: 1 }], [THINGS.car, 0.25, 7.6, { yaw: 0.5 }],
    [THINGS.barrel, 0.165, 6], [THINGS.barrel, 0.172, 7], [THINGS.carton, 0.19, 7.4, { yaw: 0.6 }], [THINGS.carton, 0.193, 8.9, { yaw: 1.9, size: 1.3 }],
    [THINGS.tyres, 0.31, -5.2], [THINGS.tyres, 0.325, -5.6], [THINGS.wagon, 0.37, 9, { yaw: 2.4 }], [THINGS.wheel, 0.355, 6],
    [THINGS.sign, 0.42, -5.4, { yaw: 2 }], [THINGS.tent, 0.45, -11, { yaw: 1 }], [THINGS.chair, 0.46, -7.6, { yaw: 2 }], [THINGS.suitcase, 0.47, -6.6],
    [THINGS.jury, 0.57, 8, { yaw: 2.6 }], [THINGS.family, 0.66, -8, { yaw: 0.4 }],
  ]
  for (const [prop, t, off, how] of roadside) {
    const [x, z, yaw] = beside(t, off)
    put(prop, x, z, { ...how, yaw: yaw + (how?.yaw ?? 0) })
  }
  for (let i = 0; i < 7; i++) put(THINGS.flamingo, LAKE.x - 24 + i * 5.4, LAKE.z - 19 + die() * 6, { yaw: die() * 6, size: 1.2 })
  for (let i = 0; i < 9; i++) put([THINGS.brick0, THINGS.brick1, THINGS.brick2][i % 3]!, -120 + (i % 5) * 3.8, 30 + (i > 4 ? 3.4 : 0), { yaw: die() * 0.5, size: 1.1 + (i % 2) * 0.7 })
  // The Heap: whatever is flat and has corners, as big as houses.
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996, r = 12 + 50 * Math.sqrt((i + 0.5) / 150)
    const [x, z] = [HEAP[0] + Math.cos(a) * r, HEAP[2] + Math.sin(a) * r]
    const what = [THINGS.box, THINGS.folder, THINGS.paper, THINGS.screen, THINGS.box][i % 5]!
    put(what, x, z, { y: -2, yaw: die() * 6, tilt: [(die() - 0.5) * 0.9, (die() - 0.5) * 0.9], size: 3 + die() * 4.4,
      tint: clampTint([hex(0xffd9a0), hex(0xffffff), hex(0xbfe0ff), hex(0xffb3a8)][i % 4]!, 0.95) })
  }

  const top: Frame = { ...turned([0, 0, 0], 0), o: [HEAP[0], ground(HEAP[0], HEAP[2]) - 3, HEAP[2]] }
  const still = new Sink()
  summit(still, top)
  // A bridge of planks into the lake, for wood and water.
  for (let i = 0; i < 9; i++) for (const side_ of [-1, 1]) {
    const f = turned([LAKE.x - 30 + i * 2, LAKE.y + 0.42, LAKE.z - 6], 0)
    if (side_ < 0) boxAt(still, f, [0.98, 0.08, 1.5], hex(0xeda45c), STUFF.wood)
    boxAt(still, turned(atIn(f, [0, -0.9, side_ * 1.3]), 0), [0.12, 1.2, 0.12], hex(0xb56a42), STUFF.wood)
  }
  const blocks: Block[] = [blockOf(still)]
  const copies: Copies[] = [...puts].map(([prop, { f, place }]) => ({ prop, at: Float32Array.from(f), place: Uint8Array.from(place), n: place.length }))
  return {
    map, land, blocks, copies, loose: [], actors: [], rails: [], airs: [], hats: [], lenses: [], spots: {}, ways: {},
    waters: [{ id: 'lake', y: LAKE.y, inside: inLake }],
    solid: { under: (x, _, z) => ({ y: ground(x, z), n: [0, 1, 0], floor: 'grass' }), touch: () => [], ray: () => null, cut: () => [] },
  }
}
function boxAt(s: Sink, f: Frame, r: V3, c: RGB, stuff: number) {
  const p = (x: number, y: number, z: number) => atIn(f, [x * r[0], y * r[1], z * r[2]])
  for (const [a, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const) for (const k of [-1, 1]) {
    const q = (i: number, j: number) => {
      const w = [0, 0, 0]
      w[a] = k; w[u] = i; w[v] = j
      return p(w[0]!, w[1]!, w[2]!)
    }
    const n = [f.x, f.y, f.z][a]!
    s.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), [n[0] * k, n[1] * k, n[2] * k], c, stuff)
  }
}
export function blockOf(s: Sink, place = 255): Block {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < s.n; i += 10) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k]!, s.data[i + k]!)
    high[k] = Math.max(high[k]!, s.data[i + k]!)
  }
  return { place, low: low as unknown as V3, high: high as unknown as V3, data: s.data.slice(0, s.n), seen: 2000 }
}

/** He rolls along the road and leans into its bends, by the clock alone. */
export function ride(w: World, tick: number, speed = 8): State {
  const go = (tick / 60) * speed + LONG * 0.1
  const t = (go % (LONG * 0.8)) / LONG + 0.08
  const spot = (u: number): V3 => {
    const [x, z] = along(u)
    return [x, w.solid.under(x, 1e3, z)!.y, z]
  }
  const [a, b, c] = [spot(t), spot(t + 0.004), spot(t + 0.02)]
  const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0])
  const later = Math.atan2(-(c[2] - b[2]), c[0] - b[0])
  const bend = Math.atan2(Math.sin(later - yaw), Math.cos(later - yaw))
  return {
    map: 'sample', seed: 1, dice: 1, tick, bugs: [], fall: null, rail: null, place: null, safe: { at: a, yaw }, loose: [], cast: {},
    input: { drive: 1, lean: 0, jump: false, squeak: false }, hats: [], sway: [], swayV: [], found: [], rider: null, moments: [], game: null,
    ride: { kind: 'wheel', at: a, yaw, v: speed, side: 0, vy: 0, turn: go, lean: -bend * 0.9 + Math.sin(tick * 0.031) * 0.05, leanV: 0, up: [0, 1, 0], floor: 'road', air: 0, crouch: 0,
      radius: 1, danger: 0, shift: 0, wet: 0, lip: 0, wait: null, help: 0, trouble: 0, stuck: 0 },
  }
}

const roller = create()
/** The ox, and then he on his cheese. What is handed back is where he begins. */
export function alive(m: Sink, w: World, s: State): number {
  const near = (t: number, off: number, turn: number): Frame => {
    const i = Math.floor(t * 399), [a, b] = [WAY[i]!, WAY[i + 1]!]
    const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
    const [x, z] = [a[0] + Math.sin(yaw) * off, a[1] + Math.cos(yaw) * off]
    return turned([x, w.solid.under(x, 1e3, z)!.y, z], yaw + turn)
  }
  P.ox(m, near(0.215, -10, 2.4), 0.5 + 0.5 * Math.sin(s.tick / 14), 0.2)
  P.ox(m, near(0.4, 12, 0.4), 0.5 + 0.5 * Math.sin(s.tick / 12 + 2), 0)
  const hero = m.n / 10
  const { ride } = s
  if (ride.kind !== 'wheel') return hero
  // Leaning to the right is over towards its z.
  const wheel = turned(ride.at, ride.yaw, ride.lean)
  const hub = turned(atIn(wheel, [0, 1, 0]), ride.yaw, ride.lean, -ride.turn)
  cheese(m, hub)
  roller.tick = s.tick
  mouse(m, turned(atIn(wheel, [0, 2, 0]), ride.yaw, ride.lean * 0.4), roller)
  return hero
}

/** Behind him and a good way round to his right, he in the left half and a third of the picture high. */
export function follow(s: State, w: World, round = 0.62, back = 7.6, up = 3): Eye {
  const { at, yaw } = s.ride
  const way = yaw + Math.PI + round
  const eye: V3 = [at[0] + Math.cos(way) * back, 0, at[2] - Math.sin(way) * back]
  const y = Math.max(at[1] + up + 0.6, w.solid.under(eye[0], 1e3, eye[2])!.y + 1.2)
  const look = yaw + round * 0.42 - 0.12
  return { at: [eye[0], y, eye[2]], aim: [eye[0] + Math.cos(look) * 20, y - 1.5, eye[2] - Math.sin(look) * 20], up: [0, 1, 0], wide: 0.86 }
}
