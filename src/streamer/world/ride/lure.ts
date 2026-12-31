import type { State, V3, Wheel, World } from '../types'
import { farther, pull, roadAt, strays } from './pull'
import type { On } from './pull'
import { means, type Hand } from './steer'
import { clamp, wrap } from './tuning'
import { waterAt } from './water'

// He goes where one points him (two strangers at their first ride, 2026-12-31: "what lies beside a road I can only reach by stopping and turning on the spot"). While the hand points to a side only the first of these
// may turn the wheel as well, and only to that side (steer.ts). While it does not, three things may, and the first that has something to say does:
//   1. what he is pointed at: a hat, somebody who waits, the mouth of a loop, the foot of a plank (Actor.lure, Site.lure, and by themselves every rail and every narrow way);
//      or a toy, which knows best how one gets into it, and turns the wheel itself (isle/mouth.ts): the two make their offers in the same metres, and the smaller one has him;
//   2. nobody, once he has been steered: he keeps the way he was given, on open ground for good, until he comes to be on a road that runs his way and has not steered for a while;
//   3. the road (pull.ts); and whoever did not steer himself and was drawn off it, or knocked off, is brought back to it, a little farther on.
// With somebody on his hats who points somewhere (State.aim) nothing of all this takes him away from there: not a hat to the other side, and of two roads he has the one that goes there.

const T = {
  /** Metres from which on something draws, and so near he has it. */
  far: 26, hits: 1.6,
  /** So far off the way he looks, in radians, and off the line he is on, in metres. Whoever has not steered for so many ticks only gets what lies in his way. */
  cone: 0.52, miss: 11, idle: 480, idly: { cone: 0.3, miss: 2.4 },
  turn: 2.8, most: 0.95,
  /** Ticks until he looks again whether one gets there. */
  looks: 8,
  /** Metres farther on he comes back to the road. */
  back: 34,
}
/** Whoever wanted in at a gate and has a wall before him keeps to the road, and turns in where it opens: so many ticks he means it, so far to the side it may lie then, and so fast he turns. The half-hour
 * player never got into the skate park, "the one place I wanted most": of twelve who turned to its gate once one or two got in (2026-12-31). */
const GATE = { means: 420, side: 2, most: 1.35, way: 1.6, cone: 0.8, miss: 15, sees: 14, near: 10, sharp: 2.2 }
/** Whoever has steered goes his own way: so many ticks have to pass until a road may have him again (twice as many, and an average hand ran head on into what stands beside it twice as often), and it has to run his way, all but so many radians; `soon`, if he was steered nearer to its way than he had looked
 * before: he wants to be on it. And he wanted into a gate, a tunnel or a ramp if it lay so far to
 * the side the hand points to. */
const OWN = { rests: 75, along: 0.2, soon: 40, wants: 0.08 }

/** One radian beside where he looks counts like so many metres of way, here and for the toys; and whoever has him already counts so much of his. */
export const METRES = 50, KEEPS = 0.4
/** What is a mouth only by itself comes after whoever says that it is one: so many metres. */
const PLAIN = 10

interface Mouth { id: string; at: V3; way?: number; far?: number; hits?: number; plain?: boolean; gate?: boolean }
interface All { still: readonly Mouth[]; actors: readonly World['actors'][number][] }
const known = new WeakMap<World, All>()
/** All that never moves, once; and who may be one. */
function allOf(w: World): All {
  let all = known.get(w)
  if (all) return all
  const still: Mouth[] = []
  const mouth = (id: string, a: V3 | undefined, b: V3 | undefined): void => { if (a && b) still.push({ id, at: a, way: Math.atan2(a[2] - b[2], b[0] - a[0]), plain: true }) }
  for (const r of w.rails) {
    if (r.kind === 'lift') continue
    mouth(`rail ${r.id}`, r.points[0], r.points[1])
    if (r.both) mouth(`rail ${r.id} back`, r.points.at(-1), r.points.at(-2))
  }
  for (const v of Object.values(w.ways)) if (v.pull && v.pull < 6) {
    mouth(`way ${v.id}`, v.points[0], v.points[1])
    mouth(`way ${v.id} back`, v.points.at(-1), v.points.at(-2))
  }
  known.set(w, (all = { still: [...still, ...(w.lures ?? []).filter((l) => typeof l.at !== 'function') as Mouth[]], actors: w.actors.filter((a) => a.lure) }))
  return all
}

