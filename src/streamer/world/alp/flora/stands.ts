import type { World } from '../../types'
import { blots, hash, rise } from '../../land/noise'
import { built } from './built'
import { floraOf, unsown } from './grows'
import { EARED, KINDS, OTHERS, type Kind } from './plants'
import { FLOWERS, keyOf, MOST, YARD, type Flora } from './sown'

// Where each single plant stands: the flowers as grows.ts has laid them, all else worked out from what grows where, a square of the map at a time and only when somebody comes near it. The painter draws them (draw/alp/), and the rules find a clock here to burst.

/** Numbers of a plant: where it stands, and two dice of its own, from which the painter takes how high it is, which way it leans and all the rest. */
export const PLANT = 4
/** All kinds there are, the flowers first. */
export const ALL: readonly Kind[] = [...KINDS, ...EARED]
/** For each kind the plants of one square. */
export type Yard = readonly Float32Array[]

/** Metres from tuft to tuft from which on they are those far off. */
const FAR_OFF = 1
const sheaves = new WeakMap<World['land'], Map<number, Map<number, Float32Array>>>()
/** The tufts of high grass in a square of so many metres, `apart` from one to the next: like plants, and only where it stands high. Nothing, if it is not sown yet and there is no time for that (`may`). */
export function tuftsAt(w: World, i: number, j: number, apart: number, size = YARD, may = true): Float32Array | null {
  let all = sheaves.get(w.land)
  if (!all) sheaves.set(w.land, (all = new Map()))
  let mine = all.get(apart)
  if (!mine) all.set(apart, (mine = new Map()))
  const key = keyOf(i, j), had = mine.get(key)
  if (had || !may) return had ?? null
  const { side, cell, half } = w.land, { layers } = floraOf(w), out: number[] = [], [x0, z0] = [i * size, j * size], seed = 900 + Math.round(apart * 50)
  /** The height of the grass, 0 to 255, at the four points round a spot: none of it far and wide, and nobody has to ask further. */
  const near = (x: number, z: number): number => { const k = (Math.min(side - 2, Math.max(0, ((z + half) / cell) | 0)) * side + Math.min(side - 2, Math.max(0, ((x + half) / cell) | 0))) * 4; return Math.max(layers[k]!, layers[k + 4]!, layers[k + side * 4]!, layers[k + side * 4 + 4]!) }
  const least = (1.05 / MOST) * 255
  let any = false
  for (let z = z0; z <= z0 + size && !any; z += cell) for (let x = x0; x <= x0 + size; x += cell) any ||= near(x, z) > least
  if (any) for (let q = Math.floor(z0 / apart); q * apart < z0 + size; q++) for (let p = Math.floor(x0 / apart); p * apart < x0 + size; p++) {
    const x = (p + 0.02 + 0.96 * hash(p, q, seed)) * apart, z = (q + 0.02 + 0.96 * hash(p, q, seed + 1)) * apart
    if (x >= x0 && z >= z0 && x < x0 + size && z < z0 + size && near(x, z) > least) out.push(x, z, hash(p, q, seed + 2), hash(p, q, seed + 3))
  }
  // Those with the lowest first die before the others, as the flowers, where a weaker machine takes only the first of them (draw/alp/meadow.ts).
  const first = apart < FAR_OFF ? null : Array.from({ length: out.length / PLANT }, (_, k) => k * PLANT).sort((a, b) => out[a + 2]! - out[b + 2]!)
  const list = first ? Float32Array.from(first.flatMap((k) => out.slice(k, k + PLANT))) : Float32Array.from(out)
  mine.set(key, list)
  return list
}

/** And for which world that was asked: one that has grown since has more that is solid. */
const yards = new WeakMap<World['land'], Map<number, { of: World['solid']; yard: Yard }>>()
const LOW = OTHERS.indexOf('trefoil') + FLOWERS.length

/**
 * The plants of the square in column i and row j, those with the lowest first die before the others: so the first few of a list are always the same ones, and from afar one takes only those. Nothing, if it is not sown yet and there is no time for that (`may`).
 */
