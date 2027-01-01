import { bot as climbBot } from '../../../roll/bot'
import { BUGS, WORKING } from '../../../roll/bugs'
import { courseOf, floor, slope } from '../../../roll/course'
import { startAt, step as climbStep } from '../../../roll/engine'
import { free } from '../../../roll/menu'
import { point } from '../../../roll/model'
import { wrap } from '../../../roll/math'
import { T } from '../../../roll/tuning'
import type { State as Climb } from '../../../roll/types'
import { newWheel } from '../../ride/state'
import { comeBack } from '../../isle/lift'
import { towerOf } from '../../isle/tower'
import { say } from '../../ride'
import type { Actor, Input, State, V3, Wheel, World } from '../../types'
import { add, clamp, mix3, smooth, sub, unit } from '../../../deadwatch/ending/mesh'
import { notYet, stripAt, taped } from './ring'
import { onTrack, trackOf, type Track } from './ball'
import { bear, bearing, CLIMB, RAMP, RING } from './shape'

// The way into the climb of roll/ and out of it: a roll of sticky tape on the ramp. He rolls through it, his hats stay on it, and on he goes through the wires of the
// basket to the foot of the climb, while the eye swings round to his side (inside.ts). The climb runs here as it runs everywhere, with a state of its own, and is seen where it
// stands; the island only holds its breath.

const ahead: V3 = [Math.cos(RING.yaw), 0, -Math.sin(RING.yaw)]

/** How fast he comes into the climb, and out of it again; and in between. */
const PACE = 3.5, FAST = 11.5
/** Ticks after which the first hat lets go: outside the gate, and up on the top. */
const LETS = { out: 21, top: 57 }
/** Ticks he holds S at the foot of the climb until he is out; and ticks after the button until the island opens. */
const LEAVES = 24, LOOKS = 150
/** Ticks in which he rolls from where the climb has stopped him onto the middle of the button, and comes down from his dance. */
export const SETTLES = 40
/** Metres from the button at which nobody can see any more whether they are awake in there. */
const FAR = 90
/** Where in the climb its storm waits for the next one. */
const STORM = 213.8
/** Ticks between two hats that come back onto him. */
export const HATS = 9
/** Ticks for which the tape gives before his hats come off his head; and how fast he is at the end of that, and as it lets him go. */
export const GIVES = 22, PULLED = 2.4, LETS_GO = 6.5
/** Ticks in which whoever rides along comes down onto it. */
const SITS = 16

export type Way = 'in' | 'out' | 'top'
export interface Gate {
  climb: Climb | null
  /** The one he has come out of, as he has left it. They stay awake in there until he is far away. */
  left?: Climb | null
  /** How far the button on the top is pressed, 0 to 1. */
  down?: number
  /** He is on his way from the ring to the foot of the climb, or back: how many metres of it he has behind him, how fast he goes, how far beside it he began, and by how
   * much more his cheese turns in a metre, so that its gap is where the climb begins with it. */
  glide?: { to: 'in' | 'out'; d: number; v: number; off: V3; more?: number; /** Ticks since. */ age?: number } | null
  /** Just out at the top: from where he settles onto the middle of the button. */
  settles?: { at: V3; yaw: number; turn: number } | null
  /** Runs saved before 2026-12-30 may stand in the middle of the picture that used to close here. */
  iris?: { to: Way; tick: number } | null
  /** How far past the ring he was a tick ago, in metres. */
  past: number
  /** What sticks to the tape, in the order in which it got there, and since when. */
  hats: string[]
  stuck: number
  /** How high over him each of them was then, and whoever sat on top of them all: from there they come down onto the tape. */
  came?: V3[]
  /** They come back: since when, and whether they have to fly up to the top for it. */
  back: { tick: number; up: boolean } | null
  /** Ticks he has pulled backwards at the foot of the climb. */
  backs: number
  /** Moments of the climb that are told. */
  told: number
  /** The beta: a sheet of paper is stretched over it, and the tick at which he last rolled into it. The way ends there (games/bigCheese/rules.ts). */
  shut: boolean
  drum: number
  /** The tick at which he last stood on the top. */
  top: number | null
  /** The farthest he has been in the climb he is in, in its metres. */
  far?: number
}
export const GATE = 'heap.gate'
export const gateOf = (s: State): Gate | undefined => s.cast[GATE] as Gate | undefined
/** The climb he is in, if he is in it. */
export const climbOf = (s: State): Climb | null => gateOf(s)?.climb ?? null
/** The bugs one sees in the climb now, for whoever plays this map (Game.showing); and the hands of its bot. */
export const climbShows = (s: State): readonly string[] => {
  const c = climbOf(s)
  return c ? c.bugs.filter((b) => BUGS[b].seen(c)) : []
}
export const climbKeys = (s: State): Input => {
  const c = climbOf(s)
  return c ? climbBot(c) : {}
}

