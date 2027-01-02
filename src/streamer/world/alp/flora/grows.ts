import { heightAt } from '../../solid'
import { floorNo } from '../../solid/floors'
import { clamp, hash, hills, mix, rise } from '../../land/noise'
import type { World } from '../../types'
import { edge } from '../height'
import { brook } from '../stream'
import { fields } from './fields'
import { FAR, MOST, NEAR, type Flora, type Sown } from './sown'

// The one answer to the question what grows where: worked out from the land, the water and the paths, and over that what the places say (`Place.flora`, sown.ts). The painter (draw/alp/) and whoever has to know where a clock stands ask here.

/** Along the edge: from so many metres on the grass is as anywhere else, up to so many it is short, and how high that is. */
const SHORT = { from: 7.8, to: 10.5, grass: 0.5 } as const
/** Within a wheel of a path nothing is higher than half a wheel: one sees where one is going, and nothing leans into the lens (an art director, 2027-01-01). Metres from its edge, how high, and over how many more metres it gets as high as it likes. */
const VERGE = { wide: 2.6, high: 1.3, soft: 2.4 } as const
/** Rows of soft hills, 0 to 1, made once: looked up they are ten times as quick as worked out, and nobody sees that they come again after 256 steps. */
const SIDE = 256
let kept: Float32Array | null = null
const hilly = (): Float32Array => kept ??= Float32Array.from({ length: SIDE * SIDE }, (_, k) => {
  const [i, j] = [k % SIDE, Math.floor(k / SIDE)], wrap = (v: number) => ((v % 32) + 32) % 32
  let sum = 0
  for (const [step, much] of [[8, 0.72], [3.2, 0.28]] as const) {
    const [x, y] = [i / step, j / step], [a, b] = [Math.floor(x), Math.floor(y)], [u, v] = [rise(0, 1, x - a), rise(0, 1, y - b)]
    const n = SIDE / step, at = (p: number, q: number) => hash(step === 8 ? wrap(p) : Math.round(p % n), step === 8 ? wrap(q) : Math.round(q % n), step === 8 ? 1 : 2)
    sum += much * mix(mix(at(a, b), at(a + 1, b), u), mix(at(a, b + 1), at(a + 1, b + 1), u), v)
  }
  return clamp((sum - 0.5) * 1.55 + 0.5)
})

/** How much of what somebody says holds at a point: 1 in the middle, 0 outside. */
function holds({ at: [x, z], size, yaw = 0, soft = 3, oval }: Sown, px: number, pz: number, to?: readonly [x: number, z: number]): number {
  const [rx, rz] = typeof size === 'number' ? [size, size] : size
  if (to) {
    const [dx, dz] = [to[0] - x, to[1] - z], t = clamp(((px - x) * dx + (pz - z) * dz) / (dx * dx + dz * dz || 1))
    return rise(0, soft, rx - Math.hypot(x + dx * t - px, z + dz * t - pz))
  }
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)], [u, v] = [Math.abs((px - x) * c - (pz - z) * s), Math.abs((px - x) * s + (pz - z) * c)]
  if (oval && rx !== rz) return rise(0, soft, (1 - Math.hypot(u / rx, v / rz)) * Math.min(rx, rz))
  return typeof size === 'number' ? rise(0, soft, rx - Math.hypot(u, v)) : rise(0, soft, Math.min(rx - u, rz - v))
}
/** Nobody has drawn the outline of a field with a rope: it goes out into bays and tongues, so many metres at the most. */
const strays = (v: number, w: number, nth: number): number => 3.4 * hills(v / 13, w / 13, nth) + 1.5 * hills(v / 4.5, w / 4.5, nth + 1), STRAYS = 4.9
/** How much of it holds at each point of the land it reaches: from column i0 and row j0 on, so many columns wide and so many rows deep. */
export interface Cover { i0: number; j0: number; wide: number; deep: number; u: Float32Array }
function* cover(said: Sown, land: World['land']): Generator<void, Cover, void> {
  const { side, cell, half } = land, own = said.by?.((x, z) => heightAt(land, x, z))
  // The clearing of the clocks stays as it is, for a film is played among them (film/reels/clocks.ts).
  const ragged = !!said.field && said.field !== 'clock', { at: [x, z], size, along } = said, r = (typeof size === 'number' ? size : Math.hypot(...size)) + (ragged ? STRAYS : 0), line = along ?? [[x, z] as const]
  const on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell))), span = (of: readonly number[]): [number, number] => [on(Math.min(...of) - r), on(Math.max(...of) + r)]
  const [[i0, i1], [j0, j1]] = [span(line.map((p) => p[0])), span(line.map((p) => p[1]))], wide = i1 - i0 + 1, deep = j1 - j0 + 1, u = new Float32Array(wide * deep)
  // A line a piece at a time, or each point would ask all of it.
  for (let n = along ? 1 : 0; n < line.length; n++) {
    const [a, b] = [line[Math.max(0, n - 1)]!, line[n]!], piece = along ? { ...said, at: a } : said, [[p0, p1], [q0, q1]] = [span([a[0], b[0]]), span([a[1], b[1]])]
    for (let j = q0; j <= q1; j++) {
      // (Whoever works it out for each point takes his time over it.)
      if (own && j % 4 === 3) yield
      for (let i = p0; i <= p1; i++) {
        const o = (j - j0) * wide + i - i0, px = i * cell - half, pz = j * cell - half
        if (u[o]! < 1) u[o] = Math.max(u[o]!, own ? own(px, pz) : ragged ? holds(piece, px + strays(px, pz, 331), pz + strays(pz, px, 333), along && b) : holds(piece, px, pz, along && b))
      }
    }
  }
  return { i0, j0, wide, deep, u }
}

