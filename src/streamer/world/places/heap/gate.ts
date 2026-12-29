import { turned } from '../../../deadwatch/ending/mesh'
import { bot as climbBot } from '../../../roll/bot'
import { BUGS, WORKING } from '../../../roll/bugs'
import { courseOf } from '../../../roll/course'
import { startAt, step as climbStep } from '../../../roll/engine'
import { free } from '../../../roll/menu'
import { point } from '../../../roll/model'
import { pennant } from '../../../roll/toys'
import type { State as Climb } from '../../../roll/types'
import { newWheel } from '../../ride/state'
import { say } from '../../ride'
import type { Actor, Input, State, V3 } from '../../types'
import { notYet, stuck } from './ring'
import { bear, bearing, CLIMB, RAMP, RING } from './shape'

// The way into the climb of roll/ and out of it: a roll of sticky tape on the ramp. He rolls through it, his hats stay on it,
// and in its hole the picture closes round his face and opens on the same face from the side. The climb runs here as it runs
// everywhere, with a state of its own; the island only holds its breath.

const ahead: V3 = [Math.cos(RING.yaw), 0, -Math.sin(RING.yaw)]

/** Ticks the iris takes to close, stays shut, and opens. */
export const IRIS = { close: 21, dark: 6, open: 21 }
/** How fast he comes into the climb, and out of it again. */
const PACE = 3.5
/** Ticks he holds S at the foot of the climb until he is out; and ticks after the button until the island opens. */
const LEAVES = 24, LOOKS = 150
/** Ticks between two hats that come back onto him. */
export const HATS = 9

/** The beta's end. */
export const FLAG: V3 = [-0.5, 40, 30.6]

export type Way = 'in' | 'out' | 'top'
export interface Gate {
  climb: Climb | null
  iris: { to: Way; tick: number } | null
  /** How far past the ring he was a tick ago, in metres. */
  past: number
  /** What sticks to the tape, in the order in which it got there, and since when. */
  hats: string[]
  stuck: number
  /** They come back: since when, and whether they have to fly up to the top for it. */
  back: { tick: number; up: boolean } | null
  /** Ticks he has pulled backwards at the foot of the climb. */
  backs: number
  /** Moments of the climb that are told. */
  told: number
  /** The beta: a sheet of paper is stretched over it; the tick at which he last rolled into it; and the one at which he got to the little
   * flag, 0 before. */
  shut: boolean
  drum: number
  flag: number
  /** The tick at which he last stood on the top. */
  top: number | null
  /** The farthest he has been in the climb he is in, in its metres. */
  far?: number
}
export const GATE = 'heap.gate'
export const gateOf = (s: State): Gate | undefined => s.cast[GATE] as Gate | undefined
/** The climb he is in, if he is in it. */
export const climbOf = (s: State): Climb | null => gateOf(s)?.climb ?? null
/** The climb fills the picture: from the dark of one iris to the dark of the next. */
export const covers = (s: State): boolean => climbOf(s) !== null
/** The bugs one sees in the climb now, for whoever plays this map (Game.showing); and the hands of its bot. */
export const climbShows = (s: State): readonly string[] => {
  const c = climbOf(s)
  return c ? c.bugs.filter((b) => BUGS[b].seen(c)) : []
}
export const climbKeys = (s: State): Input => {
  const c = climbOf(s)
  return c ? climbBot(c) : {}
}

const begin = (): Gate => ({ climb: null, iris: null, past: 0, hats: [], stuck: 0, back: null, backs: 0, told: 0, shut: false, drum: -1000, flag: 0, top: null })
/** For a game whose climb is not there yet: `not yet`. To be called as it begins. */
export const shut = (s: State): void => void (s.cast[GATE] = { ...begin(), shut: true })

/** Where each part of the climb begins, in its metres: there he goes on in the next playtest. A newcomer rolled for a minute to the same gap again after each Esc,
 * and after midnight (2026-12-29). */
export const PARTS = [0, 32, 70, 120, 183, 217.6, 237] as const
/** Which of them he has got to, 0 for the first. */
export const partOf = (s: State): number => {
  const g = gateOf(s)
  return g?.climb ? PARTS.filter((x) => (g.far ?? 0) >= x).length - 1 : 0
}
/** In the climb already, at the beginning of one of its parts. */
export function climbFrom(s: State, part: number): void {
  const me = (s.cast[GATE] ??= begin()) as Gate
  change(me, s, 'in', PARTS[Math.min(PARTS.length - 1, part)])
}

/** Where he stands on the island while he climbs. */
function stand(s: State, c: Climb): void {
  const course = courseOf(c)
  const [x, y, z] = point(course, c.x, c.height, c.z)
  s.ride.at = [x, CLIMB + y, z]
  s.ride.yaw = course.shape.bearing(c.x)
  s.ride.v = c.speed
}

/** The top of the button, and the way he looks when he comes out on it: west, where the pad has no edge. */
export const TOP: V3 = (() => {
  const c = startAt({ course: 'full' }, 0)
  const [x, , z] = point(courseOf(c), 257, 0)
  return [x, CLIMB + 26.55, z]
})()

const set = (s: State, at: V3, yaw: number, v: number): void => {
  s.fall = s.rail = null
  const { radius, whole } = s.ride as { radius: number; whole?: boolean }
  s.ride = { ...newWheel({ at, yaw }), radius, v, ...(whole ? { whole } : null) }
}