export function yardAt(w: World, i: number, j: number): Yard
export function yardAt(w: World, i: number, j: number, may: boolean): Yard | null
export function yardAt(w: World, i: number, j: number, may = true): Yard | null {
  if (unsown(w)) return may ? ALL.map(() => new Float32Array(0)) : null
  let all = yards.get(w.land)
  if (!all) yards.set(w.land, (all = new Map()))
  const key = keyOf(i, j), had = all.get(key)
  if (had && had.of !== w.solid && may) {
    had.of = w.solid
    had.yard = had.yard.map((list) => free(w, list))
  }
  if (had || !may) return had?.yard ?? null
  const yard = sow(w.land, floraOf(w), i, j).map((list, n) => {
    const lone = w.map.places.flatMap((p) => p.flora ?? []).filter((s) => s.one === ALL[n]!.id && Math.floor(s.at[0] / YARD) === i && Math.floor(s.at[1] / YARD) === j)
    const own = lone.flatMap(({ at: [x, z] }) => [[x, z, hash(Math.round(x * 9), Math.round(z * 9), 5), 0.5]])
    for (let q = 0; q < list.length; q += PLANT) own.push([list[q]!, list[q + 1]!, list[q + 2]!, list[q + 3]!])
    return free(w, Float32Array.from(own.sort((a, b) => a[2]! - b[2]!).flat()))
  })
  all.set(key, { of: w.solid, yard })
  return yard
}

/** Those of a list that do not stand under something. */
function free(w: World, list: Float32Array): Float32Array {
  const out: number[] = []
  for (let q = 0; q < list.length; q += PLANT) if (!built(w, list[q]!, list[q + 1]!)) out.push(list[q]!, list[q + 1]!, list[q + 2]!, list[q + 3]!)
  return out.length === list.length ? list : Float32Array.from(out)
}
function sow({ side, cell, half }: World['land'], { layers, flowers }: Flora, col: number, row: number): Yard {
  /** A number of the land between its points. */
  const at = (n: number, x: number, z: number): number => {
    const u = Math.min(side - 1.001, Math.max(0, (x + half) / cell)), v = Math.min(side - 1.001, Math.max(0, (z + half) / cell)), i = u | 0, j = v | 0, a = u - i, b = v - j
    const o = (j * side + i) * 4 + n
    return ((layers[o]! * (1 - a) + layers[o + 4]! * a) * (1 - b) + (layers[o + side * 4]! * (1 - a) + layers[o + side * 4 + 4]! * a) * b) / 255
  }
  const [x0, z0] = [col * YARD, row * YARD], mine = flowers.get(keyOf(col, row))
  // Whether any of it can be here at all.
  let [tall, dense] = [0, 0]
  for (let z = z0 - cell; z <= z0 + YARD + cell; z += cell) for (let x = x0 - cell; x <= x0 + YARD + cell; x += cell) [tall, dense] = [Math.max(tall, at(0, x, z)), Math.max(dense, at(1, x, z))]
  return ALL.map((k, n) => {
    if (n < FLOWERS.length) return Float32Array.from(mine?.[n] ?? [])
    const low = n >= LOW, out: number[] = []
    if (low ? dense < 0.05 : tall * MOST < 1.8) return new Float32Array(0)
    const { apart, groups } = k, seed = 300 + n * 7
    for (let j = Math.floor(z0 / apart); j * apart < z0 + YARD; j++) for (let i = Math.floor(x0 / apart); i * apart < x0 + YARD; i++) {
      const x = (i + 0.02 + 0.96 * hash(i, j, seed)) * apart, z = (j + 0.02 + 0.96 * hash(i, j, seed + 1)) * apart
      if (x < x0 || z < z0 || x >= x0 + YARD || z >= z0 + YARD) continue
      // They stand together: where there is one there are more, and one or two on their own.
      // (None of it where the snow has only just gone: `thawed`, draw/alp/glsl.ts.)
      const grass = at(0, x, z) * MOST, many = low ? (1 - rise(0.84, 0.95, at(2, x, z)) * (1 - rise(0.24, 0.42, grass))) * rise(-1.5, 0.1, at(3, x, z) * 16 - 3 + (hash(i, j, seed + 5) - 0.5)) * at(1, x, z) * (1 - rise(1.4, 3, grass)) * (groups ? rise(0.1, 0.34, blots(x / 3.2, z / 3.2, seed)) : 0.22 + 0.78 * rise(0.08, 0.5, blots(x / 9, z / 9, seed) + 0.5 * (at(2, x, z) - 0.4)))
        : rise(1.6, 3.4, grass) * (groups ? rise(0.5, 0.64, blots(x / 13, z / 13, seed)) : 0.2 + 0.8 * rise(-0.2, 0.35, blots(x / 21, z / 21, seed)))
      // (A forget-me-not stands in the turf: on bare earth its flowers lay about like confetti.)
      if (hash(i, j, seed + 2) < many * (k.id === 'forgetmenot' ? rise(0.45, 0.8, at(1, x, z)) : 1)) out.push(x, z, hash(i, j, seed + 3), hash(i, j, seed + 4))
    }
    return Float32Array.from(out)
  })
}
