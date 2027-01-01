import { FLOATS, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { away } from '../catch'
import { COURSES, gapAt, sectionAt } from '../course'
import { stand } from '../model'
import { Distant } from '../props/kit'
import { create } from '../state'
import { STUFF } from '../../world/types'
import type { Course, Look, SectionId, Shot, State, ThingKind } from '../types'
import { lying, type Draw, type Part } from './draw'
import { family } from './family'
import { put } from './fit'
import { basket, fill, flank, lining, thrown } from './flank'
import { grey } from './grey'
import { plate } from './plate'
import { ramps } from './ramps'
import { road } from './road'
import { storm } from './storm'
import { tower } from './tower'
import { trail } from './trail'

const PARTS: Record<SectionId, Part> = { grey, plate, trail, road, ramps, family, storm, tower }
/** From this height of the picture on, and this many of its heights behind him, the coarse mesh will do. */
const DISTANT = 17.8, MISTY = 1.2
const DRAWS = Object.assign({}, ...Object.values(PARTS).map((p) => p.things)) as Partial<Record<ThingKind, Draw>>

type Run = [from: number, to: number]
/** What is drawn or left out as one: its vertices up close, those for far off, and the box around it. */
interface Piece { near: Run; far: Run; center: V3; half: V3 }

/** Project the bounding box on the two screen axes. Keep a margin for shadows cast into the picture.
 * Never guess that the mountain covers something: from above, one sees far more of its back than one thinks. */
function visible({ vp }: Shot, [x, y, z]: V3, [w, h, d]: V3) {
  const on = (row: number) => vp[row] * x + vp[4 + row] * y + vp[8 + row] * z + vp[12 + row]
  const span = (row: number) => Math.abs(vp[row]) * w + Math.abs(vp[4 + row]) * h + Math.abs(vp[8 + row]) * d
  const deep = on(3) + span(3)
  if (deep < 0) return false
  for (let i = 0; i < 2; i++) if (Math.abs(on(i)) > 1.07 * deep + span(i)) return false
  return true
}

/** Flat paint takes no light. In the shade it would shine, so it is paper: all but the chalk, the eyes of the cloud, and what is lit. */
const SHINES: readonly ThingKind[] = ['chalk', 'cloud', 'button']
function dull(m: Sink, first: number) {
  for (let i = first + 9; i < m.n; i += FLOATS) if (m.data[i] === STUFF.flat) m.data[i] = STUFF.paper
}
const distant = ({ size, aim, eye }: Shot, [x, y, z]: V3) => size > DISTANT
  || (aim[0] - x) * eye[0] + (aim[1] - y) * eye[1] + (aim[2] - z) * eye[2] > size * MISTY

function* build(c: Course) {
  const mesh = new Sink()
  if (c.id !== 'test') mesh.room(82000 * 3)
  yield
  const far = new Distant()
  const pieces: Piece[] = []
  const moving: ((m: Sink, over: Sink, s: State, look: Look, shot: Shot) => void)[] = []
  let m = mesh, again = 0
  const blank = create({ course: c.id })
  const cut = (make: () => void, shines = false) => {
    const from = m.n / FLOATS
    make()
    if (!shines) dull(m, from * FLOATS)
    const run: Run = [from, m.n / FLOATS]
    // The second time round it is the same pieces in the same order, only coarser.
    if (m === far) {
      const offset = mesh.n / FLOATS
      pieces[again++].far = [run[0] + offset, run[1] + offset]
      return
    }
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (let i = from * FLOATS; i < m.n; i += FLOATS) for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], m.data[i + k])
      high[k] = Math.max(high[k], m.data[i + k])
    }
    const center = (k: number) => (low[k] + high[k]) / 2
    const half = (k: number) => (high[k] - low[k]) / 2
    pieces.push({ near: run, far: run,
      center: [center(0), center(1), center(2)],
      half: [half(0), half(1), half(2)] })
  }
  function* assemble() {
    if (c.id !== 'test') {
      cut(() => basket(m))
      yield
      for (let i = 0; i < 16; i += 2) {
        cut(() => fill(m, i))
        yield
      }
      // In pieces, each a third of the way round: what is a floor further up needs none of its folds.
      for (let a = -6; a < 236; a += 11) cut(() => { for (let x = a; x < Math.min(a + 11, 236); x++) lining(m, c, x) })
      for (let a = -6; a < 236; a += 3) {
        cut(() => {
          for (let x = a; x < Math.min(236, a + 3); x++) {
            flank(m, c, x, sectionAt(c, x).id)
            thrown(m, c, x)
          }
        })
        yield
      }
    }
    let i = 0
    for (let j = 1; j < c.floor.length; j++) {
      const a = c.floor[j - 1][0] + (c.steps.some(([x]) => x === c.floor[j - 1][0]) ? 1e-3 : 0)
      const b = c.floor[j][0]
      if (a >= b) continue
      for (let left = a; left < b; left += 4) cut(() => {
        const end = Math.min(left + 4, b)
        for (let x = left; x < end;) {
          const next = Math.min(end, Math.floor(x + 1))
          const part = PARTS[sectionAt(c, (x + next) / 2).id]
          if (!gapAt(c, (x + next) / 2)) (next <= c.built ? part : grey).way(m, c, x, next, i++)
          x = next
        }
      })
      yield
    }
    for (const { id, from } of c.sections) if (from < c.built) cut(() => PARTS[id].set?.(m, c))
    for (const [n, t] of c.things.entries()) {
      const d = DRAWS[t.kind]
      if (!d || t.x >= c.built) continue
      const x = t.x + t.long / 2
      const f = lying(c, x, 0, t.z)
      if (d.still) {
        cut(() => d.draw(m, f, t, blank.things[n], blank, {}), SHINES.includes(t.kind))
        yield
        continue
      }
      if (m === far) continue
      const h = t.kind === 'grandma' ? 7 : t.kind === 'canvas' ? -2 : t.kind === 'cloud' ? 4 : 1
      const center = stand(c, x, h, t.z).o
      const r = Math.max(2.3, t.long / 2 + 1)
      const half: V3 = [r, t.kind === 'cloud' ? 6 : 3.4, r]
      let kept: { mesh: Float32Array; x: number; y: number; z: number; a: number; gone: boolean; plain: boolean } | null = null
      moving.push((into, over, s, look, shot) => {
        const l = s.things[n]
        if (away(s, t.kind)) return
        const at = t.kind === 'suitcase' ? stand(c, t.x + l.x, 1 + l.y, l.z).o : center
        if (t.kind !== 'cube' && !l.vy && !visible(shot, at, half)) return
        const first = into.n, plain = distant(shot, center), rests = d.rests?.(l, s, t)
        if (rests && kept && kept.x === l.x && kept.y === l.y && kept.z === l.z && kept.a === l.a && kept.gone === !!l.gone && kept.plain === plain) return put(into, kept.mesh)
        d.draw(into, f, t, l, s, look, plain, shot.eye)
        if (!SHINES.includes(t.kind)) dull(into, first)
        kept = rests ? { mesh: into.data.slice(first, into.n), x: l.x, y: l.y, z: l.z, a: l.a, gone: !!l.gone, plain } : null
        d.over?.(over, f, t, l, s)
      })
    }
  }
  yield* assemble()
  if (c.id !== 'test') {
    m = far
    yield* assemble()
    mesh.room(far.n / FLOATS)
    mesh.data.set(far.data.subarray(0, far.n), mesh.n)
    mesh.n += far.n
    far.data = new Float32Array(0)
  }
  mesh.data = mesh.data.slice(0, mesh.n)
  return {
    mesh, pieces,
    /** Everybody who moves, one by one. */
    moving,
    live(into: Sink, over: Sink, s: State, look: Look, shot: Shot) {
      for (const draw of moving) draw(into, over, s, look, shot)
    },
  }
}