const made = new WeakMap<World['land'], Flora>()
const GRASS = floorNo('grass')

/** What is being worked on: the painter does it in pieces, and a rule that needs all of it at once goes on where he is. Each had begun anew, and a fifth of a second of that fell into one picture (2027-01-01). */
const works = new WeakMap<World['land'], Generator<void, Flora, void>>()
/** What grows on this land, a row at a time: made once for each. */
export function* flora(w: World): Generator<void, Flora, void> {
  const work = works.get(w.land) ?? grows(w)
  works.set(w.land, work)
  for (let all = made.get(w.land); ; all = made.get(w.land)) {
    if (all) return all
    work.next()
    if (!made.has(w.land)) yield
  }
}
function* grows(w: World): Generator<void, Flora, void> {
  const { land } = w, { side, cell, half } = land, points = side * side
  const layers = new Uint8Array(points * 4), noise = hilly()
  const byte = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0)
  /** The hills of one kind, `wide` metres from one to the next. */
  const at = (x: number, z: number, wide: number, nth: number): number => {
    const u = ((x / wide) * 8 + nth * 37.3 + 4096) % SIDE, v = ((z / wide) * 8 + nth * 71.9 + 4096) % SIDE, i = u | 0, j = v | 0, a = u - i, b = v - j
    const [k, l] = [(i + 1) % SIDE, ((j + 1) % SIDE) * SIDE], m = j * SIDE
    return (noise[m + i]! * (1 - a) + noise[m + k]! * a) * (1 - b) + (noise[l + i]! * (1 - a) + noise[l + k]! * a) * b
  }
  /** The points so near to the edge, and how near. */
  const brim: { o: number; rim: number }[] = []
  const closes = new Uint8Array(points)
  const row = (j: number): void => {
    const z = j * cell - half
    for (let i = 0; i < side; i++) {
      const k = j * side + i, x = i * cell - half, path = land.road?.[k] ?? 24, floor = land.floor[k]!
      // What lies on a path is earth, and next to it the turf begins; on rock and gravel nothing does.
      const other = floor !== GRASS && path > 1
      const [w0, e0, n0, s0] = [i ? k - 1 : k, i < side - 1 ? k + 1 : k, j ? k - side : k, j < side - 1 ? k + side : k]
      const steep = Math.hypot(land.y[e0]! - land.y[w0]!, land.y[s0]! - land.y[n0]!) / (2 * cell)
      const rim = edge(x, z), b = brook(x, z), water = b.d - b.wide
      const [n1, n2, n3] = [at(x, z, 46, 1), at(x, z, 15, 2), at(x, z, 70, 3)]
      // It is damp by the brook, in hollows, and up at the wood.
      const damp = clamp(0.3 + 0.75 * (1 - rise(2, 34, water)) + 0.5 * (n3 - 0.5) + 0.2 * rise(60, 200, -z) - 0.35 * steep)
      // Stands of high grass, like small woods, with glades between them; along the path they come close to it.
      const wood = rise(0.4, 0.56, n1 * 0.74 + n2 * 0.26), near = path + (n2 - 0.5) * 3.4
      const stand = wood * rise(0.9, 3.4, near) * rise(7, 20, rim) * (1 - rise(0.55, 0.9, steep)) * (water < 24 ? 0.4 + 0.6 * rise(3, 9, water) : 1)
      let grass = mix(0.62 + 0.5 * n3 * rise(1, 4, near) + 0.25 * n2, 4.6 + 3.6 * n3 + 1.2 * (n2 - 0.5), stand)
      let thick = other ? 0 : rise(-3, -0.6, path + (n2 - 0.5) * 1.6) * rise(0.4, 3, rim) * (1 - 0.75 * rise(0.8, 1.15, steep))
      if (other) grass = 0
      const o = k * 4
      if (rim > -4 && rim < SHORT.to) brim.push({ o, rim: rim + (n2 - 0.5) * 1.4 })
      layers[o] = byte(grass / MOST)
      layers[o + 1] = byte(thick)
      layers[o + 2] = byte(damp)
      layers[o + 3] = byte((path + NEAR) / (NEAR + FAR))
    }
  }
  for (let j = 0; j < side; j++) {
    row(j)
    if (j % 4 === 3) yield
  }
  // And what somebody has said about it: first for all that lies between the places, then each place for itself.
  const says = [...w.map.places].sort((a, b) => +!!a.rx - +!!b.rx).flatMap((p) => p.flora ?? []).sort((a, b) => +!!a.last - +!!b.last)
  const covers: (Cover | null)[] = []
  for (const said of says) {
    const over = said.one ? null : yield* cover(said, land)
    covers.push(over)
    if (!over) continue
    const { i0, j0, wide, deep, u: all } = over
    for (let j = j0; j < j0 + deep; j++) for (let i = i0; i < i0 + wide; i++) {
      const u = all[(j - j0) * wide + i - i0]!, o = (j * side + i) * 4
      if (!u) continue
      const to = (at: number, v: number): void => { layers[at] = Math.round(mix(layers[at]!, byte(v), u)) }
      // A path stays a path.
      const free = rise(0.2, 1.6, land.road?.[j * side + i] ?? 24)
      if (said.grass !== undefined) to(o, (said.grass > 1.2 ? mix(0.6, said.grass * (0.86 + 0.28 * at(i * cell, j * cell, 11, 2)), free) : said.grass) / MOST)
      if (said.thick !== undefined) to(o + 1, said.thick * rise(-3, -0.6, land.road?.[j * side + i] ?? 24))
      if (said.damp !== undefined) to(o + 2, said.damp)
      if (said.closes && u >= 0.5) closes[j * side + i] = 1
    }
    yield
  }
  for (let k = 0; k < points; k++) {
    const path = land.road?.[k] ?? 24
    if (path < VERGE.wide + VERGE.soft && !closes[k]) layers[k * 4] = Math.min(layers[k * 4]!, byte(mix(VERGE.high, MOST, rise(VERGE.wide, VERGE.wide + VERGE.soft, path)) / MOST))
  }
  // Last of all, whatever anybody has said: three wheels before the edge the grass is short and nothing stands in it that hides where the land ends (the lead, 2027-01-01: "high grass, and behind it, without a warning, the edge").
  // Short, but no longer thin: before the clouds it is the outline of the hill, and that was a line (an art director, 2027-01-01).
  for (const { o, rim } of brim) {
    const u = 1 - rise(SHORT.from, SHORT.to, rim), thin = mix(0.72, 0.9, rise(0, SHORT.from, rim))
    layers[o] = Math.round(mix(layers[o]!, Math.min(layers[o]!, byte(SHORT.grass / MOST)), u))
    layers[o + 1] = Math.round(layers[o + 1]! * mix(1, thin, u))
  }
  yield
  const all: Flora = { layers, ...yield* fields(land, { layers, verge: VERGE.wide, brim: SHORT.from, says, covers }) }
  made.set(land, all)
  return all
}
/** As long as not all places have come nobody knows what grows: they say it themselves, and it is worked out once (`flora`). Then nothing does, and from the cellar nobody sees that. */
export const unsown = (w: World): boolean => w.map.places.some((p) => p.later)
/** How high the grass stands at a point, in metres: for the ear (it rustles from two metres on), and for whoever wants to know whether somebody is hidden in it. */
export function tallAt(w: World, x: number, z: number): number {
  if (unsown(w)) return 0
  const { side, cell, half } = w.land, on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell)))
  return (floraOf(w).layers[(on(z) * side + on(x)) * 4]! / 255) * MOST
}
/** And how dense it is there, 0 to 1. */
export function thickAt(w: World, x: number, z: number): number {
  if (unsown(w)) return 0
  const { side, cell, half } = w.land, on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell)))
  return floraOf(w).layers[(on(z) * side + on(x)) * 4 + 1]! / 255
}
/** All at once: for the rules, who have to know where something stands, and for tests. */
export function floraOf(w: World): Flora {
  const work = flora(w)
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}
