import { FLOATS, mul, Sink, turned, type Frame } from '../../deadwatch/ending/mesh'
import { fleshed } from '../cast/craft/flesh'
import { heightAt, Shell, solidIn } from '../solid'
import { toQuat } from '../ride/turns'
import type { Actor, Air, Copies, HatSpot, Land, Lens, LooseKind, Lure, MapDef, Place, Prop, Put, Quat, Rail, Site, Solid, Spot, Still, V3,
  Water, Way, World } from '../types'
import { BEVEL, Blocks } from './blocks'
import { deck } from './bridge'
import { diceOf, mix, rise } from './noise'
import { dig, Laid, lay, paintAt } from './roads'
import { groundAt, placeAt } from './where'

// A World out of a MapDef, in slices: the generator yields after every 4 ms of work, so that the desk keeps moving. The same
// map gives the same world, in Node too.

/** Milliseconds of work after which it lets go. What cannot be cut comes on top: a shape, or a part of a place up to its `yield`. */
const SLICE = 4

/** A place's own land runs into the island's over so many metres at its edge. */
const EDGE = 14
/** So high above a river its banks still belong to it: no road fills them up. */
const BANKS = 2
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

type Grows = (places: readonly Place[]) => Generator<string, World, void>
/** How a world goes on whose places have not all come yet. */
const unfinished = new WeakMap<World, Grows>()
/** The same island with all that was still missing (Place.later), given every place as it is. A new World beside the old one, on the same land: nothing that stood there has moved, or has another number. */
export function grown(w: World, places: readonly Place[]): Generator<string, World, void> {
  const more = unfinished.get(w)
  if (!more) throw new Error(`Nothing of ${w.map.id} is missing`)
  return more(places)
}

const markOf = (loose: World['loose']): number => loose.reduce((n, { kind: { id } }) => { for (let i = 0; i < id.length; i++) n = (Math.imul(n, 31) + id.charCodeAt(i)) | 0; return n }, loose.length)

