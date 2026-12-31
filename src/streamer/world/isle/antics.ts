import { roll, say } from '../ride'
import { hatAt } from '../ride/hats'
import { regard } from '../ride/regard'
import type { Eye, Input, State, V3, World } from '../types'

// What the autopilot does between two places, so that no ten seconds of it look like the ten before: he hops along, weaves, rides
// a ring round nothing, wakes everybody up. And where a hat lies that is not his yet he stops, reaches for it, jumps too short
// twice, and rolls on: so that whoever watches knows where one is, and wants to have the wheel.

type Trick = 'hops' | 'weaves' | 'ring' | 'wakes' | 'high'
const TRICKS: readonly Trick[] = ['hops', 'weaves', 'wakes', 'high', 'ring']
/** How long each takes, in ticks. */
const LONG: Record<Trick, number> = { hops: 150, weaves: 200, ring: 170, wakes: 100, high: 80 }
/** Ticks without anything to look at after which he does something; ticks between two hats he looks at. */
const QUIET = 240, HATS = 45 * 60
/** The ticks of it: he stands; reaches; the two jumps; how it makes him feel; and on. And how far round him the eye goes for it, in radians, and how many times as far off. */
const GAZE = { stands: 70, jumps: [130, 185], sad: 250, over: 350, goes: 84, round: 0.8, far: 1.45 } as const

export interface Play {
  /** The tick at which something last happened that one can see. */
  seen: number
  trick: { what: Trick; tick: number; side: 1 | -1 } | null
  nth: number
  /** `eye`: from where one sees him and it, and nothing stands before them. */
  gaze: { hat: string; at: V3; eye: V3 | null; tick: number } | null
  gazed: number
  /** The hats he has looked at on this round. */
  shown: string[]
}
export const playful = (): Play => ({ seen: 0, trick: null, nth: 0, gaze: null, gazed: -HATS, shown: [] })

/** The nearest hat that is not his and that one can see from here: beside him or over him, not under his feet. */
function missing(p: Play, s: State, w: World): { hat: string; at: V3 } | null {
  let best: { hat: string; at: V3 } | null = null
  let near = 12
  for (const h of w.hats) {
    if (s.found.includes(h.hat) || p.shown.includes(h.hat)) continue
    const at = hatAt(w, s, h)
    if (!at) continue
    const up = at[1] - s.ride.at[1]
    const far = Math.hypot(at[0] - s.ride.at[0], at[2] - s.ride.at[2])
    if (far < near && far > 1.5 && up > -1.5 && up < 8) [best, near] = [{ hat: h.hat, at }, far]
  }
  return best
}

/** The keys for it, or null for none of it: `go` are those with which he would go on. */
export function play(p: Play, s: State, w: World, go: Input, calm: boolean): Input | null {
  const now = s.tick
  if (s.moments.some((m) => m.tick === now && m.weight >= 2)) p.seen = now
  const r = s.ride
  if (p.gaze) {
    const age = now - p.gaze.tick
    if (age > GAZE.over) {
      s.act = null
      p.gaze = null
      p.seen = now
      return null
    }
    // He stands by now: is there a place from which one sees both?
    if (age === GAZE.stands - 20) p.gaze.eye = stand(w, r.at, p.gaze.at)
    if (age === GAZE.stands) s.act = { kind: 'point', tick: now, at: p.gaze.at }
    if (age === GAZE.sad) {
      s.act = { kind: 'shrug', tick: now }
      say(s, 'sigh', 2, r.at)
    }
    if (GAZE.jumps.some((j) => age >= j && age < j + (j === GAZE.jumps[1] ? 26 : 5))) return { jump: true }
    return Math.abs(r.v) > 0.5 && !r.air ? { drive: -Math.sign(r.v) } : {}
  }
  if (now - p.gazed > HATS && calm) {
    const h = missing(p, s, w)
    if (h) {
      Object.assign(p, { gaze: { ...h, eye: null, tick: now }, gazed: now, trick: null })
      p.shown.push(h.hat)
      say(s, 'shows', 3, h.at, 1, h.hat)
      return { drive: -1 }
    }
  }
  if (!p.trick) {
    // On a bridge or beside an ox he does nothing bold; but he can always wake somebody up.
    const room = calm && r.v >= 3
    if (now - p.seen < (room ? QUIET : QUIET + 90)) return null
    // Each in turn, but the ring only where there is room for it.
    let what: Trick = room ? TRICKS[p.nth++ % TRICKS.length] : 'wakes'
    if (what === 'ring' && w.solid.touch(r.at, 7).some((c) => c.n[1] < 0.6)) what = 'hops'
    p.trick = { what, tick: now, side: roll(s) < 0.5 ? -1 : 1 }
    p.seen = now
    say(s, 'antic', 2, r.at, 1, what)
  }
  const { what, tick, side } = p.trick
  const age = now - tick
  if (age > LONG[what]) {
    p.trick = null
    s.act = null
    // And, did you see that?
    if (r.kind === 'wheel') regard(r, 1.2)
    return null
  }
  p.seen = now
  switch (what) {
    case 'hops': return { ...go, jump: age % 48 < 6 }
    case 'high': return { ...go, jump: age < 30 }
    case 'weaves': return { drive: 1, lean: 0.75 * side * Math.sin((age / 100) * Math.PI * 2) * Math.min(1, (LONG.weaves - age) / 30) + (go.lean ?? 0) * 0.5 }
    case 'ring': return { drive: r.v < 4.5 ? 1 : 0, lean: side * 0.85 }
    case 'wakes': return { ...go, squeak: age % 34 < 3 }
  }
}

