import { heightAt } from '../solid'
import type { Input, State, V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { say } from './moments'
import { DARES, gone, KEEPS, leaps, past, ROUND, straight, wayOut, type Past } from './past'
import { farther, roadAt } from './pull'
import type { Rest } from './rest'
import { DRIVE, TURN, clamp, wrap } from './tuning'

// Whoever holds nothing but W always gets on (a stranger with the link, 2027-01-01: "W held, and he stands still for forty seconds"; "he turned round by himself and rode away from it; here somebody closes the tab"). Only on a map that says where it ends (MapDef.edge): the alp.
//
//   along    something stands in his way: he goes along it, to the side that is nearer to his way, and once it is past him he is on his way again
//   stops    the land ends before him: he brakes, by himself
//   looks    he stands there and looks down, for a second and a half; then it goes on along the edge
//   corner   to neither side does it go on: he looks at it, and over his shoulder at whoever plays, and waits for a hand; if none comes he rolls out of there backwards, along his own steps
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
  /** Where he is turning to now, and all of the way, step by step; and since when nothing is in his way any more. */
  to: V3
  line?: V3[]
  clear?: number
  /** So often in a row he has found nothing; where he has not got through, whatever it looks like; where he was at the last look; and the steps along which he rolls back, without turning round, the last one first, for from the last of them it goes on, and until when at the most; how often he has. */
  none?: number
  shut?: V3[]
  was?: V3
  back?: { by: V3[]; till: number }
  backed?: number
  /** He has been along this bay, and it leads nowhere; and he lets himself down from something higher than he would like. */
  bayed?: true
  /** He stands before something he wants to get at (Actor.stops). */
  stands?: true
  dares?: number
  /** Until then he is about to leap down from where he is, that way. */
  leaps?: number
  /** The way out of a dead end, point by point. */
  out?: V3[]
}

const T = {
  /** From this much of a hand on he is steered. */
  hand: 0.3,
  /** So often, in ticks, he looks again where it goes on; and for so long there may be nothing in his way until he has forgotten it. */
  looks: 9, forgets: 20,
  /** Once he has come so far along it, in metres, the way he goes now is his: in a yard with four corners he goes round. And in any case after so many. */
  slides: 4.5, renews: 16,
  /** Radians a second: standing, and at a trot. */
  turns: [3.4, 2.1],
  /** Pushing, and no faster than this for so many ticks: something stands in his way, whether one sees it or not. */
  slow: 0.7, pushes: 26,
  /** So often he looks for a way before it is a corner; and there he looks again after so many ticks: it may have been somebody who has gone by now. */
  tries: 2, again: 50,
  /** So long he waits there for a hand; and after so many corners and right angles in one place he tries nothing more. */
  waits: 104, gives: 7,
  /** And so long he rolls back from what he has run into. */
  thrown: 60,
  /** And to turn to the brink of a roof and roll over it he has so many ticks. */
  leaps: 200,
  /** So long he may take to ride out of a dead end. */
  outs: 900,
  /** Where he has been he remembers by steps of so many metres, so many of them: out of a nook he rolls back along those, at once if it is no more than `near`; so often; and for so many ticks at the most. */
  step: 0.8, trail: 26, near: 6, often: 1, lasts: 420,
  /** At so many looks he has come no farther than that. */
  gets: 0.25, most: 12,
} as const
/** Where the land ends. He brakes so hard (m/s²), stands that far from it, needs so long to see it, and where it goes on along it within so much of a turn he does not stop at all. He looks down so long, and not again so soon; from so near on one sees that he comes too fast; for so many ticks after a hand has steered him out there again he means it, if he then looks straight out, give or take so much; so near beside his way it is in it; and steeper than that, metres for a metre, is no meadow. */
const EDGE = { brake: 7.6, stands: 2.7, sees: 0.12, past: 0.72, beside: 1.5, steep: 1.35, looks: 68, again: 60 * 25, near: 8, means: 75, aims: 0.6 } as const