/** The one he is pointed at best, and what that would cost him; or null. */
function chosen(w: World, s: State, r: Wheel, hand: Hand): { m: Mouth; cost: number } | null {
  const { still, actors } = allOf(w), meant = s.tick - (r.meant ?? -1e6) < T.idle, { cone, miss } = meant ? T : T.idly
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  let [best, least]: [Mouth | null, number] = [null, Infinity]
  const asks = (m: Mouth): void => {
    const dx = m.at[0] - r.at[0], dz = m.at[2] - r.at[2], far = m.far ?? T.far
    if (Math.abs(dx) > far || Math.abs(dz) > far) return
    const along = dx * c + dz * n, d = Math.hypot(dx, dz)
    if (m.gate && !meant) return
    if (along < 0.5 || d > far || d < (m.hits ?? T.hits) || Math.abs(m.at[1] - r.at[1]) > 2 + d * 0.16) return
    const side = -dx * n + dz * c, aside = Math.abs(side), a = Math.atan2(aside, along)
    // Near by he may be farther off it.
    if (aside > (m.gate ? GATE.miss : miss) || a > (m.gate ? Math.max(GATE.cone, side * hand > 0 ? means(s.input.lean) : 0) : cone) * (1 + clamp((12 - d) / 12) * 0.8)) return
    if (m.way !== undefined && Math.abs(wrap(m.way - r.yaw)) > (m.gate ? GATE.way : 1.15)) return
    // Whoever turns to a gate himself means it, whatever the one on his head wants; and whoever is turning there now means whatever lies there.
    if (!m.gate && !hand && strays(r, s.aim?.to, m.at)) return
    const cost = (d + a * METRES + (m.plain ? PLAIN : 0)) * (r.to?.id === m.id ? KEEPS : 1)
    if (cost < least) [best, least] = [m, cost]
  }
  for (const m of still) asks(m)
  for (const l of w.lures ?? []) if (typeof l.at === 'function') {
    const at = l.at(s, w)
    if (at) asks({ ...l, at })
  }
  for (const a of actors) {
    const me = s.cast[a.id], at = me === undefined ? null : a.lure!(me as never, s, w)
    if (at) asks({ id: a.id, at })
  }
  return best && { m: best, cost: least }
}

/** Can he roll there: ground all the way, nothing in between, no deep water? */
function open(w: World, from: V3, to: V3, short = 0): boolean {
  const d = Math.hypot(to[0] - from[0], to[2] - from[2]), end = Math.max(0.1, 1 - short / (d || 1))
  for (const k of [0.25, 0.5, 0.75, 1]) {
    const u = k * end, [x, y, z] = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u]
    const g = w.solid.under(x, y + 1.8, z), water = waterAt(w, x, z)
    if (!g || g.y < y - 1.5 || (water !== null && water > g.y + 0.6)) return false
  }
  const u = Math.max(0, end - 1.4 / (d || 1))
  return !w.solid.ray([from[0], from[1] + 1.1, from[2]], [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + 1.1, from[2] + (to[2] - from[2]) * u])
}

