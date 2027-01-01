import { heightAt } from '../solid'
import type { Input, State, V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { say } from './moments'
import { gone, KEEPS, past, ROUND, type Past } from './past'
import { farther, roadAt } from './pull'
import type { Rest } from './rest'
import { TURN, clamp, wrap } from './tuning'

// Whoever holds nothing but W always gets on (a stranger with the link, 2027-01-01: "W held, and he stands still for forty seconds"; "he turned round by himself and rode away from it; here somebody closes the tab"). Only on a map that says where it ends (MapDef.edge): the alp.
//
//   along    something stands in his way: he goes along it, to the side that is nearer to his way, and once it is past him he is on his way again
//   stops    the land ends before him: he brakes, by himself
//   looks    he stands there and looks down, for a second and a half; then it goes on along the edge
//   corner   to neither side does it go on: he looks at it, and at whoever plays, and waits for a hand
//
// He never turns by himself by more than a right angle: no step of the way past it leads back (past.ts). A hand that steers ends all of it.

/** What he is about, by himself. */
export interface Gets {
  is: 'along' | 'stops' | 'looks' | 'corner'
  since: number
  /** The way he was going when something came into it, and the side he goes round it by: 1 to the left, as `yaw` grows; 0 not yet said. And from where. */
  way: number
  side: 1 | -1 | 0
  from: V3
  /** Where he is turning to now, and since when nothing is in his way any more. */
  to: V3
  clear?: number
  /** So often in a row he has found nothing; where he has not got through, whatever it looks like; where he was at the last look; and the steps along which he rolls back, without turning round, the last one first, for from the last of them it goes on, and until when at the most; how often he has. */
  none?: number
  shut?: V3[]
  was?: V3
  back?: { by: V3[]; till: number }
  backed?: number
}

const T = {
  /** From this much of a hand on he is steered. */
  hand: 0.3,
  /** So often, in ticks, he looks again where it goes on; and for so long there may be nothing in his way until he has forgotten it. */
  looks: 9, forgets: 20,
  /** Once he has come so far along it, in metres, the way he goes now is his: in a yard with four corners he goes round. And in any case after so many. */
  slides: 5, renews: 16,
  /** Radians a second: standing, and at a trot. */
  turns: [3.4, 2.1],
  /** Pushing, and no faster than this for so many ticks: something stands in his way, whether one sees it or not. */
  slow: 0.7, pushes: 26,
  /** So often he looks for a way before it is a corner; and there he looks again after so many ticks: it may have been somebody who has gone by now. */
  tries: 2, again: 50,
  /** Where he has been he remembers by steps of so many metres, so many of them: out of a nook he rolls back along those; so often; and for so many ticks at the most. */
  step: 0.8, trail: 8, often: 2, lasts: 200,
  /** At so many looks he has come no farther than that. */
  gets: 0.25, most: 8,
} as const
/** Where the land ends. He brakes so hard (m/s²), stands that far from it, needs so long to see it, and where it goes on along it within so much of a turn he does not stop at all. He looks down so long, and not again so soon; from so near on one sees that he comes too fast; so near beside his way it is in it; and steeper than that, metres for a metre, is no meadow. */
const EDGE = { brake: 7.6, stands: 2.7, sees: 0.12, past: 0.72, beside: 1.5, steep: 1.35, looks: 68, again: 60 * 25, near: 8 } as const

/** How far it is to where there is nothing any more, the way he goes: along the road he is on, or straight on; on open land also if it is right beside that, or if it goes down there as no meadow does. */
function toEdge(w: World, near: readonly Near[], r: Wheel, far: number): number {
  const road = roadAt(w, r), on = !road || Math.abs(road.off) > 0.35 ? null : road, [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  let foot = heightAt(w.land, r.at[0], r.at[2])
  const land = !on && Math.abs(foot - r.at[1]) < 0.4
  for (let d = 0.8; d <= far; d += 0.8) {
    const [x, y, z] = on ? farther(on, r.at, d) : [r.at[0] + c * d, land ? foot : r.at[1], r.at[2] + n * d]
    if (gone(w, near, x, y, z)) return d
    if (!land) continue
    const was = foot
    foot = heightAt(w.land, x, z)
    if (foot < was - EDGE.steep * 0.8 || gone(w, near, x - n * EDGE.beside, foot, z + c * EDGE.beside) || gone(w, near, x + n * EDGE.beside, foot, z - c * EDGE.beside)) return d
  }
  return Infinity
}
const stopsIn = (v: number): number => (v * v) / (2 * EDGE.brake) + v * EDGE.sees
/** He comes to the edge so fast that he cannot stop any more: 0 not, 1 by far. He leans back, and pulls his ears in (hero/wheel.ts). */
function tooFast(w: World, near: readonly Near[], r: Wheel): number | undefined {
  if (r.v < 3 || w.map.edge!(r.at[0], r.at[2]) > EDGE.near) return undefined
  const d = toEdge(w, near, r, EDGE.near)
  return d === Infinity ? undefined : clamp((stopsIn(r.v) + 1.4 - d) / 3 + 0.3) || undefined
}

/** Something stands in his way, and he has just run into it. Called by walls.ts. */
/** `stops`: it is what he wants to get at (Actor.stops), and he does not go round it. */
export const meets = (s: State, r: Wheel, stops = false): void => { r.met = s.tick; if (stops) r.stop = s.tick }

const turnsTo = (r: Wheel, to: V3): number => wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) - r.yaw)
function begins(s: State, r: Wheel, is: Gets['is'], more: Partial<Gets> = {}): Gets {
  const way = more.way ?? r.yaw
  return (r.gets = { is, since: s.tick, side: 0, from: r.at, to: [r.at[0] + Math.cos(way) * 4, r.at[1], r.at[2] - Math.sin(way) * 4], ...more, way })
}
function corner(s: State, r: Wheel, way: number): Gets {
  if (s.act?.kind !== 'stumped') s.act = { kind: 'stumped', tick: s.tick, at: [r.at[0] + Math.cos(way) * 1.6, r.at[1] + 1.2, r.at[2] - Math.sin(way) * 1.6] }
  return begins(s, r, 'corner', { way, shut: r.gets?.shut })
}
/** What he shows of it is over. */
const ours = (s: State): boolean => s.act?.kind === 'peers' || s.act?.kind === 'stumped'

