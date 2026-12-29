import { mul } from '../../../deadwatch/ending/mesh'
import { fallIn } from '../../isle/sky'
import { climbOf, climbShows } from '../../places/heap/gate'
import { CAR, type CarMe } from '../../places/ring/car'
import { GATES } from '../../places/ring/gates'
import { beginFall, roll, say } from '../../ride'
import { newWheel } from '../../ride/state'
import type { Input, State, V3, Wheel, World } from '../../types'

// The sixteen bugs of the cheese games, out in the open: what each does to the rules. How he and his cheese look then is in
// hero/odd.ts, what lies over the picture in Odd.tsx, and in the climb they are the climb's own (roll/).

export interface Odd {
  /** Metres since the cheese was whole (cheeseShrinks). */
  rolled: number
  /** Ticks he has stood still (tipsAlone), the tick of the faint, and who falls over after him, when. */
  stood: number
  faint: number
  after: { i: number; at: number }[]
  /** He lies on his side and slides: since when, 0 not at all (cannotFall); how fast he was a tick ago; and when he last yawned. */
  flat: number
  v: number
  yawned: number
  /** He holds up the sign that says there is no jump: since when, and how often. */
  sign: number
  told: number
  /** On his way to the moon: since when, and from where. */
  moon: { tick: number; from: V3 } | null
  /** The flamingos beside his way, and the tick at which each came up. */
  birds: { at: V3; seed: number; since: number }[]
  /** CAR GAME (1) has opened instead: since when. Once a playtest. */
  old: number
  /** The folder window has opened by itself; and ticks he has held W or S before it. */
  stuck: boolean
  pushes?: number
}
export const odd = (): Odd => ({ rolled: 0, stood: 0, faint: -1e6, after: [], flat: 0, v: 0, yawned: -1e6, sign: -1e6, told: 0, moon: null, birds: [], old: -1e6, stuck: false })

export const T = { moon: 200, sits: 70, high: 240, old: 240, sign: 110, flat: 420, yawns: 260, birds: 90, ahead: 18, pops: 16 }
const near = (s: State, p: V3, far: number): boolean => Math.hypot(p[0] - s.ride.at[0], p[2] - s.ride.at[2]) < far
const has = (s: State, bug: string): boolean => s.bugs.includes(bug)
/**
 * What takes the picture away waits until he has seen it: the first fifteen seconds of the last game had been a yellow sheet with holes (a newcomer, 2026-12-29).
 * And it does not stay: from inside the cheese another one saw nothing for minutes ("funny 5 s, then annoying"). So far it has come, 0 to 1.
 */
export const COMES = { after: 9 * 60, takes: 34, stays: 10 * 60, gone: 13 * 60 }
/** Ticks since it last came. */
const since = (s: State): number => (s.tick < COMES.after ? -1 : (s.tick - COMES.after) % (COMES.stays + COMES.gone))
export const comes = (s: State, bug: 'controlsFlip' | 'cameraInside'): number => {
  const t = since(s)
  return has(s, bug) ? Math.max(0, Math.min(1, t / COMES.takes, (COMES.stays - t) / COMES.takes)) : 0
}

/** Before the engine's tick: the keys as it shall get them. */
export function before(o: Odd, s: State, input: Input): Input {
  if (!s.bugs.length || climbOf(s)) return input
  let out = input
  // The picture hangs upside down, and left is right.
  if (comes(s, 'controlsFlip') > 0.5) out = { ...out, lean: -(out.lean ?? 0) }
  // One squeak, for ever; and everybody near answers each time.
  if (has(s, 'squeakLoop')) out = { ...out, squeak: s.tick % 40 < 5 }
  if (has(s, 'jumpGone')) {
    if (out.jump && s.tick - o.sign > T.sign) {
      o.sign = s.tick
      o.told++
      s.act = { kind: 'look', tick: s.tick }
      say(s, 'uhoh', 2, s.ride.at)
    }
    out = { ...out, jump: false }
  }
  return out
}

