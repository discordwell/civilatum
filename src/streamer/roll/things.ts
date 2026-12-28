import { courseOf, gapAt, ground, slope } from './course'
import { along, clamp, ease } from './math'
import { dice, dt, NEVER, record, slow } from './state'
import { T } from './tuning'
import type { Course, Live, State, Thing } from './types'

// What stands on the way, and what it does to him.

/** What carries a wheel at x, z whose foot is at this height: the highest top it can still roll up. */
export interface Stand { y: number; on: number }
/** The boards of the tower give under the wheel, most in their middle. */
const give = (t: Thing, x: number) => 0.13 * ease(Math.min(x - t.x, t.x + t.long - x) / 1.2)

/** And a plank a good deal more, the longer it is: this far under the wheel at x, along its whole length. */
export function bend(t: Thing, x: number, wheel: number) {
  const [u, v] = [(x - t.x) / t.long, (wheel - t.x) / t.long]
  if (v <= 0 || v >= 1) return 0
  return 0.016 * t.long * Math.sin(Math.PI * v) * Math.sin(Math.PI * clamp(u < v ? (u / v) * 0.5 : 1 - ((1 - u) / (1 - v)) * 0.5))
}

const covers = (t: Thing, x: number, z: number) =>
  x >= t.x && x <= t.x + t.long && Math.abs(z - t.z) <= t.wide

/** 'wall' when something stands up in front of it. */
export function standing(s: State, x: number, z: number, foot: number): Stand | 'wall' | null {
  const c = courseOf(s)
  let best: Stand | null = null
  let wall = false
  const offer = (y: number, on: number, thin = false) => {
    if (y > foot + T.climb) wall ||= !thin
    else if (!best || y > best.y) best = { y, on }
  }
  if (!gapAt(c, x)) offer(ground(c, x, z), -1)
  c.things.forEach((t, i) => {
    if (!covers(t, x, z)) return
    if (t.tops) offer(ground(c, x, z) + along(t.tops, x - t.x) - (t.kind === 'plank' ? bend(t, x, x) : 0), i, t.kind === 'rail')
    else if (t.kind === 'board' && best) best = { y: best.y - give(t, x), on: i }
  })
  return wall ? 'wall' : best
}

/** The front of the wheel is against the end of something it cannot roll up. */
export function blocked(s: State, x: number, z: number) {
  const c = courseOf(s)
  const front = x + Math.sign(s.speed) * T.front
  if (c.steps.some(([at, y]) => at > x && at < front && y > s.height + T.climb)) return true
  return c.things.some((t, i) => {
    if (!t.tops || i === s.on || t.kind === 'rail' || !covers(t, front, z) || covers(t, x, z)) return false
    const end = s.speed > 0 ? t.tops[0] : t.tops[t.tops.length - 1]
    return ground(c, front, z) + end[1] > s.height + T.climb
  })
}

/** The roof over him, in metres of room for his helmet. */
export function room(c: Course, x: number, height: number) {
  const t = c.things.find((k) => k.roof && x > k.x && x < k.x + k.roof[1])
  return t ? ground(c, x) + t.roof![0] - 3.5 - height : Infinity
}

/** The wheel has come down on it, or rolled onto it. */
export function touch(s: State, on: number, power: number) {
  if (on < 0) return
  const kind = courseOf(s).things[on].kind
  s.things[on].hit = s.tick
  if (kind === 'car') record(s, 'honk', 1, power)
  if (kind === 'rail') record(s, 'rail', 1, power)
}

/** Marks from the three ducks. For a fall they are either very strict or delighted. */
export function judge(s: State, fell: boolean) {
  const c = courseOf(s)
  if (!c.things.some((t) => t.kind === 'ducks' && Math.abs(t.x - s.x) < 22)) return
  const mark = () => fell ? (dice(s) < 0.75 ? 1 + Math.floor(dice(s) * 3) : 10) : (s.boost ? 8 : 5) + Math.floor(dice(s) * 3)
  s.jury = { tick: s.tick, marks: [mark(), mark(), mark()] }
}

