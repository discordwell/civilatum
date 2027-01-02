import { add, atIn, clamp, dice, mix3, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { bone, bounds, MIEN } from '../../../hero/bones'
import { UPRIGHT } from '../../../hero/rolls'
import { hills, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { cord, lathe, lid, skin, stone } from './form'
import { label, side } from './label'
import { piece, thing } from './lay'
import { FLOOR, ROOM } from './stone'

// The cheeses, and whoever turns and rubs them has left his things there. On both sides of the aisle, up to the vault. Most are the small round ones, in red wax or in paper, with THE LAUGHING MOUSE on both sides (user, 2027-01-02), and those
// at the height of his eyes stand in a row with that to the front, for in that row he sleeps (games/alp/wake.ts). Between them lie large old ones without any wax: the youngest by the door, and the farther in the older they are.

const SPRUCE: RGB = [0.5, 0.39, 0.26], OLD: RGB = [0.36, 0.3, 0.23], RINGS: RGB = [0.36, 0.28, 0.19]
/** Half a year, a year, two, and one that somebody has forgotten. All of them pale, for the light in there is that of a low sun: painted as yellow as a rind is by day they had been rusty iron, and coals where it fell on them (two art directors, 2027-01-01). */
const RINDS: readonly { c: RGB; to: RGB; bloom: number; stuff: number; sags: number }[] = [
  { c: [0.8, 0.75, 0.62], to: [0.79, 0.71, 0.54], bloom: 0.1, stuff: ALP.crust, sags: 0.05 },
  { c: [0.79, 0.69, 0.5], to: [0.78, 0.65, 0.43], bloom: 0.2, stuff: ALP.crust, sags: 0.03 },
  { c: [0.74, 0.63, 0.46], to: [0.66, 0.54, 0.38], bloom: 0.4, stuff: ALP.crust, sags: 0.01 },
  { c: [0.62, 0.55, 0.43], to: [0.53, 0.45, 0.34], bloom: 0.7, stuff: ALP.crust, sags: 0 },
]
const BLOOM: RGB = [0.62, 0.61, 0.55]
/** No two hoops are the same: how wide and half as high each of the four of an age is. */
const FORMS: readonly (readonly [wide: number, high: number])[] = [[1.22, 0.35], [1.08, 0.45], [1.15, 0.4], [1.02, 0.33]]
/** One lying on its side of the shelf: `r` how wide, `h` half as high. */
function wheel(s: Sink, kind: number, n: number, near: boolean, segs = 12): void {
  const { c, to, bloom, stuff, sags: soft } = RINDS[kind]!, [wide, high] = FORMS[(n - 1) % 10]!, r = wide + 0.04 * dice(n), h = high + 0.03 * dice(n + 1)
  // Up its side and over the top; what lies below nobody sees.
  if (!near) return lathe(s, [0, 0, 0], [0, 1, 0], [[0, r - 0.03], [0.1, r + soft * 0.5], [h * 1.72, r + soft * 0.6], [h * 1.92, r - 0.04], [h * 2, r - 0.17], [h * 2, 0.02]], (_u, _v, p) => mix3(c, to, clamp(hills(p[0] * 1.5 + n * 9, p[2] * 1.5, n) * 0.45 + 0.5)), stuff, { segs })
  // Near by one sees what it has been through: the hoop it was pressed in has left two grooves round it, the cloth its folds, and here and there a piece of the rim is gone, for somebody has tried it.
  const rows: [number, number][] = [[0, r - 0.1], [0.05, r - 0.01], [0.2, r + soft * 0.6], [0.24, r + soft * 0.6 - 0.02], [0.28, r + soft * 0.7], [h, r + soft], [h * 2 - 0.3, r + soft * 0.7], [h * 2 - 0.26, r + soft * 0.6 - 0.02], [h * 2 - 0.22, r + soft * 0.5], [h * 2 - 0.08, r - 0.015], [h * 2 - 0.02, r - 0.07], [h * 2, r - 0.2], [h * 2 - 0.02, r * 0.62], [h * 2 - 0.035, 0.02]]
  const at = (u: number, v: number): V3 => {
    const a = (u === 1 ? 0 : u) * 2 * Math.PI, i = Math.round(v * (rows.length - 1)), [y, w] = rows[i]!, [cs, sn] = [Math.cos(a), Math.sin(a)]
    const folds = i < 11 ? 0.012 * Math.sin(a * 19 + y * 5 + n) * hills(a * 2, y * 3, n + 3) : 0, lost = i > 7 && i < 12 ? 0.11 * rise(0.5, 0.8, hills(cs * 1.7 + n * 3, sn * 1.7, n + 8)) : 0
    return [cs * (w + folds - lost), y - lost * 0.7 + 0.014 * hills(cs * w * 2.2 + n, sn * w * 2.2, n + 1), sn * (w + folds - lost)]
  }
  skin(s, 40, rows.length - 1, at, { stuff, flip: true, c: (_u, _v, p, d) => {
    const patch = hills(p[0] * 1.5 + n * 9, p[2] * 1.5 + p[1] * 2.2, n) * 0.5 + 0.5, cloth = 0.05 * hills(p[0] * 7, p[2] * 7 + p[1] * 9, n + 2), dust = d[1] > 0.7 ? 0.16 * rise(0.2, 0.7, hills(p[0] * 1.1 + n * 4, p[2] * 1.1, n + 6) * 0.5 + 0.5) : 0
    // Turned over every other day, it has the boards it lay on across it.
    const board = d[1] > 0.7 ? 0.1 * rise(0.05, 0.02, Math.abs(Math.abs(p[0] * Math.cos(n) + p[2] * Math.sin(n)) - 0.16)) : 0
    const base = mix3(mix3(c, to, clamp(patch * 0.95 + (1 - d[1]) * 0.15)), BLOOM, clamp(dust + bloom * rise(0.45, 0.85, hills(p[0] * 2.3 + n, p[2] * 2.3 - p[1] * 3, n + 5) * 0.5 + 0.62)))
    return mul(base, 1 + cloth - board)
  } })
}
const CHEESES: readonly (readonly Prop[])[] = RINDS.map((_, kind) => [1, 2, 3, 4].map((n): Prop => ({
  id: `alp.cheese.${kind}.${n}`, draw: (s) => wheel(s, kind, n + kind * 10, true), between: { upto: 44, draw: (s) => wheel(s, kind, n + kind * 10, false, 30) }, far: (s) => wheel(s, kind, n + kind * 10, false), plain: 17, seen: 95,
})))

/** A small round one, as he rides one: 1 from its middle to its tread, and half as thick as `HALF`. From the middle of a side out over its shoulder to the middle of the tread, where the strip to pull runs round it. */
const HALF = 0.485, ROUND: readonly (readonly [wide: number, along: number])[] = [[0.02, 0.476], [0.6, 0.474], [0.78, 0.466], [0.87, 0.445], [0.935, 0.4], [0.975, 0.34], [0.996, 0.26], [1, 0.1], [1.014, 0.085], [1.014, 0]]
const WAX: RGB = [0.56, 0.028, 0.045], DARKER: RGB = [0.3, 0.012, 0.022], PULP: RGB = [0.86, 0.75, 0.5], FOLDED: RGB = [0.74, 0.7, 0.58]
/** What it is in: wax; wax of which somebody has begun to pull the strip, so that one sees what is in it; or paper. */
type Coat = 'wax' | 'begun' | 'paper'
/** So far those on show lean back against the rail behind them, in radians. */
export const LEANS = 0.11
/** Its middle, as it leans there: z out of the side that is to the front, which is along x. */
export const standsSo = (o: V3, lean = LEANS): Frame => { const f = turned([0, 0, 0], Math.PI / 2, -lean); return { ...f, o: add(add(add(o, [-HALF, 0, 0]), f.y, 1), f.z, HALF) } }
function small(s: Sink, f: Frame, coat: Coat, n: number, fine: 0 | 1 | 2): void {
  const rows = [...ROUND, ...ROUND.slice(0, -1).reverse().map(([w, h]) => [w, -h] as const)].filter((_, i) => fine > 1 || (fine ? [0, 2, 4, 5, 7, 11, 13, 14, 16, 18] : [0, 4, 6, 12, 14]).includes(i)), segs = [16, 24, 48][fine]!
  // Where the strip is gone: from here on, and about a fifth of the way round.
  const from = n * 1.9, gone = (a: number): boolean => { const u = ((a - from) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); return coat === 'begun' && u < 2.3 }
  const at = (u: number, v: number): V3 => {
    const a = (u === 1 ? 0 : u) * 2 * Math.PI, [w, h] = rows[Math.round(v * (rows.length - 1))]!, [c, d] = [Math.cos(a), Math.sin(a)]
    // Cast in a mould and then thrown about: a dent here and there; and paper lies in folds over the shoulder.
    const k = coat === 'paper' ? 1 + (w > 0.7 && w < 0.99 ? 0.011 * Math.sin(a * 23 + n) : 0) : 1 - (fine > 1 && w > 0.9 ? 0.02 * rise(0.45, 0.9, hills(c * 1.9 + n * 5, d * 1.9 + h, n)) : 0), deep = w > 0.99 && Math.abs(h) < 0.24 && gone(a) ? 0.02 : 0
    return atIn(f, [c * (w * k - deep), d * (w * k - deep), h])
  }
  skin(s, segs, rows.length - 1, at, { stuff: ALP.wax, c: (u, v) => {
    const a = u * 2 * Math.PI, [w, h] = rows[Math.round(v * (rows.length - 1))]!, [c, d] = [Math.cos(a), Math.sin(a)], big = hills(c * w * 1.6 + n * 3, d * w * 1.6 + h * 2, n + 4)
    if (coat === 'paper') return mul(FOLDED, 0.94 + 0.07 * big + (w > 0.7 ? 0.07 * Math.sin(a * 23 + n + 1.4) : 0))
    if (w > 0.99 && Math.abs(h) < 0.24 && gone(a)) return mul(PULP, 0.96 + 0.05 * big)
    // Thinner on its shoulder and on the strip, where hands have been; a bloom of dust on whatever looks up.
    return mix3(mix3(WAX, DARKER, clamp(0.3 - 0.45 * big)), [0.5, 0.2, 0.16], 0.1 * rise(0.2, 0.8, hills(c * 3 + n, d * 3, n + 9)))
  } })
  // (It has one on its other side too, but that looks at the wall: nobody sees it, and it was half of all there is to a cheese.)
  // They have been set down as they came: of the picture on it only every third one is the right way up. (A shelf of faces that all grin the same way was the same joke ten times: an art director, 2027-01-02.)
  label(s, side(atIn(f, [0, 0, HALF - 0.007]), f.z, HANGS[n % HANGS.length]! + (dice(n * 7 + 1) - 0.5) * 0.3), fine)
}
/** So far its picture is turned round, in radians. */
const HANGS = [0.1, -0.7, 2, 0.75, -2.3] as const
/** One way a small one is there, in three sizes of corners. */
const kept = (id: string, how: (n: number) => Frame, coat: Coat, more: number, also?: (s: Sink, n: number) => void): Prop[] => Array.from({ length: more }, (_, i): Prop => {
  const n = i + 1 + id.length, draws = (fine: 0 | 1 | 2) => (s: Sink): void => { small(s, how(n), coat, n, fine); if (fine) also?.(s, n) }
  return { id: `alp.small.${id}.${n}`, draw: draws(2), between: { upto: 24, draw: draws(1) }, far: draws(0), plain: 9, seen: 95 }
})
const FRONT = (): Frame => standsSo([0, 0, 0]), FLAT = (): Frame => turned([0, HALF, 0], 0, -Math.PI / 2)
/** Those beside his own are the very wheel he rides (draw/dairy.ts, draw/alp/wheel.ts), or one would know at once which of them is his. `o`: where it stands, as `standsSo` has it; `turn`: how its picture hangs; `aside`: so far round it stands, and then on its own. */
function his(m: Sink, o: V3, turn: number, aside: number): void {
  const at = standsSo(o, aside ? 0 : LEANS), [e, d] = [Math.cos(aside), Math.sin(aside)], { o: mid, x, y, z }: Frame = { ...at, x: add(mul(at.x, e), at.z, d), z: add(mul(at.z, e), at.x, -d) }, [c, n] = [Math.cos(turn - UPRIGHT), Math.sin(turn - UPRIGHT)], f: Frame = { o: mid, x: add(mul(x, c), y, n), y: add(mul(y, c), x, -n), z }, wax = new Array<number>(MIEN).fill(0)
  wax[0] = 0.012
  // Its tab stands off a little, as somebody has left it.
  wax[1] = 0.3 + 0.5 * dice(o[2])
  bone(m, f, 'whole', f.x[1], f.y[1], f.z[1], mid[1] - o[1], wax)
  bounds(m, f, 1, 1, 0.51)
}
/** So far round, in radians. */
const AWAY = -1.13
/** What has been pulled off it lies before it and curls. */
function curl(s: Sink, n: number): void {
  const on = (u: number, v: number): V3 => { const a = u * 5.2 + n, r = 0.16 + 0.17 * u; return [0.72 + Math.cos(a) * r, 0.03 + (v - 0.5) * 0.02 + 0.24 * v * (1 - 0.35 * u), 0.25 + Math.sin(a) * r] }
  for (const flip of [false, true]) skin(s, 22, 2, on, { c: flip ? WAX : mul(WAX, 0.8), stuff: ALP.wax, flip })
}
const SMALL = { front: kept('front', FRONT, 'wax', 4), paper: kept('paper', FRONT, 'paper', 2), begun: kept('begun', FRONT, 'begun', 1, curl), flat: kept('flat', FLAT, 'wax', 2), pressed: kept('pressed', FLAT, 'paper', 1) } as const

/** Metres from one post to the next, how high the shelves lie over the floor, and how deep they are. */
const BAY = 10.9, SHELVES = [1.15, 4.35, 7.55, 10.75, 13.95] as const, DEEP = 1.45
/** His own place: which bay of the western rack, from the back, and which of the four there. */
export const HIS = { x: 0.55, y: FLOOR + SHELVES[0] + 0.15, z: ROOM.z0 + 4 + BAY * 0 + 3.9 } as const

/** One rack: its middle in x, from where to where along z in bays, which side is the front, and how many shelves are full. */
function rack(site: Site, x: number, from: number, bays: number, front: 1 | -1, seed: number, near = true): void {
  // To the lens it is one thing with all that lies on it: nobody bumps into a cheese on a shelf, and it had looked out from between two of them.
  const high = near ? 17.6 : 13.6, long = bays * BAY
  site.actor({ id: `cellar.rack.${seed}`, at: [x, FLOOR, from + long / 2], wakes: 90, begin: () => 0, step() {}, draw() {}, hides: () => [{ shape: 'box', f: { o: [x, FLOOR + high / 2, from + long / 2], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, half: [DEEP + 0.5, high / 2, long / 2 + 0.35], floor: 'wood' }] })
  const row: { o: V3; turn: number; aside: number }[] = [], levels = near ? SHELVES : SHELVES.slice(0, 4), roll = (i: number, j: number, k: number): number => dice(seed + i * 31 + j * 7 + k * 3)
  for (let b = 0; b <= bays; b++) {
    const z = from + b * BAY
    for (const k of near ? [-1, 1] : [front]) {
      const o: V3 = [x + k * DEEP, FLOOR - 0.1, z]
      piece(site, o, add(o, [0.12 * (roll(b, 9, k) - 0.5), near ? 17.6 : 13.6, 0.12 * (roll(b, 8, k) - 0.5)]), { high: 0.42, wide: 0.4, c: OLD, end: RINGS, stuff: ALP.beam, cut: ALP.cut, n: 1 + (b % 3), rough: 0.5, seen: 110 })
    }
    if (near) for (const y of levels) piece(site, [x - DEEP - 0.5, FLOOR + y - 0.38, z], [x + DEEP + 0.5, FLOOR + y - 0.38, z], { high: 0.24, wide: 0.22, c: OLD, end: RINGS, stuff: ALP.beam, cut: ALP.cut, n: 4, solid: false, seen: 90 })
  }
  for (let b = 0; b < bays; b++) for (const [j, y] of levels.entries()) {
    const z = from + b * BAY
    // Two boards, each with a sag and a colour of its own, and between them a gap for the air.
    for (const k of near ? [-0.76, 0.76] : [0]) piece(site, [x + k, FLOOR + y, z - 0.35], [x + k + 0.05 * (roll(b, j, 5) - 0.5), FLOOR + y, z + BAY + 0.35], { high: 0.15, wide: near ? 0.7 : 1.4, c: SPRUCE, end: RINGS, stuff: ALP.board, cut: ALP.cut, n: 5 + ((b + j + (k > 0 ? 1 : 0)) % 4), bow: 0.05, rough: 0.2, square: 9, floor: 'wood', solid: j === 0 && near, seen: 110 })
    // The rail the small ones lean on.
    if (near && j < 3) for (const k of j ? [-1, 1] : [1]) piece(site, [x - k * 0.78, FLOOR + y + 1.95, z - 0.1], [x - k * 0.78, FLOOR + y + 1.95, z + BAY + 0.1], { high: 0.13, wide: 0.16, c: SPRUCE, end: RINGS, stuff: ALP.board, cut: ALP.cut, n: 3, bow: 0.03, rough: 0.2, square: 9, solid: false, seen: 60 })
    for (let i = 0; i < 4; i++) {
      // In his row they stand with their picture to the front, one beside the other.
      const first = near && !j, at: V3 = [x + (first ? 0 : 0.1 * (roll(b, j, i) - 0.5)), FLOOR + y + 0.15, z + 1.35 + i * 2.55 + (first ? 0.05 : 0.12) * (roll(b, j, i + 20) - 0.5)]
      // The gap: that was his.
      if (first && Math.hypot(at[0] - HIS.x, at[2] - HIS.z) < 1.2) continue
      if (!first && roll(b, j, i + 40) < 0.035) continue
      const v = 0.84 + 0.26 * roll(b, j, i + 90), tint: RGB = [v, v, v], kind = first && b < 1 && seed === 3 ? 0 : roll(b, j, i + 130), high = { y: at[1], abs: true, tint } as const
      if (first && b < 2 && seed === 3 && kind < 0.58) {
        // (The one at his elbow, when he stands in the aisle, looks away: there two of them had grinned beside each other; and of those on his other side one grins with him, and the next has been rolled on and put back half turned. Two art directors, 2027-01-02.)
        const [turn, aside] = b ? ([[2, 0], [0, AWAY], [-0.6, 0], [0.1, 0.85]] as const)[i]! : ([[0, AWAY], [0, 0], [0, 0], [1.9, 0.75]] as const)[i]!
        row.push({ o: [at[0] + 0.1, at[1], at[2]], turn: turn + (roll(b, j, i + 150) - 0.5) * 0.24, aside })
        continue
      }
      // Whoever lies among them lies flat; those that stand look into the aisle, some of them not quite.
      const shows = (of: readonly Prop[], turn: number): void => void site.put(of[(i + b * 3 + j + (first ? 0 : seed)) % of.length]!, at[0] + front * 0.1, at[2], { ...high, yaw: (front > 0 ? 0 : Math.PI) + turn })
      if (first || kind < 0.42) { shows(kind < 0.58 ? SMALL.front : kind < 0.86 ? SMALL.paper : SMALL.begun, first && kind < 0.8 ? 0 : (roll(b, j, i + 140) - 0.5) * 1.5); continue }
      if (kind < 0.68) { site.put((kind < 0.58 ? SMALL.flat : SMALL.pressed)[i % (kind < 0.58 ? 2 : 1)]!, at[0], at[2], { ...high, yaw: roll(b, j, i + 80) * 6.28 }); continue }
      const age = clamp((bays - b - 0.5) / bays * 3.6 + (roll(b, j, 50) - 0.5) * 1.6 + (roll(b, j, i + 60) - 0.5) * 0.5, 0, 3.49)
      site.put(CHEESES[Math.floor(age)]![(i + b * 2 + j + Math.floor(seed / 2)) % 4]!, at[0], at[2], { ...high, yaw: roll(b, j, i + 80) * 6.28, size: 0.95 + 0.09 * roll(b, j, i + 100) })
    }
  }
  if (row.length) site.actor({ id: 'cellar.row', at: row[0]!.o, wakes: 95, begin: () => 0, step() {}, draw(_me, sink) { for (const { o, turn, aside } of row) his(sink, o, turn, aside) } })
}

const COPPER: RGB = [0.78, 0.4, 0.22], SOOT: RGB = [0.09, 0.075, 0.07], IRON: RGB = [0.12, 0.115, 0.11]
/** A profile with so many steps between two of its points: it goes round where they only turn. */
const rounder = (rows: readonly (readonly [number, number])[], k: number): (readonly [number, number])[] => rows.flatMap((b, i) => {
  const c = rows[i + 1]
  if (!c) return [b]
  const a = rows[i - 1] ?? b, d = rows[i + 2] ?? c, at = (j: 0 | 1, t: number): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
  return Array.from({ length: k }, (_, n) => [at(0, n / k), at(1, n / k)] as const)
})
/** The kettle: beaten copper, black outside from the fire, red and bright inside. */
function kettle(s: Sink): void {
  const beat = (p: V3): number => 1 + 0.12 * hills(p[0] * 1.7, p[1] * 1.7 + p[2] * 1.7, 5)
  lathe(s, [0, 0, 0], [0, 1, 0], rounder([[0, 0.1], [0.12, 1.6], [0.5, 2.8], [1.4, 3.85], [2.8, 4.35], [4.2, 4.3], [5.2, 4.15], [5.55, 4.3], [5.7, 4.62], [5.8, 4.7]], 3), (_u, _v, p) => mul(mix3(SOOT, COPPER, rise(0.1, 2.6, p[1] + hills(p[0] * 0.8, p[2] * 0.8, 3) * 0.5)), beat(p)), ALP.brass, { segs: 72, dents: 0.03, n: 4 })
  lathe(s, [0, 0, 0], [0, 1, 0], rounder([[5.8, 4.7], [5.68, 4.55], [5.4, 4.2], [4.2, 4.12], [2.8, 4.18], [1.5, 3.7], [0.7, 2.7], [0.35, 1.5], [0.28, 0.05]], 3), (_u, _v, p) => mul(COPPER, beat(p)), ALP.brass, { segs: 72, inside: true })
  for (const k of [1, -1]) { for (let i = 0; i < 3; i++) stone(s, [k * 4.3, 4.6 + (i % 2) * 0.35, (i - 1) * 0.5], [0.14, 0.14, 0.14], IRON, ALP.iron, i, 6) }
  // Its handle has fallen to one side.
  cord(s, Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.cos(a) * 4.35, 4.8 + Math.sin(a) * 1.1, Math.sin(a) * 4.7] as V3 }), 0.17, IRON, ALP.iron, 7)
}
/** Staves and two hoops, and a grip in the one that is longer. `r` at its foot. */
export function bucket(s: Sink, high: number, r: number): void {
  const N = 15, wood: RGB = [0.52, 0.42, 0.29]
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * Math.PI, b = ((i + 0.93) / N) * 2 * Math.PI, top = high + (i === 3 || i === 10 ? 1.1 : 0.05 * dice(i)), out = (y: number): number => r + (y / high) * 0.55, c = mul(wood, 0.8 + 0.35 * dice(i + 5))
    skin(s, 3, 3, (u, v) => { const w = a + (b - a) * u, y = v * top, k = out(y); return [Math.cos(w) * k, y, Math.sin(w) * k] }, { c, stuff: ALP.board, flip: true })
    skin(s, 3, 3, (u, v) => { const w = a + (b - a) * u, y = v * top, k = out(y) - 0.24; return [Math.cos(w) * k, y, Math.sin(w) * k] }, { c: mul(c, 0.75), stuff: ALP.board })
    skin(s, 3, 1, (u, v) => { const w = a + (b - a) * u, k = out(top) - 0.24 * v; return [Math.cos(w) * k, top, Math.sin(w) * k] }, { c: mul(c, 1.1), stuff: ALP.cut, flip: true })
  }
  for (const y of [0.7, high - 0.9]) lathe(s, [0, y, 0], [0, 1, 0], [[0, r + (y / high) * 0.55 + 0.02], [0.05, r + (y / high) * 0.55 + 0.09], [0.4, r + ((y + 0.4) / high) * 0.55 + 0.09], [0.45, r + ((y + 0.4) / high) * 0.55 + 0.02]], IRON, ALP.iron, { segs: 30 })
  lathe(s, [0, 0.35, 0], [0, 1, 0], [[0, r], [0, 0.01]], mul(wood, 0.6), ALP.board, { segs: 15 })
}
/** A lantern, out: a roof with a chimney, four bars, a stump of a candle behind glass. Its ring is where it hangs from. */
export function lantern(s: Sink, lit = false): void {
  const tin: RGB = [0.2, 0.19, 0.18], ring = (y: number, r: number): V3[] => Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * 2 * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r, 0] })
  cord(s, ring(-0.42, 0.42), 0.07, tin, ALP.iron, 6)
  lathe(s, [0, -3.9, 0], [0, 1, 0], [[3.02, 0.1], [2.95, 0.34], [2.7, 0.36], [2.65, 0.3], [2.5, 0.42], [2.05, 0.98], [1.95, 1.06], [1.86, 1.02]].reverse() as [number, number][], tin, ALP.iron, { segs: 18 })
  lathe(s, [0, -3.9, 0], [0, 1, 0], [[0, 0.02], [0, 1], [0.07, 1.04], [0.3, 1.0], [0.36, 0.9], [0.36, 0.02]], tin, ALP.iron, { segs: 18 })
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; cord(s, [[Math.cos(a) * 0.9, -3.6, Math.sin(a) * 0.9], [Math.cos(a) * 0.9, -1.95, Math.sin(a) * 0.9]], 0.06, tin, ALP.iron, 5) }
  lathe(s, [0, -3.55, 0], [0, 1, 0], [[0, 0.26], [0.7, 0.25], [0.78, 0.18], [0.74, 0.02]], [0.74, 0.69, 0.56], ALP.skin, { segs: 12 })
  if (lit) lathe(s, [0, -2.78, 0], [0, 1, 0], [[0, 0.02], [0.05, 0.09], [0.13, 0.13], [0.23, 0.125], [0.34, 0.095], [0.46, 0.053], [0.56, 0.02], [0.62, 0.004]], [1, 0.66, 0.26], ALP.glow, { segs: 8 })
}
/** A cloth that somebody has thrown over something: `line` is what it hangs on, in x; how far down before and behind. */
function rag(s: Sink, wide: number, before: number, behind: number, over: number, c: RGB, n: number): void {
  const all = before + behind + over * 2
  for (const flip of [false, true]) skin(s, 12, 14, (u, v) => {
    const d = v * all, x = (u - 0.5) * wide, fold = 0.16 * Math.sin(u * 17 + n) * rise(0, 1, Math.min(1, Math.abs(d - behind - over) / 3)) + 0.1 * hills(u * 5, v * 6, n)
    if (d < behind) return [x + 0.1 * hills(v * 5, 1, n), -(behind - d), -over - fold]
    if (d > behind + over * 2) return [x + 0.12 * hills(v * 5, 2, n), -(d - behind - over * 2) - 0.2 * Math.abs(Math.sin(u * 3 + n)), over + fold]
    return [x, 0.1 + 0.05 * Math.sin(u * 17 + n), d - behind - over]
  }, { c: (_u, v) => mul(c, 1 + 0.06 * hills(v * 20, n, n)), stuff: ALP.wool, flip })
}

