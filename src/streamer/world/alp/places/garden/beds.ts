import { ball, WORLD, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { storey } from './beans'
import { crownOf, sunHead, sunStalk } from './flowers'
import { carrot, onion, strawberry } from './fruit'
import { AHEAD, BEDS, besideRun, ground, level, on, put, RIGHT, LEFT, LUNCH } from './lay'
import { cabbage, gourd, lettuce, parasol, stalk, trumpet, type Salad } from './leaves'

// What stands in the beds, and where: sown by somebody with a string and a good eye, and since then it has grown as it liked.

type Near = 0 | 1 | 2
/** A plant three times over: all of it up to `plain` metres, the second up to `upto`, and what one needs of it from far away. */
const plant = (id: string, draw: (s: Sink, near: Near) => void, plain: number, upto: number, seen = 300): Prop => ({ id: `garden.${id}`, draw: (s) => draw(s, 0), far: (s) => draw(s, 2), plain, between: { upto, draw: (s) => draw(s, 1) }, seen })
/** So many of a kind, each another one. */
const several = (n: number, one: (i: number) => Prop): readonly Prop[] => Array.from({ length: n }, (_, i) => one(i))

const heads = (seed: number, more: Omit<Salad, 'seed'> = {}): Prop => plant(`lettuce ${seed}`, (s, near) => lettuce(s, near, { seed, ...more }), 9.5, 44)
const SALAD = [heads(1), heads(2, { red: 0.95 }), heads(3), heads(4, { red: 0.4 }), heads(5, { open: 0.8 })]
const CABBAGE = several(3, (i) => plant(`cabbage ${i}`, (s, near) => cabbage(s, near, i + 1), 20, 60))
// (Red on every pole had been confetti from the path: every second storey blooms, and with one stalk.)
const STOREY = several(8, (i) => plant(`beans ${i}`, (s, near) => storey(s, near, i + 1, i === 7 ? { many: 3, r: 0.26 } : { many: 9 + (i % 3), blooms: i % 2, pods: i % 2 ? 2 : i % 3 ? 0 : 1, r: 0.26 }), 12, 42, 380))
/** Where somebody picks: leaves on one side only. */
const PICKED = several(3, (i) => plant(`picked ${i}`, (s, near) => storey(s, near, i + 31, { many: 7, open: 2.3, blooms: i ? 0 : 1, r: 0.26 }), 12, 42, 380))
const BERRIES = several(4, (i) => plant(`strawberry ${i}`, (s, near) => strawberry(s, near, i + 1, 3 + (i % 3)), 13, 38))
const CARROT = several(4, (i) => plant(`carrot ${i}`, (s, near) => carrot(s, near, i + 1), 13, 36))
const ONION = several(4, (i) => plant(`onion ${i}`, (s, near) => onion(s, near, i + 1, 12.5 + 1.4 * i, [1, 0.3, 0.92, 0.7][i]), 15, 46))
const PARASOL = several(6, (i) => plant(`parasol ${i}`, (s, near) => parasol(s, near, i * 3 + 1, 4.6 + 0.62 * i), 17, 50))
const TRUMPET = several(2, (i) => plant(`trumpet ${i}`, (s, near) => trumpet(s, near, i, i ? 0.55 : 1), 16, 50))
const TALL = [31, 22.5] as const
const SUNSTALK = TALL.map((high, i) => plant(`sunflower ${i}`, (s, near) => sunStalk(s, near, i + 1, high), 22, 70, 600))
export const SUNHEAD = several(TALL.length, (i) => plant(`sun ${i}`, (s, near) => sunHead(s, near, i + 1), 30, 90, 700))
/** Round enough to bump into. */
const round = (p: Prop, r: number): Prop => ({ ...p, floor: 'wood', solid: (s) => ball(s, { ...WORLD, o: [0, r * 0.76, 0] }, [r, r * 0.8, r], [0.5, 0.5, 0.5], ALP.skin, 12) })
const ORANGE = round(plant('pumpkin', (s, near) => gourd(s, near, 1, 3.05, [0.76, 0.33, 0.045]), 24, 80), 3.05), GREENISH = round(plant('pumpkin green', (s, near) => gourd(s, near, 4, 2.1, [0.42, 0.43, 0.13]), 20, 70), 2.1)

/** Where the two sunflowers stand, at the far end of the fence. There were five; but the garden's own flowers are the purple balls, and from the yard three yellow suns stood round the real one (2027-01-01). */
export const SUNFLOWERS: readonly (readonly [s: number, t: number])[] = [[44.6, -31], [45.4, -17.5]]
/** The poles of the beans: five pairs that lean together over the path and are tied where they cross. */
export const POLES = { s: [-27, -20, -13, -6, 1], t: 13.2, cross: 30.5, high: 35.5 } as const
/** A point of a pole: `side` 1 to the right, u from its foot to its tip. */
export const poleAt = (s: number, side: 1 | -1, u: number): V3 => {
  const [x, z] = on(s, side * POLES.t * (1 - (u * POLES.high) / POLES.cross)), y = level(s, 0) + 0.4
  return [x, y + u * POLES.high, z]
}
const LEAN = Math.atan(POLES.t / POLES.cross)

/** Where somebody who comes down from above falls softly: the heads of salad, the strawberries, and the leaves of the pumpkins. Its upper side, and how high he lies there: through a pumpkin's leaf he goes, and comes to rest on the earth below it. */
export const SOFT: { at: V3; low: number }[] = []
function salad(site: Site): void {
  SOFT.length = 0
  for (const side of [1, -1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) {
    const s = -43 + i * 5 + (row % 2) * 1.6 + (site.dice() - 0.5) * 0.6, t = side * (8.7 + row * 5.1 + (site.dice() - 0.5) * 0.5), [x, , z] = put(s, t)
    // Not in the furrow, and not where the pumpkin has laid its leaf.
    if (besideRun(s, t) < 4.2 || Math.hypot(s + 31.6, t - 6.9) < 4) continue
    // Nor where the basket stands: it had grown into that. (Its dice are thrown all the same, and all others stay where they are.)
    if (Math.hypot(s - LUNCH.s, t - LUNCH.t) < 4) { for (let k = 0; k < 4; k++) site.dice(); continue }
    site.put(SALAD[(row * 2 + i + (side > 0 ? 0 : 1)) % SALAD.length]!, x, z, { y: ground(s, t) - 0.12, abs: true, yaw: site.dice() * 6.28, size: 0.92 + 0.2 * site.dice(), tilt: [(site.dice() - 0.5) * 0.12, (site.dice() - 0.5) * 0.12] })
    SOFT.push({ at: [x, ground(s, t) + 1.7, z], low: ground(s, t) + 1 })
  }
  // In the nave too, in a row on each side, where it is cool.
  for (const side of [1, -1]) for (let i = 0; i < 6; i++) {
    const s = -25.4 + i * 4.9 + (site.dice() - 0.5) * 0.7, t = side * (8.5 + (site.dice() - 0.5) * 0.6), [x, y, z] = put(s, t)
    if (Math.hypot(s + 31.6, t - 6.9) < 4.4) continue
    site.put(SALAD[(i * 2 + (side > 0 ? 1 : 0)) % SALAD.length]!, x, z, { y: y - 0.12, abs: true, yaw: site.dice() * 6.28, size: 0.8 + 0.16 * site.dice() })
    SOFT.push({ at: [x, y + 1.5, z], low: y + 0.9 })
  }
}
function beans(site: Site): void {
  let k = 0
  for (const [n, s] of POLES.s.entries()) for (const side of [1, -1] as const) {
    const long = Math.hypot(POLES.high, (POLES.t * POLES.high) / POLES.cross), many = 12
    for (let i = 0; i < many; i++) {
      const u = (i * 3 + 0.6 * site.dice()) / long, [x, y, z] = poleAt(s, side, u)
      // Below there are only stems, and from the second storey on it is a wood.
      const picked = side > 0 && u * POLES.high > 6.5 && u * POLES.high < 17, p = i < 1 ? STOREY[7]! : picked ? PICKED[(i + n) % 3]! : STOREY[(k++ + n) % 7]!
      // Where the string runs along the outside they have been picked, and what grows there looks into the nave: else he went through a wood of leaves, and nobody saw him.
      site.put(p, x, z, { y, abs: true, yaw: (side > 0 ? RIGHT : LEFT) + (picked ? Math.PI : 0) + (site.dice() - 0.5) * (picked ? 0.4 : 0.9), tilt: [0, picked ? -LEAN : LEAN], size: (picked ? 0.8 : 0.96) + 0.16 * site.dice() })
    }
  }
  site.draw((sink) => {
    for (const s of POLES.s) for (const side of [1, -1] as const) stalk(sink, [-0.02, 0.2, 0.4, 0.6, 0.8, 1].map((u) => { const p = poleAt(s, side, u); return [p[0] + 0.12 * Math.sin(u * 9 + s), p[1], p[2] + 0.12 * Math.cos(u * 7 + s * side)] as V3 }), (u) => 0.3 - 0.1 * u, [0.4, 0.33, 0.25], { round: 9, bits: 2, kind: 'husk' })
    // One lies along the top, where they cross.
    const top = POLES.cross + 0.55
    stalk(sink, [-31, -20, -8, 5].map((s) => { const [x, z] = on(s, 0.1 * Math.sin(s)); return [x, level(s, 0) * 0.15 + level(-13, 0) * 0.85 + 0.4 + top, z] as V3 }), (u) => 0.3 - 0.06 * u, [0.44, 0.37, 0.28], { round: 9, bits: 3, kind: 'husk' })
  }, { solid: true, floor: 'wood', seen: 500 })
}
function roots(site: Site): void {
  const { carrots, onions } = BEDS
  for (let t = carrots.t[0] + carrots.apart / 2, row = 0; t < carrots.t[1]; t += carrots.apart, row++) for (let s = carrots.s[0] + 1.2; s < carrots.s[1] - 0.6; s += 2.1 + 0.9 * site.dice()) {
    const q = t + (site.dice() - 0.5) * 0.7
    if (besideRun(s, q) < 4) continue
    const [x, y, z] = put(s, q)
    site.put(CARROT[Math.floor(site.dice() * 4)]!, x, z, { y: y - 0.05, abs: true, yaw: site.dice() * 6.28, size: 0.85 + 0.35 * site.dice() })
  }
  for (let row = 0; row < 2; row++) for (let s = onions.s[0] + 1.6; s < onions.s[1]; s += 3.4 + site.dice()) {
    const [x, y, z] = put(s, onions.t[0] + 2 + row * 3.9 + (site.dice() - 0.5))
    site.put(ONION[Math.floor(site.dice() * 4)]!, x, z, { y: y - 0.05, abs: true, yaw: site.dice() * 6.28, size: 0.9 + 0.2 * site.dice() })
  }
}
function cabbages(site: Site): void {
  for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
    const s = -41 + i * 9.4 + row * 4.2, t = -27 - row * 7.7 + (site.dice() - 0.5)
    if (s > 0) continue
    const [x, y, z] = put(s, t)
    site.put(CABBAGE[(i + row) % 3]!, x, z, { y: y - 0.3, abs: true, yaw: site.dice() * 6.28, size: 0.86 + 0.24 * site.dice() })
  }
}
function strawberries(site: Site): void {
  const { berries } = BEDS
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    const s = berries.s[0] + 3.4 + i * 6.1 + (row % 2) * 2.4 + (site.dice() - 0.5), t = berries.t[1] - 4.8 - row * berries.apart + (site.dice() - 0.5)
    if (s > berries.s[1] - 1) continue
    const [x, y, z] = put(s, t)
    // One way round or the other along its ridge: what it bears lies on the flanks of that.
    const turn = site.dice()
    site.put(BERRIES[(i + row * 2) % 4]!, x, z, { y: y - 0.05, abs: true, yaw: AHEAD + (turn < 0.5 ? 0 : Math.PI) + 0.5 * ((turn * 2) % 1 - 0.5), size: 0.95 + 0.25 * site.dice() })
    SOFT.push({ at: [x, y + 2.3, z], low: y + 0.4 })
  }
}
function pumpkins(site: Site): void {
  const { pumpkins: bed } = BEDS, vine = (points: readonly (readonly [number, number])[]): void => {
    const way = points.map(([s, t], i) => { const p = put(s, t); return [p[0], p[1] + 0.2 + (i % 2) * 0.25, p[2]] as V3 })
    site.draw((sink) => stalk(sink, way, (u) => 0.3 - 0.14 * u, [0.42, 0.5, 0.24], { round: 8, bits: 4 }), { seen: 260 })
  }
  // They run where they like, and one has gone off along the salad.
  vine([[12, 34], [17, 30.5], [24, 30], [30, 26.5], [37, 27], [43, 23]])
  vine([[12, 34], [10, 27], [13, 20.5], [11, 14], [17, 11.5], [24, 12]])
  vine([[36, 36], [31, 33], [27, 35.5], [20, 36]])
  for (let i = 0, s = bed.s[0] + 1.5; s < bed.s[1]; s += 4.5) for (let t = bed.t[0] + 1.5; t < bed.t[1]; t += 4.4, i++) {
    const [a, b] = [s + (site.dice() - 0.5) * 3.2, t + (site.dice() - 0.5) * 3.2], [x, y, z] = put(a, b)
    // Their stalks stand on both sides of the furrow, and the leaves close over it.
    if (besideRun(a, b) < 2.7) continue
    const kind = Math.floor(site.dice() * 6), size = 0.86 + 0.3 * site.dice()
    site.put(PARASOL[kind]!, x, z, { y: y - 0.1, abs: true, yaw: site.dice() * 6.28, size })
    SOFT.push({ at: [x, y + (4.6 + 0.62 * kind) * size, z], low: y + 0.3 })
  }
  for (const [p, s, t, k, yaw] of [[ORANGE, 9.4, 12.6, 1, 0.4], [GREENISH, 34, 30.5, 1, 2], [GREENISH, 20.5, 33.5, 0.8, 4]] as const) { const [x, y, z] = put(s, t); site.put(p, x, z, { y: y - 0.25, abs: true, size: k, yaw, tilt: [0.08, 0.06] }) }
  for (const [s, t, k, n] of [[6.5, 17, 1, 0], [14.5, 10.4, 0.95, 0], [18.5, 19.6, 0.9, 1], [29, 13.2, 1, 0], [26, 24.6, 1, 0], [39, 21.5, 0.9, 1]] as const) { const [x, y, z] = put(s, t); const { o, y: up } = site.put(TRUMPET[n]!, x, z, { y: y + 1.4 + site.dice(), abs: true, size: k, yaw: site.dice() * 6.28, tilt: [0.5 * (site.dice() - 0.5), 0.5 * (site.dice() - 0.5)] }), a = s * 2.3 + t
    // Each on a stalk of its own out of the earth beside it, where the vine runs under the leaves.
    site.draw((sink) => stalk(sink, [[x + 1.1 * Math.cos(a), put(s, t)[1] - 0.2, z + 1.1 * Math.sin(a)], [x + 0.75 * Math.cos(a), y + 0.5, z + 0.75 * Math.sin(a)], [o[0] - up[0] * 0.5, o[1] - up[1] * 0.55, o[2] - up[2] * 0.5], [o[0] + up[0] * 0.06, o[1] + up[1] * 0.06, o[2] + up[2] * 0.06]], (u) => 0.13 + 0.05 * u ** 6, [0.4, 0.5, 0.2], { round: 7, bits: 3 }), { seen: 90 }) }
}
function sunflowers(site: Site): void {
  for (const [i, [s, t]] of SUNFLOWERS.entries()) { const [x, y, z] = put(s, t); site.put(SUNSTALK[i]!, x, z, { y: y - 0.1, abs: true, yaw: i * 1.3 }) }
}
/** Where the head of each sits, the middle of its face, when it looks that way. */
export const faceAt = (i: number, yaw: number): V3 => { const [s, t] = SUNFLOWERS[i]!, [x, y, z] = put(s, t), b = crownOf(TALL[i]!)[1], r = 0.75; return [x + Math.cos(yaw) * r, y - 0.1 + b + 0.1, z - Math.sin(yaw) * r] }
export function* beds(site: Site): Generator<void, void, void> {
  for (const part of [salad, cabbages, roots, beans, strawberries, pumpkins, sunflowers]) { part(site); yield }
}
