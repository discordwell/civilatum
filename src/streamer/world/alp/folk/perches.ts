import { add, clamp, type V3 } from '../../../deadwatch/ending/mesh'
import { shapeOf } from '../../ride/crowns'
import type { State, World } from '../../types'
import { tallAt } from '../flora/grows'
import { standing } from './jackdaw'
import { EDGE, inside, meets, MID, STANDS, type Box, type Lens } from './picture'

// Where the jackdaw can sit down so that one sees all of her (staged.ts): on a post, a stone, or on the bare ground beside the way, ahead of him. In a meadow as high as houses there is no such place for long stretches.

/** So far ahead she sits down at the most, in metres, twelve wheels; and best, or she has hardly sat down when he is there. */
const AHEAD = { most: 33, best: 31 } as const
/** She looks for something to sit on in squares of so many metres, at points so far apart; so high it is over the ground round it at least, and so far from there that is asked. */
const SQUARE = 8, EACH = 2, PERCH = { high: 0.7, round: 1.7 } as const
/** Else she stands on bare ground: so far round from the way, in radians, and so far ahead she looks. */
const GROUND = [0, 0.1, -0.1, 0.22, -0.22, 0.34, -0.34] as const, OFF = [18, 22, 26, 30, 33] as const
/** So much higher or lower than he is the ground may be there, for each metre that it is away: the alp goes up and down. */
const STEEP = 0.5
/** Up on something narrow she sits on the very way, and it may go no farther than that off the straight line to there, or whoever rides at her leaves it. */
const NARROW = 0.7
/** What it costs: to sit so far round from the way, in radians; so far from the place in the picture that is best, in the right third; on the ground and not on something; for each metre nearer than is best; and on his other side, for then she goes round him. */
const DEAR = { round: 0.25, best: 0.5, x: 0.7, ground: 0.8, near: 0.07, other: 0.4 } as const
/** So far they reach to the side and up as she flies off across the picture, or comes, in metres. */
const WINGS = { out: 4.2, up: 3 } as const
/** Once she sits there so much of that will do: the lens goes up and down with him, and she had gone to and fro with it between two places. */
const SITS = 0.4
/** Farther round than that from the way she shows him a wrong one. */
const WRONG = 0.36
/** Of her body, to both sides of its middle, one has to see so much, in metres: through a fence one had seen a tail. */
const BODY = 1.4
/** What nobody bumps into and is so high and so wide hides her: leeks, beans, the leaves of the pumpkins. Its leaves are thinner at their ends. In squares of so many metres. */
const LEAVES = { high: 1.6, wide: 0.5, most: 9, thick: 0.75, square: 16 } as const

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** The middle of her where she sits. */
export const over = (seat: V3): V3 => [seat[0], seat[1] + MID[1], seat[2]]
/** In which direction from him something is. */
export const bearing = (s: State, q: V3): number => Math.atan2(s.ride.at[2] - q[2], q[0] - s.ride.at[0])

