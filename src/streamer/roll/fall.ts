import { along, BEHIND, dips, plan, wet } from './arcs'
import { courseOf, floor, sectionAt } from './course'
import { perch } from './model'
import { dice, dt, record } from './state'
import { bowl, clear, judge } from './things'
import { T } from './tuning'
import type { Catcher, Course, Fall, FallKind, Section, State } from './types'

export { along }

// Falling is the show. All of it is worked out when it begins (arcs.ts), in the Heap's own space: he hangs there a moment,
// comes down on something that throws him up again, sits on the way lower down, and the cheese comes after him and takes him
// along. This says when he falls, where to, and what it does to him.

const catchers: Record<Section['id'], Catcher> = {
  grey: 'void', plate: 'floor', trail: 'ox', road: 'tyres', ramps: 'spring', family: 'mattress', storm: 'umbrella',
  tower: 'grandma',
}
/** The nearest place to `to` where one can stand up in peace: not at an edge, nor on a car. Who has crossed a gap has
 * crossed it, and so has his cheese. */
function rest(c: Course, from: number, to: number) {
  const room = BEHIND + 1.1
  let x = Math.max(0, to)
  for (const g of c.gaps) if (x > g.from - 6.5 && x < g.to + room) x = from > g.to ? g.to + room : g.from - 8
  for (const t of c.things) {
    if (t.kind !== 'car' && t.kind !== 'bar' && t.kind !== 'wagon') continue
    const end = t.x + t.long
    if (x > t.x - 2.5 && x < end + 1.6) x = from > end + 0.5 && t.kind !== 'wagon' ? end + 1.6 : t.x - 3.2
  }
  return Math.max(0, x)
}

/** Off he goes. */
export function begin(s: State, kind: FallKind, wanted?: Catcher) {
  const c = courseOf(s)
  const side = Math.sign(s.lean || s.z || 1) as 1 | -1
  const here = sectionAt(c, s.x)
  const gap = wanted !== undefined
  const by: Catcher = kind === 'drop' ? 'car' : kind !== 'slip' ? 'canvas'
    : side < 0 && !gap && here.id !== 'plate' && here.id !== 'grey' && here.id !== 'tower' ? 'junk' : wanted ?? catchers[here.id]
  const far = kind === 'drop' ? T.drop : T.well
  const to = by === 'floor' ? s.x : kind === 'up' ? T.well
    : rest(c, s.x, kind === 'slip' ? s.x - T.slip.back - dice(s) * T.slip.more : s.x - s.feel.cost * (s.x - far))
  const onHead = kind !== 'up' && by !== 'floor' && dice(s) < 1 / 3
  const f: Fall = { kind, by, side, onHead, from: s.x, to, time: 0, last: 0, hang: 0, hit: 0, leaves: 0, seat: 0, scoop: 0, drop: 0, deep: 0,
    mouse: [], wheel: [] }
  plan(c, s, f)
  s.fall = f
  if (kind !== 'up') {
    s.falls.push({ tick: s.tick, kind, by, from: f.from, to, drop: f.drop, deep: f.deep })
    record(s, 'fall', kind === 'slip' ? 2 : kind === 'drop' || s.x < 160 ? 4 : 5, f.deep / 24)
    judge(s, true)
    s.hat = false
  }
  s.speed = s.vy = s.charge = s.air = 0
  s.peril = s.jumping = s.boost = false
  s.wait = s.gust = null
  s.odd.moon = false
  s.odd.flat = s.odd.stood = s.odd.twist = 0
  s.odd.birds = Math.min(1, s.odd.birds)
}

/** One tick of it. */
export function falling(s: State) {
  const f = s.fall!
  const c = courseOf(s)
  const before = f.time
  f.time += dt
  const now = (at: number) => before < at && f.time >= at
  // His height is that of the way under his wheel; until something catches him his feet are still the wheel higher.
  const wheel = f.kind === 'up' ? 0 : perch(0).up * s.radius
  s.height = along(f.mouse, f.time).up - (f.time < f.hit ? wheel * (1 - f.time / f.hit) : f.by === 'void' ? wheel : 0)
  // Out of the river the ox has him only when he comes up.
  const river = wet(c, f) ? dips(c, f) : null
  if (river && now(river.into)) record(s, 'splash', 1, 1)
  if (now(river ? river.out : f.hit)) record(s, f.by === 'canvas' ? 'boing' : f.by === 'car' ? 'honk' : f.by === 'junk' ? 'bonk' : 'land', 1, 1)
  if (now(f.hit)) c.things.forEach((t, i) => {
    if (t.kind === f.by) s.things[i].hit = s.tick
  })
  if (now(f.seat)) bowl(s, f.to - BEHIND - 1.5, f.to + 1.5)
  if (s.radius < 1 && f.time >= f.scoop) {
    s.radius = 1
    record(s, 'pop', 1, 1)
  }
  if (f.time < f.last) return
  if (f.onHead || f.deep > 10) s.dents++
  s.fall = null
  s.x = f.to
  s.z = s.lean = s.omega = 0
  s.height = floor(c, f.to)
  s.on = -1
  s.speed = f.by === 'floor' ? 1.2 : 2.2
  s.landed = s.reset = s.tick
  s.angle = s.x + T.phase
  clear(s)
}