const begin = (): Gate => ({ climb: null, past: 0, hats: [], stuck: 0, back: null, backs: 0, told: 0, shut: false, drum: -1000, top: null })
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
  enters(me, s, PARTS[Math.min(PARTS.length - 1, part)])
}

/** Where he stands on the island while he climbs. */
function stand(s: State, c: Climb): void {
  const course = courseOf(c)
  const [x, y, z] = point(course, c.x, c.height, c.z)
  s.ride.at = [x, CLIMB + y, z]
  s.ride.yaw = course.shape.bearing(c.x)
  s.ride.v = c.speed
}

/** He is in the climb, wherever somebody else has got to with it: for the page that shows it alone (roll/view.tsx). */
export function climbing(s: State, c: Climb): void {
  const me = (s.cast[GATE] ??= begin()) as Gate
  me.climb = c
  // Nobody steps the island there, so nobody on it has begun: but the button is a part of the climb.
  s.cast['heap.button'] ??= 0
  s.held = GATE
  s.tick = c.tick
  stand(s, c)
}

/** How long the climb is, in its metres. */
export const CLIMBS = 257
/** The top of the button, and the way he looks when he comes out on it: west, where the pad has no edge. */
export const TOP: V3 = (() => {
  const c = startAt({ course: 'full' }, 0)
  const [x, , z] = point(courseOf(c), CLIMBS, 0)
  return [x, CLIMB + 26.55, z]
})()

const set = (s: State, at: V3, yaw: number, v: number, turn = (s.ride as Wheel).turn): void => {
  s.fall = s.rail = null
  const { radius, whole } = s.ride as { radius: number; whole?: boolean }
  s.ride = { ...newWheel({ at, yaw }), radius, v, turn, ...(whole ? { whole } : null) }
}

/** From the ring to the foot of the climb: along the ramp, through the wires, and the first metres of the plate, which are level. */
const IN: Track = (() => {
  const c = courseOf({ course: 'full' })
  const near = RAMP.reduce((n, p, i) => (Math.hypot(p[0] - RING.at[0], p[2] - RING.at[2]) < Math.hypot(RAMP[n]![0] - RING.at[0], RAMP[n]![2] - RING.at[2]) ? i : n), 0)
  const plate = [-5, -4, -3, -2, -1, 0].map((x): V3 => { const [px, py, pz] = point(c, x, 0); return [px, py + CLIMB, pz] })
  return trackOf({ id: 'heap.in', points: [...RAMP.slice(near), ...plate] })
})()
/** How far the climb has the picture already, 0 to 1: the eye has to be through the ring itself first. */
export const turnedIn = (me: Gate): number => (me.climb ? 1 : me.glide ? smooth((me.glide.d - 6) / (IN.long * 0.92 - 6)) : 0)

/** How many metres he still has to the foot of the climb, or has rolled from there. */
export const fromFoot = ({ d }: NonNullable<Gate['glide']>): number => IN.long - d