/** A skimmer, as it hangs: its dish below, looking into the room, and a flat handle that ends in a hook over its peg. */
function skimmer(s: Sink): void {
  const beat = (x: number, y: number): number => 0.02 * hills(x * 1.9, y * 1.9, 4)
  skin(s, 30, 8, (u, v) => { const a = u * 2 * Math.PI, r = 1.78 * Math.min(1, v * 1.06), lip = v > 0.95 ? -0.07 : 0; return [Math.cos(a) * r, Math.sin(a) * r, 0.34 * (r / 1.78) ** 2 + beat(Math.cos(a) * r, Math.sin(a) * r) + lip] }, { c: (_u, v) => mul(COPPER, v > 0.9 ? 1.15 : 0.95), stuff: ALP.brass, flip: true })
  // Its holes, in rings, by eye.
  for (let i = 0; i < 31; i++) { const ring = i < 1 ? 0 : i < 7 ? 1 : i < 18 ? 2 : 3, a = ((i * 2 * Math.PI) / [1, 6, 11, 13][ring]!) + ring, r = ring * 0.43, [x, y] = [Math.cos(a) * r, Math.sin(a) * r], z = 0.34 * (r / 1.78) ** 2 + beat(x, y) + 0.02, q = 0.085 + 0.02 * dice(i); lid(s, Array.from({ length: 8 }, (_, k): V3 => [x + Math.cos((k / 8) * 6.2832) * q, y + Math.sin((k / 8) * 6.2832) * q, z]), [0, 0, 1], [0.03, 0.02, 0.016], ALP.soil) }
  const half = (y: number): number => 0.17 + 0.16 * rise(3.4, 1.2, y) + 0.05 * rise(9, 11, y)
  skin(s, 8, 16, (u, v) => { const a = u * 2 * Math.PI, y = 0.95 + 10.1 * v; return [Math.cos(a) * half(y) + 0.02 * hills(y, 2, 8), y, 0.27 + 0.1 * rise(2.2, 1.2, y) + Math.sin(a) * 0.07] }, { c: mul(IRON, 1.5), stuff: ALP.iron, flip: true })
  cord(s, [[0, 10.9, 0.28], [0, 11.5, 0.3], [0, 11.85, 0.05], [0, 11.6, -0.25], [0, 11.2, -0.3]], 0.12, mul(IRON, 1.5), ALP.iron, 7)
  for (const y of [1.15, 1.5]) stone(s, [0, y, 0.44], [0.1, 0.1, 0.06], COPPER, ALP.brass, 3, 7)
  cord(s, [[0, 11.55, -0.9], [0, 11.62, 0.55]], 0.2, [0.5, 0.38, 0.24], ALP.beam, 8)
}
export function* store(site: Site): Generator<void, void, void> {
  const back = ROOM.z0 + 4
  rack(site, HIS.x, back, 6, 1, 3)
  yield
  rack(site, 23.4, back, 4, -1, 5)
  yield
  rack(site, -12.6, back, 6, 1, 7, false)
  rack(site, 33.4, back, 4, -1, 9, false)
  yield
  // What is by the door, on the light side.
  thing(site, 'kettle', [29.2, FLOOR + 0.05, 24], 0.7, { draw: kettle, solid: true, floor: 'metal', seen: 100 }, [0.02, -0.03])
  thing(site, 'cellar.bucket', [22.6, FLOOR, 31.5], 0.4, { draw: (s) => bucket(s, 5, 2.05), solid: true, floor: 'wood', seen: 90 })
  thing(site, 'cellar.rag', [22.6 + 2.1, FLOOR + 5.2, 31.2], 1.5, { draw: (s) => rag(s, 2.6, 2.7, 1.8, 0.16, [0.62, 0.58, 0.5], 3), seen: 80 })
  // The brush they are rubbed with, on the edge of the bucket's shelf: on the floor beside it.
  thing(site, 'cellar.brush', [18.9, FLOOR + 0.3, 33.6], 2.1, { draw(s) {
    skin(s, 10, 5, (u, v) => { const a = u * 2 * Math.PI, k = Math.sin(Math.PI * (0.08 + 0.84 * v)) ** 0.5; return [(v - 0.5) * 2.9, 0.22 + Math.sin(a) * 0.17 * k, Math.cos(a) * 0.5 * k] }, { c: [0.5, 0.36, 0.2], stuff: ALP.board, flip: true })
    for (let i = 0; i < 60; i++) { const x = (dice(i) - 0.5) * 2.3, z = (dice(i + 70) - 0.5) * 0.7; cord(s, [[x, 0.1, z], [x * 1.05, -0.28, z * 1.25 + 0.05]], 0.035, [0.6, 0.54, 0.4], ALP.straw, 3) }
  }, seen: 50 }, [0, 0.03])
  // What the kettle is skimmed with hangs beside the door, over his head: the morning stands in it. (That wall had been one black sheet: an art director, 2027-01-02.)
  thing(site, 'cellar.skimmer', [5.3, FLOOR + 7.3, ROOM.z1 - 0.62], Math.PI, { draw: skimmer, seen: 90 }, [0, 0.05])
  // A lantern on a long hook from the vault.
  thing(site, 'cellar.lantern', [19.4, FLOOR + 14.6, 22.7], 0.3, { draw: (s) => lantern(s), seen: 90 })
  site.draw((s) => cord(s, [[19.4, 41, 22.52], [19.4, FLOOR + 15.3, 22.5], [19.4, FLOOR + 14.72, 22.54], [19.4, FLOOR + 14.58, 22.7], [19.4, FLOOR + 14.72, 22.88]], 0.075, IRON, ALP.iron, 6), { seen: 90 })
  // Its plate, let into the vault.
  site.draw((s) => { cord(s, [[19.4, 40.9, 22.52], [19.4, 40.56, 22.52]], 0.34, IRON, ALP.iron, 9) }, { seen: 90 })
}
