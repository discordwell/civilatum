import { FLOATS, mul, Sink, turned, type Frame } from '../../deadwatch/ending/mesh'
import { heightAt, Shell, solidIn } from '../solid'
import { toQuat } from '../ride/turns'
import type { Actor, Air, Block, Copies, HatSpot, Land, Lens, LooseKind, MapDef, Place, Prop, Put, Quat, Rail, Site, Spot, Still, V3,
  Water, Way, World } from '../types'
import { deck } from './bridge'
import { diceOf, rise } from './noise'
import { dig, Laid, lay, paintAt } from './roads'

// A World out of a MapDef, in slices: the generator yields after every 6 ms of work, so that the desk keeps moving. The same
// map gives the same world, in Node too.

/** Still shapes are cut into squares of this size, to be drawn only where one looks. */
const BLOCK = 40
/** A place's own land runs into the island's over so many metres at its edge. */
const EDGE = 14
/** So high above a river its banks still belong to it: no road fills them up. */
const BANKS = 2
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
    if (performance.now() - began < 6) return
    yield
    began = performance.now()
  }
  const cell = map.cell ?? 2
  const side = Math.round((map.half * 2) / cell) + 1
  const road = new Float32Array(side * side)
  const land: Land = { half: map.half, side, cell, y: new Float32Array(side * side), floor: new Uint8Array(side * side),
    tint: new Float32Array(side * side * 3), place: new Uint8Array(side * side), road }

  for (let j = 0; j < side; j++) {
    const z = j * cell - map.half
    for (let i = 0; i < side; i++) land.y[j * side + i] = raw(map, i * cell - map.half, z)
    yield* rest()
  }

  // Land lower than this needs a bridge: by the sea what is wet, by a river its banks as well.
  const waters: Water[] = [...(map.waters ?? [])]
  const wet = (x: number, z: number): number => {
    let y = (map.sea ?? -Infinity) + 0.7
    for (const w of map.waters ?? []) if (w.y + BANKS > y && w.inside(x, z)) y = w.y + BANKS
    return y
  }
  const laid = new Laid()
  const { lines } = laid
  for (const road of [...(map.roads ?? []), ...map.places.flatMap((p) => p.roads ?? [])]) {
    laid.add(lay(road, laid, (x, z) => heightAt(land, x, z), wet))
    yield* rest()
  }

  // What lies in no place belongs to the one without a size.
  const between = map.places.findIndex((p) => !p.rx)
  const placeAt = (x: number, z: number): number => {
    const id = map.whose?.(x, z)
    return map.places.findIndex((p) => (id ? p.id === id : !p.y && p.rx > 0 && inside(p, x, z)))
  }
  for (let j = 0; j < side; j++) {
    const z = j * cell - map.half
    for (let i = 0; i < side; i++) {
      const [x, at] = [i * cell - map.half, j * side + i]
      const who = placeAt(x, z)
      land.place[at] = who < 0 ? between : who
      const [w, e] = [i ? at - 1 : at, i < side - 1 ? at + 1 : at]
      const [n, s] = [j ? at - side : at, j < side - 1 ? at + side : at]
      const steep = Math.hypot(land.y[e] - land.y[w], land.y[s] - land.y[n]) / (2 * cell)
      paintAt(land, at, (who >= 0 && map.places[who].paint?.(x, z, land.y[at], steep)) || map.paint(x, z, land.y[at], steep))
    }
    yield* rest()
  }
  const dry = new Float32Array(side * side).fill(9)
  for (const { box: [x0, z0, x1, z1] = [-map.half, -map.half, map.half, map.half], y, inside } of map.waters ?? []) {
    const on = (v: number) => Math.min(side - 1, Math.max(0, Math.round((v + map.half) / cell)))
    for (let j = on(z0); j <= on(z1); j++) {
      for (let i = on(x0); i <= on(x1); i++) if (inside(i * cell - map.half, j * cell - map.half)) dry[j * side + i] = land.y[j * side + i] - y
      yield* rest()
    }
  }
  for (const _ of dig(land, road, lines, dry)) yield* rest()
  for (const [x, z] of map.places.flatMap((p) => p.holes ?? [])) land.y[Math.round((z + map.half) / cell) * side + Math.round((x + map.half) / cell)] = NaN

  // ---- what the places set down
  const piles = new Map<string, Pile>()
  const copies = new Map<Prop, { place: number[]; at: number[]; tint: number[] }>()
  const shell = new Shell()
  const loose: { kind: LooseKind; at: V3; q: Quat }[] = []
  const actors: Actor[] = []
  const rails: Rail[] = []
  const airs: Air[] = []
  const hats: HatSpot[] = []
  const lenses: Lens[] = []
  const spots: Record<string, Spot> = {}
  const ways: Record<string, Way> = {}
  const temp = new Sink()

  const addStill = (place: number, s: Sink, how: Still = {}): void => {
    if (how.solid) shell.add(s, how.floor ?? 'stone')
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
    const d = s.data
    let [ix, iz] = [NaN, NaN]
    let pile: Pile | undefined
    for (let i = 0; i < s.n; i += three) {
      const x = Math.floor((d[i] + d[i + FLOATS] + d[i + 2 * FLOATS]) / 3 / BLOCK)
      const z = Math.floor((d[i + 2] + d[i + FLOATS + 2] + d[i + 2 * FLOATS + 2]) / 3 / BLOCK)
      if (!pile || x !== ix || z !== iz) {
        ;[ix, iz] = [x, z]
        const key = `${place} ${far} ${x} ${z}`
        pile = piles.get(key)
        if (!pile) piles.set(key, pile = { place, data: new Float32Array(three * 64), n: 0, low: [Infinity, Infinity, Infinity],
          high: [-Infinity, -Infinity, -Infinity], seen: far })
      }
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

  const siteOf = (p: Pick<Place, 'id' | 'x' | 'z' | 'rx' | 'rz'>, who: number): Site => {
    const height = (x: number, z: number): number => heightAt(land, x, z)
    const name = (id: string): string => (id === p.id || !id ? p.id : id.startsWith(`${p.id}.`) ? id : `${p.id}.${id}`)
    const stand = (x: number, z: number, how: Put): V3 => [x, how.abs ? how.y ?? 0 : (height(x, z) || 0) + (how.y ?? 0), z]
    return {
      land: height,
      road: (x, z) => heightAt({ ...land, y: road }, x, z),
      draw(shape, how) {
        temp.clear()
        shape(temp)
        addStill(who, temp, how)
      },
      put(prop, x, z, how = {}) {
        const k = how.size ?? 1
        const f = turned(stand(x, z, how), how.yaw ?? 0, how.tilt?.[0], how.tilt?.[1])
        const sized: Frame = { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) }
        let c = copies.get(prop)
        if (!c) copies.set(prop, c = { place: [], at: [], tint: [] })
        c.place.push(who)
        c.at.push(...sized.o, ...sized.x, ...sized.y, ...sized.z, ...(how.tint ?? [1, 1, 1]))
        if (prop.solid) shell.add(solidOfProp(prop), prop.floor ?? 'stone', sized)
        return f
      },
      loose(kind, x, z, how = {}) {
        const at = stand(x, z, how)
        loose.push({ kind, at: how.abs ? at : [at[0], at[1] + kind.half[kind.shape === 'ball' ? 0 : 1], at[2]],
          q: toQuat(turned([0, 0, 0], how.yaw ?? 0, how.tilt?.[0], how.tilt?.[1])) })
      },
      actor(a) {
        if (actors.some((b) => b.id === a.id)) throw new Error(`Two actors are called ${a.id}`)
        actors.push(a as Actor)
      },
      rail: (r) => { rails.push(r) },
      air: (a) => { airs.push(a) },
      water: (w) => { waters.push({ box: [p.x - p.rx, p.z - p.rz, p.x + p.rx, p.z + p.rz], ...w }) },
      hat: (h) => { hats.push(h) },
      lens: (l) => { lenses.push(l) },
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
    addStill(who < 0 ? between : who, temp, { solid: true, floor: 'wood', seen: 500 })
    if (i % 4 === 0) yield* rest()
  }
  const { at: [sx, sy, sz], yaw } = map.start
  // Where there is no land it stands on something that is built.
  spots.start = { at: [sx, heightAt(land, sx, sz) || sy, sz], yaw }
  const nature = map.build?.(siteOf({ id: map.id, x: 0, z: 0, rx: 0, rz: 0 }, Math.max(0, between)))
  if (nature) for (const _ of nature) yield* rest()
  for (const [i, p] of map.places.entries()) {
    spots[p.id] = { at: [p.x, heightAt(land, p.x, p.z) || 0, p.z], yaw: Math.atan2(p.z, -p.x) }
    const work = p.build(siteOf(p, i))
    if (work) for (const _ of work) yield* rest()
    yield* rest()
  }

  const blocks: Block[] = []
  for (const p of piles.values()) {
    blocks.push({ place: p.place, low: p.low as unknown as V3, high: p.high as unknown as V3, data: p.data.slice(0, p.n), seen: p.seen })
    yield* rest()
  }
  const work = solidIn(land, shell)
  let solid = work.next()
  while (!solid.done) {
    yield* rest()
    solid = work.next()
  }
  // A spot lies on whatever stands there, if one can walk onto it.
  for (const s of Object.values(spots)) s.at = [s.at[0], solid.value.under(s.at[0], s.at[1] + 2.5, s.at[2])?.y ?? s.at[1], s.at[2]]
  return { map: { ...map, start: spots.start }, land, solid: solid.value, blocks, loose, actors, rails, airs, waters, hats, lenses, spots, ways,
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