/** After it. */
export function after(o: Odd, s: State, w: World): void {
  if (!s.bugs.length || climbOf(s)) return
  if (s.act?.kind === 'look' && s.tick - o.sign === T.sign) s.act = null
  if (since(s) === 0 && (has(s, 'cameraInside') || has(s, 'controlsFlip'))) say(s, 'gulp', 3, s.ride.at)
  if (s.ride.kind !== 'wheel') return
  if (o.moon) return moon(o, s)
  if (s.held) return
  if (has(s, 'cannotFall')) slides(o, s)
  const r = s.ride as Wheel
  const quarter = Math.floor(r.turn / (Math.PI / 2))
  const before = Math.floor((r.turn - r.v / 60 / r.radius) / (Math.PI / 2))
  const stepped = !s.fall && !r.air && quarter !== before && Math.abs(r.v) > 0.6
  if (has(s, 'cubeWheel') && !s.fall) {
    // It heaves itself over the corner and slams down; on a slope it does not roll off, for once.
    if (s.input.drive === 0 && Math.abs(r.v) < 1.6) r.v = 0
    if (r.v > 6) r.v -= 0.08
    if (stepped) shakes(s, w, 8, 2.8, 'slam')
  }
  if (has(s, 'mouseGiant') && stepped) shakes(s, w, 7, 2.2, 'stomp')
  if (has(s, 'cheeseShrinks')) {
    if (s.fall && o.rolled > 12) {
      o.rolled = 0
      say(s, 'plop', 3, r.at, 1, 'cheese')
    }
    if (!s.fall) o.rolled += Math.abs(r.v) / 60
    r.radius += (Math.max(0.17, 1 - o.rolled / 115) - r.radius) * (s.fall ? 0.3 : 1)
  }
  if (has(s, 'mouseWalks') && s.input.drive > 0 && !s.fall && !r.air && r.v > 5 && r.v < 11) r.v += 0.05
  if (has(s, 'tipsAlone')) faints(o, s, w, r)
  // Up until the island is a plate with a green dot on it.
  if (has(s, 'moonJump') && s.moments.some((m) => m.kind === 'jump' && m.tick === s.tick)) {
    o.moon = { tick: s.tick, from: r.at }
    s.held = 'moon'
    s.fall = null
    say(s, 'space', 5, r.at)
  }
  if (has(s, 'flamingos')) flock(o, s, w)
  gates(o, s)
}

/** Everything loose near him hops, and so do his hats. */
function shakes(s: State, w: World, far: number, up: number, kind: string): void {
  say(s, kind, 2, s.ride.at, Math.min(1, Math.abs(s.ride.v) / 7))
  for (const v of s.swayV) v[0] += (roll(s) - 0.5) * 2.6
  const moved = new Map(s.loose.map((l) => [l.i, l]))
  let n = 0
  w.loose.forEach(({ kind: k, at, q }, i) => {
    const l = moved.get(i)
    if (n > 24 || k.mass > 0.5 || !near(s, l?.at ?? at, far)) return
    n++
    const v: V3 = [0, up * (0.7 + 0.6 * roll(s)), 0]
    if (l) Object.assign(l, { v, quiet: 0 })
    else s.loose.push({ i, at, q, v, w: [roll(s) - 0.5, 0, roll(s) - 0.5], quiet: 0 })
  })
}

