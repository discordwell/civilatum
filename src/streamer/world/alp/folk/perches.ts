import { unit, type V3 } from '../../../deadwatch/ending/mesh'
import type { State, World } from '../../types'
import { tallAt } from '../flora/grows'
import { standing } from './jackdaw'
import { inside, meets, MID, STANDS, type Box, type Lens } from './picture'

// Where the jackdaw can sit down so that one sees all of her (staged.ts): on a post, a stone, or on the bare ground beside the way, ahead of him. In a meadow as high as houses there is no such place for long stretches.

/** So far ahead she sits down, in metres, six to twelve wheels; a place every so many; and so far off the straight line to there the way may go, or whoever rides at her leaves it: on open ground, and up on something narrow. */
const AHEAD = { most: 31, each: 2 } as const, BENDS = { open: 3.6, narrow: 0.7 } as const
/** Beside the way, in metres, she looks for something to sit on; so high it is over the ground at least; else she stands on the ground, so far beside it. */
const BESIDE = [1.5, 3, 4.5, 6, 7.5] as const, PERCH = 0.7, STAND = 2
/** What it costs: to sit so far round from the way, in radians; so far from the place in the picture that is best, in the right third; on the ground and not on something; and for each metre nearer than she should be. */
const DEAR = { round: 0.28, best: 0.5, x: 0.7, ground: 0.5, near: 0.12 } as const
/** Farther round than that from the way she shows him a wrong one. */
const WRONG = 0.45

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** The middle of her where she sits. */
export const over = (seat: V3): V3 => [seat[0], seat[1] + MID[1], seat[2]]
/** In which direction from him something is. */
export const bearing = (s: State, q: V3): number => Math.atan2(s.ride.at[2] - q[2], q[0] - s.ride.at[0])

/** How she stands there: her side to whoever looks, her breast a little to the lens, and to him. */
export const stood = (l: Lens, x: number): number => l.yaw + (x < 0 ? -1 : 1) * 1.95
/** Standing there she is whole and does not touch him. */
export function fits(l: Lens, seat: V3, h: readonly Box[], yaw?: number): boolean {
  const mid = over(seat), [x, y, far] = l.see(mid)
  if (far < 2) return false
  const b = l.round(mid, STANDS, standing([0, 0, 0], yaw ?? stood(l, x)))
  return inside(x, y, b) && !meets(x, y, b, h)
}
/** One sees her there from bill to foot: nothing stands before her, and no grass; and there is room for her. */
function open(w: World, l: Lens, seat: V3): boolean {
  const eye = l.shot.at, land = w.solid.under(seat[0] + 1.2, seat[1] + 0.5, seat[2] + 1.2)?.y ?? seat[1]
  return tallAt(w, seat[0], seat[2]) < 1.2 + Math.max(0, seat[1] - land) && !w.solid.touch([seat[0], seat[1] + 2.6, seat[2]], 1.1).length
    && ![0.9, 2.4, 3.5].some((k) => w.solid.ray(eye, [seat[0], seat[1] + k, seat[2]])) && !grassy(w, eye, [seat[0], seat[1] + 1.2, seat[2]])
}
/** Is there high grass between the two? Right before the lens it goes (draw/alp/meadow.ts). */
export function grassy(w: World, a: V3, b: V3): boolean {
  for (const u of [0.45, 0.6, 0.75, 0.88]) {
    const x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, tall = tallAt(w, x, z)
    if (tall > 1.4 && a[1] + (b[1] - a[1]) * u < (w.solid.under(x, a[1] + 30, z)?.y ?? -1e3) + tall * 0.85) return true
  }
  return false
}
/** Points at which she might sit down, and whether on something. */
function* places(s: State, w: World, way: readonly V3[], exactly: boolean, least: number): Generator<{ at: V3; on: boolean }> {
  const him = s.ride.at, ground = (x: number, y: number, z: number): V3 | null => { const g = w.solid.under(x, y + 2.5, z); return g && g.n[1] > 0.8 && Math.abs(g.y - y) < 3 ? [x, g.y, z] : null }
  const passed: V3[] = []
  let k = 0, next = least
  for (let i = 1; i < way.length; i++) if (flat(way[i]!, him) < flat(way[k]!, him)) k = i
  for (let i = k + 1; i < way.length && next <= AHEAD.most; i++) {
    const a = way[i - 1]!, b = way[i]!, far = flat(b, him) || 1, dx = (b[0] - him[0]) / far, dz = (b[2] - him[2]) / far
    passed.push(a)
    if (far < next) continue
    // Whoever rides straight at her has to come along on the way: round a bend she does not sit.
    if (passed.some((q) => Math.abs((q[0] - him[0]) * dz - (q[2] - him[2]) * dx) > (exactly ? BENDS.narrow : BENDS.open))) return
    next = far + AHEAD.each
    const d = unit([b[0] - a[0], 0, b[2] - a[2]])
    if (!exactly) for (const u of BESIDE) for (const side of [1, -1]) {
      const x = b[0] - d[2] * u * side, z = b[2] + d[0] * u * side, top = w.solid.under(x, b[1] + 14, z), land = top && top.n[1] > 0.85 ? w.solid.under(x + 1.6, b[1] + 3, z + 1.6) : null
      if (top && land && top.y - land.y > PERCH) yield { at: [x, top.y, z], on: true }
    }
    for (const side of exactly ? [0] : [1, -1]) { const q = ground(b[0] - d[2] * STAND * side, b[1], b[2] + d[0] * STAND * side); if (q) yield { at: q, on: false } }
  }
}
/** The best place on the way from which one sees all of her, no nearer to him than so many metres; null: there is none. `towards`: in which direction from him the way goes on. */
export function perchOf(l: Lens, s: State, w: World, way: readonly V3[], exactly: boolean, towards: number, h: readonly Box[], least: number): V3 | null {
  const all: { at: V3; dear: number }[] = []
  for (const { at, on } of places(s, w, way, exactly, least)) {
    const off = Math.abs(turn(bearing(s, at) - towards))
    if (off > WRONG || !fits(l, at, h)) continue
    const [x] = l.see(over(at))
    all.push({ at, dear: (off / DEAR.round) ** 2 + ((x - DEAR.best) / DEAR.x) ** 2 + (on ? 0 : DEAR.ground) + Math.max(0, 17 - flat(at, s.ride.at)) * DEAR.near })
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
