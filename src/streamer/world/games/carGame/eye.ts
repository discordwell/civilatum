import { add, cross, dot, len, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease, wrap } from '../../../roll/math'
import { heart } from '../../ride/cars'
import { fit } from '../../ride/lent'
import type { Car, Eye, State, V3 } from '../../types'
import { WALL } from './boxes'
import { FLATS, type Flats } from './flats'
import { FLIGHT, placeOf, type Runner } from './flight'
import { GREENS, standing, type Greens } from './green'
import { him, huge, hugeEye } from './huge'
import { laneAt, LANES, PLATE } from './lanes'
import { planOf } from './plan'
import type { Rules } from './state'
import { TALL } from './rooms'
import { HOUSE } from './scenes'
import { SUN, type SunNow } from './sun'

// Where one looks from when it is not simply behind him: at the title before he sets off, from far enough back when a house
// comes down, from the side when the SUN has nearly got him, and into his face when he has won. Wherever it looks, he is in the picture.

const UP: V3 = [0, 1, 0]
/** The window on the desk: so much wider than high. */
const WIDE = 1054 / 593
/** What it was made for, and what it has to be in a window half as wide: from higher up and farther back he stands below his title, with
 * all of it over him, and the streamer's face covers neither. */
const TITLES: readonly [wide: Eye, narrow: Eye] = [
  { at: [-65, PLATE.top + 5, 265.5], aim: [-32, PLATE.top + 3.3, 265.7], up: UP, wide: 0.785 },
  { at: [-73.5, PLATE.top + 9.6, 262.4], aim: [-32, PLATE.top - 0.6, 267], up: UP, wide: 0.77 },
]
const title = (shape: number): Eye => between(TITLES[0], TITLES[1], (WIDE - shape) / (WIDE - 527 / 593))
/** A narrow window sees as much to the sides as a wide one. */
const widened = (e: Eye, shape: number): Eye => ({ ...e, wide: fit(e.wide, shape) })

export const between = (a: Eye, b: Eye, k: number): Eye => {
  const u = ease(k)
  return { at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: mix3(a.up, b.up, u), wide: a.wide + (b.wide - a.wide) * u }
}

/** What comes and goes while he drives, and how far the eye has gone along with it: it never leaps. */
interface Gaze {
  tick: number
  /** Up over the car, for the green thing, and round towards it, radians to the left. */
  lift: number
  turn: number
  /** 0 to 1: beside him, because he is about to run into HEAVY; and because the SUN comes for him, until that is over (SunNow.hunts). */
  stone: number
  chased: number
}
/** Seconds it takes to go round to his side, and back. */
const ROUND = 0.75
const gazes = new WeakMap<State, Gaze>()

export function eye(r: Rules, s: State, behind: Eye, shape = WIDE): Eye {
  const at = him(s)
  // A car as large as a house has an eye of its own.
  if (huge(s)) {
    if (s.bugs.includes('cameraStuck')) return behind
    const own = widened(hugeEye(s, behind, r.scene === 'won' ? s.tick - r.since : null), shape)
    return keeps(between(title(shape), own, (s.tick - r.began!) / 60), add(at, UP, 1.9), shape)
  }
  if (r.scene === 'ready') {
    // It breathes a little, so that one sees that nothing has stopped.
    const x = Math.sin(s.tick / 90) * 0.25, from = title(shape)
    return { ...from, at: add(from.at, [0, x * 0.4, x]) }
  }
  const g = gaze(r, s, at, behind)
  const base = beside(s, ease(g.chased), between(behind, atStone(r, s, at, shape), g.stone))
  const from = own(r, s, g, base, shape) ?? base
  return keeps(before(r, s, at, from), add(at, UP, s.fall ? 0 : 1.9), shape)
}