/** Anybody else would have fallen. It lies down under him and slides on, up walls and over water, and he is asleep on it. */
function slides(o: Odd, s: State): void {
  const down = (at: V3): void => {
    o.flat = s.tick
    if (s.tick - o.yawned < T.yawns) return
    o.yawned = s.tick
    say(s, 'yawn', 2, at)
  }
  if (s.fall) {
    const { from } = s.fall
    const { radius, shove } = s.ride as Wheel
    // Off a wall it goes like a puck, or he would lie down before it again and again.
    const yaw = shove && s.tick - shove.tick < 4 ? off(from.yaw, shove.n) + (roll(s) - 0.5) * 0.5 : from.yaw
    // Out of the sky he goes on where he has landed, and not from where he fell.
    const at = from.at[1] - s.safe.at[1] > 20 ? s.safe.at : from.at
    s.fall = null
    s.ride = { ...newWheel({ at, yaw }), radius, v: Math.max(4, Math.abs(o.v)), help: 60 }
    down(at)
  }
  const r = s.ride as Wheel
  o.v = r.v
  // Any good lean is enough for it.
  if (!o.flat && !r.air && Math.abs(r.lean) > 0.4) down(r.at)
  if (!o.flat) return
  if (s.tick - o.flat > T.flat) {
    o.flat = 0
    return
  }
  Object.assign(r, { lean: r.lean * 0.7, leanV: 0, help: 20, trouble: 0, danger: 0 })
  if (Math.abs(r.v) < 4 && s.input.drive >= 0) r.v += 0.08
}

/** The way on from a wall that looks along `n`, as light goes from a mirror. */
function off(yaw: number, n: readonly [number, number]): number {
  const [x, z] = [Math.cos(yaw), -Math.sin(yaw)]
  const into = Math.min(0, x * n[0] + z * n[1])
  return Math.atan2(-(z - 2 * into * n[1]), x - 2 * into * n[0])
}

/** Two seconds of standing still, and he goes over, stiff, like a goat; and so does everybody within twelve metres, the nearest first. */
function faints(o: Odd, s: State, w: World, r: Wheel): void {
  o.stood = !s.fall && !r.air && Math.abs(r.v) < 0.25 && s.input.drive === 0 ? o.stood + 1 : 0
  if (o.stood > 120) {
    o.stood = 0
    o.faint = s.tick
    r.lean = 0.5 * (roll(s) < 0.5 ? -1 : 1)
    beginFall(w, s, 'tip')
    say(s, 'faint', 3, r.at)
    const all = w.loose.map(({ at }, i) => ({ i, far: Math.hypot(at[0] - r.at[0], at[2] - r.at[2]) })).filter((l) => l.far < 12).sort((a, b) => a.far - b.far).slice(0, 20)
    o.after = all.map((l, k) => ({ i: l.i, at: s.tick + 14 + k * 7 }))
  }
  for (const { i, at } of o.after) if (at === s.tick) {
    const side: V3 = [roll(s) - 0.5, 0, roll(s) - 0.5]
    const one = { v: [0, 0.6, 0] as V3, w: mul(side, 9), quiet: 0 }
    const l = s.loose.find((k) => k.i === i)
    if (l) Object.assign(l, one)
    else s.loose.push({ i, at: w.loose[i].at, q: w.loose[i].q, ...one })
  }
}

function moon(o: Odd, s: State): void {
  const { tick, from } = o.moon!
  const t = s.tick - tick
  const u = Math.min(1, t / T.moon)
  const y = from[1] + T.high * u * u * (3 - 2 * u)
  s.ride = { ...(s.ride as Wheel), at: [from[0], y, from[2]], air: 20, vy: 12, v: 0, lean: 0.1 * Math.sin(t * 0.05), leanV: 0 }
  s.fall = null
  if (t === T.moon) say(s, 'floats', 4, s.ride.at)
  if (t < T.moon + T.sits) return
  // The moon was not made for two.
  o.moon = null
  s.held = null
  fallIn(s, from[0], from[2], y)
}