/** A cone flies, to the side the push came from. */
function kick(s: State, l: Live, speed: number, side: number) {
  l.hit = s.tick
  Object.assign(l, { vx: speed, vy: 5 + dice(s) * 3, vz: -side * (1 + dice(s) * 2), va: 9 - dice(s) * 18 })
}
/** He sits down among the cones, and the cheese comes down behind him: what stood there flies. */
export function bowl(s: State, from: number, to: number) {
  courseOf(s).things.forEach((t, i) => {
    const l = s.things[i]
    if (t.kind !== 'cone' || l.gone || l.vy || t.x < from || t.x > to) return
    kick(s, l, 1 + dice(s) * 2, t.z < 0 ? 1 : -1)
    record(s, 'cone', 1, 0.6)
  })
}

/** MOUSE GAME (1): the goal is afraid of him. It waits right after the gap and hops off as he comes near, twice; then there
 * is no way left to go. */
function cube(s: State, t: Thing, l: Live) {
  if (l.vy) {
    l.vy -= T.gravity * dt
    l.x += l.vx * dt
    l.y += l.vy * dt
    l.a += l.va * dt
    if (l.y > 0) return
    Object.assign(l, { hit: s.tick, x: T.cube.at.find((x) => Math.abs(x - l.x) < 1), y: 0, a: 0, vx: 0, vy: 0, va: 0 })
    record(s, 'land', 1, 0.5)
  } else if (l.x < 0 && !s.fall && t.x + l.x - s.x < T.cube.near) {
    const { at, hop } = T.cube
    const next = at.find((x) => x > l.x)!
    Object.assign(l, { hit: s.tick, vx: (next - l.x) / hop, vy: (T.gravity * hop) / 2, va: -Math.PI / 2 / hop })
  }
}

/** Everything that moves by itself or by a touch. True when it took the wheel away from him. */
export function act(s: State): boolean {
  const c = courseOf(s)
  const over = s.height - ground(c, s.x, s.z)
  let lost = false
  s.clock += dt * slow(s)
  c.things.forEach((t, i) => {
    const l = s.things[i]
    if (t.kind === 'cone') {
      if (l.vy) {
        l.vy -= T.gravity * dt
        l.x += l.vx * dt
        l.y += l.vy * dt
        l.z += l.vz * dt
        l.a += l.va * dt
        if (l.y < -9) Object.assign(l, { gone: true, vy: 0 })
      } else if (!l.gone && !s.fall && Math.abs(t.x - s.x) < 0.75 && Math.abs(t.z - s.z) < 0.85 && over < 0.8) {
        const push = Math.sign(s.z - t.z || 1)
        s.omega += push * T.cone * clamp(Math.abs(s.speed) / 3)
        s.speed *= 0.9
        record(s, 'cone', 1, clamp(Math.abs(s.speed) / 5))
        if (!s.hat && dice(s) < T.hat) Object.assign(l, { gone: true, hit: s.tick }), s.hat = true
        else kick(s, l, s.speed * 1.2 + 1, push)
      }
    } else if (t.kind === 'cube') cube(s, t, l)
    else if (t.kind === 'suitcase') lost = suitcase(s, t, i, over) || lost
    else if (t.kind === 'gust' && !s.fall) {
      const last = l.hit === NEVER || l.hit < s.reset
      // He has got up and is rolling before the next one comes.
      if (last && s.x > t.x && s.x < t.x + t.long && s.speed > 1 && s.tick - s.reset > 50) {
        l.hit = s.tick
        // The seed says which side the first comes from; the second comes from the other.
        const first = s.seed % 2 ? 1 : -1
        s.gust = { tick: s.tick, side: c.things.findIndex((k) => k.kind === 'gust') === i ? first : -first as 1 | -1 }
      }
    }
  })
  if (s.gust) {
    const age = (s.tick - s.gust.tick) * dt
    if (Math.abs(age - T.gust.warn) < dt / 2) record(s, 'gust', 1, 1)
    if (age > T.gust.warn + T.gust.blow) s.gust = null
  }
  return lost
}

