import { bellsOf, GREAT, middleOf } from '../../alp/bells'
import { gathersAt } from '../../alp/lanterns'
import { goalOf, liftsOf, meOf } from '../../isle/lift'
import { metresTo, onTheWay, rolls } from '../../isle/route'
import { steer } from '../../isle/steer'
import type { Input, State, V3, Wheel, World } from '../../types'
import type { Rules } from './state'

// Somebody who knows what one does here: the autopilot, and the three people of the check. Where he wants to go is one function of the state (`aims`); how well he gets there is his own affair (`SKILLS`).

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** What he is about, and where that is; `to` from where one goes straight at it. */
export interface Aim { what: 'bell' | 'guest' | 'home' | 'wire' | 'great' | 'back' | 'yard'; id: string; at: V3; to?: V3 }
/** `leaves`: bells he has given up for now. */
export function aims(r: Rules, s: State, w: World, leaves: ReadonlySet<string> = new Set()): Aim | null {
  const at = s.ride.at, on = liftsOf(w).filter((a) => meOf(s, a.id)?.does === 'rides')
  if (r.eve?.is === 'calls') {
    const g = bellsOf(w).find((a) => a.bell.id === GREAT)!.bell, rail = w.rails.find((x) => x.id.endsWith('wire')), far = flat(middleOf(s, g), at)
    if (far < 24 || !rail) return { what: 'great', id: GREAT, at: middleOf(s, g) }
    const p = rail.points[0]!, q = rail.points[1]!, l = flat(p, q) || 1
    return { what: 'wire', id: rail.id, at: p, to: [p[0] - ((q[0] - p[0]) / l) * 11, p[1], p[2] - ((q[2] - p[2]) / l) * 11] }
  }
  if (r.eve?.is === 'back') {
    const g = bellsOf(w).find((a) => a.bell.id === GREAT)?.bell, rail = w.rails.find((x) => x.id.endsWith('wire'))
    if (g && rail && flat(middleOf(s, g), at) < 24) { const p = rail.points.at(-1)!, q = rail.points.at(-2)!, l = flat(p, q) || 1; return { what: 'back', id: rail.id, at: p, to: [p[0] - ((q[0] - p[0]) / l) * 4, p[1], p[2] - ((q[2] - p[2]) / l) * 4] } }
    return { what: 'yard', id: 'yard', at: gathersAt(w).at }
  }
  if (on.length) { const l = on[0]!.lift, to = goalOf(w, l, s); if (to) return { what: 'home', id: on[0]!.id, at: to } }
  const far = (p: V3): number => metresTo(w, at, p)
  const bells = r.eve ? [] : bellsOf(w).filter((a) => a.bell.id !== GREAT && !r.bells.includes(a.bell.id) && !leaves.has(a.bell.id)).map((a): Aim & { far: number } => { const o = middleOf(s, a.bell); return { what: 'bell', id: a.bell.id, at: o, far: far(o) + Math.max(0, o[1] - at[1] - 14) * 5 } })
  const all = [...bells, ...liftsOf(w).flatMap((a) => { const me = meOf(s, a.id); return me?.does === 'waits' && me.at[1] > -900 && !leaves.has(a.id) ? [{ what: 'guest' as const, id: a.id, at: me.at, far: far(me.at) * 1.1 }] : [] })]
  return all.sort((a, b) => a.far - b.far)[0] ?? null
}