function gaze(r: Rules, s: State, his: V3, { at, aim }: Eye): Gaze {
  let g = gazes.get(s)
  if (!g) gazes.set(s, (g = { tick: -1, lift: 0, turn: 0, stone: 0, chased: 0 }))
  const dt = (s.tick - g.tick) / 60, first = g.tick < 0 || dt < 0 || dt > 1
  g.tick = s.tick
  const to = (a: number, b: number, rate: number) => (first ? b : a + (b - a) * (1 - Math.exp(-dt * rate)))
  const drives = r.scene === 'drive' && !s.bugs.includes('cameraStuck')

  // Near a green thing it looks over the top of the car: one wants to see its face, if it had one. But not back at one he has driven past.
  let [lift, turn] = [0, 0]
  const all = (s.cast[GREENS] as Greens | undefined)?.all, since = s.tick - r.tada
  const plan = planOf(r.round), runner = s.cast[FLIGHT] as Runner | undefined
  const green = plan.flight ? runner && (runner.out ?? { at: placeOf(plan, runner).o }) : since < 84 ? all?.find((q) => q.touched === r.tada) : all?.[standing(s)]
  if (drives && green && !s.fall) {
    const far = Math.hypot(green.at[0] - his[0], green.at[2] - his[2])
    const to = Math.atan2(-(green.at[2] - at[2]), green.at[0] - at[0]), aside = wrap(to - Math.atan2(-(aim[2] - at[2]), aim[0] - at[0]))
    const k = (plan.flight ? 0.75 * ease((40 - far) / 26) : since < 84 ? 1 - ease((since - 34) / 50) : ease((44 - far) / 26)) * (1 - ease((Math.abs(aside) - 0.4) / 0.4))
    lift = k
    turn = k * clamp(aside * (plan.flight ? 0.25 : 0.5), -0.2, 0.2)
  }
  g.lift = to(g.lift, lift, 5)
  g.turn = to(g.turn, turn, 5)

  const wall = plan.walls.find((b) => b.heavy)
  let stone = 0
  if (wall && drives) {
    const [u, w] = LANES[wall.lane]!.uw(his), far = wall.u - u
    if (s.fall && r.sails && r.tada < s.fall.tick) stone = 1
    else if (!s.fall && far > 0 && Math.abs(w - WALL.column(5)) < 3.6) stone = ease((19 - far) / 13)
  }
  g.stone = to(g.stone, stone, r.sails && s.fall ? 9 : 4.5)

  // There and back at one pace: a turn that has begun is a turn, and no shaking.
  const hunts = Number(!!(s.cast[SUN] as SunNow | undefined)?.hunts && !s.bugs.includes('cameraStuck'))
  g.chased = first ? hunts : g.chased + clamp(hunts - g.chased, -dt / ROUND, dt / ROUND)
  return g
}

function own(r: Rules, s: State, g: Gaze, behind: Eye, shape: number): Eye | null {
  if (s.bugs.includes('cameraStuck')) return null
  const t = s.tick - r.since
  const c = s.ride as Car
  switch (r.scene) {
    case 'drive': case 'flat': case 'hole': {
      const from = r.scene === 'drive' && r.began === r.since && t < 84 ? between(title(shape), behind, t / 84) : behind
      // A wall goes off: it looks from a little higher, and wider.
      const b = s.tick - r.burst
      const k = b < 70 && !s.fall ? ease(b / 10) * (1 - ease((b - 40) / 30)) : 0
      return over(g, k ? { ...from, at: add(from.at, UP, 0.9 * k), wide: from.wide + 0.13 * k } : from)
    }
    case 'house': return house(r, t, behind, shape)
    case 'dusk': {
      // The SUN goes past him on one side and down behind the edge: he stands on the other side of the picture, until it is gone. Then round to him.
      const f: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], right: V3 = [-f[2], 0, f[0]], h = heart(c)
      const m = Math.sign(((s.cast[SUN] as SunNow | undefined)?.at[2] ?? 0) - c.at[2]) || 1
      const after = widened({ at: add(h, [-10, 3.6, m * 0.4]), aim: add(h, [8, 0.4, m * 7.6]), up: UP, wide: 0.86 }, shape)
      const lit = widened({ at: add(add(add(h, f, -8), right, -4.6), UP, 5.4), aim: add(add(h, f, 4), right, 1.8), up: UP, wide: 0.8 }, shape)
      return r.dark !== null ? between(after, lit, (s.tick - r.dark - 34) / 34) : between(planOf(r.round).tall ? house(r, HOUSE.sunset + t, behind, shape) : behind, after, t / 56)
    }
    case 'lands': {
      // He, the green thing, and the car that comes for him: from the middle of the lane.
      const his = s.fall?.him.at ?? c.at, l = LANES[laneAt(his[2])]!, [u, w] = l.uw(his)
      return between(behind, widened({ at: l.at(u - 10, w * 0.3 + 6, 5.4), aim: add(mix3(his, c.at, 0.12), UP, 0.8), up: UP, wide: 0.72 }, shape), t / 40)
    }
    case 'sorry': {
      const out = (s.cast[FLIGHT] as Runner | undefined)?.out
      if (!out) return null
      // Both of them, from the side on which nothing stands before it.
      const box = placeOf(planOf(r.round), s.cast[FLIGHT] as Runner).o
      const mid = mix3(heart(c), out.at, 0.5), dx = out.at[0] - c.at[0], dz = out.at[2] - c.at[2], l = Math.hypot(dx, dz) || 1
      const side = (dz / l) * (out.at[0] - box[0]) - (dx / l) * (out.at[2] - box[2]) >= 0 ? 1 : -1
      const eyeAt: V3 = [mid[0] + side * (dz / l) * 9 - (dx / l) * 3, PLATE.top + 5, mid[2] - side * (dx / l) * 9 - (dz / l) * 3]
      return between(behind, widened({ at: eyeAt, aim: [mid[0], PLATE.top + 1.6, mid[2]], up: UP, wide: 0.72 }, shape), t / 40)
    }
    case 'won': {
      // From before him and past his wheel, with all that falls behind him.
      const f: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], right: V3 = [-f[2], 0, f[0]]
      const h = heart(c), k = ease(t / 200)
      return widened({ at: add(add(add(h, f, 6.4 + k * 4.4), right, -5.2 - k * 2.6), UP, 5.7 + k * 1.3), aim: add(add(add(h, right, 1.6), f, -0.9), UP, 1.1 + k * 0.6), up: UP, wide: 0.74 }, shape)
    }
    default: return null
  }
}