/** He has it before him, near enough to know what it is. */
const facing = (s: State, p: V3, far: number): boolean => {
  const [dx, dz] = [p[0] - s.ride.at[0], p[2] - s.ride.at[2]]
  const d = Math.hypot(dx, dz)
  return d < far && dx * Math.cos(s.ride.yaw) - dz * Math.sin(s.ride.yaw) > d * 0.8
}
/** They stand along his way: far ahead one after the other comes up beside the road, and behind his back they get more; and all of them look at him. */
function flock(o: Odd, s: State, w: World): void {
  const first = o.birds.length < 10
  if (s.tick % (first ? 3 : 6)) return
  const ahead = first || o.birds.filter((b) => facing(s, b.at, 80)).length < T.ahead
  if (!ahead && s.tick % 48) return
  // Of a few places the one nearest to the edge of a road.
  let [best, near]: [V3 | null, number] = [null, 14]
  for (let i = 0; i < 6; i++) {
    const a = s.ride.yaw + (ahead ? (roll(s) - 0.5) * 1.1 : Math.PI + (roll(s) - 0.5) * 3)
    const far = first ? 9 + roll(s) * 34 : ahead ? 40 + roll(s) * 34 : 9 + roll(s) * 20
    const [x, z] = [s.ride.at[0] + Math.cos(a) * far, s.ride.at[2] - Math.sin(a) * far]
    const edge = roadside(w, x, z)
    const y = w.solid.under(x, s.ride.at[1] + 9, z)?.y
    if (edge < 0.7 || edge > near || y === undefined || y < 0.1 || o.birds.some((b) => Math.hypot(b.at[0] - x, b.at[2] - z) < 2.2)) continue
    ;[best, near] = [[x, y, z], edge]
  }
  if (!best) return
  // The farthest one goes, so that there are never too many to draw.
  if (o.birds.length >= T.birds) o.birds.splice(o.birds.map((b) => Math.hypot(b.at[0] - s.ride.at[0], b.at[2] - s.ride.at[2])).reduce((most, d, i, all) => (d > all[most] ? i : most), 0), 1)
  o.birds.push({ at: best, seed: Math.floor(roll(s) * 1000), since: s.tick })
}
/** Metres to the edge of the nearest road, below 0 on it. */
function roadside({ land }: World, x: number, z: number): number {
  const [i, j] = [Math.round((x + land.half) / land.cell), Math.round((z + land.half) / land.cell)]
  return land.road?.[j * land.side + i] ?? 1
}

/** The first folder he rolls through: the old game opens, or the window does. */
function gates(o: Odd, s: State): void {
  const [old, stuck] = [has(s, 'oldBuildOpens') && o.old < 0, has(s, 'pauseSoftlock') && !o.stuck]
  if (!old && !stuck) return
  if (!GATES.some(([, , x, z]) => near(s, [x, 0, z], 4))) return
  if (old) {
    o.old = s.tick
    say(s, 'oldBuild', 5, s.ride.at)
  }
  if (stuck) o.stuck = true
}

/** Which of them one can see in the picture now. */
export function shows(o: Odd, paused: boolean, s: State): readonly string[] {
  if (climbOf(s)) return climbShows(s)
  const r = s.ride
  const car = s.cast[CAR] as CarMe | undefined
  const seen: Record<string, () => boolean> = {
    cubeWheel: () => true,
    cheeseShrinks: () => r.kind === 'wheel' && r.radius < 0.72,
    mouseMissing: () => true,
    mouseWalks: () => Math.abs(r.v) > 1 && !s.fall,
    mouseGiant: () => true,
    cannotFall: () => o.flat > 0 && s.tick - o.flat > 20,
    tipsAlone: () => s.tick - o.faint > 15 && s.tick - o.faint < 150,
    jumpGone: () => s.tick - o.sign < T.sign,
    moonJump: () => o.moon !== null && s.tick - o.moon.tick > 50,
    flamingos: () => o.birds.some((b) => facing(s, b.at, 45)),
    carLoose: () => !!car?.free && near(s, car.free.at, 38),
    controlsFlip: () => comes(s, 'controlsFlip') === 1,
    cameraInside: () => comes(s, 'cameraInside') === 1,
    squeakLoop: () => true,
    oldBuildOpens: () => s.tick - o.old < T.old,
    pauseSoftlock: () => paused && o.stuck,
  }
  return s.bugs.filter((b) => seen[b]?.())
}
