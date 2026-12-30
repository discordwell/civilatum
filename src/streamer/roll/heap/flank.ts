import { add, box, cross, dice, dot, FLOATS, hex, mul, sub, turned, unit, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { floor, width } from '../course'
import { TAU, wrap } from '../math'
import { spotAt, stand } from '../model'
import { deckChair, suitcase, tent } from '../props/family'
import { carton, folder, paperBall, screen, wastebasket } from '../props/heap'
import { Distant } from '../props/kit'
import { brick } from '../props/plate'
import { bunting, kicker, strut } from '../props/ramps'
import { cone, roadSign, tyre } from '../props/road'
import { barrel, plank, wagonWheel } from '../props/trail'
import { above } from '../shape'
import { at } from '../toys'
import { smalls } from '../../world/things/small'
import { STUFF } from '../../world/types'
import type { Course, SectionId } from '../types'
import { model, toy } from './fit'

type Make = (m: Sink, f?: Frame, variant?: number) => void
const caches = [new Map<Make, Float32Array[]>(), new Map<Make, Float32Array[]>()]
function junk(m: Sink, make: Make, f: Frame, size: number | V3, variant = 0) {
  const distant = m instanceof Distant
  const parts = caches[Number(distant)]
  let list = parts.get(make)
  if (!list) parts.set(make, list = [])
  const mesh = list[variant] ??= model(s => make(s, undefined, variant), distant)
  toy(m, mesh, f, size)
}

/** Some pages made it into the bin. One missed. */
export function basket(m: Sink) {
  wastebasket(m, turned([0, -7.22, 0], 0))
  junk(m, paperBall, turned([22.9, -7.22, 8.6], -0.43), 2.14)
}

export function fill(m: Sink, sector: number) {
  for (let i = sector; i < sector + 2; i++) {
    const a = TAU * i / 16
    // There the river has its bed.
    if (i > 7 && i < 11) continue
    const f = turned(spotAt([a, 15.4, -6.65]), a + dice(i) - 0.5, 0, (dice(i + 13) - 0.5) * 0.41)
    junk(m, i % 4 ? carton : screen, f, 2.76)
    junk(m, i % 3 ? paperBall : folder, at(f, [1.7, 3.28, 0], 0.4, -0.23, dice(i + 88) - 0.5), 1.8)
  }
  const row = [[-16, 4, 1.54, -0.18], [-11, 9, 1.48, 0.22], [-9, 12, 1.65, -0.38]]
  if (sector === 14) for (const [x, z, scale, roll] of row) {
    junk(m, screen, turned([x, -1.88, z], -0.6, -0.19, roll), scale)
    junk(m, folder, turned([x + 1.45, -1.68, z + 1.5], -0.1, 0.29, roll), 1.25)
  }
}

// Between the toys one sees the bag that the bin is lined with: black, and full of folds in which the light hangs. A strip follows the inside edge on the way up.
const bag = [hex(0x17161f), hex(0x1c1a26), hex(0x14141c)]
/** How far a fold stands out at x of the way and so high over it. */
function fold(x: number, h: number) {
  // Round and slack, hanging from above: broad ones, and small ones that run into them.
  const a = Math.sin(x * 0.74 + 0.9 * Math.sin(h * 0.52 + x * 0.3)), b = Math.sin(x * 1.9 - h * 0.7 + 1.2 * Math.sin(h * 0.9 + x * 0.5)), k = Math.sin(h * 1.25 - x * 0.6 + Math.sin(x * 1.1))
  return 0.34 * a + 0.17 * b * (0.6 + 0.4 * a) + 0.15 * k + 0.3
}
/** Where the way gets narrower the wall comes out with it, metre by metre: a step would be a slit one sees through. */
function inset(c: Course, u: number) {
  const k = Math.floor(u), at = (i: number) => Math.max(5.8, (width(c, i - 1) + width(c, i) + width(c, i + 1)) / 3 + 3.7)
  return at(k) + (at(k + 1) - at(k)) * (u - k)
}
/** From how far under the way it hangs to how far over it. */
const hangs = (c: Course, x: number): [low: number, high: number] => [x < 101 ? -8 : -4.8, above(c.shape, x) < 236 ? 3.4 : 0.2]
/** A point of the wall behind the way, so high over that. */
function wall(c: Course, x: number, u: number, h: number, smooth = false): V3 {
  const [low, high] = hangs(c, x)
  const back = inset(c, u) - 0.52 * (high - h) / (high - low)
  return spotAt([c.shape.bearing(u), c.shape.rad(u) - back + (smooth ? 0 : fold(u, h)), floor(c, u) + h])
}
/** Up there it lies back to the foot of the next turn, or over the middle of it all: from above nobody looks into the Heap. `k`: 0 at its edge, 3 at the back. */
function shelf(c: Course, x: number, u: number, k: number, smooth = false): V3 {
  const edge = wall(c, x, u, hangs(c, x)[1], smooth), r = Math.hypot(edge[0], edge[2]), way = Math.max(0, r - (k / 3) * (above(c.shape, x) < 236 ? 5.2 : 9)) / r
  return [edge[0] * way, edge[1] + (smooth || !k ? 0 : 0.35 * fold(u * 1.4 + k * 2.2, k * 1.7) - 0.1), edge[2] * way]
}
export function lining(m: Sink, c: Course, x: number) {
  const [low, high] = hangs(c, x), far = m instanceof Distant
  const [across, up] = far ? [1, 1] : [3, Math.round((high - low) / 0.7)]
  const lies = (u: number, h: number): V3 => {
    const e = 0.12
    return unit(cross(sub(wall(c, x, u + e, h), wall(c, x, u - e, h)), sub(wall(c, x, u, h + e), wall(c, x, u, h - e))))
  }
  const face = stand(c, x).z
  for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) {
    const p = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => {
      const [u, h] = [x + (a / across) * 1.02, low + (b / up) * (high - low)]
      return { o: wall(c, x, u, h, far), n: far ? face : lies(u, h) }
    })
    m.room(6)
    for (const k of [0, 1, 2, 0, 2, 3]) m.corner(...p[k].o, ...p[k].n, bag[(x * 3 + i + j * 2) % 3 < 0 ? 0 : (x * 3 + i + j * 2) % 3], STUFF.glass)
  }
  for (let i = 0; i < across; i++) for (let k = 0; k < 3; k++) {
    const [a, b] = [x + (i / across) * 1.02, x + ((i + 1) / across) * 1.02]
    const [p, q, r, t] = [shelf(c, x, a, k, far), shelf(c, x, b, k, far), shelf(c, x, b, k + 1, far), shelf(c, x, a, k + 1, far)]
    const n = unit(cross(sub(q, p), sub(t, p)))
    m.quad(p, q, r, t, n[1] < 0 ? [-n[0], -n[1], -n[2]] : n, bag[(k + i) % 3], STUFF.glass)
  }
}