/** Before he rolls: the keys as he takes them, and how fast he turns by himself, radians a second to the right; null: nothing of this is going on. */
export function onward(w: World, s: State, r: Wheel, key: Required<Input>, here: Rest | null, near: readonly Near[]): { key: Required<Input>; turn: number | null } | null {
  r.hurries = undefined
  if (s.auto || s.led || s.carry?.through) return null
  // Hands off, back, to the side, or away from the ground: it is his again.
  const takes = key.drive <= 0 || Math.abs(key.lean) >= T.hand || key.jump
  if (takes || r.wait || r.air || !here || r.wet > 0.4 || r.cliff) {
    // Over a bump he is still about the same.
    if (r.gets && (takes || r.air > 20 || r.wet > 0.4)) {
      r.gets = undefined
      if (ours(s)) s.act = null
    }
    r.pushed = 0
    if (!r.air && here && key.drive >= 0) r.hurries = tooFast(w, near, r)
    return null
  }
  const last = r.trail?.at(-1)
  if (!last || Math.hypot(r.at[0] - last[0], r.at[2] - last[2]) > T.step) { if (!r.gets?.back) r.trail = [...(r.trail ?? []), r.at].slice(-T.trail) }
  const goes = (drive: number, turn = 0): { key: Required<Input>; turn: number } => { if (drive <= 0) r.pushed = 0; return { key: { ...key, drive }, turn } }
  r.pushed = r.v < T.slow ? (r.pushed ?? 0) + 1 : 0
  let g = r.gets
  // The edge comes before everything else.
  if (!g || g.is === 'along') g = edgeAhead(w, s, r, near) ?? g
  if (g?.is === 'stops') {
    if (r.v > 2.6) return goes(-1)
    if (r.peered === undefined || s.tick - r.peered > EDGE.again) {
      r.peered = s.tick
      s.act = { kind: 'peers', tick: s.tick }
      say(s, 'peers', 2, r.at)
      g = begins(s, r, 'looks', { way: g.way })
    } else g = turnsAside(w, s, r, near)
  }
  if (g?.is === 'looks') {
    if (s.tick - g.since < EDGE.looks) return goes(r.v > 0.3 ? -1 : 0)
    if (ours(s)) s.act = null
    g = turnsAside(w, s, r, near)
  }
  const met = r.met !== undefined && s.tick - r.met < 2, stuck = met || r.pushed > T.pushes || (here.slope > TURN.steep && r.v < 1)
  if (!g) {
    if (!stuck) return null
    const road = roadAt(w, r)
    g = begins(s, r, 'along', { way: road && Math.abs(road.off) < 0.5 ? wrap(r.yaw + road.off) : r.yaw })
  }
  if (s.tick - (r.stop ?? -99) < 2 && g.is !== 'corner') g = corner(s, r, g.way)
  if (g.is === 'corner') {
    r.stuck = r.pushed = 0
    r.v *= 0.86
    if ((s.tick - g.since) % T.again !== T.again - 1 || (r.stop !== undefined && s.tick - r.stop < 600) || !ways(w, near, r, g.way, 0)) return goes(0, clamp(wrap(r.yaw - g.way) * 4, -2, 2))
    if (ours(s)) s.act = null
    g = begins(s, r, 'along', { way: g.way, shut: g.shut })
  }
  // Along it.
  if (g.back) {
    r.stuck = 0
    const { by, till } = g.back
    while (by[0] && Math.hypot(r.at[0] - by[0][0], r.at[2] - by[0][2]) < 0.6) by.shift()
    // His back goes first.
    if (s.tick < till && by[0]) return goes(-1, clamp(-wrap(turnsTo(r, by[0]) + Math.PI) * 4, -2.4, 2.4))
    Object.assign(g, { back: undefined, since: s.tick })
  }
  const age = s.tick - g.since, slid = Math.hypot(r.at[0] - g.from[0], r.at[2] - g.from[2])
  if (age % T.looks === 0) {
    if (slid > T.renews) g = begins(s, r, 'along')
    // He goes where it is open, and it is not: that much the ground knows better.
    if (stuck && g.was && Math.hypot(r.at[0] - g.was[0], r.at[2] - g.was[2]) < T.gets && Math.abs(turnsTo(r, g.to)) < 0.4) g.shut = [...(g.shut ?? []), [r.at[0] + Math.cos(r.yaw) * 0.9, r.at[1], r.at[2] - Math.sin(r.yaw) * 0.9] as V3].slice(-T.most)
    g.was = r.at
    let way = ways(w, near, r, g.way, g.side, g.shut)
    if (!way && g.side) { way = ways(w, near, r, g.way, 0, g.shut); if (way) g.side = 0 }
    if ((!way || way.bay) && slid > T.slides) {
      const now = ways(w, near, r, r.yaw, 0)
      if (now) { g = begins(s, r, 'along'); way = now }
    }
    g.none = way ? 0 : (g.none ?? 0) + 1
    if (!way) {
      if (g.none < T.tries) return goes(0)
      // Out of a nook he rolls backwards, and looks where he was going all the while.
      const trail = [...(r.trail ?? [])].reverse(), n = (g.backed ?? 0) < T.often ? trail.findIndex((at, i) => i > 0 && !!ways(w, near, r, g!.way, 0, g!.shut, at)) : -1
      if (n > 0) {
        Object.assign(g, { back: { by: trail.slice(0, n + 1), till: s.tick + T.lasts }, backed: (g.backed ?? 0) + 1, none: 0, side: 0 } satisfies Partial<Gets>)
        r.trail = r.trail!.slice(0, -n)
        return goes(-1)
      }
      corner(s, r, g.way)
      return goes(0)
    }
    g.to = way.to
    if (way.side) g.side ||= way.side
    g.clear = way.clear && !stuck && Math.abs(wrap(r.yaw - g.way)) < 0.15 ? g.clear ?? s.tick : undefined
    if (g.clear !== undefined && s.tick - g.clear >= T.forgets) {
      r.gets = undefined
      return null
    }
  }
  // Never farther than a right angle from his way.
  const off = wrap(g.way + clamp(wrap(r.yaw + turnsTo(r, g.to) - g.way), -ROUND, ROUND) - r.yaw), most = T.turns[0] + (T.turns[1] - T.turns[0]) * clamp(Math.abs(r.v) / 6)
  // If it is far he turns on the spot first: pushing against the wall meanwhile would only throw him back.
  const waits = Math.abs(off) > 0.7 && r.v < 2.5
  if (Math.abs(off) > 0.4) r.pushed = 0
  return goes(waits ? (r.v < -0.3 ? 1 : 0) : key.drive, clamp(-off * 9, -most, most))
}

