import { FLOATS, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { away } from '../catch'
import { COURSES, gapAt, sectionAt } from '../course'
import { stand } from '../model'
import { Distant } from '../props/kit'
import { create } from '../state'
import type { Course, Look, SectionId, Shot, State, ThingKind } from '../types'
import { lying, type Draw, type Part } from './draw'
import { family } from './family'
import { basket, fill, flank, lining } from './flank'
import { grey } from './grey'
import { plate } from './plate'
import { ramps } from './ramps'
import { road } from './road'
import { storm } from './storm'
import { tower } from './tower'
import { trail } from './trail'

const PARTS: Record<SectionId, Part> = { grey, plate, trail, road, ramps, family, storm, tower }
const DISTANT = 17.8
const DRAWS = Object.assign({}, ...Object.values(PARTS).map((p) => p.things)) as Partial<Record<ThingKind, Draw>>

interface Piece { from: number; to: number; center: V3; half: V3; hidden: number; wagon: boolean }

// Once the wagon has left the picture, keep its tall roof out of the tower silhouette.
const behindTower = (shot: Shot, x: number) => x > 224 && shot.size < 24 && shot.fit > 0.5

/** Project the bounding box on the two screen axes. Keep a margin for shadows cast into the picture. */
function visible({ vp, eye, aim, size }: Shot, [x, y, z]: V3, [w, h, d]: V3, hidden = Infinity) {
  // On the lower turns the solid core hides the rear arc. The overhanging road needs a wider margin.
  if (x * eye[0] + z * eye[2] < -hidden) return false
  for (let i = 0; i < 2; i++) {
    const a = vp[i], b = vp[4 + i], c = vp[8 + i]
    const span = Math.abs(a) * w + Math.abs(b) * h + Math.abs(c) * d
    if (Math.abs(a * x + b * y + c * z + vp[12 + i]) > 1.07 + span) return false
  }
  const far = (aim[0] - x) * eye[0] + (aim[1] - y) * eye[1] + (aim[2] - z) * eye[2]
  return far < size * 1.75 + Math.abs(eye[0]) * w + Math.abs(eye[1]) * h + Math.abs(eye[2]) * d
}

// Mark the wagon and tower separately. When seen through the other turn they take the blue of the distance.
function depth(m: Sink, first: number, x: number) {
  const offset = x >= 236 ? 40 : x >= 205 && x < 214 ? 20 : 0
  if (offset) for (let i = first + 9; i < m.n; i += FLOATS) m.data[i] += offset
}

function* build(c: Course) {
  const mesh = new Sink()
  if (c.id !== 'test') mesh.room(82000 * 3)
  const far = new Distant()
  const near: Piece[] = [], wide: Piece[] = []
  const moving: ((m: Sink, over: Sink, s: State, look: Look, shot: Shot) => void)[] = []
  let m = mesh, pieces = near
  const blank = create({ course: c.id })
  const cut = (make: () => void, hidden = Infinity, wagon = false) => {
    const from = m.n
    const offset = m === mesh ? 0 : mesh.n
    make()
    if (m.n === from) return
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (let i = from; i < m.n; i += FLOATS) for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], m.data[i + k])
      high[k] = Math.max(high[k], m.data[i + k])
    }
    const center = (k: number) => (low[k] + high[k]) / 2
    const half = (k: number) => (high[k] - low[k]) / 2
    pieces.push({ from: (from + offset) / FLOATS, to: (m.n + offset) / FLOATS,
      center: [center(0), center(1), center(2)],
      half: [half(0), half(1), half(2)], hidden, wagon })
  }
  function* assemble() {
    if (c.id !== 'test') {
      cut(() => basket(m))
      yield
      for (let i = 0; i < 16; i += 2) cut(() => fill(m, i), 5)
      cut(() => { for (let x = -6; x < 236; x++) lining(m, c, x) })
      for (let a = -6; a < 236; a += 3) {
        cut(() => {
          for (let x = a; x < a + 3; x++) flank(m, c, x, sectionAt(c, x).id)
        }, a < 182 ? 1.2 : Infinity)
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
      }, c.id !== 'test' && left < 165 ? 6 : Infinity)
      yield
    }
    for (const { id, from } of c.sections) if (from < c.built) cut(() => PARTS[id].set?.(m, c))
    for (const [n, t] of c.things.entries()) {
      const d = DRAWS[t.kind]
      if (!d || t.x >= c.built) continue
      const x = t.x + t.long / 2
      const f = lying(c, x, 0, t.z)
      if (d.still) {
        cut(() => {
          const first = m.n
          d.draw(m, f, t, blank.things[n], blank, {})
          depth(m, first, t.x)
        }, t.x < 160 ? 6 : Infinity, t.kind === 'wagon')
        yield
        continue
      }
      if (m === far) continue
      const hidden = t.kind === 'ducks' || t.kind === 'dog' ? 2.4 : t.x < 165 ? 5 : Infinity
      const h = t.kind === 'grandma' ? 7 : t.kind === 'canvas' ? -2 : 1
      const center = stand(c, x, h, t.z).o
      const r = Math.max(2.3, t.long / 2 + 1)
      const half: V3 = [r, 3.4, r]
      moving.push((into, over, s, look, shot) => {
        const l = s.things[n]
        if (away(s, t.kind)) return
        if ((t.kind === 'grandma' || t.kind === 'dog') && behindTower(shot, shot.where)) return
        if (t.kind !== 'suitcase' && !l.vy && !visible(shot, center, half, hidden)) return
        if (t.kind === 'suitcase' && (l.gone || Math.abs(t.x + l.x - s.x) > 33 && shot.size < 22)) return
        const first = into.n
        d.draw(into, f, t, l, s, look, shot.size > DISTANT)
        depth(into, first, t.x)
        d.over?.(over, f, t, l, s)
      })
    }
  }
  yield* assemble()
  if (c.id !== 'test') {
    m = far
    pieces = wide
    yield* assemble()
    mesh.room(far.n / FLOATS)
    mesh.data.set(far.data.subarray(0, far.n), mesh.n)
    mesh.n += far.n
  }
  return {
    mesh,
    seen(shot: Shot, x = 0): [number, number][] {
      const runs: [number, number][] = []
      for (const p of shot.size > DISTANT && wide.length ? wide : near) {
        if (p.wagon && behindTower(shot, x)) continue
        if (!visible(shot, p.center, p.half, p.hidden)) continue
        const last = runs[runs.length - 1]
        if (last && last[1] === p.from) last[1] = p.to
        else runs.push([p.from, p.to])
      }
      return runs
    },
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