/** The keys that take him there. */
function towards(aim: Aim, s: State, w: World): Input {
  const r = s.ride as Wheel, near = flat(aim.at, r.at), over = Math.abs(aim.at[1] - r.at[1])
  if (s.rail) {
    // On the wire he looks at his feet: against the lean, and slowly where it swings.
    return { drive: r.v < 4.2 ? 1 : r.v > 5.5 ? -1 : 0, lean: Math.abs(r.lean) > 0.1 ? -Math.sign(r.lean) * Math.min(1, Math.abs(r.lean) * 4) : 0 }
  }
  if (aim.to) {
    // Onto a wire one goes along it: first to a point behind its beginning.
    const line = [aim.at[0] - aim.to[0], aim.at[2] - aim.to[2]] as const, l = Math.hypot(...line) || 1, along = ((r.at[0] - aim.to[0]) * line[0] + (r.at[2] - aim.to[2]) * line[1]) / l, aside = Math.abs((r.at[0] - aim.to[0]) * line[1] - (r.at[2] - aim.to[2]) * line[0]) / l
    if (along > -3 && aside < 2.2) return steer(s, [aim.at[0] + (line[0] / l) * 5, aim.at[1], aim.at[2] + (line[1] / l) * 5], 4)
    if (flat(aim.to, r.at) < 40 && rolls(w, r.at, aim.to)) return steer(s, aim.to, flat(aim.to, r.at) < 9 ? 3.4 : 6)
    return steer(s, onTheWay(w, r.at, aim.to, 11), 8)
  }
  if (near < 30 || (near < 70 && over < 9 && rolls(w, r.at, aim.at))) return steer(s, aim.at, near < 10 ? 4 : 7)
  return steer(s, onTheWay(w, r.at, aim.at, 12), 8.5)
}

/** How soon he sees something, how far beside it he steers, how often he looks away, and whether he sees it when he is about to go over. */
export const SKILLS = {
  good: { late: 7, off: 0.05, away: 0, saves: 1 },
  average: { late: 14, off: 0.16, away: 0.0012, saves: 0.85 },
  beginner: { late: 26, off: 0.34, away: 0.003, saves: 0.5 },
} as const
export type Skill = keyof typeof SKILLS

export interface Hands { (r: Rules, s: State, w: World): Input; /** What he is about now, for whoever looks on; and what he has given up. */ aim: Aim | null; gave: string[] }
export function hands(skill: Skill = 'good', seed = 1): Hands {
  const k = SKILLS[skill], queue: Input[] = [], leaves = new Set<string>()
  let n = (seed * 62071 + 11) >>> 0, away = 0, drift = 0, since = 0, beside = 0, about = '', stuck = 0, was: V3 = [0, 0, 0], back = 0
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  const me = ((r: Rules, s: State, w: World): Input => {
    if (r.first && r.first.is === 'sleeps') return {}
    if (r.first && r.first.is !== 'out') return { drive: 1 }
    if (s.held || r.struck?.held) return {}
    const aim = (me.aim = aims(r, s, w, leaves))
    if (!aim && leaves.size) leaves.clear()
    if (!aim) return { drive: s.ride.v < 6 ? 1 : 0 }
    if (aim.id !== about) [about, since, beside] = [aim.id, s.tick, 0]
    if (flat(aim.at, s.ride.at) < 45) beside++
    // After a minute beside one thing, or five on the way to it, he goes on to the next, and comes back to it when there is nothing else.
    if ((aim.what === 'bell' || aim.what === 'guest') && (beside > 60 * 60 || s.tick - since > 60 * 300)) {
      leaves.add(aim.id)
      about = ''
      me.gave.push(aim.id)
      if (leaves.size > 5) leaves.clear()
    }
    if (s.tick % 90 === 0) { stuck = !s.fall && !s.rail && flat(was, s.ride.at) < 0.8 ? stuck + 1 : 0; was = s.ride.at; if (stuck > 1) [back, stuck] = [s.tick + 70, 0] }
    if (s.tick % 40 === 0) drift = (dice() - 0.5) * 2 * k.off
    if (away <= 0 && dice() < k.away) away = 40 + dice() * 60
    away--
    const ride = s.ride as Wheel, falls = !s.rail && !!ride.trouble && dice() < k.saves + 0.4
    const keys = s.tick < back ? { drive: -1, lean: 0.4 } : falls ? { drive: 1, lean: -Math.sign(ride.lean) } : towards(aim, s, w)
    queue.push({ ...keys, lean: Math.max(-1, Math.min(1, (keys.lean ?? 0) + (s.rail ? drift * 0.5 : drift))) })
    while (queue.length > k.late + 1) queue.shift()
    return away > 0 ? { ...queue[0], lean: 0 } : queue[0]!
  }) as Hands
  me.aim = null
  me.gave = []
  return me
}