/** All of the tall house while it comes down on him, `t` ticks after he has touched the green thing; and then him, in its doorway. */
function house(r: Rules, t: number, behind: Eye, shape: number): Eye {
  const l = LANES[planOf(r.round).tall!.lane]!
  const wide = widened({ at: l.at(79, -9, 6.4), aim: l.at(104, 0.4, 5.6), up: UP, wide: 0.66 }, shape)
  const near = widened({ at: l.at(TALL.stop - 9.5, -4.4, 3.7), aim: l.at(TALL.stop, 0.5, 2.1), up: UP, wide: 0.62 }, shape)
  return t < 200 ? between(behind, wide, t / 46) : between(wide, near, (t - 236) / 40)
}

/** Higher, for whatever is before his car, and turned a little towards it. */
function over({ lift, turn, chased }: Gaze, from: Eye): Eye {
  lift *= 1 - chased
  turn *= 1 - chased
  if (lift < 0.001 && Math.abs(turn) < 0.001) return from
  const at = add(from.at, UP, 2.9 * lift), [dx, dz] = [from.aim[0] - from.at[0], from.aim[2] - from.at[2]]
  const [cs, sn] = [Math.cos(turn), Math.sin(turn)]
  return { ...from, at, aim: [at[0] + dx * cs + dz * sn, from.aim[1], at[2] + dz * cs - dx * sn] }
}

/** HEAVY, his car before it, and he over it on his way to the green thing: from behind on the right, from where one can read it. */
function atStone(r: Rules, s: State, his: V3, shape: number): Eye {
  const wall = planOf(r.round).walls.find((b) => b.heavy)
  if (!wall) return { at: his, aim: his, up: UP, wide: 0.8 }
  const l = LANES[wall.lane]!, box = l.at(wall.u, WALL.column(5), 1.3)
  const [u] = l.uw(his)
  return widened({ at: l.at(Math.min(wall.u - 8.2, u - 2.2), 8.6, 4.4), aim: mix3(box, s.fall ? his : l.at(u, 0, 1.6), 0.55), up: UP, wide: 0.84 }, shape)
}