/** How she stands there: her side to whoever looks, her breast a little to the lens, and to him. */
export const stood = (l: Lens, x: number): number => l.yaw + (x < 0 ? -1 : 1) * 1.95
/** Standing there she is whole and does not touch him; and has room to open her wings, for the lens turns, and from the very edge she would fly off in pieces. */
export function fits(l: Lens, seat: V3, h: readonly Box[], yaw?: number): boolean {
  const mid = over(seat), [x, y, far] = l.see(mid)
  if (far < 2) return false
  const b = l.round(mid, STANDS, standing([0, 0, 0], yaw ?? stood(l, x))), room = yaw === undefined ? 1 : SITS
  return inside(x, y, b) && !meets(x, y, b, h) && Math.abs(x) + (WINGS.out * room) / (far * l.wide) < 1 - EDGE && y + (WINGS.up * room) / (far * l.tall) < 1 - EDGE
}
/** One sees her there from bill to foot: nothing stands before her, and no grass; and there is room for her. */
function open(w: World, l: Lens, seat: V3): boolean {
  const eye = l.shot.at, land = w.solid.under(seat[0] + 1.2, seat[1] + 0.5, seat[2] + 1.2)?.y ?? seat[1]
  return tallAt(w, seat[0], seat[2]) < 1.2 + Math.max(0, seat[1] - land) && !w.solid.touch([seat[0], seat[1] + 2.6, seat[2]], 1.1).length
    && ![0.9, 2.4, 3.5].some((k) => w.solid.ray(eye, [seat[0], seat[1] + k, seat[2]])) && !hidden(w, l, over(seat)) && !grassy(w, eye, [seat[0], seat[1] + 1.2, seat[2]])
}
/** Something stands between the lens and the two ends of her body, a board of a fence or leaves. */
export const hidden = (w: World, l: Lens, mid: V3): boolean => [-BODY, BODY].some((k) => w.solid.ray(l.shot.at, add(mid, l.right, k))) || leafy(w, l.shot.at, mid)
interface Bush { x: number; z: number; low: number; high: number; r: number }
const bushes = new WeakMap<World, { squares: Map<number, Bush[]>; next: number }>()
const squareOf = (x: number, z: number): number => (Math.floor(x / LEAVES.square) + 512) * 1024 + Math.floor(z / LEAVES.square) + 512
/** She learns where such leaves are, one kind of them with each picture: all four hundred at once had been a fifth of a second. Where there are few pictures she catches up, some kinds at a time (`tick`: of the run). */
export function learns(w: World, tick: number): void {
  let all = bushes.get(w)
  if (!all) bushes.set(w, (all = { squares: new Map(), next: 0 }))
  for (let more = all.next < tick ? CATCHES : 1; more > 0 && all.next < w.copies.length; all.next++) {
    const { prop, at, n } = w.copies[all.next]!
    if (prop.solid) continue
    more--
    const { r, low, high } = shapeOf(prop)
    // (A frame, already sized, and three numbers of its tint: types.ts Copies.)
    for (let k = 0; k < n * 15; k += 15) {
      const size = Math.hypot(at[k + 6]!, at[k + 7]!, at[k + 8]!), y = at[k + 1]!, bush: Bush = { x: at[k]!, z: at[k + 2]!, low: y + Math.min(0, low) * size, high: y + high * size, r: r * size * LEAVES.thick }
      if (high * size < LEAVES.high || bush.r < LEAVES.wide || bush.r > LEAVES.most) continue
      const key = squareOf(bush.x, bush.z), had = all.squares.get(key)
      if (had) had.push(bush); else all.squares.set(key, [bush])
    }
  }
}
const CATCHES = 6
/** Leaves between the two: of what one rides through. */
function leafy(w: World, a: V3, b: V3): boolean {
  const all = bushes.get(w)?.squares
  if (!all) return false
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]], l2 = dx * dx + dz * dz || 1, [x0, x1, z0, z1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])], by = LEAVES.most
  for (let x = x0 - by; x < x1 + by + LEAVES.square; x += LEAVES.square) for (let z = z0 - by; z < z1 + by + LEAVES.square; z += LEAVES.square) for (const q of all.get(squareOf(x, z)) ?? []) {
    const u = clamp(((q.x - a[0]) * dx + (q.z - a[2]) * dz) / l2), y = a[1] + (b[1] - a[1]) * u
    if (y > q.low && y < q.high && Math.hypot(a[0] + dx * u - q.x, a[2] + dz * u - q.z) < q.r) return true
  }
  return false
}
/** Is there high grass between the two? Right before the lens it goes (draw/alp/meadow.ts). */
export function grassy(w: World, a: V3, b: V3): boolean {
  for (const u of [0.45, 0.6, 0.75, 0.88]) {
    const x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, tall = tallAt(w, x, z)
    if (tall > 1.4 && a[1] + (b[1] - a[1]) * u < (w.solid.under(x, a[1] + 30, z)?.y ?? -1e3) + tall * 0.85) return true
  }
  return false
}
/** What one can sit on, square by square: tops of posts, stones, stumps, rails. Worked out once, when he comes near. */
const tops = new WeakMap<World, Map<number, readonly V3[]>>()
function topsIn(w: World, i: number, j: number, y: number, makes: boolean): readonly V3[] {
  let all = tops.get(w)
  if (!all) tops.set(w, (all = new Map()))
  const key = (i + 512) * 1024 + j + 512, had = all.get(key)
  if (had || !makes) return had ?? []
  const found: V3[] = []
  for (let a = EACH / 2; a < SQUARE; a += EACH) for (let b = EACH / 2; b < SQUARE; b += EACH) {
    const x = i * SQUARE + a, z = j * SQUARE + b, top = w.solid.under(x, y + 22, z)
    if (!top || top.n[1] < 0.85 || top.floor === 'grass') continue
    const round = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, q]) => w.solid.under(x + p! * PERCH.round, top.y + 0.6, z + q! * PERCH.round)?.y ?? -1e3)
    // It stands out on two sides at least: a roof and a floor are no perch.
    if (round.filter((g) => top.y - g > PERCH.high).length >= 2) found.push([x, top.y, z])
  }
  all.set(key, found)
  return found
}
/** Points at which she might sit down, and whether on something. */
function* places(s: State, w: World, way: readonly V3[], exactly: boolean, towards: number, least: number): Generator<{ at: V3; on: boolean }> {
  const him = s.ride.at, ground = (x: number, y: number, z: number, most = 5): V3 | null => { const g = w.solid.under(x, y + most, z); return g && g.n[1] > 0.8 && Math.abs(g.y - y) < most ? [x, g.y, z] : null }
  if (exactly) {
    const passed: V3[] = []
    let k = 0
    for (let i = 1; i < way.length; i++) if (flat(way[i]!, him) < flat(way[k]!, him)) k = i
    for (let i = k + 1; i < way.length; i++) {
      const b = way[i]!, far = flat(b, him) || 1, dx = (b[0] - him[0]) / far, dz = (b[2] - him[2]) / far
      passed.push(way[i - 1]!)
      if (far > AHEAD.most || (far > 6 && passed.some((q) => Math.abs((q[0] - him[0]) * dz - (q[2] - him[2]) * dx) > NARROW))) return
      const q = far >= least ? ground(...b) : null
      if (q) yield { at: q, on: false }
    }
    return
  }
  const c = Math.cos(towards), n = -Math.sin(towards), mid = [him[0] + c * 23, him[2] + n * 23] as const, [i0, j0] = [Math.floor(mid[0] / SQUARE), Math.floor(mid[1] / SQUARE)]
  // One new square in a look: it asks the ground some eighty times.
  let makes = 1
  for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) {
    const had = tops.get(w)?.has((i + 512) * 1024 + j + 512)
    for (const at of topsIn(w, i, j, him[1], !had && makes-- > 0)) { const far = flat(at, him); if (far >= least && far <= AHEAD.most) yield { at, on: true } }
  }
  for (const a of GROUND) for (const far of OFF) {
    const q = far >= least ? ground(him[0] + Math.cos(towards + a) * far, him[1], him[2] - Math.sin(towards + a) * far, 3 + far * STEEP) : null
    if (q) yield { at: q, on: false }
  }
}
/** The best place on the way from which one sees all of her, no nearer to him than so many metres; null: there is none. `towards`: in which direction from him the way goes on. */
export function perchOf(l: Lens, s: State, w: World, way: readonly V3[], exactly: boolean, towards: number, h: readonly Box[], least: number, other: (at: V3) => boolean = () => false): V3 | null {
  const all: { at: V3; dear: number }[] = []
  for (const { at, on } of places(s, w, way, exactly, towards, least)) {
    const off = Math.abs(turn(bearing(s, at) - towards))
    if (off > WRONG || !fits(l, at, h)) continue
    const [x] = l.see(over(at))
    all.push({ at, dear: (off / DEAR.round) ** 2 + ((x - DEAR.best) / DEAR.x) ** 2 + (on || exactly ? 0 : DEAR.ground) + Math.max(0, AHEAD.best - flat(at, s.ride.at)) * DEAR.near + (other(at) ? DEAR.other : 0) })
  }
  return all.sort((a, b) => a.dear - b.dear).slice(0, 12).find(({ at }) => open(w, l, at))?.at ?? null
}
/** The first of these points at which she can sit and is seen, whole. */
export function firstOf(l: Lens, w: World, on: readonly V3[], h: readonly Box[]): V3 | null {
  for (const q of on) {
    const g = w.solid.under(q[0], q[1] + 2.5, q[2]), seat: V3 | null = g && Math.abs(g.y - q[1]) < 2.4 && g.n[1] > 0.8 ? [q[0], g.y, q[2]] : null
    if (seat && fits(l, seat, h) && open(w, l, seat)) return seat
  }
  return null
}
