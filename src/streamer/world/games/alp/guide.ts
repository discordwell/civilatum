import { bellsOf, crownOf, GREAT, middleOf, type Bell } from '../../alp/bells'
import type { Guide } from '../../alp/now'
import { metresFrom, metresTo, netOf } from '../../isle/route'
import { heightAt } from '../../solid'
import type { State, V3, World } from '../../types'
import type { Rules } from './state'
import { stand } from './hands'
import { reach } from './reach'
import { onUp, upTo } from './ups'

// Nobody is told where to go; he is shown it. Whenever no bell has rung for half a minute the jackdaw shows him the nearest one he has not rung: she sits on it and calls, and comes and flies before him when he is far off or stands still (a stranger with the link, 2027-01-01:
// "minute 10, what next? The cabin, if somebody told me how"). Which one that is, and the next stretch of a way he can ride, is worked out here; what she does is in alp/folk/fetch.ts.

/** Ticks without a bell until she comes; and in which the next stretch is looked for again. */
const WAITS = 60 * 30, AGAIN = 40
/** So many metres before the bell, up there, or so many seconds, she has done what she came for, and is out of the picture before he rings it. */
const LEAVES = 26, SOON = 7
/** So far ahead she knows the way, in metres, a point every so many. */
const AHEAD = 64, EVERY = 2
/** One of the others has to be so much nearer before she thinks better of it: he has gone elsewhere. */
const NEARER = 0.55, STILL = 45
/** So near to the way up, in metres, he is on it while that is still on the ground. */
const LOW = 5
/** A metre of a climb counts like so many on the way to it, as for the autopilot (hands.ts). */
const CLIMBS = 2
/** Where no land is that the net knows, as in the door of the cellar, she flies straight there, if it is no farther than that. */
const DOOR = 60

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const long = (p: readonly V3[], from = 0): number => { let l = 0; for (let i = from + 1; i < p.length; i++) l += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1], p[i]![2] - p[i - 1]![2]); return l }

/** How far it is for him, and what it takes. */
function dear(w: World, s: State, b: Bell): number {
  const up = upTo(w, b.id), at = s.ride.at
  return up ? metresTo(w, at, up.points[0]!) + long(up.points) * CLIMBS : metresTo(w, at, stand(w, s, b))
}
/** The next stretch: along the roads to where one goes up, and up. */
function stretch(w: World, s: State, b: Bell): { way: V3[]; left: number; climbs?: true } | null {
  const at = s.ride.at, up = upTo(w, b.id), k = up ? onUp(up, s, -1) : -1, way: V3[] = [[...at] as V3]
  const climbs = (from: number): void => { for (let i = from, l = 0; up && i < up.points.length && l < AHEAD; i++) { l += flat(up.points[i]!, way.at(-1)!); if (flat(up.points[i]!, way.at(-1)!) > EVERY * 0.8 || i === up.points.length - 1) way.push(up.points[i]!) } }
  // Up there already: on from where he is.
  if (up && k >= 0 && (up.high[k] || flat(up.points[k]!, at) < 3)) { climbs(k); return { way, left: long(up.points, k), climbs: true } }
  // Or on the part of it that still goes along the ground: on from there, and not back to where it begins.
  if (up) {
    let on = -1, near: number = LOW
    for (let i = 0; i < up.points.length && !up.high[i]; i++) { const p = up.points[i]!, d = Math.hypot(p[0] - at[0], (p[1] - at[1]) * 2, p[2] - at[2]); if (d < near) [on, near] = [i, d] }
    if (on > 0) { climbs(on + 1); return { way, left: long(up.points, on), climbs: true } }
  }
  const goal = up ? up.points[0]! : stand(w, s, b), net = netOf(w), left = metresFrom(w, goal), to = reach(w, at, goal, (i) => left[i]!)
  // He does not get away from here, as far as she can see: she only sits on it.
  if (!to) return null
  const climb = up ? long(up.points) : 0
  let l = 0
  const on = (p: V3): void => { const d = flat(p, way.at(-1)!); if (d > EVERY * 0.8 && l < AHEAD) { l += d; way.push(p) } }
  to.path.slice(1).forEach(on)
  // Along the roads, from each point to the one from which it is less far.
  for (let i = to.node, n = 0; i >= 0 && n < 90 && l < AHEAD; n++) {
    on([net.x[i]!, net.y[i]!, net.z[i]!])
    let best = -1
    for (let q = net.from[i]!; q < net.from[i + 1]!; q++) { const j = net.to[q]!; if (left[j]! < left[i]! - 0.01 && (best < 0 || left[j]! < left[best]!)) best = j }
    i = best
  }
  // The road ends before he has to go up: over the open land to there.
  const end = way.at(-1)!
  if (l < AHEAD && flat(end, goal) > EVERY) { const rest = reach(w, end, goal, () => Infinity); if (rest?.node === -1) rest.path.slice(1).forEach(on); else if (flat(end, goal) < DOOR) for (let d = EVERY; d <= flat(end, goal); d += EVERY) { const u = d / flat(end, goal); on([end[0] + (goal[0] - end[0]) * u, end[1] + (goal[1] - end[1]) * u, end[2] + (goal[2] - end[2]) * u]) } }
  if (flat(way.at(-1)!, goal) < 9) { on(goal); climbs(0) }
  return { way, left: to.metres + climb }
}