/** A rail begins there, or ends and may be ridden back. */
const mouths = (w: World, x: number, y: number, z: number): boolean => w.rails.some((a) => a.kind !== 'lift' && [a.points[0], a.both ? a.points.at(-1) : undefined].some((p) => p && Math.hypot(p[0] - x, p[2] - z) < 4 && Math.abs(p[1] - y) < 2.5))
/** How far it is to where there is nothing any more, the way he goes: along the road he is on, or straight on; on open land also if it is right beside that, or if it goes down there as no meadow does. */
function toEdge(w: World, near: readonly Near[], r: Wheel, far: number): number {
  const road = roadAt(w, r), on = !road || Math.abs(road.off) > 0.35 ? null : road, [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  let foot = heightAt(w.land, r.at[0], r.at[2])
  const land = !on && Math.abs(foot - r.at[1]) < 0.4
  for (let d = 0.8; d <= far; d += 0.8) {
    const [x, y, z] = on ? farther(on, r.at, d) : [r.at[0] + c * d, land ? foot : r.at[1], r.at[2] + n * d]
    // Where a wire begins he is not to stop.
    if (gone(w, near, x, y, z)) return mouths(w, x, y, z) ? Infinity : d
    if (!land) continue
    const was = foot
    foot = heightAt(w.land, x, z)
    if (foot < was - EDGE.steep * 0.8 || gone(w, near, x - n * EDGE.beside, foot, z + c * EDGE.beside) || gone(w, near, x + n * EDGE.beside, foot, z - c * EDGE.beside)) return d
  }
  return Infinity
}
/** How far to his right straight out over the edge is, in radians, from the way he looks. */
function outAt(w: World, r: Wheel): number {
  const [x, , z] = r.at, e = w.map.edge!, u = e(x - 2, z) - e(x + 2, z), v = e(x, z - 2) - e(x, z + 2)
  return wrap(r.yaw - Math.atan2(-v, u))
}
/** A hand that points that way turns him out there. Any tap had counted, even one away from it, and then nothing stopped him any more (an agent, 2027-01-01). */
const leadsOut = (w: World, r: Wheel, lean: number): boolean => w.map.edge!(r.at[0], r.at[2]) < 30 && outAt(w, r) * lean > 0
const stopsIn = (v: number): number => (v * v) / (2 * EDGE.brake) + v * EDGE.sees
/** He comes to the edge so fast that he cannot stop any more: 0 not, 1 by far. He leans back, and pulls his ears in (hero/wheel.ts). */
function tooFast(w: World, near: readonly Near[], r: Wheel): number | undefined {
  if (r.v < 3 || w.map.edge!(r.at[0], r.at[2]) > EDGE.near) return undefined
  const d = toEdge(w, near, r, EDGE.near)
  return d === Infinity ? undefined : clamp((stopsIn(r.v) + 1.4 - d) / 3 + 0.3) || undefined
}

/** So many ticks he stands before what stops him and holds W; and for so many after that it does not stop him again, or he never comes away from it. */
const WANTS = 60 * 6, GAVE_UP = 60 * 15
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
  // The same corner again: his own steps do not lead out of it.
  const was = r.cornered
  r.cornered = was && Math.hypot(was.at[0] - r.at[0], was.at[2] - r.at[2]) < 6 ? { ...was, at: r.at, n: was.n + 1 } : { at: r.at, n: 1, way }
  return begins(s, r, 'corner', { way, shut: r.gets?.shut })
}
/** What he shows of it is over, for whatever reason. */
export function stopsShowing(s: State): void { if (s.act?.kind === 'peers' || s.act?.kind === 'stumped') s.act = null }