/** Straight on, where he looks: nothing in the way for so many metres. */
function clear(w: World, r: Wheel): boolean {
  const [x, z] = [r.at[0] + Math.cos(r.yaw) * GATE.sees, r.at[2] - Math.sin(r.yaw) * GATE.sees], g = w.solid.under(x, r.at[1] + 3, z)
  return !!g && open(w, r.at, [x, g.y, z])
}
/** To what he is pointed at: radians a second to the right, or null where that is nothing. */
function lured(w: World, s: State, r: Wheel, hand: Hand): number | null {
  const is = r.v < 1.5 || r.wet > 0.3 ? null : chosen(w, s, r, hand)
  if (!is) {
    r.to = undefined
    return null
  }
  const { m, cost } = is
  if (r.to?.id !== m.id || s.tick - r.to.tick >= T.looks) r.to = { id: m.id, tick: s.tick, open: open(w, r.at, m.at, m.hits ?? T.hits), cost, ...(r.to?.id === m.id && { by: r.to.by, in: r.to.in }) }
  r.to.cost = cost
  // He goes on meaning it when something has pushed him off his way to it.
  if (m.gate && !hand) r.wish = { id: m.id, at: m.at, way: m.way ?? r.yaw, tick: s.tick, open: r.to.open || undefined }
  if (!r.to.open) {
    if (!m.gate) return null
    // He keeps the way he was given, unless that is where the wall stands: then the road leads him along it.
    if (!hand && r.own !== undefined && s.tick % 5 === 0 && !clear(w, r)) r.own = undefined
    return null
  }
  if (offered(s, r) < cost) return 0
  if (s.tick - (r.meant ?? -1e6) >= T.idle && !r.back) {
    const road = roadAt(w, r)
    if (road) r.back = farther(road, r.at, T.back)
  }
  // What has a mouth he comes to from in front of it.
  const d = Math.hypot(m.at[0] - r.at[0], m.at[2] - r.at[2]), lead = m.way === undefined ? 0 : d < 3 ? -4 : Math.min(9, (d - 3) * 0.5)
  // One comes to a gate from along the road, and right before it he has to turn in as sharply as he can.
  const [x, z] = [m.at[0] - Math.cos(m.way ?? 0) * lead, m.at[2] + Math.sin(m.way ?? 0) * lead], turn = towards(r, x, z, m.gate && d < GATE.near ? GATE.sharp : T.most)
  if (hand && m.way !== undefined && turn * hand > OWN.wants) r.to.by = hand
  return turn
}
/** In at the gate he wanted, once nothing is in between. */
function turnsIn(w: World, s: State, r: Wheel): number | null {
  const wish = r.wish
  if (!wish) return null
  const [dx, dz] = [wish.at[0] - r.at[0], wish.at[2] - r.at[2]], d = Math.hypot(dx, dz)
  if (d < 4 || s.tick - wish.tick > GATE.means || (dx * Math.cos(wish.way) - dz * Math.sin(wish.way) < 0 && wish.open)) {
    r.wish = undefined
    return null
  }
  const lead = Math.min(6, d * 0.35), [x, z] = [wish.at[0] - Math.cos(wish.way) * lead, wish.at[2] + Math.sin(wish.way) * lead]
  if (!wish.open && s.tick % 3 === 0 && Math.abs(wrap(Math.atan2(-dz, dx) - r.yaw)) < GATE.side && open(w, r.at, wish.at, 3)) wish.open = true
  return wish.open ? towards(r, x, z, GATE.most) : null
}
/** The best that a toy offers him now, in metres. */
const offered = (s: State, r: Wheel): number => (r.drawn && r.drawn.tick >= s.tick - 1 ? r.drawn.cost : Infinity)
/** What he is being turned to, as whoever else would like to have him has to beat it. */
export const wanted = (s: State, r: Wheel): number => (r.to?.open && s.tick - r.to.tick <= T.looks ? r.to.cost ?? Infinity : Infinity)
const towards = (r: Wheel, x: number, z: number, most = T.most): number => clamp(-wrap(Math.atan2(r.at[2] - z, x - r.at[0]) - r.yaw) * T.turn, -most, most)

/** He rolls on: radians a second to the right; and for how many ticks he has looked into what the hand itself has turned him to, a gate or a ramp, so that he need not overshoot it, or null. `hand`: the side it points
 * to; 0 and it is all of them that may turn him. `drives`: he wants to go on, too. */