/** What else is in the bin: where the road and the ramps go by the wall it is large and dark, and somebody works at that desk. On the shelf it lies so many metres in from its edge; on the
 * wall it sticks so high, with its back to it. `yaw`: how far it is turned on what it lies on. */
const THROWN: readonly { x: number; what: string; shelf?: number; wall?: number; yaw?: number; size?: number }[] = [
  { x: 68.6, what: 'mug', shelf: 0.9, yaw: 0.6 },
  { x: 73.4, what: 'noteWhy', wall: 2.5, yaw: 0.12, size: 1.25 },
  { x: 77.6, what: 'crushedCan', shelf: 1.1, yaw: 0.5 },
  { x: 81.8, what: 'pencil', shelf: 0.5, yaw: 0.25 },
  { x: 85.4, what: 'can', shelf: 1, yaw: 2.6 },
  { x: 87.6, what: 'crushedCan', shelf: 1.3, yaw: 2.2 },
  { x: 92.2, what: 'noteFix', wall: 2.4, yaw: -0.16, size: 1.25 },
  { x: 95.6, what: 'headphones', shelf: 1.5, yaw: 2 },
  { x: 100.4, what: 'mug', shelf: 1, yaw: 2.4 },
  { x: 104.8, what: 'cracker', shelf: 0.6, yaw: 0.4 },
  { x: 109, what: 'noteEggs', wall: 2.3, yaw: 0.2, size: 1.25 },
  { x: 113.2, what: 'can', shelf: 0.9, yaw: 1 },
  { x: 122.4, what: 'spectacles', shelf: 1, yaw: 1.9 },
  { x: 127, what: 'noteClaude', wall: 2.6, yaw: -0.1, size: 1.25 },
  { x: 134.6, what: 'crushedCan', shelf: 1, yaw: 1.4 },
  { x: 140.4, what: 'mug', shelf: 1.1, yaw: 3.4 },
  { x: 148.8, what: 'noteWhy', wall: 2.5, yaw: -0.2, size: 1.25 },
  { x: 153.6, what: 'can', shelf: 0.9, yaw: 0.2 },
  { x: 158.4, what: 'pencilStub', shelf: 0.6, yaw: 0.5 },
  { x: 163.8, what: 'noteFix', wall: 2.4, yaw: 0.14, size: 1.25 },
  { x: 170.6, what: 'crushedCan', shelf: 1, yaw: 2.9 },
]
/** Nobody gets nearer to them than eight metres, and the lens is soft there: only of the mug one sees that it is round. */
const makes = new Map(THROWN.map(({ what }): [string, Make] => [what, (s) => (what === 'mug' ? smalls[what].draw : smalls[what].far)(s)]))
export function thrown(m: Sink, c: Course, x: number) {
  if (m instanceof Distant) return
  for (const t of THROWN) if (Math.floor(t.x) === x) {
    const e = 0.5
    const p = (u: number, v: number) => t.wall === undefined ? shelf(c, x, u, (t.shelf! + v) * 0.58) : wall(c, x, u, t.wall + v)
    // On three points of what is under it: a fold may stand up between them.
    const along = sub(p(t.x + e, 0), p(t.x - e, 0)), across = sub(p(t.x, e), p(t.x, -e))
    const n = unit(cross(along, across)), up = mul(n, (t.wall === undefined ? n[1] < 0 : dot(n, stand(c, t.x).z) < 0) ? -1 : 1)
    const f: Frame = { o: add(p(t.x, 0), up, 0.06), x: unit(along), y: up, z: cross(unit(along), up) }
    junk(m, makes.get(t.what)!, at(f, [0, 0, 0], t.yaw), t.size ?? 1)
  }
}