/** How hard the wind pushes now, + outwards. It can be seen coming: the rain slants first. */
export function wind(s: State) {
  if (!s.gust) return 0
  const age = (s.tick - s.gust.tick) * dt - T.gust.warn
  const { hard = 1 } = courseOf(s).things.find((t, i) => t.kind === 'gust' && s.things[i].hit === s.gust!.tick) ?? {}
  return age < 0 ? 0 : s.gust.side * hard * T.gust.push * ease(age / 0.12) * ease((T.gust.blow - age) / 0.12)
}

const counted = new Map<Course, { first: number; count: number }>()
function casesOf(c: Course) {
  let k = counted.get(c)
  if (!k) counted.set(c, (k = { first: c.things.findIndex((t) => t.kind === 'suitcase'),
    count: c.things.filter((t) => t.kind === 'suitcase').length }))
  return k
}

/** The cases slide down the way in turn, each on its own line, and go over the edge at the bottom. */
function suitcase(s: State, t: Thing, i: number, over: number) {
  const c = courseOf(s)
  const l = s.things[i]
  const { first, count } = casesOf(c)
  const n = i - first
  const round = T.cases.every * count
  const clock = s.clock + n * T.cases.every + (s.seed % 7) * 0.6
  const age = clock % round
  const before = l.x
  l.x = -age * T.cases.speed
  if (l.x > before) {
    // A new one comes out, but not into the face of whoever is nearly at the wagon.
    const line = Math.floor(clock / round) * 5 + n * 3 + s.seed
    Object.assign(l, { gone: Math.abs(t.x - s.x) < 9, hit: NEVER, y: 0, vy: 0, a: 0, z: [-0.75, 0.7, 0, 0.9][((line % 4) + 4) % 4] })
  }
  const x = t.x + l.x
  if (l.vy) {
    l.vy -= T.gravity * dt
    l.y += l.vy * dt
    l.a += l.va * dt
    l.z += l.vz * dt
  }
  // At the foot of the slope it goes over the edge.
  if (x < T.cases.from && !l.vy) Object.assign(l, { vy: 3.4, vz: 3.2, va: 6 })
  if (l.y < -9) l.gone = true
  if (l.gone || s.fall || l.hit !== NEVER || Math.abs(x - s.x) > 0.95 || over > 0.72) return false
  const off = s.z - l.z
  if (Math.abs(off) > 1.1) return false
  l.hit = s.tick
  record(s, 'case', 1, 1)
  // Whoever stands, or has let go of the keys, is left alone: it hops over his head.
  if (Math.abs(s.speed) < 1 || s.still > 0.2) {
    Object.assign(l, { vy: 9.5, va: 7, vz: 0 })
    return false
  }
  // It takes half the wheel's way and a good part of his balance; whoever leaned already is gone.
  const side = Math.sign(off + s.lean || 1)
  const full = Math.abs(off) < 0.72
  s.omega += side * (full ? T.cases.shove : T.cases.graze)
  if (full) s.speed *= 0.5
  Object.assign(l, full ? { vy: 6, va: 5, vz: -1.5 * side } : { va: -4 * side })
  return full && Math.abs(s.lean) > T.danger
}

/** After a fall nothing lies in wait where he comes back. */
export function clear(s: State) {
  const c = courseOf(s)
  c.things.forEach((t, i) => {
    const l = s.things[i]
    if (t.kind === 'suitcase' && Math.abs(t.x + l.x - s.x - 5) < 7) l.gone = true
  })
}

/** The way drops away here and the wheel gathers speed by itself. */
export const runsDown = (s: State) => !s.air && s.speed > 0.6 && slope(courseOf(s), s.x) < T.steep && s.on < 0
