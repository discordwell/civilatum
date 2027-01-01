import { dice, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { leans } from '../../foot'
import { sheet } from '../../grown'
import { edge, WALL } from '../../height'
import { besides } from '../../path'
import { brook } from '../../stream'
import { ALP } from '../../stuff'
import { ROUND, SHORT } from '../../ways'
import { from as inGarden, G } from '../garden/lay'
import { HOUSE } from '../hens/plan'
import { besideSnow } from '../rocks/plan'
import { shapeOf, stone, type Stone } from '../rocks/skin'
import { STANDING } from '../rocks/stone'
import { FOOT } from '../tree/plan'
import { WOOD } from '../wood/plan'

// What lies about on the alp and nobody has put there: a few stones, a leaf of last year, the pebbles of the way. Each has a name at first sight, or it is not there (two art directors, 2027-01-01: "no glass and no paper in the grass"). They had been plants of the
// meadow, which gives what is low its plainest net six metres from the lens: seven corners and the light of a leaf on them, and up to twenty round him.
// So they are things, with the grain and the lichen of the great stones, and one plan says where all of them lie.

const WHEEL = 2.6
/** From one group to the next: so wherever he is there is at most one within four wheels of him, and that has at most MOST in it. */
export const APART = 2 * 4 * WHEEL + 1.4, MOST = 3
/** None is larger than a third of his wheel: half of that is how far it goes from its middle. */
const LARGEST = WHEEL / 6

/** As they come out of the earth of a meadow: worn round, each a little flatter to one side. */
const WORN: readonly Stone[] = ([[1, 0.66, 0.82], [0.9, 0.56, 1], [0.84, 0.82, 0.9], [1, 0.48, 0.74], [0.98, 0.62, 0.62]] as const).map((r, i) => ({ seed: 40 + i * 11, r, round: 5, rough: 0.62, root: 0.9 }))
/** How far each goes up from its middle, and how far to the side, for one that is asked for a metre large: a round one comes out smaller. */
const ROUND_ = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2)
const TALL = WORN.map((it) => shapeOf(it)([0, 1, 0])[1]), BROAD = WORN.map((it) => { const at = shapeOf(it); return Math.max(...ROUND_.map((a) => { const p = at([Math.cos(a), 0, Math.sin(a)]); return Math.hypot(p[0], p[2]) })) })
/** Gneiss: a little darker where it goes into the ground. */
const grey = (i: number) => (p: V3, n: V3): RGB => { const k = (0.9 + 0.1 * rise(-0.1, 0.5, p[1]) + 0.05 * n[1]) * (0.94 + 0.03 * i), warm = i % 2 ? 0.02 : 0; return [(0.56 + warm) * k, 0.54 * k, (0.5 - warm) * k] }
/** Pieces along each side of the six its ball is blown up from: its outline has four times as many points, so 24 is what one sees as round up to where it is as small as a pea. */
const PIECES = { near: 9, upto: 6, far: 3 } as const
export const LIES: readonly Prop[] = WORN.map((it, i) => ({
  id: `alp.lies.${i}`, plain: 20, seen: 190, between: { upto: 62, draw: (s) => stone(s, it, PIECES.upto, grey(i), ALP.cobble) },
  draw: (s) => stone(s, it, PIECES.near, grey(i), ALP.cobble), far: (s) => stone(s, it, PIECES.far, grey(i), ALP.cobble),
}))

