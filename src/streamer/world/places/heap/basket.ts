import { FLOATS, hex, Sink, tube, type Ring } from '../../../deadwatch/ending/mesh'
import { COURSES } from '../../../roll/course'
import { raised } from '../../../roll/heap'
import { PALE } from '../../../roll/types'
import { create } from '../../../roll/state'
import { STUFF, type Site, type V3 } from '../../types'
import { CLIMB } from './shape'

// The wastebasket on the top with the climb in it, from outside: the very shapes of roll/heap, the coarse ones. The largest of
// their triangles are always there and are enough for the whole island; the small ones come in blocks, for whoever is near.

/** The basket's foot, in heights of the climb. */
const BASE = -7.22
const RIM = BASE + 6.4
/** Metres at which the small triangles go, and how large the others are, in square metres. The smallest nobody sees from outside. */
const NEAR = 75, LARGE = 0.47, TINY = 0.03

/** A run of corners, as it is in the climb's own list. */
interface Run { data: Float32Array; from: number; to: number }
const three = FLOATS * 3
function area(d: Float32Array, i: number): number {
  const [ux, uy, uz] = [d[i + FLOATS]! - d[i]!, d[i + FLOATS + 1]! - d[i + 1]!, d[i + FLOATS + 2]! - d[i + 2]!]
  const j = i + 2 * FLOATS
  const [vx, vy, vz] = [d[j]! - d[i]!, d[j + 1]! - d[i + 1]!, d[j + 2]! - d[i + 2]!]
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
}
/** Its large triangles or its small ones, `o` in the origin. */
function take(s: Sink, { data, from, to }: Run, large: boolean, o: V3): void {
  s.room((to - from) / FLOATS)
  for (let i = from; i < to; i += three) {
    const size = area(data, i)
    const k = data[i + 9]! % PALE
    const small = data[i + 1]! < 0 && (k === STUFF.metal || k === STUFF.paper || k === STUFF.tape)
    if (size < (small ? 0.002 : TINY) || size >= LARGE !== large) continue
    s.data.set(data.subarray(i, i + three), s.n)
    for (let k = s.n; k < s.n + three; k += FLOATS) {
      for (let a = 0; a < 3; a++) s.data[k + a]! -= o[a]!
      // In full colour, and without the climb's own marks for how far away it is seen (roll/heap/index.ts depth).
      s.data[k + 9]! %= PALE
    }
    s.n += three
  }
}

export function* basket(site: Site): Generator<void, void, void> {
  const made = yield* raised(COURSES.full)
  // Pieces that lie together go together: ten parts of the way round, on four floors.
  const groups = new Map<string, { runs: Run[]; at: V3[] }>()
  const add = (key: string, run: Run, at: V3): void => {
    let g = groups.get(key)
    if (!g) groups.set(key, (g = { runs: [], at: [] }))
    g.runs.push(run)
    g.at.push(at)
  }
  for (const { far: [from, to], center: [x, y, z] } of made.pieces)
    add(`${Math.floor((Math.atan2(x, z) / Math.PI + 1) * 5)} ${Math.floor(y / 9)}`, { data: made.mesh.data, from: from * FLOATS, to: to * FLOATS }, [x, y, z])
  // Everybody in it, as they stand when nobody is there. An eye without size sees all of them, from far away.
  const rest = new Sink()
  const all = { vp: new Float32Array(16), size: 99, aim: [0, 0, 0], eye: [0, 0, 0] } as unknown as Parameters<typeof made.live>[4]
  const [over, asleep] = [new Sink(), create({ course: 'full' })]
  for (const draw of made.moving) {
    draw(rest, over, asleep, { lit: true }, all)
    yield
  }
  for (let i = 0; i < rest.n; i += three) {
    const [x, y, z] = [rest.data[i]!, rest.data[i + 1]!, rest.data[i + 2]!]
    add(`${Math.floor((Math.atan2(x, z) / Math.PI + 1) * 5)} ${Math.floor(y / 9)}`, { data: rest.data, from: i, to: i + three }, [x, y, z])
  }
  yield
  const down: V3 = [0, -CLIMB, 0]
  // `far` is nothing: in the wide shadow nobody misses them.
  for (const [key, { runs, at }] of groups) {
    const o = [0, 1, 2].map((k) => at.reduce((sum, p) => sum + p[k]!, 0) / at.length) as unknown as V3
    site.put({ id: `heap.climb ${key}`, draw: (s) => { for (const r of runs) take(s, r, false, o) }, far: () => {}, seen: NEAR }, o[0], o[2], { y: CLIMB + o[1], abs: true })
  }
  yield
  for (const { runs } of groups.values()) {
    site.draw((s) => { for (const r of runs) take(s, r, true, down) }, { seen: 900 })
    yield
  }
  yield
  // What one bumps into: a wall round it, its rim, and under it a floor on which nobody lies for long.
  site.draw((s) => {
    const rings: Ring[] = [[BASE, 19.7], [BASE + 5.5, 21.9], [BASE + 5.9, 22.5], [RIM, 22.5], [RIM, 21.5], [BASE + 5, 17], [BASE + 5, 8]].map(([y, r]) => (
      { o: [0, CLIMB + y!, 0], x: [1, 0, 0], z: [0, 0, 1], rx: r!, rz: r! }))
    tube(s, rings, { c: hex(0x536380), segs: 48, caps: false })
  }, { solid: 'only', floor: 'metal' })
}