/** One tick on the way in or out. */
function glides(me: Gate, s: State, g: NonNullable<Gate['glide']>): void {
  g.age = (g.age ?? 0) + 1
  const u = g.d / IN.long
  const goal = g.to === 'in' ? (u < 0.55 ? FAST : PACE + 0.4) : u < 0.3 ? PACE : FAST
  // His hats stick to the tape, and he hangs from them until it lets go of him.
  const pulls = g.to === 'in' && me.hats.length ? s.tick - me.stuck : Infinity
  if (pulls < GIVES) g.v += (PULLED - g.v) * 0.14
  else g.v += (goal - g.v) * (goal < g.v ? 0.055 : 0.04)
  if (pulls === GIVES) {
    g.v = LETS_GO
    say(s, 'zip', 3, RING.at)
  }
  if (s.stays && g.to === 'in' && me.came) s.stays = { ...stripAt(0, me, s), o: mix3(add(s.ride.at, me.came.at(-1)!), stripAt(0, me, s).o, smooth(g.age / SITS)) }
  g.d += (g.to === 'in' ? g.v : -g.v) / 60
  const from = g.to === 'in' ? 0 : IN.long, near = 1 - smooth(Math.abs(g.d - from) / 9)
  const { at, go } = onTrack(IN, Math.max(0, Math.min(IN.long, g.d)))
  const r = s.ride as Wheel
  const heading = Math.atan2(-go[2], go[0])
  // On his way out he turns round first, and until he has it rolls backwards.
  const round = Math.PI * smooth((IN.long - g.d - 0.2) / 3.4), yaw = g.to === 'in' ? heading : heading + round
  const rolls = g.v / 60 / r.radius * (g.to === 'in' ? 1 + (g.more ?? 0) * r.radius : -Math.cos(round))
  // Upright on what he rolls on: nobody else says so while he is held, and he had come in leaning as he had been at the ring.
  const up = unit(mix3(r.up, unit([-go[0] * go[1], 1 - go[1] * go[1], -go[2] * go[1]]), 0.12))
  Object.assign(r, { up, at: [at[0] + g.off[0] * near, at[1] + g.off[1] * near, at[2] + g.off[2] * near], yaw, v: g.v, lean: 0, leanV: 0, vy: 0, air: 0, turn: r.turn + rolls })
  if (g.to === 'in' ? g.d < IN.long : g.d > 2.4) return
  me.glide = null
  if (g.to === 'in') return enters(me, s)
  s.held = null
  set(s, r.at, yaw, PACE)
  me.past = 2.4
}
function glide(me: Gate, s: State, to: 'in' | 'out', d: number): void {
  const { at } = onTrack(IN, d), { radius, turn } = s.ride as Wheel, left = IN.long - d
  me.glide = { to, d, more: to === 'in' ? wrap(T.phase - turn - left / radius) / left : 0, v: Math.max(PACE, Math.min(9, Math.abs(s.ride.v))), off: to === 'in' ? [s.ride.at[0] - at[0], s.ride.at[1] - at[1], s.ride.at[2] - at[2]] : [0, 0, 0] }
  s.fall = s.rail = null
  s.held = GATE
}