/** A leaf of last year: folded along its rib by so much to each side, one edge lifted more than the other, its tip curled, and the stalk it hung on. 0.8 m is as long as a thumb is wide at the knuckle, five centimetres. */
const FOLD = (20 * Math.PI) / 180
// (Paler and greyer than they shall look: the sun comes through, and of a brown as it is that had made a flame.)
const BROWN: RGB = [0.4, 0.285, 0.18], STRAW: RGB = [0.56, 0.5, 0.35], DARK: RGB = [0.24, 0.165, 0.11]
function fallen(n: number): Prop {
  const own = n * 17 + 3, long = 0.72 + 0.08 * dice(own), wide = 0.2 + 0.03 * dice(own + 1), side = n % 2 ? 1 : -1, arch = 0.1 + 0.07 * dice(own + 2), curl = 0.16 + 0.12 * dice(own + 3), c0 = n === 1 ? STRAW : mix3(BROWN, STRAW, 0.24 * dice(own + 5))
  /** Its rib: metres along, and how high; its tip has rolled up. */
  const rib = (v: number): readonly [number, number] => [long * (v - 0.5) * (1 - 0.08 * v * v), 0.03 + arch * Math.sin(Math.PI * Math.min(1, v * 1.05)) * 0.55 + curl * rise(0.62, 1, v) ** 1.6]
  const draw = (net: readonly [number, number]) => (s: Sink): void => {
    sheet(s, (u, v) => {
      // Broadest before its middle, round at its foot, drawn out to a point, and its edge a little uneven.
      const w = wide * Math.sin(Math.PI * Math.min(1, v ** 0.78)) ** 0.72 * (1 + 0.05 * Math.sin(v * 21 + own) + 0.06 * hills(v * 5 + own, u > 0 ? 3 : 8, 71)), [x, y] = rib(v), a = Math.abs(u), lifts = u * side > 0 ? 0.62 * a * a : 0.08 * a
      return [x, y + w * (a * Math.sin(FOLD) + lifts) + 0.012 * Math.sin(v * 17 + u * 4 + own), u * w * Math.cos(FOLD) * (1 - 0.16 * lifts)]
    }, { kind: 'broad', net, c: (u, v) => mix3(mix3(c0, DARK, 0.55 * rise(0.7, 1, Math.abs(u)) * (0.4 + 0.6 * dice(Math.round(v * 9) + own))), STRAW, 0.25 * (1 - Math.abs(u)) * v) })
    const [x, y] = rib(0), to = long * 0.3
    sheet(s, (u, v) => { const r = 0.013 * (1 + 0.9 * v ** 4), a = u * Math.PI; return [x - to * v, y + 0.05 * Math.sin(v * 2.6) + Math.sin(a) * r, 0.05 * side * v * v + Math.cos(a) * r] }, { kind: 'stalk', round: true, net: [5, 5], c: mix3(c0, DARK, 0.5) })
  }
  return { id: `alp.leaf.${n}`, seen: 90, plain: 15, draw: draw([8, 16]), far: draw([4, 9]) }
}
export const LEAVES: readonly Prop[] = [0, 1, 2, 3].map(fallen)

/** One of them: which, where, and how large. `way`: on trodden ground, and not in the turf. */
export interface Lying { prop: number; leaf: boolean; x: number; z: number; size: number; way: boolean }
/** Asks nobody for more than the land itself: whether something may lie there, as far as anybody knows before the places are built. */
type Free = (x: number, z: number) => boolean

/** Three sizes each, half as far as they go: of the stones in the turf, and of the pebbles on the way. */
const SIZES = { turf: [LARGEST * 0.92, 0.25, 0.14], way: [0.18, 0.11, 0.06] } as const
/** What lies together round a point: two or three stones, the smaller ones where they have come to lie beside the largest, each with room round it; or one leaf, or a stone and a leaf. */
function group(x: number, z: number, n: number, way: boolean): Lying[] {
  const d = (k: number): number => dice(n * 3.17 + k), sizes = SIZES[way ? 'way' : 'turf'], out: Lying[] = []
  const leaf = (px: number, pz: number, k: number): void => { out.push({ prop: Math.floor(d(k) * LEAVES.length), leaf: true, x: px, z: pz, size: 0.84 + 0.2 * d(k + 1), way }) }
  // (A leaf one sees best where nothing grows: in the turf it has gone down between the blades.)
  const kind = d(1), stones = kind < (way ? 0.3 : 0.1) ? 0 : kind < 0.38 ? 1 : kind < 0.68 ? 2 : 3
  // Now and then the largest is not there, and never are two of them as large.
  const first = stones < 3 && d(2) > 0.55 ? 1 : 0
  let a = d(3) * 6.28
  for (let i = 0; i < stones; i++) {
    const size = sizes[Math.min(2, first + i)]! * (0.86 + 0.14 * d(10 + i)), r = i ? (sizes[first]! + size) * (1.25 + 1.1 * d(20 + i)) : 0
    a += 1.9 + 1.7 * d(30 + i)
    out.push({ prop: (Math.floor(d(4) * LIES.length) + i * 2) % LIES.length, leaf: false, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, size, way })
  }
  if (!stones) leaf(x, z, 40)
  else if (stones < 3 && d(5) > (way ? 0.5 : 0.8)) leaf(x - Math.cos(a) * (0.9 + 0.5 * d(6)), z - Math.sin(a) * (0.9 + 0.5 * d(6)), 44)
  return out
}

/**
 * Where all of it lies: first beside the ways, where he is, then along the edge of the land, then in the meadow. A group that would come nearer than APART to one that is there already is left out. `taken`: what is there and reaches so far, great stones with their small ones.
 */
