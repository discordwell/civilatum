import { hex, mix3, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe, puff } from '../../../roll/props/kit'
import { heap, type Lying } from '../../isle/bits'
import { blots, diceOf, hash } from '../../land/noise'
import { mown } from '../runner/clear'
import { STUFF, type LooseKind, type Prop, type Site } from '../../types'
import { along } from './road'

// What makes a country of the lawn between the places, besides its flowers (meadow.ts): paths where everybody cuts the corner, toadstools under the firs, a fence of lolly sticks down the long hill, mole
// hills, and on the far side of the ring what has fallen out of somebody's pocket.

const { dirt, gloss, cloth, wood } = STUFF
type P = readonly [x: number, z: number]

/** Trodden into the grass: from where to where. The flowers keep off them (`trodden`). */
const PATHS: readonly { line: readonly P[]; wide: number }[] = [
  // To the foot of the rainbow, and from where it comes down.
  { line: [[-3.6, 158], [-7.2, 153.6], [-10.4, 149], [-11.6, 144.6]], wide: 1.1 }, { line: [[-89, 137.4], [-94, 139.2], [-99, 141], [-104, 141.6]], wide: 1.7 },
  // The corners: ring and road to the plate, to the west, to the storm, to the lot, to the rally.
  { line: [[-10, 139], [-13.8, 149], [-20.5, 158], [-29, 165.4]], wide: 1.15 }, { line: [[-146, 82], [-139, 78], [-131, 74], [-122, 65]], wide: 1.2 }, { line: [[-139.4, -92], [-129, -94], [-118, -90]], wide: 1.2 },
  { line: [[112, -130], [111, -117], [113, -104]], wide: 1.2 }, { line: [[143, 92], [137, 82], [131, 72]], wide: 1.2 },
  // And up to the tree with the swing.
  { line: [[90, 147], [92, 143], [96, 139.6], [98.6, 135.6]], wide: 1.1 },
]
const toLine = (x: number, z: number, line: readonly P[]): number => {
  let d = Infinity
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1]!, line[i]!], [dx, dz] = [bx - ax, bz - az], u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, Math.hypot(ax + dx * u - x, az + dz * u - z))
  }
  return d
}
/** Is there a path? Nothing grows there. */
export const trodden = (x: number, z: number): boolean => PATHS.some(({ line, wide }) => toLine(x, z, line) < wide + 0.7)

function path(site: Site, line: readonly P[], wide: number): void {
  const at: { x: number; z: number; nx: number; nz: number; u: number }[] = []
  for (let i = 0; i < line.length - 1; i++) for (let k = 0; k < 12; k++) {
    const g = (j: number, a: 0 | 1): number => line[Math.min(line.length - 1, Math.max(0, i + j))]![a], u = k / 12
    const c = (a: 0 | 1): number => 0.5 * (2 * g(0, a) + (g(1, a) - g(-1, a)) * u + (2 * g(-1, a) - 5 * g(0, a) + 4 * g(1, a) - g(2, a)) * u * u + (3 * g(0, a) - g(-1, a) - 3 * g(1, a) + g(2, a)) * u ** 3)
    at.push({ x: c(0), z: c(1), nx: 0, nz: 0, u: (i + u) / (line.length - 1) })
  }
  // Never onto the asphalt: whoever cuts the corner begins at its edge.
  while (at.length > 3 && site.road(at[0]!.x, at[0]!.z) < 0.35) at.shift()
  while (at.length > 3 && site.road(at.at(-1)!.x, at.at(-1)!.z) < 0.35) at.pop()
  for (const [i, p] of at.entries()) {
    const [a, b] = [at[Math.max(0, i - 1)]!, at[Math.min(at.length - 1, i + 1)]!], l = Math.hypot(b.x - a.x, b.z - a.z)
    Object.assign(p, { nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l })
  }
  // Nobody has cut its edge: here it is wide, there grass has grown into it, and at its ends it runs out.
  const edge = (i: number, k: number): number => Math.min(1, Math.max(0, site.road(at[i]!.x + at[i]!.nx * k * wide, at[i]!.z + at[i]!.nz * k * wide)) * 2 + 0.12) * wide * k * (0.72 + 0.4 * hash(i, k, 91) + 0.25 * blots(i / 3, k * 9, 92)) * Math.min(1, 0.4 + 0.2 * Math.min(i, at.length - 1 - i))
  const earth = hex(0xb98f5c), pale = hex(0xd3ad76), worn = hex(0x9aa24c)
  site.draw((s) => {
    const p = (i: number, e: number): V3 => { const q = at[i]!, [x, z] = [q.x + q.nx * e, q.z + q.nz * e]; return [x, Math.max(site.land(x, z), site.land(x + 0.4, z), site.land(x - 0.4, z), site.land(x, z + 0.4), site.land(x, z - 0.4)) + 0.05, z] }
    const put = (v: V3, c: RGB): void => s.corner(v[0], v[1], v[2], 0, 1, 0, c, dirt)
    s.room((at.length - 1) * 24)
    for (let i = 1; i < at.length; i++) for (const k of [-1, 1]) {
      const [a, b] = [edge(i - 1, k), edge(i, k)], [q, r, t, v] = [p(i - 1, 0), p(i, 0), p(i - 1, a * 0.7), p(i, b * 0.7)], [g, h] = [p(i - 1, a), p(i, b)]
      for (const [w, c] of [[q, pale], [r, pale], [v, earth], [q, pale], [v, earth], [t, earth], [t, earth], [v, earth], [h, worn], [t, earth], [h, worn], [g, worn]] as const) put(w, c)
    }
  }, { flat: true, seen: 150 })
}