/** He has ridden back into the cellar: no bell can be seen from there, and she had flown about over its ceiling (an agent, 2027-01-01). The way out, and where she sits beside it. */
function out(w: World, s: State): Omit<Guide, 'since'> | null {
  const { at } = s.ride, door = w.spots['yard.door']?.at, aisle = w.spots['yard.aisle']
  if (!door || !aisle || Number.isFinite(heightAt(w.land, at[0], at[2])) || Math.abs(at[1] - door[1]) > 9 || flat(at, aisle.at) > 90) return null
  const on = (m: number): V3 => [door[0] + Math.cos(aisle.yaw) * m, door[1], door[2] - Math.sin(aisle.yaw) * m], [x, , z] = on(5), [u, v] = [x + 3.4 * Math.sin(aisle.yaw), z + 3.4 * Math.cos(aisle.yaw)], sits: V3 = [u, w.solid.under(u, door[1] + 3, v)?.y ?? door[1], v]
  const way = [[...at] as V3, on(-12), door]
  return { id: 'door', sits, way, left: long(way), stays: true, seen: s.tick }
}

export function step(r: Rules, s: State, w: World): void {
  // While it is still dark: the first time the net of the roads takes as long as three pictures.
  if (s.tick === 2) netOf(w)
  if (r.struck?.tick === s.tick) r.rung = s.tick
  // In the evening the lamp over there calls him, and before that everybody has been in the cellar.
  if (r.comes || r.eve || r.first?.is === 'sleeps' || r.first?.is === 'stands' || r.first?.is === 'rolls' || s.ride.kind !== 'wheel' || s.tick - Math.max(r.rung ?? 0, r.first ? r.first.since : 0) < WAITS) { r.guide = null; r.dears = undefined; return }
  if (s.held || s.fall) return
  const inside = out(w, s)
  if (inside) { r.guide = { ...inside, since: r.guide?.id === inside.id ? r.guide.since : s.tick }; return }
  const those = bellsOf(w).filter((a) => a.bell.id !== GREAT && !r.bells.includes(a.bell.id)).map((a) => a.bell)
  if (!those.length) { r.guide = null; return }
  // One of them in a tick: a way across the whole alp takes its time.
  const all = (r.dears ??= {}), b = those[s.tick % those.length]!
  if (!s.rail && !s.ride.air) {
    // It may be farther than it looks: round a fence, or round the whole alp. So much she remembers as long as he is about there.
    const was = r.found?.[b.id]
    all[b.id] = Math.max(dear(w, s, b), was && flat(was.at, s.ride.at) < STILL ? was.metres : 0)
  }
  for (const id of Object.keys(all)) if (!those.some((o) => o.id === id)) delete all[id]
  if (those.some((o) => all[o.id] === undefined)) return
  const near = those.reduce((a, o) => (all[o.id]! < all[a.id]! ? o : a)), was = r.guide && those.find((o) => o.id === r.guide!.id)
  const it = was && all[near.id]! > all[was.id]! * NEARER ? was : near
  const g = r.guide?.id === it.id ? r.guide : null
  if (g && s.tick - g.seen < AGAIN) return
  if (g && s.ride.air && !s.rail) return
  const way = stretch(w, s, it) ?? { way: g?.way ?? [s.ride.at], left: g?.left ?? all[it.id]! }, size = it.size ?? 2.2, top = crownOf(s, it)
  ;(r.found ??= {})[it.id] = { at: s.ride.at, metres: way.left }
  if ('climbs' in way && way.left < Math.max(LEAVES, Math.abs(s.ride.v) * SOON) && Math.abs(s.ride.v) > 1) { r.guide = null; return }
  r.guide = { id: it.id, since: g?.since ?? s.tick, sits: it.on ? middleOf(s, it) : [top[0], top[1] + size * 0.36, top[2]], ...way, seen: s.tick } satisfies Guide
}