/** Before he rolls: the keys as he takes them, and how fast he turns by himself, radians a second to the right; null: nothing of this is going on. */
export function onward(w: World, s: State, r: Wheel, key: Required<Input>, here: Rest | null, near: readonly Near[]): { key: Required<Input>; turn: number | null } | null {
  r.hurries = undefined
  if (s.auto || s.led || s.carry?.through) return null
  // Hands off, back, to the side, or away from the ground: it is his again.
  // So he stands: on a slope he holds the brake for it.
  const steep = !!here && Math.hypot(here.slope, here.cross) >= DRIVE.holds, rest = steep ? -1 : 0
  if (Math.abs(key.lean) >= T.hand && here && leadsOut(w, r, key.lean)) r.steered = s.tick
  const takes = key.drive <= 0 || Math.abs(key.lean) >= T.hand || key.jump
  // Nobody touches a key, and there the land ends: he brakes as he does with W held, and stands. Letting go had been the one sure way down (an agent, 2027-01-01).
  if (!key.drive && Math.abs(key.lean) < T.hand && !key.jump && here && !r.wait && !r.air && r.wet <= 0.4 && !r.cliff && (r.v > 0.3 || (steep && r.v >= 0 && r.gets?.is === 'stops')) && w.map.edge!(r.at[0], r.at[2]) < 40) {
    const needs = stopsIn(r.v) + EDGE.stands
    if (r.gets?.is === 'stops' || toEdge(w, near, r, needs + 0.8) <= needs) {
      if (r.gets?.is !== 'stops') begins(s, r, 'stops')
      r.hurries = clamp((r.v - 1.6) / 4) || undefined
      return { key: { ...key, drive: -1 }, turn: 0 }
    }
  }
  if (takes || r.wait || r.air || !here || r.wet > 0.4 || r.cliff) {
    // Over a bump he is still about the same.
    if (r.gets && (takes || r.air > 20 || r.wet > 0.4)) {
      r.gets = undefined
      stopsShowing(s)
    }
    r.pushed = 0
    if (!r.air && here && key.drive >= 0) r.hurries = tooFast(w, near, r)
    // Nobody touches a key, and he stands: he goes on looking where he looked. Balancing had turned him, and the view with him, from the finest peak there is to some milk cans (2027-01-01).
    return !key.drive && !key.lean && here && !r.air && !r.wet && Math.abs(r.v) < 0.3 ? { key, turn: 0 } : null
  }
  const last = r.trail?.at(-1)
  if (!last || Math.hypot(r.at[0] - last[0], r.at[2] - last[2]) > T.step) { if (!r.gets?.back) r.trail = [...(r.trail ?? []), r.at].slice(-T.trail) }
  const goes = (drive: number, turn = 0): { key: Required<Input>; turn: number } => { if (drive <= 0) r.pushed = 0; return { key: { ...key, drive }, turn } }
  // Whoever still rolls back from before pushes against nothing, unless he has just been thrown back by it.
  r.pushed = r.v < T.slow && (r.v > -0.3 || s.tick - (r.met ?? -1e6) < T.thrown) ? (r.pushed ?? 0) + 1 : 0
  let g = r.gets
  // The edge comes before everything else.
  if (!g || g.is === 'along') g = edgeAhead(w, s, r, near) ?? g
  if (g?.is === 'stops') {
    // And he leans back for it with all he has.
    if (r.v > 2.6) { r.hurries = clamp((r.v - 1.6) / 4); return goes(-1) }
    if (r.peered === undefined || s.tick - r.peered > EDGE.again) {
      r.peered = s.tick
      s.act = { kind: 'peers', tick: s.tick }
      say(s, 'peers', 2, r.at)
      g = begins(s, r, 'looks', { way: g.way })
    } else g = turnsAside(w, s, r, near)
  }
  if (g?.is === 'looks') {
    if (s.tick - g.since < EDGE.looks) return goes(r.v > 0.3 ? -1 : rest)
    stopsShowing(s)
    g = turnsAside(w, s, r, near)
  }
  const met = r.met !== undefined && s.tick - r.met < 2, stuck = met || r.pushed > T.pushes || (here.slope > TURN.steep && r.v < 1)
  if (!g) {
    if (!stuck) return null
    const road = roadAt(w, r)
    g = begins(s, r, 'along', { way: road && Math.abs(road.off) < 0.5 ? wrap(r.yaw + road.off) : r.yaw })
  }
  // Somebody lets him no farther, or it is shut: that is what he stands before, for as long as it is so.
  const stands = s.tick - (r.stop ?? -99) < 8 && s.tick - (r.gaveUp ?? -1e9) > GAVE_UP
  if (stands && g.is !== 'corner') { g = corner(s, r, g.way); g.stands = true }
  if (g.is === 'corner') {
    r.stuck = r.pushed = 0
    r.v *= 0.86
    // What he wants to get at does not open: then it is a corner like any other, and he looks for a way out. Before the car of the cableway he had stood for good (an agent, 2027-01-01).
    if (g.stands && s.tick - g.since > WANTS) {
      r.gaveUp = s.tick
      Object.assign(g, { stands: undefined, since: s.tick - T.waits + 1 })
    }
    if (g.stands && !stands && r.gaveUp !== s.tick) {
      r.gets = undefined
      stopsShowing(s)
      return null
    }
    const waited = s.tick - g.since, wants = !!g.stands, faces = clamp(wrap(r.yaw - g.way) * 4, -2, 2)
    // No hand has come: he rides out of there, if that is no farther round than a right angle from the way he was going (the lead, 2027-01-01). Else he waits.
    const out = !wants && waited === T.waits && (r.cornered?.n ?? 0) < T.gives ? wayOut(w, near, r, r.cornered?.way ?? g.way) : null
    if (out?.length) {
      stopsShowing(s)
      g = begins(s, r, 'along', { way: r.yaw, out })
      return goes(rest, 0)
    }
    const stays = (r.cornered?.n ?? 0) > 2, back = wants || stays || waited < T.waits || (waited - T.waits) % T.again ? null : backs(w, s, near, r, { ...g, bayed: true }, T.trail)
    const dares = !back && !wants && waited >= T.waits && waited % T.again === 0 && ways(w, near, r, g.way, 0, [], r.at, DARES) ? DARES : undefined
    if (!back && !dares) {
      // It may have been somebody who has gone by now.
      const open = !wants && waited % T.again === T.again - 1 ? ways(w, near, r, g.way, 0, g.shut) : null
      // Nor behind him, nor down from it: he looks a right angle farther round, and waits there once more. That is no ride back: he stands, and whoever plays sees him look for a way. When he has looked all round he stands there and waits for a hand.
      if (!wants && (r.cornered?.n ?? 0) < T.gives && waited >= (stays ? 40 : T.waits + 30) && (!open || open.bay)) {
        const first = r.cornered?.way ?? g.way, sides = ([g.side || 1, -(g.side || 1)] as (1 | -1)[]).filter((d) => Math.abs(wrap(g!.way + (d * Math.PI) / 2 - first)) < ROUND).map((d) => ({ d, to: ways(w, near, r, wrap(g!.way + (d * Math.PI) / 2), 0) })), best = sides.find((o) => o.to && !o.to.bay) ?? sides.find((o) => o.to) ?? sides[0]
        // Up on a roof every way comes back to the same nook: down he goes. Everybody who had rung the bell on the hives had stood there for good (an agent, 2027-01-01).
        const down = !best?.to || best.to.bay || (r.cornered?.n ?? 0) > 1 ? leaps(w, near, r, r.cornered?.way ?? g.way, r.cornered?.not) : null
        if (down !== null) {
          stopsShowing(s)
          r.cornered = { ...r.cornered, at: r.at, n: r.cornered?.n ?? 1, not: [...(r.cornered?.not ?? []), down] }
          g = begins(s, r, 'along', { way: down, leaps: s.tick + T.leaps })
          return goes(rest, 0)
        }
        // To both sides he has looked: now it is the hand's.
        if (!best) return goes(rest, faces)
        const way = wrap(g.way + (best.d * Math.PI) / 2)
        r.cornered = { ...r.cornered, at: r.cornered?.at ?? r.at, n: (r.cornered?.n ?? 0) + 1 }
        if (!best.to) { g = begins(s, r, 'corner', { way, side: best.d }); return goes(rest, 0) }
        stopsShowing(s)
        g = begins(s, r, 'along', { way, to: best.to.to })
        return goes(rest, 0)
      }
      if (!open || open.bay) return goes(rest, faces)
    }
    stopsShowing(s)
    // What he has got into he does not go into once more.
    g = begins(s, r, 'along', { way: g.way, shut: back ? [...(g.shut ?? []), ...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]): V3 => [r.at[0] + a!, r.at[1], r.at[2] + b!])].slice(-T.most) : g.shut, ...(back && { back, backed: T.often, bayed: true }), dares })
  }
  if (g.out) {
    while (g.out[0] && Math.hypot(r.at[0] - g.out[0][0], r.at[2] - g.out[0][2]) < 1.5) g.out.shift()
    if (g.out[0] && s.tick - g.since < T.outs && r.pushed < T.again) {
      const off = -turnsTo(r, g.out[0])
      r.stuck = 0
      return goes(Math.abs(off) > 0.8 && r.v < 2.5 ? rest : Math.abs(off) > 0.8 ? -1 : 1, clamp(off * 5, -2.6, 2.6))
    }
    // He is out, or something has come into his way: on from here as ever.
    r.gets = undefined
    r.trail = []
    return null
  }
  if (g.leaps) {
    r.stuck = r.pushed = 0
    if (s.tick < g.leaps) return goes(Math.abs(wrap(r.yaw - g.way)) < 0.3 ? 1 : 0, clamp(wrap(r.yaw - g.way) * 4, -2.4, 2.4))
    g.leaps = undefined
  }
  // Along it.
  if (g.back) {
    r.stuck = 0
    const { by, till } = g.back
    while (by[0] && Math.hypot(r.at[0] - by[0][0], r.at[2] - by[0][2]) < 0.6) by.shift()
    // His back goes first; and if something stands there now, that was it.
    if (s.tick < till && by[0] && !(met && s.tick - g.since > 12)) return goes(-1, clamp(-wrap(turnsTo(r, by[0]) + Math.PI) * 4, -2.4, 2.4))
    Object.assign(g, { back: undefined, since: s.tick, line: undefined })
  }
  const age = s.tick - g.since, slid = Math.hypot(r.at[0] - g.from[0], r.at[2] - g.from[2])
  if (age % T.looks === 0) {
    if (slid > T.renews) g = begins(s, r, 'along')
    // He goes where it is open, and it is not: that much the ground knows better.
    if (stuck && g.was && Math.hypot(r.at[0] - g.was[0], r.at[2] - g.was[2]) < T.gets && Math.abs(turnsTo(r, g.to)) < 0.4) g.shut = [...(g.shut ?? []), [r.at[0] + Math.cos(r.yaw) * 0.9, r.at[1], r.at[2] - Math.sin(r.yaw) * 0.9] as V3].slice(-T.most)
    else if (g.line && !met && !g.clear) {
      // As long as nothing stops him he keeps to the way he has found, as far along it as he sees: looked for anew at each step there was sometimes none.
      let on = g.line.length - 1
      while (on >= 0 && !sees(w, near, r, g.line[on]!, g.way, g.dares)) on--
      if (on >= 0 && on < g.line.length - 2) { g.to = g.line[on]!; g.was = r.at; return goes(...turning(r, g, key)) }
    }
    g.was = r.at
    let way = ways(w, near, r, g.way, g.side, g.dares ? [] : g.shut, r.at, g.dares)
    if (!way && g.side) { way = ways(w, near, r, g.way, 0, g.shut); if (way) g.side = 0 }
    if (way?.bay && g.bayed) way = null
    if ((!way || way.bay) && slid > T.slides) {
      const now = ways(w, near, r, r.yaw, 0)
      if (now && !(now.bay && g.bayed)) { g = begins(s, r, 'along'); way = now }
    }
    g.none = way ? 0 : (g.none ?? 0) + 1
    if (!way) {
      if (g.none < T.tries) return goes(rest)
      // Out of a nook he rolls backwards, and looks where he was going all the while.
      const back = (g.backed ?? 0) < T.often ? backs(w, s, near, r, g, T.near) : null
      if (back) {
        Object.assign(g, { back, backed: (g.backed ?? 0) + 1, none: 0, side: 0 } satisfies Partial<Gets>)
        return goes(-1)
      }
      corner(s, r, g.way)
      return goes(rest)
    }
    g.to = way.to
    g.line = way.line
    if (way.bay) g.bayed = true
    if (way.side) g.side ||= way.side
    g.clear = way.clear && !stuck && Math.abs(wrap(r.yaw - g.way)) < 0.15 ? g.clear ?? s.tick : undefined
    if (g.clear !== undefined && s.tick - g.clear >= T.forgets) {
      r.gets = undefined
      return null
    }
  }
  return goes(...turning(r, g, key))
}
/** Back along his own steps, no more than so many, to the first of them from which it goes on; null: there is none. */
function backs(w: World, s: State, near: readonly Near[], r: Wheel, g: Gets, most: number): Gets['back'] | null {
  const trail = [...(r.trail ?? [])].reverse().slice(0, most + 1), n = trail.findIndex((at, i) => { const to = i > 0 && ways(w, near, r, g.way, 0, g.shut, at); return !!to && !(to.bay && g.bayed) })
  if (n < 1) return null
  r.trail = r.trail!.slice(0, -n)
  return { by: trail.slice(0, n + 1), till: s.tick + T.lasts }
}
/** That step of the way lies before him, and nothing is in between. */
const sees = (w: World, near: readonly Near[], r: Wheel, p: V3, way: number, down?: number): boolean => Math.hypot(p[0] - r.at[0], p[2] - r.at[2]) > 0.9 && Math.abs(wrap(r.yaw + turnsTo(r, p) - way)) < ROUND && straight(w, near, r.at, p, 0, false, down)
/** W or not, and how fast he turns to where he goes. */
function turning(r: Wheel, g: Gets, key: Required<Input>): [drive: number, turn: number] {
  // Never farther than a right angle from his way.
  const off = wrap(g.way + clamp(wrap(r.yaw + turnsTo(r, g.to) - g.way), -ROUND, ROUND) - r.yaw), most = T.turns[0] + (T.turns[1] - T.turns[0]) * clamp(Math.abs(r.v) / 6)
  // If it is far he turns on the spot first: pushing against the wall meanwhile would only throw him back.
  const waits = Math.abs(off) > 0.7 && r.v < 2.5
  if (Math.abs(off) > 0.4) r.pushed = 0
  return [waits ? (r.v < -0.3 ? 1 : 0) : key.drive, clamp(-off * 9, -most, most)]
}