export function led(w: World, s: State, r: Wheel, hand: Hand, drives = true): { turn: number; looks: number | null } {
  if (!hand) return { turn: goes(w, s, r), looks: null }
  if (s.auto) return { turn: 0, looks: null }
  if (r.meant !== s.tick - 1) r.asked = Math.abs(roadAt(w, r)?.off ?? 0)
  ;[r.meant, r.own, r.back, r.wish, r.onward] = [s.tick, s.tick, undefined, undefined, undefined]
  if (r.to?.by && r.to.by !== hand) r.to.by = r.to.in = undefined
  const turn = drives ? lured(w, s, r, hand) ?? 0 : 0
  if (!r.to?.open || !r.to.by || Math.abs(turn) > OWN.along * T.turn) return { turn, looks: null }
  return { turn, looks: s.tick - (r.to.in ??= s.tick) }
}

/** None is held. */
function goes(w: World, s: State, r: Wheel): number {
  // The autopilot knows where it wants to go.
  const aim = s.aim?.to
  if (s.auto) return pull(w, r)
  // As long as he is on a road and his way goes from it over an edge or into the water it holds him: just let go, and six times a second after that. Beside the bridge at the western gate every other one had rolled into
  // the river.
  if (r.own !== undefined && (s.tick - r.own) % 10 === 1) {
    const road = roadAt(w, r)
    if (road && !leaves(w, r, road)) r.own = undefined
    else if (road && r.meant === s.tick - 1 && Math.abs(road.off) < (r.asked ?? 0)) r.own -= OWN.rests - OWN.soon
  }
  const to = lured(w, s, r, 0)
  if (to !== null) return to
  const into = turnsIn(w, s, r)
  if (into !== null) return into
  // A toy has him: no road pulls him out of its mouth.
  if (r.drawn?.was && offered(s, r) < Infinity) return 0
  if (s.tick % 10 === 0 && !r.back) {
    // He has not steered, and is off the ring road all the same: the ox that lies there had thrown whoever held W alone out into the meadow, and on he had gone, into the sea (2026-12-31).
    const road = s.tick - (r.meant ?? -1e6) < T.idle ? null : roadAt(w, r, aim)
    if (road) r.onward = road.p === w.ways.ring?.points ? farther(road, r.at, T.back) : undefined
    else if (r.onward) [r.back, r.onward] = [r.meant !== undefined && s.tick - r.meant < T.idle ? undefined : r.onward, undefined]
  }
  if (r.back) {
    const [x, y, z] = r.back
    if (!roadAt(w, r) && Math.hypot(x - r.at[0], z - r.at[2]) > 2 && Math.abs(y - r.at[1]) < 8) return towards(r, x, z)
    r.back = undefined
  }
  if (r.own !== undefined) {
    // On the mountain the road has him again at once, as long as he points along it: there is nowhere else to go.
    const road = s.tick - r.own < (s.place === 'heap' ? 1 : OWN.rests) ? null : roadAt(w, r)
    if (!road || Math.abs(road.off) > OWN.along) return 0
    r.own = undefined
  }
  return pull(w, r, aim)
}
/** Beside the road, where he would leave it, there is somewhere to go: not over an edge, and not into the water. */
function leaves(w: World, r: Wheel, road: Pick<On, 'off' | 'half'>): boolean {
  const far = Math.min(16, (road.half + 2.5) / Math.max(0.3, Math.sin(Math.abs(road.off))))
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], aside = -Math.sign(road.off) * (road.half + 1.5)
  // Where he looks; and right beside it on that side, or he rolls off a plank at three degrees.
  return ([[c * far * 0.5, n * far * 0.5], [c * far, n * far], [-n * aside, c * aside]] as const).every(([dx, dz]) => {
    const [x, z] = [r.at[0] + dx, r.at[2] + dz], g = w.solid.under(x, r.at[1] + 2.5, z), water = waterAt(w, x, z)
    return !!g && g.y > r.at[1] - 1.8 && (water === null || water < g.y + 0.6)
  })
}