/** In the dark: from the one picture into the other. */
function change(me: Gate, s: State, to: Way, from = 0): void {
  if (to === 'in') {
    me.climb = startAt({ course: 'full', seed: s.seed + s.tick, bugs: WORKING.filter((b) => s.bugs.includes(b)) }, from)
    me.far = from
    if (!from) me.climb.speed = PACE
    me.told = me.climb.moments.length
    me.backs = 0
    s.fall = s.rail = null
    s.held = GATE
    return stand(s, me.climb)
  }
  me.climb = null
  s.held = null
  me.back = { tick: s.tick + IRIS.dark + IRIS.open + (to === 'top' ? 30 : 0), up: to === 'top' }
  if (to === 'out') {
    const { at } = RING
    return set(s, [at[0] + ahead[0] * 2.4, at[1] + 0.45, at[2] + ahead[2] * 2.4], RING.yaw + Math.PI, PACE)
  }
  me.top = s.tick
  set(s, TOP, Math.PI, 0)
  say(s, 'top', 5, TOP)
}

/** What happens in there is told outside: a fall with the metres of it as its power. */
function tell(me: Gate, s: State, c: Climb): void {
  for (; me.told < c.moments.length; me.told++) {
    const m = c.moments[me.told]!
    const f = m.kind === 'fall' ? c.falls.at(-1) : undefined
    if (f) say(s, 'climb', m.weight, s.ride.at, Math.max(f.drop, f.deep), 'fall')
    else if (m.weight > 1) say(s, 'climb', m.weight, s.ride.at, m.power, m.kind)
  }
}

export const gate: Actor<Gate> = {
  id: GATE, at: RING.at, wakes: 1e9, seen: 90, begin,
  step(me, s) {
    const c = me.climb
    if (c) {
      // Who has found this one is out of it (builds/mouse.ts does the same).
      if (!s.bugs.includes('pauseSoftlock')) free(c)
      climbStep(c, { drive: s.input.drive, lean: s.input.lean, jump: s.input.jump })
      stand(s, c)
      me.far = Math.max(me.far ?? 0, c.x)
      tell(me, s, c)
      me.backs = c.x <= 0.01 && s.input.drive < 0 && !c.fall && !c.menu ? me.backs + 1 : 0
      if (!me.iris && me.backs >= LEAVES) me.iris = { to: 'out', tick: s.tick }
      if (!me.iris && c.goal && c.tick - c.goalTick! > LOOKS) me.iris = { to: 'top', tick: s.tick }
    }
    if (me.iris) {
      const age = s.tick - me.iris.tick
      if (age === IRIS.close) change(me, s, me.iris.to)
      if (age >= IRIS.close + IRIS.dark + IRIS.open) me.iris = null
    }
    returns(me, s)
    if (me.climb || s.ride.kind !== 'wheel') return
    // Nobody belongs into the basket but through the gate: whoever has got in at its foot is set down beside it.
    const [x, y, z] = s.ride.at
    if (!s.held && !s.fall && y > 38 && y < 44.3 && Math.hypot(x, z) < 18.6) {
      const b = bearing(x, z)
      s.ride.at = bear(b, 25.5, y + 0.3)
      s.ride.yaw = (b * Math.PI) / 180
    }
    const [dx, dy, dz] = [s.ride.at[0] - RING.at[0], s.ride.at[1] - RING.at[1], s.ride.at[2] - RING.at[2]]
    const past = dx * ahead[0] + dz * ahead[2]
    const beside = Math.abs(dz * ahead[0] - dx * ahead[2])
    const was = me.past
    me.past = past
    // Through the ring; or he has got to the climb some other way.
    const through = was < 0 && past >= 0 && past < 3 && beside < RING.hole && dy > -1 && dy < 5
    const foot = RAMP.at(-1)!
    const there = Math.hypot(s.ride.at[0] - foot[0], s.ride.at[2] - foot[2]) < 2.5 && Math.abs(s.ride.at[1] - foot[1]) < 2
    if (me.shut) return closed(me, s, through)
    if (me.iris || !(through || there)) return
    me.iris = { to: 'in', tick: s.tick }
    say(s, 'tape', 3, RING.at)
    if (s.hats.length) {
      me.hats.push(...s.hats)
      me.stuck = s.tick
      Object.assign(s, { hats: [], sway: [], swayV: [] })
    }
  },
  draw(me, sink, s) {
    stuck(sink, me, s)
    if (!me.shut) return
    notYet(sink, me, s)
    const up = me.flag ? Math.min(1, (s.tick - me.flag) / 12) : 0
    pennant(sink, turned(FLAG, -0.4), true, s.tick / 14, up * (1 + 0.12 * Math.sin(up * Math.PI)))
  },
}

/** The beta. Into the paper: a drum, and back he goes. The way ends at a little flag, beside the till roll. */
function closed(me: Gate, s: State, through: boolean): void {
  const r = s.ride
  if (through) {
    me.drum = s.tick
    r.at = [r.at[0] - ahead[0] * 0.6, r.at[1], r.at[2] - ahead[2] * 0.6]
    me.past -= 0.6
    r.v = -Math.max(5, Math.abs(r.v) * 0.8)
    say(s, 'drum', 4, r.at)
  }
  if (me.flag || Math.hypot(r.at[0] - FLAG[0], r.at[2] - FLAG[2]) > 3.4 || Math.abs(r.at[1] - FLAG[1]) > 3) return
  me.flag = s.tick
  say(s, 'flag', 5, FLAG)
}

/** His hats come back onto him, one after the other. */
function returns(me: Gate, s: State): void {
  if (!me.back || s.fall) return
  const age = s.tick - me.back.tick
  if (age < 0 || age % HATS) return
  const hat = me.hats.shift()
  if (hat) {
    s.hats.push(hat)
    s.sway.push([0, 0])
    s.swayV.push([0, 0])
    return say(s, 'plop', 2, s.ride.at, 1, hat)
  }
  me.back = null
}