/** Past it, well away from the edge; or else as near to that as one dares. */
function ways(w: World, near: readonly Near[], r: Wheel, way: number, side: 1 | -1 | 0, shut: readonly V3[] = [], from: V3 = r.at, down?: number): Past | null {
  let bay: Past | null = null
  for (const keeps of w.map.edge!(r.at[0], r.at[2]) < 20 ? [KEEPS, 1.2, 0.45] : [KEEPS]) {
    const a = past(w, near, r, from, way, side, keeps, shut, down)
    if (a && !a.bay) return a
    bay ??= a
  }
  return bay
}
/** He has seen enough of it: the way along it is his from now on, and not the one out there. */
function turnsAside(w: World, s: State, r: Wheel, near: readonly Near[]): Gets {
  const to = ways(w, near, r, r.yaw, 0)
  // Where it goes on nowhere he goes back along his own steps.
  return to ? begins(s, r, 'along', { to: to.to, way: wrap(r.yaw + turnsTo(r, to.to)) }) : corner(s, r, r.yaw)
}

/** Is it time to do something about it? Null: no. Where it goes on within a little of his way he only turns there, and does not stop. */
function edgeAhead(w: World, s: State, r: Wheel, near: readonly Near[]): Gets | null {
  // He has looked down there already, and somebody steers him there again: then he wants to.
  if (r.peered !== undefined && r.steered !== undefined && s.tick - r.peered < EDGE.again && r.steered > r.peered + EDGE.looks && s.tick - r.steered < EDGE.means && Math.abs(outAt(w, r)) < EDGE.aims) return null
  if (r.v < 0.5 || w.map.edge!(r.at[0], r.at[2]) > 40) return null
  const needs = stopsIn(r.v) + EDGE.stands
  if (toEdge(w, near, r, needs + 0.8) > needs) return null
  r.hurries = tooFast(w, near, r)
  const way = past(w, near, r, r.at, r.yaw, 0, KEEPS)
  // Along here it goes on without a stop, and that is his way from now on: he does not want out there again at the next bend.
  if (way && Math.abs(turnsTo(r, way.to)) <= EDGE.past) return begins(s, r, 'along', { to: way.to, way: wrap(r.yaw + turnsTo(r, way.to)) })
  return begins(s, r, 'stops')
}