export const between = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.4, (a[2] + b[2]) / 2]
/** From one side of the two, from the other, or from higher up: the first place from which one sees both. Null: from nowhere. */
export function stand(w: World, a: V3, b: V3): V3 | null {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
  const far = Math.hypot(dx, dz) || 1
  const mid = between(a, b)
  const back = 6.5 + Math.max(far, Math.abs(b[1] - a[1]) * 1.5) * 0.85
  const clear = (o: V3, to: V3): boolean => {
    const d = [to[0] - o[0], to[1] - o[1], to[2] - o[2]]
    const n = Math.ceil(Math.hypot(d[0], d[1], d[2]) / 0.6)
    for (let i = 0; i < n - 2; i++) if (w.solid.touch([o[0] + (d[0] * i) / n, o[1] + (d[1] * i) / n, o[2] + (d[2] * i) / n], i ? 0.15 : 0.5).length) return false
    return true
  }
  for (const [side, up, on] of [[1, 1.6, -2], [-1, 1.6, -2], [1, 4.5, -2], [-1, 4.5, -2], [1, 3, 5], [-1, 3, 5]]) {
    const at: V3 = [mid[0] + ((-dz * side) / far) * back + (dx / far) * on, Math.max(a[1], mid[1]) + up, mid[2] + ((dx * side) / far) * back + (dz / far) * on]
    if (clear(at, [a[0], a[1] + 2.4, a[2]]) && clear(at, [b[0], b[1] + 0.5, b[2]])) return at
  }
  return null
}

const smooth = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
/** While he looks at a hat the eye goes to one side, so that one sees him, the hat, and how far it is. */
export function gazeEye(p: Play | undefined, s: State, own: Eye): Eye | null {
  if (!p?.gaze?.eye) return null
  const age = s.tick - p.gaze.tick
  // At leisure, there and back: in half a second it had been a jump to whoever watched.
  const u = smooth((age - GAZE.stands + 20) / GAZE.goes) * smooth((GAZE.over - age) / GAZE.goes)
  if (u <= 0) return null
  const [a, b] = [s.ride.at, p.gaze.at]
  const mid = between(a, b)
  const at = p.gaze.eye
  const mix = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u]
  // Round him and not through him: the straight way there had whirled the picture right round in a few ticks.
  const [r0, r1] = [Math.hypot(own.at[0] - a[0], own.at[2] - a[2]), Math.hypot(at[0] - a[0], at[2] - a[2])], from = Math.atan2(own.at[2] - a[2], own.at[0] - a[0]), turn = Math.atan2(at[2] - a[2], at[0] - a[0]) - from
  // And not half round him, nor so far off that he is lost: he stands there and has hardly moved.
  const way = Math.atan2(Math.sin(turn), Math.cos(turn)), round = from + Math.max(-GAZE.round, Math.min(GAZE.round, way)) * u, far = r0 + (Math.min(r1, r0 * GAZE.far) - r0) * u, goes: V3 = [a[0] + Math.cos(round) * far, own.at[1] + (at[1] - own.at[1]) * u, a[2] + Math.sin(round) * far]
  return { ...own, at: goes, aim: mix(own.aim, mid), up: [0, 1, 0], wide: own.wide + (0.9 - own.wide) * u, on: a }
}
