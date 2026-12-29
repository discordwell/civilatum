import { FLOATS, Sink, turned, type Frame } from '../../deadwatch/ending/mesh'
import { floorNo } from '../solid/floors'
import type { Actor, Air, Block, Copies, HatSpot, Land, LooseKind, MapDef, Place, Prop, Put, Quat, Rail, RGB, Site, Spot, Still, V3,
  Water, Way, World } from '../types'
import { deck } from './bridge'
import { heightOn, solidOf, type Tris } from './ground'
import { diceOf, rise } from './noise'
import { dig, lay, paintAt, type Line } from './roads'

// A World out of a MapDef, in slices: the generator yields after every 8 ms of work, so that the desk keeps moving. The same
// map gives the same world, in Node too.

const CELL = 2
/** Still shapes are cut into squares of this size, to be drawn only where one looks. */
const BLOCK = 40
/** A place's own land runs into the island's over so many metres at its edge. */
const EDGE = 14
/** Metres after which something is not drawn any more, by how big it is. */
const seenBy = (size: number): number => Math.min(900, 60 + size * 70)

export const inside = (p: Place, x: number, z: number, y?: number): boolean =>
  Math.abs(x - p.x) <= p.rx && Math.abs(z - p.z) <= p.rz && (!p.y || y === undefined || (y >= p.y[0] && y <= p.y[1]))

/** How much of the land at a point is the place's own: 1 in it, 0 at its edge. */
const own = (p: Place, x: number, z: number): number =>
  rise(0, EDGE, p.rx - Math.abs(x - p.x)) * rise(0, EDGE, p.rz - Math.abs(z - p.z))

/** The land of a map with every place's own shape in it, but without its roads. */
function raw(map: MapDef, x: number, z: number): number {
  const y = map.land(x, z)
  let out = y
  for (const p of map.places) {
    if (!p.land || Math.abs(x - p.x) >= p.rx || Math.abs(z - p.z) >= p.rz) continue
    const [mine, k] = [p.land(x, z, y), own(p, x, z)]
    out = mine !== mine ? NaN : out + (mine - out) * k
  }
  return out
}

interface Pile { place: number; data: Float32Array; n: number; low: number[]; high: number[]; seen: number }