/** The SUN is so near that it would roll through the eye: it goes round to his side, low down, and has both of them in the picture. */
function beside(s: State, k: number, from: Eye): Eye {
  if (!k) return from
  const c = s.ride as Car, h = heart(c), sun = (s.cast[SUN] as SunNow).at
  const [x, , z] = sub(from.at, h), a = 1.75 * k
  const at: V3 = [h[0] + x * Math.cos(a) + z * Math.sin(a), from.at[1] - 1.6 * k, h[2] + z * Math.cos(a) - x * Math.sin(a)]
  return { ...from, at, aim: mix3(from.aim, mix3(h, sun, 0.1), k) }
}

// ---- whatever it looks at

/** Where his head may be in the picture, from -1 to 1, right and up: in the left half, so that the streamer's face covers neither him nor his car. */
const ROOM = { x: [-0.74, 0.34], y: [-0.42, 0.66], soft: 0.14 } as const
const softly = (v: number, [lo, hi]: readonly [number, number]): number => {
  const m = ROOM.soft
  return v > hi - m ? hi - m * Math.exp(-(v - hi + m) / m) : v < lo + m ? lo + m * Math.exp((v - lo - m) / m) : v
}
/** He never leaves it: it turns after him as far as it must. */
function keeps(from: Eye, head: V3, shape: number): Eye {
  const [dx, dy, dz] = sub(from.aim, from.at), long = len([dx, dy, dz])
  let yaw = Math.atan2(-dz, dx), pitch = Math.asin(dy / (long || 1))
  const high = Math.tan(from.wide / 2), wide = high * shape, d = sub(head, from.at)
  for (let i = 0; i < 4; i++) {
    const z: V3 = [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw) * Math.cos(pitch)]
    const x = unit(cross(z, from.up)), y = cross(x, z)
    // Behind the lens there is no picture: it counts as far out to that side.
    const deep = Math.max(dot(d, z), 0.15 * len(d))
    const [a, b] = [dot(d, x) / deep, dot(d, y) / deep]
    const [p, q] = [softly(a / wide, ROOM.x) * wide, softly(b / high, ROOM.y) * high]
    yaw -= (Math.atan(a) - Math.atan(p)) / Math.max(0.3, Math.cos(pitch))
    pitch = clamp(pitch + Math.atan(b) - Math.atan(q), -1.4, 1.4)
  }
  return { ...from, aim: add(from.at, [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw) * Math.cos(pitch)], long) }
}

/** A wall of cardboard is no less in the way than one of stone, the eye slides along it, on his side; and it stands in nobody's way, not even the SUN's. */
function before(r: Rules, s: State, his: V3, from: Eye): Eye {
  let at = from.at
  const now = (s.cast[FLATS] as Flats | undefined)?.now
  if (now) planOf(r.round).flats.forEach((f, i) => {
    if (f.hangs || f.foot !== 'holds' || Math.abs(now[i]![0]) > 0.5) return
    const [cs, sn] = [Math.cos(f.yaw), Math.sin(f.yaw)]
    const side = (p: V3) => (p[0] - f.at[0]) * cs - (p[2] - f.at[2]) * sn
    const [a, b] = [side(his), side(at)]
    if (a * b >= 0 && Math.abs(b) > 0.6) return
    const cut = mix3(his, at, a * b >= 0 ? 1 : a / (a - b))
    const along = (cut[0] - f.at[0]) * sn + (cut[2] - f.at[2]) * cs
    if (Math.abs(along) > f.wide / 2 + 0.3 || cut[1] > f.at[1] + f.high + 0.4 || (f.door && Math.abs(along) < f.door[0] / 2)) return
    const shift = Math.sign(a || 1) * 0.7 - b
    at = [at[0] + cs * shift, at[1], at[2] - sn * shift]
  })
  if (at !== from.at) {
    // Pressed close to him it looks down on him.
    const near = Math.hypot(at[0] - his[0], at[2] - his[2])
    at = add(at, UP, Math.max(0, 6 - near) * 0.7)
  }
  const sun = s.cast[SUN] as SunNow | undefined
  if (sun && sun.how !== 'hangs' && sun.how !== 'gone') {
    // Out to the side and never down: under its middle it is still there.
    const [x, y, z] = sub(at, sun.at), l = Math.hypot(x, z) || 0.1, room = Math.sqrt(Math.max(0, 49 - y * y))
    if (l < room) at = [sun.at[0] + (x / l) * room, at[1], sun.at[2] + (z / l) * room]
  }
  return at === from.at ? from : { ...from, at }
}