export function* lying(free: Free, road: (x: number, z: number) => number, taken: readonly (readonly [x: number, z: number, r: number])[] = []): Generator<void, Lying[], void> {
  const CELL = APART, cells = new Map<string, (readonly [number, number])[]>(), out: Lying[] = []
  const at = (x: number, z: number): (readonly [number, number])[] => { const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; let l = cells.get(k); if (!l) cells.set(k, (l = [])); return l }
  const lay = (x: number, z: number, n: number, way: boolean): void => {
    if (!free(x, z) || taken.some(([px, pz, r]) => Math.hypot(px - x, pz - z) < r + 6)) return
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const [px, pz] of at(x + i * CELL, z + j * CELL)) if (Math.hypot(px - x, pz - z) < APART) return
    const all = group(x, z, n, way).filter((l) => free(l.x, l.z))
    if (!all.length) return
    at(x, z).push([x, z])
    out.push(...all)
  }
  for (const [nth, track] of [ROUND, SHORT].entries()) for (let i = 0, s = 6; s < track.long; i++) {
    const n = 1000 * (nth + 1) + i, side = dice(n * 1.7) > 0.5 ? 1 : -1, half = nth ? 2.9 : 4.2, b = besides(track, s, side * (half - 1.5 * dice(n * 2.3) ** 2 + 0.7 * dice(n * 3.1)))
    lay(b.x, b.z, n, road(b.x, b.z) < 0.3)
    s += APART * 0.5 + 7 * dice(n * 4.9)
  }
  yield
  // Along the edge, a step or two before it: there the largest lie, and one sees from afar where the land ends.
  for (let i = 0, a = 0; a < Math.PI * 2; i++, a += 0.03) {
    const c = Math.cos(a), q = Math.sin(a)
    let r = 250
    for (let k = 0; k < 5; k++) r = Math.min(600, r + edge(c * r, q * r) - (1.6 + 2.6 * dice(i * 2.3)))
    if (Math.abs(edge(c * r, q * r) - 2.9) < 2.2) lay(c * r, q * r, 5000 + i, false)
  }
  yield
  for (let j = -42, n = 9000; j <= 42; j++) {
    for (let i = -42; i <= 42; i++, n++) lay((i + 0.1 + 0.8 * dice(n * 1.31)) * 9, (j + 0.1 + 0.8 * dice(n * 2.71)) * 9, n, false)
    if (j % 8 === 0) yield
  }
  return out
}

/** How far south of the long wall in the north a point is: behind it nobody comes. */
const before = (x: number, z: number): number => { for (let i = 4; i < 12; i++) { const [a, b] = [WALL[i - 1]!, WALL[i]!]; if (x >= a[0] && x < b[0]) return z - a[1] - ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) } return 99 }
/** Nothing of it lies where somebody has laid a floor, dug a bed or swept, in the brook, on the snow, or under the spruces, where everything lies under needles. */
export const freeIn = (site: Pick<Site, 'land' | 'road'>, laid: (x: number, z: number) => boolean): Free => {
  const snow = besideSnow(site.land)
  return (x, z) => {
    if (Math.abs(x) < 66 && Math.abs(z) < 72 || before(x, z) < 9) return false
    const e = edge(x, z), y = site.land(x, z)
    if (!(y > -4) || e < 1.1) return false
    const b = brook(x, z), [s, t] = inGarden(x, z)
    return b.d > b.wide + 2.6 && !(Math.abs(s) < G.s + 1.5 && Math.abs(t) < G.t + 1.5) && !(Math.abs(x - HOUSE.x) < HOUSE.hx + 9 && Math.abs(z - HOUSE.z) < HOUSE.hz + 22) && Math.hypot(x - WOOD.x, z - WOOD.z) > WOOD.rx
      && Math.hypot(x - FOOT[0], z - FOOT[2]) > 13 && snow(x, z) > 1.5 && !STANDING.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 1.4) && Math.abs(site.land(x + 0.5, z) - site.land(x - 0.5, z)) < 0.9 && Math.abs(site.land(x, z + 0.5) - site.land(x, z - 0.5)) < 0.9 && !laid(x, z)
  }
}

/** Sets them down: a third of a stone is in the earth, and a leaf lies on the turf and not under it. */
export function lay(site: Site, all: readonly Lying[]): void {
  for (const [i, { prop, leaf, x, z, size, way }] of all.entries()) {
    const yaw = dice(i * 7.3 + 1) * 6.28, [pitch, roll] = leans(site.land, x, z, yaw, leaf ? 0.4 : size)
    if (leaf) {
      const up = way ? 0.01 : 0.1
      site.put(LEAVES[prop]!, x, z, { size, yaw, y: up, tilt: [pitch + (way ? 0.06 : 0.3) * (dice(i + 3) - 0.5), roll + (way ? 0.06 : 0.3) * (dice(i + 8) - 0.5)] })
      continue
    }
    const k = size / BROAD[prop]!, t = 0.94 + 0.12 * dice(i * 2.9), warm = 0.03 * (dice(i * 4.3) - 0.5)
    site.put(LIES[prop]!, x, z, { size: k, yaw, y: (TALL[prop]! * k) / 3, tilt: [pitch + 0.2 * (dice(i + 3) - 0.5), roll + 0.2 * (dice(i + 8) - 0.5)], tint: [t + warm, t, t - warm] })
  }
}