const CREAM = hex(0xfff1d8), SCARLET = hex(0xe8301f), GILL = hex(0xf2d9b8)
/** As a fly agaric is under a fir, if one is eight centimetres high. */
const toadstool: Prop = {
  id: 'ring.toadstool', plain: 24, seen: 130, floor: 'cloth',
  draw(s) {
    const f = turned([0, 0, 0], 0)
    lathe(s, f, [[-0.1, 0.42], [0.25, 0.46], [0.6, 0.3], [1.5, 0.25], [1.62, 0.44], [1.66, 0.26], [2.05, 0.24]], CREAM, 12, cloth, 'none')
    lathe(s, f, [[1.86, 0.24], [1.95, 1.32]], GILL, 16, cloth, 'none')
    lathe(s, f, [[1.95, 1.32], [2.08, 1.42], [2.38, 1.2], [2.7, 0.74], [2.86, 0.3], [2.88, 0.02]], SCARLET, 18, gloss, 'none')
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, u = 0.12 + (i / 12) * 0.86, r = 1.36 * Math.sqrt(u), y = 2.92 - 0.82 * u ** 1.35
      puff(s, turned([Math.cos(a) * r, y, Math.sin(a) * r], 0), [0.15 - 0.05 * u, 0.09, 0.15 - 0.05 * u], CREAM, 7, cloth, 3)
    }
  },
  far(s) {
    const f = turned([0, 0, 0], 0)
    lathe(s, f, [[0, 0.4], [2, 0.26]], CREAM, 5, cloth, 'none')
    lathe(s, f, [[1.94, 1.38], [2.4, 1.18], [2.86, 0.1]], SCARLET, 8, gloss, 'none')
  },
}
/** Where they stand in the grass: middle, how many. */
const RINGS: readonly (readonly [x: number, z: number, n: number])[] = [[...at(604, 11), 4], [...at(640, -9.5), 5], [...at(676, 10.5), 5], [...at(700, 14), 4], [...at(726, -11.5), 4], [64, -128, 7], [82, -108, 5], [-58, -126, 6], [...at(494, -10), 4], [-104, -84, 4]]
function at(s: number, side: number): [number, number] { const p = along(s, side); return [p.x, p.z] }

/** A mole has been here, and here, and here. */
const hill: Prop = {
  id: 'ring.molehill', plain: 22, seen: 90, floor: 'dirt',
  draw(s) {
    const brown = hex(0x6d4a32), light = hex(0x8c6242)
    puff(s, turned([0, 0, 0], 0), [1.05, 0.6, 1], brown, 11, dirt)
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.3 + 0.09 * i; puff(s, turned([Math.cos(a) * r, Math.max(0.05, 0.62 - r * r * 0.46), Math.sin(a) * r], i), [0.17 + 0.05 * (i % 3), 0.13, 0.15], i % 2 ? light : brown, 6, dirt, 3) }
  },
  far(s) { puff(s, turned([0, 0, 0], 0), [1.1, 0.66, 1.05], hex(0x74502f), 7, dirt) },
}
const MOLES: readonly P[] = [[36, 131], [39.6, 133.6], [42.4, 137.4], [46.4, 139.6], [50.6, 143], [-132, 18], [-129, 22], [-127.6, 27], [-124, 30.6], [131, -46], [133, -41], [136.4, -37.4], [-44, -148], [-40, -145.6], [-37.6, -141]]

