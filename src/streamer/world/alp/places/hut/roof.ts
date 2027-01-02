import { add, box, cross, dice, mix3, mul, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { blots, hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { cushion } from '../../moss'
import { ALP } from '../../stuff'
import { CHIMNEY, COTE, DECK, PITCH, PLANK, ROOF, roofAt, ROUND, SLOPE, TRUNK } from './plan'
import { between, cap, CUT, DARK, DRY, each, flatOn, FRESH, GREY, hewn, HONEY, laid, MOSS, moss, once, paler, place, pole, ROCK, SILVER, skin, stone, WARM } from './timber'

// The roof: split larch shingles, three layers of them, and what holds them down. Twelve hundred of them, and no two are alike. On its ridge a hewn trunk, the boards of whoever mends it, the chimney, and at the end over the yard a bell.

const COURSE = 4.5
/** The side of the roof that looks east, and the one that looks west. */
type Side = 1 | -1
/** One of them is never longer than 6.7 m: whatever is longer the painter takes for a whole roof, and paints one onto it (draw/alp/look.ts). */
interface Shingle { u: number; z: number; wide: number; long: number; seed: number; c: RGB; curl: number; skew: number; split: boolean }

/** The side where the sun and the rain come from is silver, the other one brown and green; under the chimney and at the eave there is moss. New ones are as yellow as honey. */
function tintOf(k: Side, u: number, z: number, n: number): RGB {
  const old = mix3([0.7, 0.68, 0.64], k > 0 ? [0.58, 0.53, 0.46] : [0.5, 0.48, 0.41], 0.5 + 0.5 * blots(z / 19, u / 23, 31))
  const damp = Math.max(0, blots(z / 13 + k * 9, u / 15, 33) - (k > 0 ? 0.52 : 0.2)) * (0.4 + 0.6 * rise(0.2, 1, u / SLOPE))
  // Each is a tenth lighter or darker than the next: from six wheels on that is all one sees of it, and it has to be enough to count them by (draw/alp/look.ts, `told_`).
  return paler(mix3(old, [0.42, 0.45, 0.3], Math.min(0.4, damp)), 0.965 + (n % 2 ? 0.1 : -0.1) + 0.04 * (dice(n * 2.3) - 0.5))
}
/** Where somebody has just mended it: east of the ridge, before the boards he stands on. */
const mended = (k: Side, u: number, z: number): boolean => k > 0 && u < 25 && z > -57 && z < -30 && Math.hypot((u - 11) / 12, (z + 44) / 11) + 0.35 * hills(u / 3, z / 3, 35) < 1

function shingles(k: Side): Shingle[] {
  const out: Shingle[] = []
  for (let row = 0, u = SLOPE + 0.7; u > 1.6; row++, u -= COURSE) for (let z = ROOF.north - 0.4 - dice(row * 9 + k), n = 0; z < ROOF.south + 0.3; n++) {
    const seed = row * 131 + n * 7 + (k > 0 ? 0 : 5000), wide = 1.7 + 1.7 * dice(seed) ** 0.8, mid = z + wide / 2, fresh = mended(k, u, mid) || dice(seed * 5) > 0.988
    out.push({ u: u + 0.5 * (dice(seed + 1) - 0.5), z: mid, wide: wide - 0.07 - 0.16 * dice(seed + 2), long: Math.min(6.1 + 0.55 * dice(seed + 3), u - 0.1), seed, curl: fresh ? 0.02 : 0.1 * dice(seed + 4) ** 2 + (dice(seed + 6) > 0.93 ? 0.25 : 0),
      skew: 0.05 * (dice(seed + 5) - 0.5), split: !fresh && dice(seed + 7) > 0.9, c: fresh ? each(FRESH, seed, 0.12) : tintOf(k, u, mid, seed) })
    z += wide
  }
  return out
}
/** One of them in the frame of its side: x down the roof, y out of it. Its head lies on the boards, its foot on the two layers below it. */
function shingle(s: Sink, { u, z, wide, long, seed, c, curl, skew, split }: Shingle): void {
  const parts: readonly (readonly [number, number])[] = split ? [[-0.5, -0.03 - 0.2 * (dice(seed) - 0.5)], [0.05 - 0.2 * (dice(seed) - 0.5), 0.5]] : [[-0.5, 0.5]]
  const thick = 0.17 + 0.1 * dice(seed + 8), [cs, sn] = [Math.cos(skew), Math.sin(skew)]
  for (const [i, [a, b]] of parts.entries()) {
    const cols = split ? 3 : 4, slip = i * 0.3 * dice(seed + 9)
    const rows = [0, 0.62, 1].map((v, r): V3[] => {
      const x = (v - 1) * long + slip, base = 0.05 + 0.42 * v
      const top = Array.from({ length: cols + 1 }, (_, j): V3 => {
        const w = (a + ((b - a) * j) / cols) * wide, across = w / wide
        const y = base + thick * (r === 2 ? 0.72 : 1) + curl * (4 * across * across + v * v * 0.8) + 0.045 * hills(across * 5 + seed, v * 2 + seed * 0.3, 41)
        return [x * cs - w * sn + (r === 2 ? 0.16 * (dice(seed + j * 3 + i) - 0.6) : 0), y, w * cs + x * sn]
      })
      const low = base + curl * (r === 2 ? 1.4 : 0.4)
      // (Round from its one side over its back to the other, as `skin` wants it. The other way round every shingle looked into the house: the roof was lit from below, black in the sun, until one was so far off that the plain ones came.)
      return [...top, [x, low - 0.02, b * wide + x * sn], [x, low - 0.02, a * wide + x * sn]]
    }).map((r) => r.map(([x, y, w]): V3 => [x + u, y, w + z]))
    // (One colour from its head to its foot: of two there was a straight edge across every row of them, like a pane laid over the roof.)
    skin(s, rows, (_, j) => (j < cols ? c : paler(c, 0.8)), ALP.shingle)
    // Its foot, where the rain has made it dark.
    cap(s, rows[2]!, [1, 0, 0], paler(c, 0.5), ALP.shingle)
  }
}
/** The same from far away: its face and its foot. */
function plainly(s: Sink, { u, z, wide, long, c, curl }: Shingle): void {
  const [y0, y1, w] = [0.2, 0.66 + curl, wide / 2]
  s.quad([u - long * 0.7, y0, z + w], [u, y1, z + w], [u, y1, z - w], [u - long * 0.7, y0, z - w], unit([-0.08, 1, 0]), c, ALP.shingle)
  s.quad([u, y1, z + w], [u, y1 - 0.5, z + w], [u, y1 - 0.5, z - w], [u, y1, z - w], [1, 0, 0], paler(c, 0.45), ALP.shingle)
}

function* planes(site: Site): Generator<void, void, void> {
  const PATCH = { z: 7, u: 3 }
  for (const k of [1, -1] as const) {
    const all = shingles(k), yaw = k > 0 ? 0 : Math.PI, o: V3 = [0, ROOF.ridge, 0]
    // In the frame of the western side z runs north.
    const mine = all.map((t) => ({ ...t, z: t.z * k }))
    yield
    for (let i = 0; i < PATCH.z; i++) for (let j = 0; j < PATCH.u; j++) {
      const wide = (ROOF.south - ROOF.north) / PATCH.z, some = mine.filter((t) => Math.min(PATCH.z - 1, Math.max(0, Math.floor((t.z + ROOF.south) / wide))) === i && Math.min(PATCH.u - 1, Math.floor((t.u / (SLOPE + 1)) * PATCH.u)) === j)
      site.put({ id: `hut.shingles.${k}.${i}.${j}`, plain: 95, seen: 1200, draw: (s) => some.forEach((t) => shingle(s, t)), far: (s) => some.forEach((t) => plainly(s, t)) }, 0, 0, { y: o[1], abs: true, yaw, tilt: [0, -PITCH] })
      yield
    }
    // The boards they are nailed to, from above dark in the gaps, from below brown; and the rafters under them.
    site.put({ id: `hut.under.${k}`, seen: 1200, draw(s) {
      const [z, l] = [ROOF.south - 0.2, SLOPE]
      s.quad([0, 0.03, z], [l, 0.03, z], [l, 0.03, -z], [0, 0.03, -z], [0, 1, 0], DARK, ALP.board)
      for (let n = 0; n < 19; n++) {
        const [a, b] = [n * 3, Math.min(l, n * 3 + 2.86)], c = each(mix3(HONEY, DRY, rise(30, 56, b)), n + k * 40, 0.16)
        s.quad([a, -0.35, -z], [b, -0.35, -z], [b, -0.35, z], [a, -0.35, z], [0, -1, 0], c, ALP.board)
      }
      s.quad([l, 0.03, z], [l, -0.35, z], [l, -0.35, -z], [l, 0.03, -z], [1, 0, 0], GREY, ALP.board)
      for (const q of [1, -1]) s.quad([0, 0.03, z * q], [0, -0.35, z * q], [l, -0.35, z * q], [l, 0.03, z * q], [0, 0, q], GREY, ALP.board)
      for (let n = 0; n < 14; n++) {
        const at = -54 + (n * 108) / 13, out = 1.2 * dice(n + k)
        hewn(s, { o: [(l - 1.6 - out) / 2 + 0.6, -1.75, at], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, { half: [(l - 1.6 - out) / 2, 1.35, 1.1], c: each(DRY, n + 60), seed: n + 70 * k, every: 14, end: CUT })
      }
      // The boards along the gable, that keep the wind from getting under it.
      for (const q of [1, -1]) hewn(s, { o: [l / 2 + 0.6, -0.9, q * 58.15], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, { half: [l / 2 + 0.4, 1.5, 0.28], c: each(q > 0 ? [0.36, 0.25, 0.16] : GREY, q + k * 3), seed: 90 + q + k * 5, e: 0.08, every: 7, stuff: ALP.board })
    } }, 0, 0, { y: o[1], abs: true, yaw, tilt: [0, -PITCH] })
    yield
  }
}
/** What one rolls on: each course a little higher at its foot. */
function firm(s: Sink): void {
  for (const k of [1, -1]) for (let u = 0; u < SLOPE; u += COURSE) {
    const [a, b] = [u, Math.min(SLOPE + 0.6, u + COURSE)].map((d) => d * Math.cos(PITCH)), at = (x: number, y: number, z: number): V3 => [x * k, roofAt(x) + y, z], n = unit([k * ROOF.fall, 1, 0])
    for (let z: number = ROOF.north; z < ROOF.south - 1; z += 14.5) {
      const w = z + 14.5
      s.quad(at(a!, 0.43, z), at(b!, 0.57, z), at(b!, 0.57, w), at(a!, 0.43, w), n, SILVER, ALP.shingle)
      if (u + COURSE >= SLOPE) s.quad(at(b!, 0.57, z), at(b!, -1.4, z), at(b!, -1.4, w), at(b!, 0.57, w), [k, 0, 0], SILVER, ALP.shingle)
    }
    // From below as well.
    s.quad(at(a!, -1, ROOF.north), at(b!, -1, ROOF.north), at(b!, -1, ROOF.south), at(a!, -1, ROOF.south), mul(n, -1), SILVER, ALP.shingle)
  }
}

/** The poles that hold the shingles down, x from the ridge and from where to where; and between them the ways that are kept free. (Three had gone on under the boards of the roofers, which lie no higher than they do, and come through them in a point: an art director, 2027-01-02.) */
const POLES: readonly (readonly [x: number, from: number, to: number])[] = [
  [13, -24.4, -6], [12.6, 6, 32], [13.4, 33.5, 57], [27.5, -38, -9.5], [28, 13, 37], [27.6, 39, 57.5], [42, -22, 2], [41.6, 3.5, 26], [41.4, 53.9, 58.5],
  [-13, -57, -31], [-12.6, -29, -3], [-13.2, -1, 25], [-12.7, 27, 56], [-27.6, -58.6, -33], [-28.2, -31.5, -2], [-27.5, 0, 27], [-28, 29, 57.5], [-41.8, -58.2, -30], [-41.4, -28, 0], [-42, 1.5, 30], [-41.5, 32, 58.6],
]
export function weights(site: Site): void {
  for (const [i, [x, from, to]] of POLES.entries()) {
    const y = roofAt(x) + 1.25, half = (to - from) / 2, thick = 0.62 + 0.16 * dice(i), o: V3 = [x, y, (from + to) / 2], turnedBy = (dice(i + 4) - 0.5) * 0.03
    once(site, 'pole', o, -Math.PI / 2 + turnedBy, 0, (s) => pole(s, turned(o, -Math.PI / 2 + turnedBy, 0, 0), { half, r: [thick, thick * 0.72], c: each(GREY, i), seed: i * 3 + 1, sides: 15, crook: 0.35, knots: 6, proud: 0.25 }),
      { seen: 700, floor: 'wood', solid: (s) => pole(s, turned(o, -Math.PI / 2 + turnedBy, 0, 0), { half, r: [thick, thick * 0.72], c: GREY, seed: i * 3 + 1, sides: 6, crook: 0.35, knots: 0, every: 8 }) })
    // Stones lie on it, and lean on it from above: what somebody could carry up, a slab here, a lump there, two together and then none for a while. All of one size and one step apart they had been a string of beads (an art director, 2027-01-01).
    for (let n = 0, z = from + 2.5 + 2 * dice(i * 7); z < to - 1.5; n++, z += dice(i * 11 + n) < 0.3 ? 3.4 : 7 + 8.5 * dice(i * 13 + n)) {
      const seed = i * 40 + n, big = 0.95 + 1.75 * dice(seed) ** 1.5, flat = 0.4 + 0.42 * dice(seed + 6), up = Math.sign(x) * (0.9 + big * 0.55), at: V3 = [x - up, roofAt(x - up) + ROOF.lies + big * (flat - 0.17), z], n0 = unit([Math.sign(x) * ROOF.fall * 0.8, 1, 0])
      lies(site, at, n0, [big * (0.9 + 0.55 * dice(seed + 1)), big * flat, big * (0.7 + 0.4 * dice(seed + 2))], dice(seed + 3) * 6, seed)
    }
  }
}
/** A stone that somebody has carried up. */
function lies(site: Site, at: V3, n: V3, r: V3, turn: number, seed: number): void {
  const f = flatOn(at, n, turn), c = each(mix3(ROCK, WARM, dice(seed + 9)), seed, 0.16)
  site.draw((s) => {
    // (As near as one rolls past it, eleven corners round it had been nine straight edges: an art director, 2027-01-01. And where two deep faces met at a right angle a boulder ended in a block: another, 2027-01-02.)
    stone(s, f, r, c, seed, { fine: Math.round(15 + 6.5 * Math.max(r[0], r[2])), worn: 0.2, deep: 0.84, keen: 1, flat: 6 })
    if (dice(seed * 3) > 0.45) for (let i = 0; i < 2; i++) moss(s, flatOn(add(place(f, [0, -r[1] * 0.75, 0]), [Math.cos(turn + i * 2) * r[0] * 0.95, 0, Math.sin(turn + i * 2) * r[2] * 0.95]), n), 0.7 + 0.5 * dice(seed + i), 0.35, seed + i, each(MOSS, seed + i))
  }, { seen: 480 })
  site.draw((s) => stone(s, f, r, c, seed, { fine: 6, flat: 4 }), { solid: 'only', floor: 'stone' })
}

function* ridge(site: Site): Generator<void, void, void> {
  const { y, half, north, gap, on, south } = TRUNK
  // Two trunks, squared with the axe on three sides. Nobody has walked here for years, but for whoever hung the bell.
  for (const [a, b, seed] of [[north, gap, 3], [on, 36, 5], [35.4, south, 8]] as const) {
    const o: V3 = [0, y - 1, (a + b) / 2]
    once(site, 'ridge', o, -Math.PI / 2, 0, (s) => hewn(s, turned(o, -Math.PI / 2), { half: [(b - a) / 2, 1, half], c: each(SILVER, seed, 0.08), seed, e: 0.12, rough: 0.09, every: 2.6 }),
      { seen: 900, floor: 'wood', solid: (s) => hewn(s, turned(o, -Math.PI / 2), { half: [(b - a) / 2, 1, half], c: SILVER, seed, e: 0.1, rough: 0, every: 200 }) })
  }
  site.draw((s) => {
    for (let i = 0; i < 26; i++) {
      const z = north + 2 + i * 3.9 + dice(i) * 2, side = dice(i * 3) > 0.35 ? -1 : 1
      if (z > gap - 1 && z < on + 1) continue
      // In the joint between the trunk and the shingles, along it and on their slope.
      const x = side * (half + 0.06 + 0.14 * dice(i + 7)), r = 0.34 + 0.4 * dice(i + 2) ** 1.5
      moss(s, flatOn([x, roofAt(x) + ROOF.lies + 0.1, z], unit([side * ROOF.fall, 1, 0]), Math.PI / 2 + 0.16 * (dice(i + 4) - 0.5)), r, 0.12 + 0.1 * r, i, each(MOSS, i, 0.2), 2.4 + 2.6 * dice(i + 6) ** 2)
    }
  }, { seen: 200 })
  yield
  // At its very end over the yard a block is pinned across it: from there one looks, and does not go on.
  site.draw((s) => { hewn(s, turned([0, y + 0.42, south - 0.38], 0), { half: [1.15, 0.42, 0.42], c: each(SILVER, 9), seed: 9, e: 0.05, every: 0.8 }) }, { solid: true, floor: 'wood', seen: 500 })
  // The boards the roofers stand on: they lie across it, on two trestles, and none is as long as the next.
  const { west, east, north: from, south: to } = DECK, wide = (east - west) / 2, mid = (east + west) / 2
  const boards = Math.round((to - from) / 3)
  for (let i = 0; i < boards; i++) {
    const z = from + ((i + 0.5) * (to - from)) / boards, l = wide + 0.9 * dice(i + 1), o: V3 = [mid + 0.5 * (dice(i + 5) - 0.5), DECK.y - 0.2, z]
    once(site, 'deck', o, 0.012 * (dice(i) - 0.5), 0, (s) => hewn(s, turned(o, 0.02 * (dice(i) - 0.5)), { half: [l, 0.2, 1.43], c: each(i % 4 === 2 ? FRESH : SILVER, i + 20, 0.16), seed: i + 40, e: 0.05, rough: 0.03, stuff: ALP.board, ragged: 0.12, every: 4 }), { seen: 600 })
  }
  site.draw((s) => {
    for (const z of [from + 1.6, to - 1.8]) {
      hewn(s, turned([mid, DECK.y - 1.15, z], 0), { half: [wide - 0.3, 0.7, 0.5], c: GREY, seed: z, every: 5 })
      for (const k of [1, -1]) for (const d of [-0.7, 0.7]) { const { f, half: h } = between([k * 3.6, DECK.y - 1.4, z], [k * 4.4, roofAt(4.4) + 0.4, z + d * 1.6]); pole(s, f, { half: h, r: [0.3, 0.26], c: GREY, seed: k + d, sides: 7, knots: 1, crook: 0.05 }) }
    }
  }, { seen: 500 })
  site.draw((s) => s.quad([west, DECK.y, from], [east, DECK.y, from], [east, DECK.y, to], [west, DECK.y, to], [0, 1, 0], SILVER, ALP.board), { solid: 'only', floor: 'wood' })
  yield
  // Past the chimney.
  for (let i = 1; i < ROUND.length; i++) {
    const [a, b] = [ROUND[i - 1]!, ROUND[i]!], { f, half: h, yaw, roll } = between(a, b), g: Frame = { ...f, o: add(f.o, [0, -0.2 + (i === 2 ? 0.02 : 0), 0]) }, l = h + 1.1
    once(site, 'round', g.o, yaw, roll, (s) => hewn(s, g, { half: [l, 0.2, 0.92], c: each(i === 2 ? FRESH : SILVER, i + 3), seed: i + 60, e: 0.05, stuff: ALP.board, ragged: 0.15 }), { seen: 500, floor: 'wood', solid: true })
  }
  site.draw((s) => { for (const z of [-9, 1]) { hewn(s, turned([-3, DECK.y - 0.75, z], 0), { half: [2.6, 0.35, 0.4], c: GREY, seed: z }); const { f, half: h } = between([-5.2, DECK.y - 0.9, z], [-4.6, roofAt(4.6) + 0.3, z]); hewn(s, f, { half: [h, 0.35, 0.35], c: GREY, seed: z + 1 }) } }, { seen: 400 })
}
function chimney(site: Site): void {
  const { x, z, half, top } = CHIMNEY, foot = roofAt(x + half) - 0.6, lines = [foot]
  for (let row = 0; lines.at(-1)! < top - 4.1; row++) lines.push(lines.at(-1)! + 0.95 + 0.6 * dice(row * 3))
  lines.push(top - 3.4)
  /** The frame of one of its sides: x along it, z out of it; and how its courses run there, for no stone is as high at one end as at the other. */
  const faceOf = (side: number): Frame => turned([x + Math.cos((side * Math.PI) / 2) * half, 0, z + Math.sin((side * Math.PI) / 2) * half], Math.PI / 2 - (side * Math.PI) / 2), line = (side: number, row: number, u: number): number => lines[row]! + (row && row < lines.length - 1 ? 0.13 * hills(u * 0.42 + side * 7, row * 2.3, 5) : 0)
  /** Each course of a side begins at one corner behind the one before it and covers the next: where its stones meet, and how those joints lean. */
  const courses = [0, 1, 2, 3].flatMap((side) => lines.slice(1).map((_, row) => {
    const joints = [-half + (row % 2 ? 0 : 0.72)], to = half - (row % 2 ? 0.72 : 0)
    for (let i = 0; joints.at(-1)! < to; i++) { const at = joints.at(-1)! + 1.45 + 1.7 * dice(row * 17 + side * 5 + i); joints.push(at > to - 1 ? to : at) }
    return { side, row, joints, leans: joints.map((_, i) => (i && i < joints.length - 1 ? 0.5 * (dice(row * 11 + side * 3 + i) - 0.5) : 0)) }
  }))
  for (const part of [0, 1]) site.draw((s) => {
    // Laid of field stones up to where the smoke comes out. Each rests on the one below it and carries the next; where four of them meet there is a hole, and into that somebody has driven a small flat one, a finger further back.
    for (const { side, row, joints, leans } of courses) if (side % 2 === part) {
      const f = faceOf(side), mid = (lines[row]! + lines[row + 1]!) / 2
      for (let i = 1; i < joints.length; i++) {
        const seed = row * 17 + side * 5 + i, [a, b] = [joints[i - 1]!, joints[i]!]
        laid(s, f, { low: (u) => line(side, row, u) + 0.008, high: (u) => line(side, row + 1, u) - 0.008, left: (y) => a + leans[i - 1]! * (y - mid) + 0.02, right: (y) => b + leans[i]! * (y - mid) - 0.02, deep: 0.8, out: -0.74 + 0.2 * (dice(seed + 1) - 0.5), seed, whole: Math.abs(a) > half - 0.1 || b > half - 0.1,
          c: each(mix3(mix3(paler(ROCK, 1.28), paler(WARM, 1.15), dice(seed + 4)), [0.24, 0.22, 0.2], rise(top - 7.5, top - 3.6, mid) * 0.5), seed, 0.17) })
        if (i === joints.length - 1 || dice(seed * 1.7) > 0.85) continue
        const w = 0.2 + 0.18 * dice(seed + 7), up = row && dice(seed + 8) > 0.5 ? 0 : 1, y = line(side, row + up, b), at = b + leans[i]! * (lines[row + up]! - mid)
        stone(s, { ...f, o: place(f, [at + 0.06 * (dice(seed + 6) - 0.5), y, -0.2]) }, [w, 0.1 + 0.07 * dice(seed + 9), 0.2], each(mix3(WARM, ROCK, dice(seed + 3)), seed + 5, 0.2), seed + 300, { fine: 7, flat: 3, square: 0.1 })
      }
    }
  }, { seen: 900 })
  site.draw((s) => {
    // What is behind the joints: clay and a little soot, and not the day on its other side (an art director, 2027-01-01). And moss in those that stay wet, flat in them and along them.
    const deep = half - 0.5, low = foot - 0.4
    box(s, turned([x, (low + top - 3.62) / 2, z], 0), [deep, (top - 3.62 - low) / 2, deep], [0.66, 0.56, 0.54], ALP.soil)
    for (let i = 0; i < 18; i++) {
      const { side, row, joints } = courses[Math.floor(dice(i + 21) * courses.length)]!, f = faceOf(side), u = joints[0]! + (joints.at(-1)! - joints[0]!) * (0.1 + 0.8 * dice(i + 31)), n = unit([0, 0.62, 0.78]), long = 0.34 + 0.5 * dice(i + 51)
      if (row && row < lines.length - 3) cushion(s, { o: place(f, [u, line(side, row, u) + 0.05, -0.16]), x: f.x, y: add(mul(f.y, n[1]), f.z, n[2]), z: cross(f.x, add(mul(f.y, n[1]), f.z, n[2])) }, { along: long, across: 0.15 + 0.1 * dice(i + 61), high: 0.16, seed: i + 90, c: each(MOSS, i + 3, 0.25) })
    }
    s.quad([x - half + 0.8, top - 3.6, z - half + 0.8], [x + half - 0.8, top - 3.6, z - half + 0.8], [x + half - 0.8, top - 3.6, z + half - 0.8], [x - half + 0.8, top - 3.6, z + half - 0.8], [0, 1, 0], [0.03, 0.03, 0.03], ALP.rock)
    // Four stones at its corners, or two that lie on one another, and a slab over them that somebody has weighted with another. Each lies on a face as broad as itself and bears with one: on round ones the slab had balanced on four points (an art director, 2027-01-02).
    for (const [n, [a, b, parts]] of ([[1, 1, 1], [1, -1, 2], [-1, 1, 2], [-1, -1, 1]] as const).entries()) {
      const from = top - 3.45, to = top - 1.3
      for (let i = 0; i < parts; i++) {
        const split = 0.58 + 0.1 * dice(n), y0 = from + (to - from) * (i ? split : 0) - 0.03, y1 = from + (to - from) * (i || parts < 2 ? 1 : split), w = 0.86 + 0.16 * dice(n * 3 + i)
        laid(s, turned([x + a * (half - 1), 0, z + b * (half - 1)], (a + b) * 0.8 + n * 0.5 + i * 0.7), { low: () => y0, high: () => y1, left: () => -w, right: () => w, deep: 0.74 + 0.16 * dice(n * 5 + i), out: 0, c: each([0.3, 0.28, 0.26], n * 2 + i), seed: 700 + n * 7 + i, fine: 11, whole: true })
      }
    }
    stone(s, turned([x, top - 1, z], 0.05, 0.02, 0.03), [half + 0.9, 0.42, half + 0.7], each(ROCK, 3), 77, { fine: 14, flat: 5, square: 0.12 })
    stone(s, turned([x + 0.7, top - 0.1, z - 0.3], 1), [1.5, 0.75, 1.2], each(WARM, 5), 78)
    for (let i = 0; i < 5; i++) moss(s, turned([x + (dice(i) - 0.5) * 6, top - 0.62, z + (dice(i + 5) - 0.5) * 6], i), 0.8, 0.3, i + 50)
    // Where it comes through the roof the rain has washed, and moss has come.
    for (let i = 0; i < 13; i++) { const side = i % 4, f = faceOf(side), q = place(f, [(dice(i + 11) * 2 - 1) * (half - 0.5), 0, 0.12 + 0.12 * dice(i + 4)]), n = unit([Math.sign(q[0]) * ROOF.fall, 1, 0]), long = unit(add(f.x, n, -(f.x[0] * n[0] + f.x[1] * n[1]))); cushion(s, { o: [q[0], roofAt(q[0]) + ROOF.lies + 0.06, q[2]], x: long, y: n, z: cross(long, n) }, { along: 0.6 + 0.9 * dice(i), across: 0.22 + 0.2 * dice(i + 2), high: 0.15 + 0.06 * dice(i + 3), seed: i + 80, c: each(MOSS, i + 9, 0.2), bend: 0.1 * (dice(i + 5) - 0.5) }) }
  }, { seen: 900 })
  site.draw((s) => { box(s, turned([x, (top + roofAt(x + half)) / 2, z], 0), [half, (top - roofAt(x + half)) / 2 + 1, half], ROCK, ALP.rock); box(s, turned([x, top - 1, z], 0), [half + 0.8, 0.5, half + 0.6], ROCK, ALP.rock) }, { solid: 'only', floor: 'stone' })
}
/** A thread of smoke: somebody has made fire in there this morning. It goes up straight at first, and then the wind has it. */
function smoke(site: Site): void {
  const { x, z, top } = CHIMNEY, N = 46, LIVES = 17
  site.actor<{ off: number }>({
    id: 'hut.smoke', at: [x, top + 14, z], wakes: 420, seen: 700, begin: () => ({ off: 0 }),
    // Whoever goes through it parts it.
    step(me, s) { const near = Math.hypot(s.ride.at[0] - x, s.ride.at[1] + 2 - top, s.ride.at[2] - z) < 9.5 ? 1 : 0; me.off += (near - me.off) * 0.03 },
    draw(me, _sink, s) {
      const moon = Math.min(1, Math.max(0, ((s.night ?? 0) - 0.12) * 2))
      const tint: V3 = [0.8 + 0.4 * moon, 0.82 + 0.46 * moon, 0.88 + 0.47 * moon]
      for (let i = 0; i < N; i++) {
        const u = (s.tick / 60 / LIVES + i / N) % 1, own = dice(i * 3), high = 30 * u ** 0.86, bends = u * u
        const at: V3 = [x - 26 * bends + (0.5 + 3 * u) * Math.sin(s.tick * 0.006 + u * 9) + me.off * 2.4 * (own - 0.5) * 2, top - 1.6 + high, z - 9 * bends + (0.4 + 2.2 * u) * Math.cos(s.tick * 0.005 + u * 7 + 1)]
        const thick = (0.62 + 0.21 * moon) * Math.min(1, u * 14) * (1 - u) ** 1.4
        soft({ at, size: 0.75 + 4.6 * u, tint, thick, odd: own })
      }
    },
  })
}
/** Two posts, a beam, and a little roof of its own. */
function cote(site: Site): void {
  const { z, half, high } = COTE
  site.draw((s) => {
    for (const k of [1, -1]) {
      const { f, half: h } = between([k * half, roofAt(half) - 1, z], [k * (half - 0.25), high - 0.4, z], [1, 0, 0])
      hewn(s, f, { half: [h, 0.42, 0.42], c: each(SILVER, k + 3), seed: k + 2, e: 0.06 })
      for (const d of [-1, 1]) { const b = between([k * half, roofAt(half) + 0.6, z + d * 2.8], [k * (half - 0.1), high - 4.2, z + d * 0.2], [1, 0, 0]); hewn(s, b.f, { half: [b.half, 0.26, 0.24], c: each(GREY, k + d), seed: k * 2 + d, e: 0.07 }) }
      const e = between([k * 3.7, high - 0.75, z], [0, high + 1.25, z])
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
        const at = place(e.f, [-e.half + 0.75 + r * 1.35, 0.32 + 0.03 * r, (i - 1.5) * 1.2 + 0.2 * (r % 2)])
        hewn(s, { ...e.f, o: at }, { half: [1.05, 0.07, 0.55], c: each(r === 1 && i === 2 ? FRESH : SILVER, r * 7 + i + k, 0.2), seed: r * 5 + i, e: 0.03, rough: 0.03, stuff: ALP.shingle, ragged: 0.14 })
      }
    }
    hewn(s, turned([0, high - 0.6, z], 0), { half: [half + 0.9, 0.42, 0.42], c: SILVER, seed: 5, e: 0.06 })
    hewn(s, turned([0, high + 1.4, z], Math.PI / 2), { half: [2.7, 0.2, 0.3], c: GREY, seed: 6, e: 0.08 })
  }, { solid: true, floor: 'wood', seen: 900 })
}
/** From the head of the wedge to the boards: two planks side by side that have hung through a little, with slats nailed across. */
function plank(site: Site): void {
  const [a, b] = PLANK, { f, half, yaw, roll } = between(a, b), sag = -0.55
  const at = (x: number, y: number, z: number): V3 => place(f, [x, y + sag * (1 - (x / half) ** 2), z])
  for (const k of [-1, 1]) once(site, 'plank', f.o, yaw, roll, (s) => hewn(s, { ...f, o: place(f, [k * 0.3, -0.2, k * 1.02]) }, { half: [half + 0.9, 0.2, 0.98], c: each(SILVER, k + 7, 0.1), seed: k + 80, e: 0.05, bow: sag, every: 2.4, stuff: ALP.board, ragged: 0.2 }), { seen: 700 })
  once(site, 'slats', f.o, yaw + Math.PI / 2, 0, (s) => { for (let i = 0; i < 15; i++) { const o = at(-half + 1.6 + i * ((half * 2 - 3) / 14), 0.05, 0.12 * (dice(i) - 0.5)); hewn(s, turned(o, yaw + Math.PI / 2 + 0.06 * (dice(i + 3) - 0.5)), { half: [1.75, 0.07, 0.17], c: each(HONEY, i, 0.2), seed: i, e: 0.03, rough: 0.02, every: 4 }) } }, { seen: 260 })
  site.draw((s) => { for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map((n) => -half + (n * half) / 4); s.quad(at(p!, 0.03, -2), at(q!, 0.03, -2), at(q!, 0.03, 2), at(p!, 0.03, 2), f.y, SILVER, ALP.board) } }, { solid: 'only', floor: 'wood', airy: true })
}

export function* roof(site: Site): Generator<void, void, void> {
  yield* planes(site)
  site.draw(firm, { solid: 'only', floor: 'wood' })
  yield
  weights(site)
  yield
  yield* ridge(site)
  chimney(site)
  smoke(site)
  yield
  cote(site)
  plank(site)
}