/** Past it, well away from the edge; or else as near to that as one dares. */
function ways(w: World, near: readonly Near[], r: Wheel, way: number, side: 1 | -1 | 0, shut: readonly V3[] = [], from: V3 = r.at): Past | null {
  let bay: Past | null = null
  for (const keeps of w.map.edge!(r.at[0], r.at[2]) < 20 ? [KEEPS, 1.2, 0.45] : [KEEPS]) {
    const a = past(w, near, r, from, way, side, keeps, shut)
    if (a && !a.bay) return a
    bay ??= a
  }
  return bay
}
/** He has seen enough of it: the way along it is his from now on, and not the one out there. */
function turnsAside(w: World, s: State, r: Wheel, near: readonly Near[]): Gets {
  const to = ways(w, near, r, r.yaw, 0)
  return begins(s, r, 'along', to ? { to: to.to, way: wrap(r.yaw + turnsTo(r, to.to)) } : {})
}

/** Is it time to do something about it? Null: no. Where it goes on within a little of his way he only turns there, and does not stop. */
function edgeAhead(w: World, s: State, r: Wheel, near: readonly Near[]): Gets | null {
  if (r.v < 0.5 || w.map.edge!(r.at[0], r.at[2]) > 40) return null
  const needs = stopsIn(r.v) + EDGE.stands
  if (toEdge(w, near, r, needs + 0.8) > needs) return null
  r.hurries = tooFast(w, near, r)
  const way = past(w, near, r, r.at, r.yaw, 0, KEEPS)
  // Along here it goes on without a stop, and that is his way from now on: he does not want out there again at the next bend.
  if (way && Math.abs(turnsTo(r, way.to)) <= EDGE.past) return begins(s, r, 'along', { to: way.to, way: wrap(r.yaw + turnsTo(r, way.to)) })
  return begins(s, r, 'stops')
}
