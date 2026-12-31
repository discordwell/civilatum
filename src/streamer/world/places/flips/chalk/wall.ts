import { FLOATS, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { CHALK } from '../../../draw/said'
import { STUFF, type Body } from '../../../types'
import { rimLine } from '../lot'
import { F, LIP, RIM } from '../plan'
import type { Lay } from './hand'

// The back of the rim as a sheet one can draw on. x: metres along it, the way somebody goes who has it on his left: up to the gate it is below 0, with the edge of the wall at 0, and beyond the gate it
// begins at FAR. y: metres over the road that is drawn there, which lies on the grass and goes up and down with it.

/** How thick the rim is at the top (lot.ts), and so far before its boards the chalk lies. */
const THICK = 0.7, BEFORE = 0.03
/** So much of it to either side: beyond that there is the sea, and nobody comes by. */
const LONG = [112, 82] as const
/** Where the part beyond the gate begins; and the drawn road over the grass. */
export const FAR = 20
const GRASS = 0.34, STEP = 1
/** So many metres nearer the other part has to be before it is that one's turn: at the gate it goes on waving behind him. */
const STAYS = 9
/** In its own size the wall is so high. */
export const HIGH = 5.3
/** Beyond the gate the hill comes up to the wall and leaves a metre of it: there boards stand before it, so high over the drawn road, and so thick. */
const RISE = 3.2, BOARD = 0.03
const TOP = F + RIM.high

interface Piece { x: number; to: number; at: readonly [number, number]; go: readonly [number, number]; out: readonly [number, number] }
/** Both parts, piece by piece, along x. */
const pieces: readonly Piece[] = (() => {
  const line = rimLine().map(({ x, z, n }) => [x + n[0] * (LIP + THICK), z + n[1] * (LIP + THICK)] as const), out: Piece[] = []
  const add = (a: readonly [number, number], b: readonly [number, number], x: number): number => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), go = [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const
    out.push({ x, to: x + l, at: a, go, out: [-go[1], go[0]] })
    return x + l
  }
  let [i, x] = [0, 0]
  while (x < LONG[0]) x += Math.hypot(line[i + 1]![0] - line[i]![0], line[i + 1]![1] - line[i++]![1])
  for (x = -x; i > 0; i--) x = add(line[i]!, line[i - 1]!, x)
  for (i = line.length - 1, x = FAR; x < FAR + LONG[1]; i--) x = add(line[i]!, line[i - 1]!, x)
  return out
})()
/** Along x, where it begins and ends; and on the map, its two ends at the gate. */
export const ENDS = { from: pieces[0]!.x, to: pieces.at(-1)!.to, near: end(pieces.find((p) => p.to > -0.01)!, true), beyond: end(pieces.find((p) => p.x >= FAR)!, false) } as const
function end({ x, to, at: [a, b], go: [c, d] }: Piece, last: boolean): readonly [number, number] { const l = last ? to - x : 0; return [a + c * l, b + d * l] }
/** Is there any wall at x? */
export const isWall = (x: number): boolean => (x >= ENDS.from && x <= 0) || (x >= FAR && x <= ENDS.to)

let last = 0
function pieceAt(x: number): Piece {
  const p = pieces[last]!
  if (x >= p.x && x <= p.to) return p
  last = 0
  while (last < pieces.length - 1 && x > pieces[last]!.to) last++
  return pieces[last]!
}

/** Where somebody at (x, z) stands before it: the nearest point of it, and how far that is. The part he was at last keeps him for a few metres. */
export function nearest(x: number, z: number, was: number): { x: number; far: number } {
  let [best, far] = [0, Infinity]
  for (const p of pieces) {
    const [a, b] = [x - p.at[0], z - p.at[1]], u = Math.min(p.to - p.x, Math.max(0, a * p.go[0] + b * p.go[1])), d = Math.hypot(a - p.go[0] * u, b - p.go[1] * u) + ((p.x < 1) === (was < 1) ? 0 : STAYS)
    if (d < far) [best, far] = [p.x + u, d]
  }
  return { x: best, far }
}
/** How far along it somebody looks who is at (x, z) and looks that way; null: not at its outside. */
export function looksAt(x: number, z: number, dx: number, dz: number): number | null {
  let [best, far] = [null as number | null, Infinity]
  for (const p of pieces) {
    const turns = dx * p.out[0] + dz * p.out[1]
    if (turns > -0.05) continue
    const l = ((p.at[0] - x) * p.out[0] + (p.at[1] - z) * p.out[1]) / turns, u = (x + dx * l - p.at[0]) * p.go[0] + (z + dz * l - p.at[1]) * p.go[1]
    if (l > 0 && l < far && u >= 0 && u <= p.to - p.x) [best, far] = [p.x + u, l]
  }
  return best
}