export function flank(m: Sink, c: Course, x: number, id: SectionId) {
  if (x >= 236 || id === 'grey') return
  const from = m.n
  const distant = m instanceof Distant
  const w = width(c, x)
  const f = (y: number, z: number, roll = 0, yaw = 0, pitch = 0) =>
    at(stand(c, x, y, -w - z, yaw), [0, 0, 0], 0, pitch, roll)
  const a = dice(x + 77) - 0.5, b = dice(x + 27) - 0.5
  if (x >= c.built) {
    if (x % 4 === 0) box(m, f(0, 1.8), [2.1, 2, 1.6], hex(0x919ba8), STUFF.metal)
  } else if (id === 'plate') {
    if (!(x % 4)) {
      junk(m, brick, f(-0.8, 1.63, a * 0.58, b), 1.65, Math.abs(x / 4) % 5)
      junk(m, brick, f(0.91, 2.39, b * 0.67, a), [1.65, 0.66, 1.87], Math.abs(x / 4 + 2) % 5)
    }
    if ((x + 6) % 8 === 0) junk(m, brick, f(1.42, 2.16, a * 0.74, b, -0.27), 1.65, (x + 6) / 8)
    if (x === 8) junk(m, brick, f(1.08, 1.8, -0.46, 0.18, 0.91), 1.72, 0)
  } else if (id === 'trail') {
    if (x % 4 === 0) {
      junk(m, barrel, f(-0.69, 1.94, a, b, a * 0.7), 1.48)
      junk(m, plank, f(1.38, 2.8, b), [2.7, 1.9, 2.5])
      if (!distant) junk(m, plank, f(1.78, 2.64, b * 0.8, a), 2.05)
    }
    if (x % 8 === 2) junk(m, wagonWheel, f(-0.13, 0.95, b * 0.54, a * 0.6, -0.33), x === 42 ? 1.94 : 1.16)
    if (x === 47 || x === 61) junk(m, barrel, f(2, 2.69, a, 0, 0.68), 1.18)
  } else if (id === 'road') {
    if (x % 5 === 1) {
      for (let j = 0; j < 3; j++) junk(m, tyre, f(-0.82 + j * 1.01, 2.23 + j * 0.21, a * 0.65, 0, b), 1.74)
    }
    if (x % 5 === 3) junk(m, roadSign, f(-0.33, 1.28, b * 1.5, -0.3, -0.25), x === 83 ? 1.72 : 1.08,
      x === 83 ? 2 : (x + 2) % 3)
    if (x % 10 === 6) junk(m, cone, f(2.14, 1.88, b * 1.4), 1.63, 1)
    if (x % 10 === 4) junk(m, tyre, f(0.9, 1.04, 0, a, 1.27), 1.29)
  } else if (id === 'ramps') {
    if ([120, 126, 138, 144, 150, 156, 168].includes(x)) {
      junk(m, strut, f(-1.24, 1.8, a, b), 1.81)
      junk(m, bunting, f(1.18, 1.29, a), 1.28)
    }
    if (x === 173 || x === 129) {
      if (x === 173) junk(m, bunting, f(3.04, 2.95, -0.07, -0.15), 0.91)
      else junk(m, bunting, f(2.68, 1.72, -0.07, -0.23), 1.32)
      junk(m, strut, f(-0.49, 3.28, -0.23, 0.2), 1.35)
    }
    if (x === 141 || x === 165) junk(m, kicker, f(3.71, 3.34, Math.PI - 0.37, 0.05, -0.58), 1.12)
    if (x === 147 || x === 135) junk(m, strut, f(-1.42, 2.6, b - 0.4, -0.3), 1.76)
  } else if (id === 'family' && x < 205) {
    if (x === 193) junk(m, tent, f(-0.47, 3.51, 0.08, -0.24), 1.65)
    if (x === 188 || x === 197) junk(m, deckChair, f(-0.27, 1.97, a * 0.24, x < 194 ? -0.88 : -2.19),
      1.28, x === 188 ? 0 : 1)
    if ([185, 201].includes(x)) for (let i = 0; i < 2; i++)
      junk(m, suitcase, f(i * 1.32 - 0.64, 1.76 + i * 0.13, b * 0.39, a * i), 1.42, (x + i) % 3)
  } else {
    if (x >= 216 && x % 7 === 0) junk(m, screen, f(-0.9, 2.6, b * 0.7, -0.24), x === 224 ? 2.09 : 1.47)
    if (x >= 216 && x % 7 === 3) junk(m, folder, f(-0.89, 2.19, b, 0, -0.53), 1.69)
    if (x >= 216 && x % 4 === 1) junk(m, paperBall, f(-1.1, 1.13, a), 1.59, x % 3)
  }
  // Keep a recess for the grandstand behind each landing.
  const recess = c.things.some(t => t.kind === 'ducks' && Math.abs(x - t.x - t.long / 2) <= 5.5)
  // Keep the whole silhouette behind the inside edge and below the deck on the next turn.
  const turn = c.shape.bearing(x)
  const radius = c.shape.rad(x) - w - (recess ? 2.65 : 0.3)
  const d = m.data
  for (let i = from; i < m.n; i += FLOATS) {
    // The high end of a long board may lie several metres before the centre of its pile.
    const angle = turn + wrap(Math.atan2(d[i], d[i + 2]) - turn)
    const top = floor(c, c.shape.xAt(angle + TAU)) - 2
    const k = Math.min(1, radius / Math.hypot(d[i], d[i + 2]))
    d[i] *= k
    d[i + 2] *= k
    d[i + 1] = Math.min(d[i + 1], top)
  }
}
