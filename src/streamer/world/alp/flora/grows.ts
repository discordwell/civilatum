import { heightAt } from '../../solid'
import { floorNo } from '../../solid/floors'
import { clamp, hash, mix, rise } from '../../land/noise'
import type { World } from '../../types'
import { edge } from '../height'
import { brook } from '../stream'
import { drifts } from './drifts'
import { FAR, FLOWERS, MOST, NEAR, type Flora, type Sown } from './sown'

// The one answer to the question what grows where: worked out from the land, the water and the paths, and over that what the places say (`Place.flora`, sown.ts). The painter (draw/alp/) and whoever has to know where a clock stands ask here.

/** Along the edge: from so many metres on the grass is as anywhere else, up to so many it is short, and how high that is. */
const SHORT = { from: 7.8, to: 10.5, grass: 0.42 } as const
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
function holds({ at: [x, z], size, yaw = 0, along, soft = 3 }: Sown, px: number, pz: number): number {
  const [rx, rz] = typeof size === 'number' ? [size, size] : size
  if (along) {
    let far = Infinity
    for (let i = 1; i < along.length; i++) {
      const [[ax, az], [bx, bz]] = [along[i - 1]!, along[i]!], [dx, dz] = [bx - ax, bz - az]
      const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))
      far = Math.min(far, Math.hypot(ax + dx * t - px, az + dz * t - pz))
    }
    return rise(0, soft, rx - far)
  }
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)], [u, v] = [Math.abs((px - x) * c - (pz - z) * s), Math.abs((px - x) * s + (pz - z) * c)]
  return typeof size === 'number' ? rise(0, soft, rx - Math.hypot(u, v)) : rise(0, soft, Math.min(rx - u, rz - v))
}
const reach = ({ at: [x, z], size, along }: Sown): [number, number, number, number] => {
  const r = typeof size === 'number' ? size : Math.hypot(...size)
  const xs = along?.map((p) => p[0]) ?? [x], zs = along?.map((p) => p[1]) ?? [z]
  return [Math.min(...xs) - r, Math.min(...zs) - r, Math.max(...xs) + r, Math.max(...zs) + r]
}

const made = new WeakMap<World['land'], Flora>()
const GRASS = floorNo('grass')
/** So many metres from the brook it is wet; and so many from the edge of the alp it is its rim. */
const WET = 42, RIM = 19

/** What grows on this land, a row at a time: made once for each. */
export function* flora(w: World): Generator<void, Flora, void> {
  const had = made.get(w.land)
  if (had) return had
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
  const owns = new Uint8Array(points), blooms = new Uint8Array(points).fill(255), closes = new Uint8Array(points)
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
      // By the water it is yellow; where the alp ends bells hang out before the clouds, thinly, and nearer to the edge only what is low; everywhere else there is nothing but daisies.
      if (rim < RIM) [owns[k], blooms[k]] = [FLOWERS.indexOf(rim < SHORT.to + 2 ? 'daisy' : 'bellflower'), 190]
      else if (water < WET) owns[k] = FLOWERS.indexOf('buttercup')
    }
  }
  for (let j = 0; j < side; j++) {
    row(j)
    if (j % 4 === 3) yield
  }
  // And what somebody has said about it: first for all that lies between the places, then each place for itself.
  const says = [...w.map.places].sort((a, b) => +!!a.rx - +!!b.rx).flatMap((p) => p.flora ?? []).sort((a, b) => +!!a.last - +!!b.last)
  for (const said of says) if (!said.one && !said.field && !said.drift) {
    const on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell))), [x0, z0, x1, z1] = reach(said)
    const own = said.by?.((x, z) => heightAt(land, x, z))
    for (let j = on(z0); j <= on(z1); j++) {
      // (Whoever works it out for each point takes his time over it.)
      if (own && j % 4 === 3) yield
      for (let i = on(x0); i <= on(x1); i++) {
        const u = own ? own(i * cell - half, j * cell - half) : holds(said, i * cell - half, j * cell - half), o = (j * side + i) * 4
        if (!u) continue
        const to = (at: number, v: number): void => { layers[at] = Math.round(mix(layers[at]!, byte(v), u)) }
        // A path stays a path.
        const free = rise(0.2, 1.6, land.road?.[j * side + i] ?? 24)
        if (said.grass !== undefined) to(o, (said.grass > 1.2 ? mix(0.6, said.grass * (0.86 + 0.28 * at(i * cell, j * cell, 11, 2)), free) : said.grass) / MOST)
        if (said.thick !== undefined) to(o + 1, said.thick * rise(-3, -0.6, land.road?.[j * side + i] ?? 24))
        if (said.damp !== undefined) to(o + 2, said.damp)
        if (said.flowers !== undefined) blooms[j * side + i] = Math.round(mix(blooms[j * side + i]!, byte(said.flowers), u))
        if (u < 0.5) continue
        if (said.own) owns[j * side + i] = FLOWERS.indexOf(said.own)
        if (said.closes) closes[j * side + i] = 1
      }
    }
    yield
  }
  for (let k = 0; k < points; k++) {
    const path = land.road?.[k] ?? 24
    if (path < VERGE.wide + VERGE.soft && !closes[k]) layers[k * 4] = Math.min(layers[k * 4]!, byte(mix(VERGE.high, MOST, rise(VERGE.wide, VERGE.wide + VERGE.soft, path)) / MOST))
  }
  // Last of all, whatever anybody has said: three wheels before the edge the grass is short and thin and nothing stands in it that hides where the land ends (the lead, 2027-01-01: "high grass, and behind it, without a warning, the edge").
  for (const { o, rim } of brim) {
    const u = 1 - rise(SHORT.from, SHORT.to, rim), thin = mix(0.34, 0.8, rise(0, SHORT.from, rim))
    layers[o] = Math.round(mix(layers[o]!, Math.min(layers[o]!, byte(SHORT.grass / MOST)), u))
    layers[o + 1] = Math.round(layers[o + 1]! * mix(1, thin, u))
  }
  yield
  const flowers = yield* drifts(land, { layers, owns, blooms, verge: VERGE.wide, hills: at, holds, set: says.filter((said) => said.drift), fields: says.flatMap((said, i) => { const [x0, z0, x1, z1] = reach(said); return said.field ? [{ said, later: says.slice(i + 1).filter((l) => l.flowers !== undefined && !l.field), from: [x0, z0] as const, to: [x1, z1] as const }] : [] }) })
  const all: Flora = { layers, flowers }
  made.set(land, all)
  return all
}
/** How high the grass stands at a point, in metres: for the ear (it rustles from two metres on), and for whoever wants to know whether somebody is hidden in it. */
export function tallAt(w: World, x: number, z: number): number {
  const { side, cell, half } = w.land, on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell)))
  return (floraOf(w).layers[(on(z) * side + on(x)) * 4]! / 255) * MOST
}
/** All at once: for the rules, who have to know where something stands, and for tests. */
export function floraOf(w: World): Flora {
  const work = flora(w)
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}