type Heap = ReturnType<typeof build> extends Generator<unknown, infer H> ? H : never
const cached = new Map<Course, Heap>()
const pending = new Map<Course, ReturnType<typeof build>>()

function advance(c: Course) {
  let job = pending.get(c)
  if (!job) pending.set(c, job = build(c))
  const next = job.next()
  if (next.done) {
    cached.set(c, next.value)
    pending.delete(c)
  }
}

export function heap(c: Course) {
  while (!cached.has(c)) advance(c)
  return cached.get(c)!
}
/** The same, a few ms at a time. */
export function* raised(c: Course): Generator<void, Heap, void> {
  while (!cached.has(c)) {
    advance(c)
    yield
  }
  return cached.get(c)!
}

// Prepare the next builds a few pieces at a time during the earlier playtests. Pose the actors once here,
// so the first glimpse of a wagon doesn't have to build all its wheels in one riding frame.
function* prepare() {
  const c = COURSES.full
  const into = new Sink()
  const s = create({ course: c.id })
  for (const [i, t] of c.things.entries()) {
    const d = DRAWS[t.kind]
    if (!d || d.still) continue
    s.x = t.x + t.long / 2
    const f = lying(c, s.x, 0, t.z)
    const poses = t.kind === 'grandma' ? [0, 33] : t.kind === 'button' || t.kind === 'ducks' ? [0, 1] : [0]
    for (const tick of poses) {
      s.tick = tick
      into.clear()
      d.draw(into, f, t, s.things[i], s, { lit: !!tick }, !!tick)
      yield
    }
  }
  for (const course of [COURSES.beta, c]) while (!cached.has(course)) {
    advance(course)
    yield
  }
}

let started = false
export function warm() {
  if (started) return
  started = true
  const work = prepare()
  function slice(deadline?: IdleDeadline) {
    const end = performance.now() + 1.8
    while ((!deadline || deadline.timeRemaining() > 1) && performance.now() < end) {
      if (work.next().done) return
    }
    schedule()
  }
  function schedule() {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(slice)
    else setTimeout(slice, 32)
  }
  schedule()
}
