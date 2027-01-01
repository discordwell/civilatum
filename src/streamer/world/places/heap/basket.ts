import { FLOATS, hex, Sink, tube, type Ring } from '../../../deadwatch/ending/mesh'
import { COURSES } from '../../../roll/course'
import { raised } from '../../../roll/heap'
import { sculpt } from '../../cast/craft/figure'
import { figuresIn, fleshed } from '../../cast/craft/flesh'
import { cage, SIDES } from '../../../roll/heap/cage'
import { create } from '../../../roll/state'
import { STUFF, type Site, type State, type V3 } from '../../types'
import { someone } from './awake'
import { CLIMB } from './shape'

// The wastebasket on the top with the climb in it: the very shapes of roll/heap. From across the island their coarse ones will do, and of those the largest triangles.
// Whoever moves in there stands still until somebody comes (inside.ts and awake.ts draw them then).

/** The basket's foot, in heights of the climb. */
const BASE = -7.22
const RIM = BASE + 6.4
/** How large a triangle is that does for the whole island, in square metres. */
const LARGE = 0.47
/** In the climb: up to so many metres (from the middle of ten metres of it) one sees every fold and crumb, all that stands beside him: with 24 the barrels had eight corners there
 * (2026-12-31). From HALF on only what is large. Whoever is asleep up there is all there up to so many metres, and beyond that what is larger than so many square metres of him: they were
 * 80,000 triangles in every picture that had the Heap in it. */
const CLOSE = 40, HALF = { upto: 110, least: 0.02 }, DOZES = { all: 60, least: 0.12 }

/** A run of corners, as it is in the climb's own list. */
interface Run { data: Float32Array; from: number; to: number }
const three = FLOATS * 3
function area(d: Float32Array, i: number): number {
  const [ux, uy, uz] = [d[i + FLOATS]! - d[i]!, d[i + FLOATS + 1]! - d[i + 1]!, d[i + FLOATS + 2]! - d[i + 2]!]
  const j = i + 2 * FLOATS
  const [vx, vy, vz] = [d[j]! - d[i]!, d[j + 1]! - d[i + 1]!, d[j + 2]! - d[i + 2]!]
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
}
/** Its triangles, or only the large ones, with `o` in the origin. */
function take(s: Sink, { data, from, to }: Run, least: number, o: V3): void {
  s.room((to - from) / FLOATS)
  for (let i = from; i < to; i += three) {
    if (least && area(data, i) < least) continue
    s.data.set(data.subarray(i, i + three), s.n)
    for (let k = s.n; k < s.n + three; k += FLOATS) {
      for (let a = 0; a < 3; a++) s.data[k + a]! -= o[a]!
    }
    s.n += three
  }
}

/** They stand there as long as nobody is among them. (Out here: in there it would hold on to all that they were made of.) */
const there = (s: State): boolean => !someone(s)

export function* basket(site: Site): Generator<void, void, void> {
  const made = yield* raised(COURSES.full)
  // Pieces that lie together go together: ten parts of the way round, on four floors.
  const groups = new Map<string, { near: Run[]; far: Run[]; at: V3[] }>()
  const run = ([from, to]: readonly [number, number]): Run => ({ data: made.mesh.data, from: from * FLOATS, to: to * FLOATS })
  for (const { near, far, center: [x, y, z] } of made.pieces) {
    if (near[1] === near[0]) continue
    const key = `${Math.floor((Math.atan2(x, z) / Math.PI + 1) * 5)} ${Math.floor(y / 9)}`
    let g = groups.get(key)
    if (!g) groups.set(key, (g = { near: [], far: [], at: [] }))
    g.near.push(run(near))
    g.far.push(run(far))
    g.at.push([x, y, z])
  }
  yield
  for (const [key, { near, far, at }] of groups) {
    const o = [0, 1, 2].map((k) => at.reduce((sum, p) => sum + p[k]!, 0) / at.length) as unknown as V3
    site.put({ id: `heap.climb ${key}`, draw: (s) => { for (const r of near) take(s, r, 0, o) }, between: { upto: HALF.upto, draw: (s) => { for (const r of far) take(s, r, HALF.least, o) } }, far: (s) => { for (const r of far) take(s, r, LARGE, o) }, plain: CLOSE, seen: 900, solid: () => {} },
      o[0], o[2], { y: CLIMB + o[1], abs: true })
  }
  for (let i = 0; i < SIDES; i++) {
    const s = new Sink()
    cage(s, i)
    const t = ((i + 0.5) / SIDES) * 2 * Math.PI
    const o: V3 = [Math.sin(t) * 24, 10, Math.cos(t) * 24]
    const all = { data: s.data, from: 0, to: s.n }
    site.put({ id: `heap.cage ${i}`, draw: (m) => take(m, all, 0, o), seen: 900 }, o[0], o[2], { y: CLIMB + o[1], abs: true })
    yield
  }
  // Everybody in it, as they stand when nobody is there. An eye without size sees all of them, from far away.
  const rest = new Sink()
  const all = { vp: new Float32Array(16), size: 99, aim: [0, 0, 0], eye: [0, 0, 0] } as unknown as Parameters<typeof made.live>[4]
  const [over, asleep] = [new Sink(), create({ course: 'full' })]
  for (const draw of made.moving) {
    draw(rest, over, asleep, { lit: true }, all)
    yield
  }
  // The large ones are there twice in the very same place, so that near by only the small ones come in addition; and those throw no shadow.
  for (const it of figuresIn(rest)) yield* sculpt(it, 0)
  const plain = fleshed(rest, 0), them = { data: plain.data, from: 0, to: plain.n }
  site.draw((s) => take(s, them, 0, [0, -CLIMB, 0]), { seen: DOZES.all, there, flat: true })
  site.draw((s) => take(s, them, DOZES.least, [0, -CLIMB, 0]), { seen: 900, there })
  yield
  // What one bumps into: a wall round it, its rim, and under it a floor on which nobody lies for long.
  site.draw((s) => {
    const rings: Ring[] = [[BASE, 19.7], [BASE + 5.5, 21.9], [BASE + 5.9, 22.5], [RIM, 22.5], [RIM, 21.5], [BASE + 5, 17], [BASE + 5, 8]].map(([y, r]) => (
      { o: [0, CLIMB + y!, 0], x: [1, 0, 0], z: [0, 0, 1], rx: r!, rz: r! }))
    tube(s, rings, { c: hex(0x536380), segs: 48, caps: false })
  }, { solid: 'only', floor: 'metal' })
}