/** The drawn road at every metre, and how large everything is there; and of each piece how high it goes, where it begins and where it ends. `land`: the height of the grass. */
export interface Lie { road: Float32Array; size: Float32Array; tops: Float32Array }
const at = (a: Float32Array, x: number): number => { const f = Math.min(a.length - 1.01, Math.max(0, (x - ENDS.from) / STEP)), i = Math.floor(f); return a[i]! + (a[i + 1]! - a[i]!) * (f - i) }
export const roadAt = ({ road }: Lie, x: number): number => at(road, x)
export const sizeAt = ({ size }: Lie, x: number): number => at(size, x)
export function lieOf(land: (x: number, z: number) => number): Lie {
  const n = Math.ceil((ENDS.to - ENDS.from) / STEP) + 2, raw = new Float32Array(n), road = new Float32Array(n), size = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = ENDS.from + i * STEP, p = pieceAt(isWall(x) ? x : x < FAR / 2 ? 0 : FAR), u = Math.min(p.to, Math.max(p.x, x)) - p.x
    let high = -Infinity
    for (const o of [0.2, 0.7, 1.3]) high = Math.max(high, land(p.at[0] + p.go[0] * u + p.out[0] * o, p.at[1] + p.go[1] * u + p.out[1] * o) || -Infinity)
    raw[i] = high + GRASS
  }
  const x_ = (i: number): number => ENDS.from + i * STEP
  // A road, and not every tuft: on the whole of eight metres.
  for (let i = 0; i < n; i++) {
    let [sum, all] = [0, 0]
    for (let k = -4; k <= 4; k++) { const w = 5 - Math.abs(k); sum += raw[Math.min(n - 1, Math.max(0, i + k))]! * w; all += w }
    road[i] = Math.max(sum / all, raw[i]! - 0.12)
    size[i] = Math.min(0.84, (Math.max(TOP, x_(i) < FAR / 2 ? 0 : road[i]! + RISE) - 0.16 - road[i]!) / HIGH)
  }
  const lie = { road, size, tops: new Float32Array(pieces.length * 2) }
  // Two pieces that meet are as high as each other there.
  pieces.forEach((p, i) => [p.x, p.to].forEach((x, k) => { lie.tops[i * 2 + k] = p.x < 1 ? TOP : Math.max(TOP, roadAt(lie, x) + RISE) }))
  return lie
}
/** The upper edge of it, there. */
export function topAt({ tops }: Lie, x: number): number { const p = pieceAt(x), i = last * 2, u = (x - p.x) / (p.to - p.x); return tops[i]! + (tops[i + 1]! - tops[i]!) * u }
/** The boards beyond the gate, one for each piece, in the two colours of the rim. They are paint and no wall: what is solid there is the rim. */
export function boarded(s: Sink, { road, tops }: Lie, colours: readonly RGB[]): void {
  pieces.forEach((p, i) => {
    if (p.x < 1) return
    const [l, o, low] = [p.to - p.x, [p.out[0] * BOARD, p.out[1] * BOARD] as const, (x: number) => at(road, x) - 1.2], q = (u: number, y: number): V3 => [p.at[0] + p.go[0] * u + o[0], y, p.at[1] + p.go[1] * u + o[1]], n: V3 = [p.out[0], 0, p.out[1]]
    // A finger's breadth over the next one: at the corner between two of them one could see through.
    s.quad(q(-0.02, low(p.x)), q(l + 0.02, low(p.to)), q(l + 0.02, tops[i * 2 + 1]!), q(-0.02, tops[i * 2]!), n, colours[i % 2]!, STUFF.wood)
  })
}

/** The same boards for the eye (Actor.hides). */
export const boards = ({ road, tops }: Lie): Body[] => pieces.flatMap((p, i): Body[] => {
  if (p.x < 1) return []
  const half = (p.to - p.x) / 2, low = at(road, p.x) - 1.2, high = Math.max(tops[i * 2]!, tops[i * 2 + 1]!), { go: [x, z], out } = p
  return [{ shape: 'box', f: { o: [p.at[0] + x * half + out[0] * BOARD, (low + high) / 2, p.at[1] + z * half + out[1] * BOARD], x: [x, 0, z], y: [0, 1, 0], z: [out[0], 0, out[1]] }, half: [half + 0.02, (high - low) / 2, 0.05], floor: 'wood' }]
})

/** The point of the wall there, so far before its boards. */
export function on(lie: Lie, x: number, y: number, before = BEFORE): V3 {
  const p = pieceAt(x), u = x - p.x
  return [p.at[0] + p.go[0] * u + p.out[0] * before, roadAt(lie, x) + y, p.at[1] + p.go[1] * u + p.out[1] * before]
}
/** The way out of it there, along the ground. */
export const outOf = (x: number): readonly [number, number] => pieceAt(x).out
/** Lays what a pen draws onto the boards. Nothing goes over their edge, and nothing beyond the end of them. */
export function laysOn(lie: Lie, sink: () => Sink): Lay {
  return (ax, ay, bx, by, cx, cy, dx, dy, from, to) => {
    const x = (ax + cx) / 2
    if (!isWall(x) || !isWall(ax) || !isWall(cx)) return
    const high = roadAt(lie, x), top = topAt(lie, x) - 0.03 - high
    if (ay > top && by > top && cy > top && dy > top) return
    // All four on the same boards, and as high over the road as in the middle: a piece is a hand's breadth long.
    const s = sink(), { x: o, at: [px, pz], go: [gx, gz], out: [nx, nz] } = pieceAt(x), off = x < 1 ? BEFORE : BEFORE + BOARD, bx0 = px + nx * off - gx * o, bz0 = pz + nz * off - gz * o
    s.room(6)
    const { data } = s
    for (let k = 0, i = s.n; k < 6; k++, i += FLOATS) {
      const j = k < 3 ? k : k === 3 ? 0 : k - 2, u = j === 0 ? ax : j === 1 ? bx : j === 2 ? cx : dx, y = j === 0 ? ay : j === 1 ? by : j === 2 ? cy : dy, side = j === 1 || j === 2 ? 1 : 0.5
      data[i] = bx0 + gx * u; data[i + 1] = high + (y < top ? y : top); data[i + 2] = bz0 + gz * u
      data[i + 3] = nx * side; data[i + 4] = 0; data[i + 5] = nz * side
      // How it tells the painter that it is chalk: the third number of its colour is that of chalk (draw/said.ts), the second how hard it was pressed.
      data[i + 6] = 0.86; data[i + 7] = j < 2 ? from : to; data[i + 8] = CHALK; data[i + 9] = STUFF.flat
    }
    s.n += 6 * FLOATS
  }
}