/** In the climb he goes on by its rules, from this metre of it. */
function enters(me: Gate, s: State, from = 0): void {
  me.climb = startAt({ course: 'full', seed: s.seed + s.tick, bugs: WORKING.filter((b) => s.bugs.includes(b)) }, from)
  me.left = me.settles = null
  me.climb.dents = s.gear?.dents ?? 0
  me.far = from
  // As fast as he comes.
  if (!from) me.climb.speed = Math.min(PACE + 0.4, Math.abs(s.ride.v) || PACE)
  me.told = me.climb.moments.length
  me.backs = 0
  s.fall = s.rail = null
  s.held = GATE
  stand(s, me.climb)
}
function leaves(me: Gate, s: State, to: 'out' | 'top'): void {
  const c = me.climb!
  // How far his cheese has rolled, as one sees it in there (roll/rider.ts): on a slope the ground is a little further round it.
  const turn = c.angle - Math.atan(slope(courseOf(c), c.x))
  me.climb = null
  me.left = c
  // What his helmet has been through one sees out there too.
  if (c.dents) s.gear = { ...s.gear, dents: c.dents }
  if (to === 'out') {
    set(s, IN.at.at(-1)!, 0, PACE, turn)
    glide(me, s, 'out', IN.long)
    me.back = { tick: s.tick + LETS.out + Math.round((IN.long / 8) * 60), up: false }
    return
  }
  s.held = null
  me.back = { tick: s.tick + LETS.top, up: true }
  me.top = s.tick
  // Nothing about him jumps: he is where the climb had him, with the gap of his cheese where it was. A button that is not lit had come up again with him.
  me.down = s.lit === false ? 0 : 1
  const [x, y, z] = s.ride.at
  set(s, [x, y + T.button * (1 - me.down), z], wrap(s.ride.yaw), 0, turn)
  me.settles = { at: s.ride.at, yaw: s.ride.yaw, turn }
  say(s, 'top', 5, TOP)
}
/** The last half metre, and a little round to the west. Whoever rolls off meanwhile rolls off. */
function settles(me: Gate, s: State, { at, yaw, turn }: NonNullable<Gate['settles']>): void {
  const r = s.ride as Wheel, u = smooth((s.tick - me.top!) / SETTLES)
  if (u >= 1 || s.held || s.fall || Math.abs(r.v) > 0.3) me.settles = null
  if (s.held || s.fall || Math.abs(r.v) > 0.3) return
  Object.assign(r, { at: mix3(at, TOP, u), yaw: yaw + wrap(Math.PI - yaw) * u, turn: turn + (Math.hypot(TOP[0] - at[0], TOP[2] - at[2]) / r.radius) * u })
}
/** The button goes down with whoever comes down on it, and up again behind him. */
function gives(me: Gate, s: State): void {
  const [x, y, z] = s.ride.at, high = y - TOP[1]
  const under = !me.climb && !s.fall && Math.hypot(x - TOP[0], z - TOP[2]) < 1.5 && high > -0.5 ? clamp(1 - high / T.button) : 0
  const down = me.down ?? 0
  me.down = down + clamp(under - down, -1 / 12, 1 / 3)
}
/** They look after him, and when he is off the button the storm gathers again where it waits for the next one. */
function lingers(me: Gate, s: State, c: Climb): void {
  const off = Math.hypot(s.ride.at[0] - TOP[0], s.ride.at[2] - TOP[2])
  if (off > FAR) return void (me.left = null)
  c.tick++
  if (off < 12 || c.x < STORM || c.tick - c.goalTick! < 400) return
  c.x = Math.max(STORM, c.x - 0.2)
  c.height = floor(courseOf(c), c.x)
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
  // It is drawn in every picture, also while it hangs between the eye and him: nobody had ever seen what became of his hats, for whatever is there is out of the picture (draw/way.ts).
  roams: true,
  step(me, s, w) {
    if (me.iris) {
      const { to } = me.iris
      me.iris = null
      if (to === 'in' && !me.climb) enters(me, s)
      else if (to !== 'in' && me.climb) leaves(me, s, to)
    }
    gives(me, s)
    if (me.left) lingers(me, s, me.left)
    if (me.settles) settles(me, s, me.settles)
    if (me.glide) return glides(me, s, me.glide)
    const c = me.climb
    if (c) {
      // Who has found this one is out of it (builds/mouse.ts does the same).
      if (!s.bugs.includes('pauseSoftlock')) free(c)
      climbStep(c, { drive: s.input.drive, lean: s.input.lean, jump: s.input.jump })
      stand(s, c)
      me.far = Math.max(me.far ?? 0, c.x)
      tell(me, s, c)
      me.backs = c.x <= 0.01 && s.input.drive < 0 && !c.fall && !c.menu ? me.backs + 1 : 0
      if (me.backs >= LEAVES) return leaves(me, s, 'out')
      if (c.goal && c.tick - c.goalTick! > LOOKS) return leaves(me, s, 'top')
    }
    returns(me, s, w)
    // Out of it some other way, over a folder in the pause: they are not left there.
    if (!me.climb && !me.back) comeBack(w, s)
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
    const through = was < RING.tape && past >= RING.tape && past < 3 && beside < RING.hole && dy > -1 && dy < 5
    const foot = RAMP.at(-1)!
    const there = Math.hypot(s.ride.at[0] - foot[0], s.ride.at[2] - foot[2]) < 2.5 && Math.abs(s.ride.at[1] - foot[1]) < 2
    if (me.shut) return closed(me, s, through)
    if (!(through || there)) return
    glide(me, s, 'in', through ? Math.max(0, past) : IN.long - 6.5)
    say(s, 'tape', 3, RING.at)
    // Who rides along sits on the tape and waves.
    me.came = towerOf(s).map(({ o }) => sub(o, s.ride.at))
    s.stays = { ...stripAt(0, me, s), o: add(s.ride.at, me.came.at(-1)!) }
    if (s.hats.length) {
      me.hats.push(...s.hats)
      me.stuck = s.tick
      Object.assign(s, { hats: [], sway: [], swayV: [] })
    }
  },
  draw(me, sink, s) {
    if (me.shut) notYet(sink, me, s)
    else taped(sink, me, s)
  },
}

/** The beta. Into the paper: a drum, and back he goes. */
function closed(me: Gate, s: State, through: boolean): void {
  const r = s.ride
  if (through) {
    me.drum = s.tick
    r.at = [r.at[0] - ahead[0] * 0.6, r.at[1], r.at[2] - ahead[2] * 0.6]
    me.past -= 0.6
    r.v = -Math.max(5, Math.abs(r.v) * 0.8)
    say(s, 'drum', 4, r.at)
  }
}

/** His hats come back onto him, one after the other. */
function returns(me: Gate, s: State, w: World): void {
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