/** Off a lolly, and one sees which. He can knock it over. */
const STAINS = [0xe8402f, 0xf28a1e, 0x8bbf2f, 0xd84f8f].map(hex)
const stick = (n: number): LooseKind => ({
  id: `ring.stick ${n}`, shape: 'post', half: [0.3, 1.05, 0.3], mass: 0.12, bounce: 0.3, noise: 'plank', back: 45, seen: 150, plain: 30,
  draw: (s) => lolly(s, STAINS[n]!, 5), far: (s) => lolly(s, STAINS[n]!, 1),
})
function lolly(s: Sink, stain: RGB, n: number): void {
  const pale = hex(0xecd2a0), w = 0.27, t = 0.05, out: [number, number][] = [[-w, -1.05], [w, -1.05], [w, 0.35], [w, 0.78]]
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; out.push([Math.cos(a) * w, 0.78 + Math.sin(a) * w]) }
  out.push([-w, 0.35])
  const c = (y: number): RGB => mix3(pale, stain, Math.max(0, Math.min(1, (y - 0.3) / 0.35)) * 0.8)
  for (const k of [-1, 1]) for (let i = 1; i < out.length - 1; i++) { s.room(3); for (const [z, y] of [out[0]!, out[i]!, out[i + 1]!]) s.corner(k * t, y, z, k, 0, 0, c(y), wood) }
  for (let i = 0; i < out.length; i++) { const [[a, b], [d, e]] = [out[i]!, out[(i + 1) % out.length]!], l = Math.hypot(d - a, e - b) || 1; s.quad([-t, b, a], [t, b, a], [t, e, d], [-t, e, d], [0, -(d - a) / l, (e - b) / l], mix3(pale, stain, b > 0.5 ? 0.6 : 0), wood) }
}
/** The fence: from here to there along the ring, and how far beside it. */
const FENCES: readonly (readonly [from: number, to: number, side: number])[] = [[742, 772, -8.4], [779, 803, -8.4], [284, 304, 8.6]]

/** On the far side of the ring: each a small story, as those by the plate (isle/bits/where.ts). */
const POCKETS: readonly (readonly [s: number, side: number, what: readonly Lying[]])[] = [
  [256, -6.6, [['match', 0, 0], ['burntMatch', 1, 0.6], ['burntMatch', -0.8, 0.9], ['cheeseCrumb', 0.5, -1]]], [326, 6.6, [['coin', 0, 0], ['coin', 0.9, 0.6], ['die', -0.9, 0.7]]],
  [358, -6.8, [['battery', 0, 0], ['screw', 1.2, 0.6], ['noteFix', -1.6, 0.8]]], [414, 6.6, [['clothesPeg', 0, 0], ['buttonBlue', 1.3, 0.9], ['clothesPeg', -1.4, 1.1]]],
  [490, -6.6, [['cerealRing', 0, 0], ['cerealRing', 0.8, 0.6], ['cerealRing', -0.6, 0.9], ['cracker', 1.6, -0.5]]], [512, 6.8, [['can', 0, 0], ['ringPull', 1.4, 0.5]]],
  [598, 6.4, [['cracker', 0, 0], ['cheeseCrumb', 1, 0.6], ['crushedCan', -1.5, 0.8]]], [660, -6.6, [['pencil', 0, 0, 1.2], ['rubber', 1.5, 1], ['paperClip', -1, -0.8]]],
  [690, 6.6, [['elasticBand', 0, 0], ['penLid', 1.2, 0.8], ['drawingPin', -1, 0.7]]], [730, 6.8, [['keyW', 0, 0], ['keyZ', 1.5, 0.9], ['keyEsc', -1.4, 1.1]]],
  [776, 6.6, [['buttonRed', 0, 0], ['buttonBlue', 0.9, 0.8], ['clothesPeg', -1.3, 0.5]]], [862, -6.6, [['nut', 0, 0], ['screw', 0.9, 0.5], ['bentClip', -0.9, 0.8], ['noteWhy', 1.9, 1.2]]],
]

export function* country(site: Site): Generator<void, void, void> {
  for (const { line, wide } of PATHS) {
    path(site, line, wide)
    yield
  }
  const dice = diceOf('ring country')
  for (const [x, z, n] of RINGS) for (let i = 0, tries = 0; i < n && tries < 40; tries++) {
    const a = dice() * 6.283, r = 1 + dice() * 3.4, [u, v] = [x + Math.cos(a) * r, z + Math.sin(a) * r], size = [1.25, 0.8, 0.55, 1, 0.42][i % 5]! * (0.9 + dice() * 0.2)
    if (site.road(u, v) < 1.4 || mown(u, v, 1)) continue
    site.put(toadstool, u, v, { size, yaw: a, tilt: [(dice() - 0.5) * 0.24, (dice() - 0.5) * 0.24], y: -0.05 })
    i++
  }
  yield
  for (const [i, [x, z]] of MOLES.entries()) site.put(hill, x, z, { size: 1.25 + 0.5 * hash(i, 1, 93), yaw: i, y: -0.08 })
  const sticks = STAINS.map((_, i) => stick(i))
  for (const [from, to, side] of FENCES) for (let s = from, i = 0; s < to; s += 0.92, i++) {
    // Here and there one is missing.
    if (hash(i, from, 94) < 0.1) continue
    const p = along(s, side + (hash(i, from, 95) - 0.5) * 0.16)
    site.loose(sticks[Math.floor(hash(i, from, 96) * 4)]!, p.x, p.z, { yaw: p.yaw + Math.PI / 2 + (hash(i, from, 97) - 0.5) * 0.3, y: -0.14 - hash(i, from, 98) * 0.2 })
  }
  yield
  for (const [s, side, what] of POCKETS) { const p = along(s, side); heap(site, p.x, p.z, what.filter(([, x, z]) => site.road(p.x + x, p.z + z) > 0.8)) }
}