export function* buildWorld(map: MapDef): Generator<string, World, void> {
  let began = performance.now()
  // It says what it is at: whoever measures it wants to know what holds a frame up.
  const rest = function* (at: string): Generator<string, void, void> {
    if (performance.now() - began < SLICE) return
    yield at
    began = performance.now()
  }
  const cell = map.cell ?? 2
  const side = Math.round((map.half * 2) / cell) + 1
  const road = new Float32Array(side * side)
  const seam = new Float32Array(side * side).fill(24)
  const land: Land = { half: map.half, side, cell, y: new Float32Array(side * side), floor: new Uint8Array(side * side),
    tint: new Float32Array(side * side * 3), place: new Uint8Array(side * side), road, seam }

  // Row by row, each by itself: a loop within a generator is never made fast.
  const raise = (j: number): void => {
    const z = j * cell - map.half
    for (let i = 0; i < side; i++) land.y[j * side + i] = raw(map, i * cell - map.half, z)
  }
  for (let j = 0; j < side; j++) {
    raise(j)
    yield* rest('land')
  }

  // Land lower than this needs a bridge: by the sea what is wet, by a river its banks as well.
  const waters: Water[] = [...(map.waters ?? []), ...map.places.flatMap((p) => p.waters ?? [])]
  const wet = (x: number, z: number): number => {
    let y = (map.sea ?? -Infinity) + 0.7
    for (const w of map.waters ?? []) if ((w.at || w.y + BANKS > y) && w.inside(x, z)) y = Math.max(y, (w.at?.(x, z) ?? w.y) + BANKS)
    return y
  }
  const laid = new Laid()
  const { lines } = laid
  for (const road of [...(map.roads ?? []), ...map.places.flatMap((p) => p.roads ?? [])]) {
    laid.add(lay(road, laid, (x, z) => heightAt(land, x, z), wet))
    yield* rest('roads')
  }

  // What lies in no place belongs to the one without a size.
  const between = map.places.findIndex((p) => !p.rx)
  const coat = (j: number): void => {
    const z = j * cell - map.half
    for (let i = 0; i < side; i++) {
      const [x, at] = [i * cell - map.half, j * side + i]
      const who = placeAt(map, x, z)
      const of = who < 0 ? null : map.places[who].layer?.(x, z, land.y[at])
      land.place[at] = of ? map.places.findIndex((p) => p.id === of) : who < 0 ? between : who
      const [w, e] = [i ? at - 1 : at, i < side - 1 ? at + 1 : at]
      const [n, s] = [j ? at - side : at, j < side - 1 ? at + side : at]
      const steep = Math.hypot(land.y[e] - land.y[w], land.y[s] - land.y[n]) / (2 * cell)
      paintAt(land, at, groundAt(map, x, z, land.y[at], steep, who))
    }
  }
  for (let j = 0; j < side; j++) {
    coat(j)
    yield* rest('paint')
  }
  const dry = new Float32Array(side * side).fill(9)
  for (const { box: [x0, z0, x1, z1] = [-map.half, -map.half, map.half, map.half], y, at, inside } of map.waters ?? []) {
    const on = (v: number) => Math.min(side - 1, Math.max(0, Math.round((v + map.half) / cell)))
    for (let j = on(z0); j <= on(z1); j++) {
      for (let i = on(x0); i <= on(x1); i++) if (inside(i * cell - map.half, j * cell - map.half)) dry[j * side + i] = land.y[j * side + i] - (at?.(i * cell - map.half, j * cell - map.half) ?? y)
      yield* rest('water')
    }
  }
  for (const _ of dig(land, road, seam, lines, dry)) yield* rest('dig')
  for (const [x, z, y] of map.places.flatMap((p) => p.holes ?? [])) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
    const k = Math.round((z + map.half) / cell + j) * side + Math.round((x + map.half) / cell + i)
    const far = Math.max(Math.abs(i), Math.abs(j)) * cell
    land.y[k] = far ? Math.min(land.y[k], mix(y, land.y[k], rise(7, 14, far))) : NaN
  }

  // ---- what the places set down
  const stills = new Blocks(map.lays)
  const copies = new Map<Prop, { place: number[]; at: number[]; tint: number[] }>()
  const shell = new Shell()
  const loose: { kind: LooseKind; at: V3; q: Quat }[] = []
  const actors: Actor[] = []
  const rails: Rail[] = []
  const airs: Air[] = []
  const hats: HatSpot[] = []
  const lures: Lure[] = []
  const lenses: Lens[] = []
  const spots: Record<string, Spot> = {}
  const ways: Record<string, Way> = {}
  const drawn = new Sink()

  // What a place sets down is drawn and taken over after the place has had its turn, shape by shape and a few triangles at a time.
  const shapes: { who: number; shape: Parameters<Site['draw']>[0]; how: Still }[] = []
  const props: { prop: Prop; f: Frame }[] = []
  const takeOver = function* (at: string): Generator<string, void, void> {
    for (const { who, shape, how } of shapes.splice(0)) {
      const some = 1500 * 3 * FLOATS
      drawn.clear()
      // What one bumps into is made of the same triangles, and keeps its corners.
      drawn.bevel = how.solid ? 0 : BEVEL
      const draws = shape(drawn)
      if (draws) for (const _ of draws) yield* rest(at)
      const temp = fleshed(drawn)
      yield* rest(at)
      if (how.solid) for (let from = 0; from < temp.n; from += some) {
        shell.add({ data: temp.data, n: Math.min(temp.n, from + some) }, how.floor ?? 'stone', undefined, from, how.airy)
        yield* rest(at)
      }
      if (how.solid !== 'only') for (const _ of stills.add(who, temp, how)) yield* rest(at)
      yield* rest(at)
    }
    for (const { prop, f } of props.splice(0)) {
      shell.add(solidOfProp(prop), prop.floor ?? 'stone', f)
      yield* rest(at)
    }
  }

  const solids = new Map<Prop, Sink>()
  const solidOfProp = (p: Prop): Sink => {
    let s = solids.get(p)
    if (!s) {
      solids.set(p, s = new Sink())
      if (p.solid === true) p.draw(s)
      else if (p.solid) p.solid(s)
      solids.set(p, s = fleshed(s, 0))
    }
    return s
  }

  const toRoad: Land = { ...land, y: road }
  const siteOf = (p: Pick<Place, 'id' | 'x' | 'z' | 'rx' | 'rz'>, who: number): Site => {
    const height = (x: number, z: number): number => heightAt(land, x, z)
    const name = (id: string): string => (id === p.id || !id ? p.id : id.startsWith(`${p.id}.`) ? id : `${p.id}.${id}`)
    const stand = (x: number, z: number, how: Put): V3 => [x, how.abs ? how.y ?? 0 : (height(x, z) || 0) + (how.y ?? 0), z]
    return {
      land: height,
      road: (x, z) => heightAt(toRoad, x, z),
      draw: (shape, how = {}) => { shapes.push({ who, shape, how }) },
      put(prop, x, z, how = {}) {
        const k = how.size ?? 1
        const f = turned(stand(x, z, how), how.yaw ?? 0, how.tilt?.[0], how.tilt?.[1])
        const sized: Frame = { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) }
        let c = copies.get(prop)
        if (!c) copies.set(prop, c = { place: [], at: [], tint: [] })
        c.place.push(how.of ? map.places.findIndex((q) => q.id === how.of) : who)
        c.at.push(...sized.o, ...sized.x, ...sized.y, ...sized.z, ...(how.tint ?? [1, 1, 1]))
        if (prop.solid) props.push({ prop, f: sized })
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
      hat: (h) => { hats.push({ ...h, place: p.id }) },
      lure: (l) => { lures.push(l) },
      lens: (l) => { lenses.push(l) },
      spot(id, x, z, yaw, y) { spots[name(id)] = { at: [x, y ?? (height(x, z) || 0), z], yaw } },
      way(w) { ways[name(w.id)] = { ...w, id: name(w.id) } },
      dice: diceOf(`${map.id} ${p.id}`),
    }
  }

  for (const line of lines) {
    const { id, loop } = line.road
    ways[id] = { id, loop, points: line.at }
    if (!line.over.includes(1)) continue
    const who = map.places.findIndex((p) => p.roads?.includes(line.road))
    shapes.push({ who: who < 0 ? between : who, shape: (s) => deck(s, line), how: { solid: true, floor: 'wood', seen: 500 } })
    yield* takeOver('bridges')
  }
  const { at: [sx, sy, sz], yaw } = map.start
  // On something that is built there, where that is higher than the land or there is none.
  spots.start = { at: [sx, Math.max(sy, heightAt(land, sx, sz) || sy), sz], yaw }
  const nature = map.build?.(siteOf({ id: map.id, x: 0, z: 0, rx: 0, rz: 0 }, Math.max(0, between)))
  if (nature) for (const _ of nature) yield* rest('nature')
  yield* takeOver('nature')
  const sites = new Map<string, Site>()
  const setDown = function* (p: Place, i: number, what: 'build' | 'more'): Generator<string, void, void> {
    if (p.rx && what === 'build') spots[p.id] = { at: [p.x, heightAt(land, p.x, p.z) || 0, p.z], yaw: Math.atan2(p.z, -p.x) }
    // One for both: its dice go on.
    let site = sites.get(p.id)
    if (!site) sites.set(p.id, (site = siteOf(p, i)))
    const work = p[what]?.(site)
    if (work) for (const _ of work) yield* rest(p.id)
    yield* rest(p.id)
    yield* takeOver(`${p.id}, taken over`)
  }
  /** All that comes after those that are built `first`: the others, and what those had left for later. */
  const theRest = function* (places: readonly Place[]): Generator<string, void, void> {
    for (const [i, p] of places.entries()) {
      if (!first.includes(p.id)) yield* setDown(p, i, 'build')
      yield* setDown(p, i, 'more')
    }
  }
  const finish = function* (places: readonly Place[]): Generator<string, World, void> {
    // Whoever lives there holds on to his site, and with it to all that was only needed for building: that goes as soon as nothing comes any more.
    const last = !places.some((p) => p.later)
    if (last) {
      solids.clear()
      drawn.data = new Float32Array(0)
      shell.closed()
    }
    const cut = stills.all(last)
    let blocks = cut.next()
    while (!blocks.done) {
      yield* rest('blocks')
      blocks = cut.next()
    }
    const work = solidIn(land, shell)
    let solid = work.next()
    while (!solid.done) {
      yield* rest('solid')
      solid = work.next()
    }
    // A spot lies on whatever stands there, if one can walk onto it.
    const lie = ([id, s]: [string, Spot]): [string, Spot] => [id, { ...s, at: [s.at[0], (solid.value as Solid).under(s.at[0], s.at[1] + 2.5, s.at[2])?.y ?? s.at[1], s.at[2]] }]
    const lying: Record<string, Spot> = Object.fromEntries(Object.entries(spots).map(lie))
    const w: World = { map: { ...map, places, start: lying.start! }, land, solid: solid.value, blocks: blocks.value, loose: [...loose], actors: [...actors], rails: [...rails], airs: [...airs], waters: [...waters],
      hats: [...hats], lures: [...lures], lenses: [...lenses], spots: lying, ways: { ...ways }, mark: markOf(loose),
      copies: [...copies].map(([prop, c]): Copies => ({ prop, n: c.place.length, place: Uint8Array.from(c.place), at: Float32Array.from(c.at) })) }
    if (!last) unfinished.set(w, function* (all) {
      began = performance.now()
      yield* theRest(all)
      return yield* finish(all)
    })
    return w
  }
  const { places, first = [] } = map
  for (const [i, p] of places.entries()) if (first.includes(p.id)) yield* setDown(p, i, 'build')
  if (!places.some((p) => p.later)) yield* theRest(places)
  return yield* finish(places)
}

/** All at once: for bots and tests. */
export function buildNow(map: MapDef): World {
  const work = buildWorld(map)
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}