export function* buildWorld(map: MapDef): Generator<void, World, void> {
  let began = performance.now()
  const rest = function* (): Generator<void, void, void> {
    if (performance.now() - began < 8) return
    yield
    began = performance.now()
  }
  const side = Math.round((map.half * 2) / CELL) + 1
  const land: Land = { half: map.half, side, cell: CELL, y: new Float32Array(side * side), floor: new Uint8Array(side * side),
    tint: new Float32Array(side * side * 3), place: new Uint8Array(side * side), road: new Float32Array(side * side) }

  for (let j = 0; j < side; j++) {
    const z = j * CELL - map.half
    for (let i = 0; i < side; i++) land.y[j * side + i] = raw(map, i * CELL - map.half, z)
    yield* rest()
  }

  // A river is water too: what lies under it needs a bridge.
  const waters: Water[] = [...(map.waters ?? [])]
  const wet = (x: number, z: number): number => {
    let y = map.sea ?? -Infinity
    for (const w of map.waters ?? []) if (w.y > y && w.inside(x, z)) y = w.y
    return y
  }
  const lines: Line[] = []
  for (const road of [...(map.roads ?? []), ...map.places.flatMap((p) => p.roads ?? [])]) {
    lines.push(lay(road, lines, (x, z) => heightOn(land, x, z), wet))
    yield* rest()
  }

  for (let j = 0; j < side; j++) {
    const z = j * CELL - map.half
    for (let i = 0; i < side; i++) {
      const [x, at] = [i * CELL - map.half, j * side + i]
      const who = map.places.findIndex((p) => !p.y && inside(p, x, z))
      land.place[at] = who < 0 ? 255 : who
      const [w, e] = [i ? at - 1 : at, i < side - 1 ? at + 1 : at]
      const [n, s] = [j ? at - side : at, j < side - 1 ? at + side : at]
      const steep = Math.hypot(land.y[e] - land.y[w], land.y[s] - land.y[n]) / (2 * CELL)
      paintAt(land, at, (who >= 0 && map.places[who].paint?.(x, z, land.y[at], steep)) || map.paint(x, z, land.y[at], steep))
    }
    yield* rest()
  }
  for (const _ of dig(land, lines)) yield* rest()

  // ---- what the places set down
  const piles = new Map<string, Pile>()
  const copies = new Map<Prop, { place: number[]; at: number[]; tint: number[] }>()
  const tris: Tris = { at: new Float32Array(1 << 16), floor: new Uint8Array(1 << 13), n: 0 }
  const loose: { kind: LooseKind; at: V3; q: Quat }[] = []
  const actors: Actor[] = []
  const rails: Rail[] = []
  const airs: Air[] = []
  const hats: HatSpot[] = []
  const spots: Record<string, Spot> = {}
  const ways: Record<string, Way> = {}
  const temp = new Sink()

  const addSolid = (s: Sink, floor: number, f?: Frame, k = 1): void => {
    const more = s.n / FLOATS / 3
    if ((tris.n + more) * 9 > tris.at.length) {
      const [at, fl] = [new Float32Array(Math.max(tris.at.length * 2, (tris.n + more) * 9)), new Uint8Array(Math.max(tris.floor.length * 2, tris.n + more))]
      at.set(tris.at)
      fl.set(tris.floor)
      Object.assign(tris, { at, floor: fl })
    }
    let o = tris.n * 9
    for (let i = 0; i < s.n; i += FLOATS) {
      const [x, y, z] = [s.data[i] * k, s.data[i + 1] * k, s.data[i + 2] * k]
      for (let a = 0; a < 3; a++) tris.at[o++] = f ? f.o[a] + f.x[a] * x + f.y[a] * y + f.z[a] * z : [x, y, z][a]
    }
    tris.floor.fill(floor, tris.n, tris.n + more)
    tris.n += more
  }

  const addStill = (place: number, s: Sink, how: Still = {}): void => {
    if (how.solid) addSolid(s, floorNo(how.floor ?? 'stone'))
    if (how.solid === 'only') return
    const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]
    for (let i = 0; i < s.n; i += FLOATS) for (let a = 0; a < 3; a++) {
      low[a] = Math.min(low[a], s.data[i + a])
      high[a] = Math.max(high[a], s.data[i + a])
    }
    const seen = how.seen ?? seenBy(Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2)
    // Four classes of `seen` are enough: each is a list of its own to draw.
    const far = [120, 260, 500, 900].find((m) => m >= seen) ?? 900
    const three = FLOATS * 3
    for (let i = 0; i < s.n; i += three) {
      const d = s.data
      const [x, z] = [(d[i] + d[i + FLOATS] + d[i + 2 * FLOATS]) / 3, (d[i + 2] + d[i + FLOATS + 2] + d[i + 2 * FLOATS + 2]) / 3]
      const key = `${place} ${far} ${Math.floor(x / BLOCK)} ${Math.floor(z / BLOCK)}`
      let pile = piles.get(key)
      if (!pile) piles.set(key, pile = { place, data: new Float32Array(three * 64), n: 0, low: [Infinity, Infinity, Infinity],
        high: [-Infinity, -Infinity, -Infinity], seen: far })
      if (pile.n + three > pile.data.length) {
        const more = new Float32Array(pile.data.length * 2)
        more.set(pile.data)
        pile.data = more
      }
      pile.data.set(d.subarray(i, i + three), pile.n)
      pile.n += three
      for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) {
        const v = d[i + c * FLOATS + a]
        if (v < pile.low[a]) pile.low[a] = v
        if (v > pile.high[a]) pile.high[a] = v
      }
    }
  }

  const solids = new Map<Prop, Sink>()
  const solidOfProp = (p: Prop): Sink => {
    let s = solids.get(p)
    if (!s) {
      solids.set(p, s = new Sink())
      if (p.solid === true) p.draw(s)
      else if (p.solid) p.solid(s)
    }
    return s
  }

  const siteOf = (p: Place, who: number): Site => {
    const height = (x: number, z: number): number => heightOn(land, x, z)
    const name = (id: string): string => (id === p.id || !id ? p.id : id.startsWith(`${p.id}.`) ? id : `${p.id}.${id}`)
    const stand = (x: number, z: number, how: Put): V3 => [x, how.abs ? how.y ?? 0 : (height(x, z) || 0) + (how.y ?? 0), z]
    return {
      land: height,
      road: (x, z) => heightOn({ ...land, y: land.road }, x, z),
      draw(shape, how) {
        temp.clear()
        shape(temp)
        addStill(who, temp, how)
      },
      put(prop, x, z, how = {}) {
        const k = how.size ?? 1
        const f = turned(stand(x, z, how), how.yaw ?? 0, how.tilt?.[0], how.tilt?.[1])
        let c = copies.get(prop)
        if (!c) copies.set(prop, c = { place: [], at: [], tint: [] })
        c.place.push(who)
        c.at.push(...f.o, ...f.x.map((v) => v * k), ...f.y.map((v) => v * k), ...f.z.map((v) => v * k), ...(how.tint ?? [1, 1, 1] as RGB))
        if (prop.solid) addSolid(solidOfProp(prop), floorNo(prop.floor ?? 'stone'), f, k)
        return f
      },
      loose(kind, x, z, how = {}) {
        const at = stand(x, z, how)
        loose.push({ kind, at: how.abs ? at : [at[0], at[1] + kind.half[kind.shape === 'ball' ? 0 : 1], at[2]],
          q: quat(turned([0, 0, 0], how.yaw ?? 0, how.tilt?.[0], how.tilt?.[1])) })
      },
      actor(a) {
        if (actors.some((b) => b.id === a.id)) throw new Error(`Two actors are called ${a.id}`)
        actors.push(a as Actor)
      },
      rail: (r) => { rails.push(r) },
      air: (a) => { airs.push(a) },
      water: (w) => { waters.push({ box: [p.x - p.rx, p.z - p.rz, p.x + p.rx, p.z + p.rz], ...w }) },
      hat: (h) => { hats.push(h) },
      spot(id, x, z, yaw, y) { spots[name(id)] = { at: [x, y ?? (height(x, z) || 0), z], yaw } },
      way(w) { ways[name(w.id)] = { ...w, id: name(w.id) } },
      dice: diceOf(`${map.id} ${p.id}`),
    }
  }

  for (const [i, line] of lines.entries()) {
    const { id, loop } = line.road
    ways[id] = { id, loop, points: line.at }
    if (!line.over.includes(1)) continue
    temp.clear()
    deck(temp, line)
    const who = map.places.findIndex((p) => p.roads?.includes(line.road))
    addStill(who < 0 ? map.places.length - 1 : who, temp, { solid: true, floor: 'wood', seen: 500 })
    if (i % 4 === 0) yield* rest()
  }
  const { at: [sx, , sz], yaw } = map.start
  spots.start = { at: [sx, heightOn(land, sx, sz) || 0, sz], yaw }
  for (const [i, p] of map.places.entries()) {
    spots[p.id] = { at: [p.x, heightOn(land, p.x, p.z) || 0, p.z], yaw: Math.atan2(p.z, -p.x) }
    const work = p.build(siteOf(p, i))
    if (work) for (const _ of work) yield* rest()
    yield* rest()
  }

  const blocks: Block[] = []
  for (const p of piles.values()) blocks.push({ place: p.place, low: p.low as unknown as V3, high: p.high as unknown as V3, data: p.data.slice(0, p.n), seen: p.seen })
  yield* rest()
  const solid = yield* solidOf(land, tris, rest)
  return { map, land, solid, blocks, loose, actors, rails, airs, waters, hats, spots, ways,
    copies: [...copies].map(([prop, c]): Copies => ({ prop, n: c.place.length, place: Uint8Array.from(c.place), at: Float32Array.from(c.at) })) }
}

/** All at once: for bots and tests. */
export function buildNow(map: MapDef): World {
  const work = buildWorld(map)
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}

/** The turn of a frame as a quaternion. */
export function quat({ x, y, z }: Frame): Quat {
  const t = x[0] + y[1] + z[2]
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]
  }
  if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]
}
