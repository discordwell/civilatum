import { bellsOf, GREAT, middleOf, type Bell } from '../../alp/bells'
import { gathersAt } from '../../alp/lanterns'
import { goalOf, liftsOf, meOf } from '../../isle/lift'
import { metresTo, rolls, wayTo } from '../../isle/route'
import { hand } from '../../isle/lines/hands'
import { steer } from '../../isle/steer'
import type { Input, State, V3, Wheel, World } from '../../types'
import type { Rules } from './state'
import { onUp, upTo } from './ups'

// Somebody who knows what one does here: the autopilot, and the three people of the check. Where he wants to go is one function of the state (`aims`); how well he gets there is his own affair (`SKILLS`).

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Where he has to be to ring it: on what is right under it, or where one rings it from. */
export function stand(w: World, s: State, b: Bell): V3 {
  const by = b.by?.(s), o = middleOf(s, b)
  if (by) return by
  // Right under it, or on the end of whatever it hangs out over.
  const from = o[1] - (b.size ?? 2.2) * 0.45, under = (r: number, a: number): V3 => { const x = o[0] + r * Math.cos(a), z = o[2] + r * Math.sin(a); return [x, w.solid.under(x, from, z)?.y ?? -Infinity, z] }
  for (const r of [0, 1, 2]) for (let k = 0; k < (r ? 8 : 1); k++) { const p = under(r, (k * Math.PI) / 4); if (o[1] - p[1] < 8) return p }
  return [o[0], o[1] - 3, o[2]]
}
/** What he is about, and where that is; `to` from where one goes straight at it. */
export interface Aim { what: 'bell' | 'guest' | 'home' | 'sight' | 'wire' | 'great' | 'back' | 'yard'; id: string; at: V3; to?: V3 }
/** `leaves`: bells he has given up for now. `keeps`: what he has set out for; for that he goes unless something else is a good deal nearer. */
export function aims(r: Rules, s: State, w: World, leaves: ReadonlySet<string> = new Set(), keeps = ''): Aim | null {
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
  const bells = r.eve ? [] : bellsOf(w).filter((a) => a.bell.id !== GREAT && !r.bells.includes(a.bell.id) && !leaves.has(a.bell.id)).map((a): Aim & { far: number } => { const o = stand(w, s, a.bell), up = upTo(w, a.bell.id); return { what: 'bell', id: a.bell.id, at: o, far: up ? far(up.points[0]!) + onwards(up.points) * 2 : far(o) + Math.max(0, o[1] - at[1] - 14) * 5 } })
  const all = [...bells, ...liftsOf(w).flatMap((a) => { const me = meOf(s, a.id); return me?.does === 'waits' && me.at[1] > -900 && !leaves.has(a.id) ? [{ what: 'guest' as const, id: a.id, at: me.at, far: far(me.at) * 1.1 }] : [] })]
  const near = (a: { id: string; far: number }): number => a.far - (a.id === keeps ? 260 : 0)
  return all.sort((a, b) => near(a) - near(b))[0] ?? null
}

/**
 * What he does first of all, for whoever only looks on: after Publish it is he who rides in the game window of the stream, and the nearest bell and the nearest guest had kept him three minutes long between the garden and the brook (an art director, 2027-01-01: "the cow, the deep
 * wood, the hive and the roof ridge barely get a chance"). One after the other, each on the way to the next, and nothing twice: a point he rides by, somebody he takes along or brings home, a bell. Whatever he cannot do within a minute and a half he leaves.
 */
type Stop = { by: readonly (readonly [x: number, z: number])[]; id: string } | { guest: string } | { home: string } | { bell: string }
const SHOWS: readonly Stop[] = [
  { guest: 'snail' }, { id: 'edge', by: [[2, 190], [24, 203], [60, 203], [98, 194]] }, { home: 'snail' }, { id: 'brook', by: [[205, 7], [145, -61]] }, { id: 'cow', by: [[48, -192], [6, -204]] }, { bell: 'cairn' },
]
const LONG = 60 * 90
/** The next of them from `n` on that is not done yet; `leg`: how many points of it he has ridden by. */
function shows(r: Rules, s: State, w: World, n: number, leg: number): { aim: Aim | null; done: boolean } {
  const it = SHOWS[n]!
  if ('bell' in it) { const b = bellsOf(w).find((a) => a.bell.id === it.bell)?.bell; return b && !r.bells.includes(it.bell) ? { aim: { what: 'bell', id: it.bell, at: stand(w, s, b) }, done: false } : { aim: null, done: true } }
  if ('by' in it) { const p = it.by[leg]; return p ? { aim: { what: 'sight', id: it.id, at: [p[0], w.solid.under(p[0], s.ride.at[1] + 30, p[1])?.y ?? s.ride.at[1], p[1]] }, done: false } : { aim: null, done: true } }
  const id = 'guest' in it ? it.guest : it.home, me = meOf(s, id), lift = liftsOf(w).find((a) => a.id === id)?.lift
  if ('guest' in it) return me?.does === 'waits' ? { aim: { what: 'guest', id, at: me.at }, done: false } : { aim: null, done: true }
  const to = me?.does === 'rides' && lift ? goalOf(w, lift, s) : null
  return to ? { aim: { what: 'home', id, at: to }, done: false } : { aim: null, done: me?.does !== 'comes' }
}

/** How long it is. */
const onwards = (up: readonly V3[]): number => up.reduce((sum, p, i) => (i ? sum + Math.hypot(...[0, 1, 2].map((j) => p[j]! - up[i - 1]![j]!)) : 0), 0)

/** Which way he has taken: of two that are as long he had turned back to the other one at every fork, for good (whole.check, 2026-12-31). */
interface Goes { id: string; from?: number; /** He got nowhere, and until that tick he keeps to the round, that way along it. */ till?: number; way?: 1 | -1; /** And how far he is on his way up. */ up: number }
/** So many points on along the round, if he is near it. */
function alongRound(w: World, at: V3, way: 1 | -1, on: number): V3 | null {
  const all = w.ways.round?.points
  if (!all) return null
  const k = all.reduce((b, p, i) => (flat(p, at) < flat(all[b]!, at) ? i : b), 0)
  return flat(all[k]!, at) < 22 ? all[(((k + way * on) % all.length) + all.length) % all.length]! : null
}
/** Whether it goes up there straight on no more steeply than he can ride, a metre at a time. */
function climbs(w: World, from: V3, to: V3): boolean {
  const n = Math.ceil(flat(from, to))
  let y = from[1]
  for (let i = 1; i <= n; i++) {
    const g = w.solid.under(from[0] + ((to[0] - from[0]) * i) / n, y + 2.4, from[2] + ((to[2] - from[2]) * i) / n)?.y
    if (g === undefined || g - y > 0.72) return false
    y = g
  }
  return true
}
/** So fast he rides along a road, metres a second. */
const FAST = 9.5
/** The keys that take him there. */
function towards(aim: Aim, s: State, w: World, goes: Goes): Input {
  const onTheWay = (goal: V3, ahead: number): V3 => {
    if (s.tick < (goes.till ?? 0)) { const on = alongRound(w, r.at, goes.way!, 5); if (on) return on }
    const way = wayTo(w, r.at, goal, ahead, goes.id === aim.id ? goes.from : undefined)
    Object.assign(goes, { id: aim.id, from: way.from })
    // Where the way turns off at the top of a bank he looks only as far as he can roll: he had aimed right through the bank before the bridge, three times round (the lead, 2027-01-01).
    for (const near of [0.6, 0.35]) { if (climbs(w, r.at, way.to)) break; way.to = wayTo(w, r.at, goal, ahead * near, way.from).to }
    return way.to
  }
  const r = s.ride as Wheel, near = flat(aim.at, r.at), over = Math.abs(aim.at[1] - r.at[1])
  const up = aim.what === 'bell' ? upTo(w, aim.id) : null
  if (s.rail) {
    // On the wire he looks at his feet: against the lean, and slowly where it swings.
    return { drive: r.v < 4.2 ? 1 : r.v > 5.5 ? -1 : 0, lean: Math.abs(r.lean) > 0.1 ? -Math.sign(r.lean) * Math.min(1, Math.abs(r.lean) * 4) : 0 }
  }
  if (aim.to) {
    // Onto a wire one goes along it: first to a point behind its beginning.
    const line = [aim.at[0] - aim.to[0], aim.at[2] - aim.to[2]] as const, l = Math.hypot(...line) || 1, along = ((r.at[0] - aim.to[0]) * line[0] + (r.at[2] - aim.to[2]) * line[1]) / l, aside = Math.abs((r.at[0] - aim.to[0]) * line[1] - (r.at[2] - aim.to[2]) * line[0]) / l
    if (along > -3 && aside < 2.2) return steer(s, [aim.at[0] + (line[0] / l) * 5, aim.at[1], aim.at[2] + (line[1] / l) * 5], 4)
    if (flat(aim.to, r.at) < 40 && rolls(w, r.at, aim.to)) return steer(s, aim.to, flat(aim.to, r.at) < 9 ? 3.4 : 6)
    return steer(s, onTheWay(aim.to, 11), 8)
  }
  if (up) {
    const foot = up.points[0]!, far = flat(foot, r.at), climb = foot[1] - r.at[1]
    return (far < 12 && climb < 3) || (far < 110 && climb < far * 0.25 && rolls(w, r.at, foot)) ? steer(s, foot, far < 9 ? 3.4 : 6) : steer(s, onTheWay(foot, 11), FAST)
  }
  const high = aim.what === 'bell' && over > 5
  // What he only rides by he rides by at speed.
  if (aim.what === 'sight' && (near < 30 || rolls(w, r.at, aim.at))) return steer(s, aim.at, FAST)
  if (!high && (near < 30 || (near < 70 && over < 9 && rolls(w, r.at, aim.at)))) return steer(s, aim.at, near < 10 ? 4 : 7)
  // What hangs high up has a way of its own that somebody has laid there, and those are narrow: there he looks no farther ahead than he has to.
  return high && near < 60 ? steer(s, onTheWay(aim.at, 5), 5) : steer(s, onTheWay(aim.at, 12), FAST)
}

/** Where on a narrow way he looks: a few metres before him on it, and at last at the bell itself. */
function before(up: readonly V3[], k: number, at: V3, bell: V3): V3 {
  let to = k
  for (let gone = flat(up[k]!, at); to < up.length - 1 && gone < 3.2; to++) gone += flat(up[to]!, up[to + 1]!)
  return to === up.length - 1 && flat(up[to]!, at) < 3.2 ? bell : up[to]!
}

/** Round by the garden and the brook until the hut lies behind him (the winch to its roof stands beside the short way), and never quite straight: whoever steers is drawn in by nothing. Null: he is past it. */
function leavesIt(s: State, w: World): Input | null {
  const { at } = s.ride, round = w.ways.round?.points
  if (!round || at[2] < -110) return null
  let k = round.reduce((b, p, i) => (flat(p, at) < flat(round[b]!, at) ? i : b), 0)
  for (let i = 0; i < 40 && flat(round[k]!, at) < 9; i++) k = (k + 1) % round.length
  const keys = steer(s, round[k]!, 7)
  return { ...keys, lean: Math.abs(keys.lean ?? 0) < 0.4 ? (Math.floor(s.tick / 14) % 2 ? 0.45 : -0.45) : keys.lean }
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
  const k = SKILLS[skill], goes: Goes = { id: '', up: -1 }, queue: Input[] = [], leaves = new Set<string>()
  let n = (seed * 62071 + 11) >>> 0, away = 0, drift = 0, since = 0, beside = 0, about = '', stuck = 0, was: V3 = [0, 0, 0], round: V3 = [0, 0, 0], back = 0, laps = 0, leavesTill = 0
  const ridden: string[] = []
  // Only for somebody who has just come out of the cellar: who goes on where he was has seen that.
  let show = -1, leg = 0, shown = 0
  const opening = (r: Rules, s: State, w: World): Aim | null => {
    if (show < 0) show = r.first ? 0 : SHOWS.length
    for (; show < SHOWS.length; [show, leg, shown] = [show + 1, 0, s.tick]) {
      if (shown && s.tick - shown > LONG) continue
      let it = shows(r, s, w, show, leg)
      while (it.aim?.what === 'sight' && flat(it.aim.at, s.ride.at) < 9) it = shows(r, s, w, show, ++leg)
      if (!it.done) return it.aim ?? { what: 'sight', id: 'waits', at: s.ride.at }
    }
    return null
  }
  // Up on planks and ridges he has the hands by which the places try theirs.
  let to: V3 = [0, 0, 0], most = 5
  const climbs = hand(skill, seed, () => ({ to, most }))
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  const me = ((r: Rules, s: State, w: World): Input => {
    if (r.first && r.first.is === 'sleeps') return {}
    if (r.first && r.first.is !== 'out') return { drive: 1 }
    if (r.struck?.held) return {}
    if (s.held) return { drive: 1 }
    const aim = (me.aim = opening(r, s, w) ?? aims(r, s, w, leaves, about))
    if (!aim && leaves.size) leaves.clear()
    if (!aim) return { drive: s.ride.v < 6 ? 1 : 0 }
    if (aim.id !== about) [about, since, beside, goes.up] = [aim.id, s.tick, 0, -1]
    if (flat(aim.at, s.ride.at) < 45) beside++
    // After two and a half minutes beside one thing, or five on the way to it, he goes on to the next, and comes back to it when there is nothing else.
    if ((aim.what === 'bell' || aim.what === 'guest') && (beside > 60 * 150 || s.tick - since > 60 * 300)) {
      leaves.add(aim.id)
      about = ''
      me.gave.push(aim.id)
      if (leaves.size > 5) leaves.clear()
    }
    const up = aim.what === 'bell' ? upTo(w, aim.id) : null
    goes.up = up ? onUp(up, s, goes.up) : -1
    if (up && goes.up >= 0) {
      to = before(up.points, goes.up, s.ride.at, aim.at)
      // On something narrow whoever creeps tips over; only on the arm a crow has to make room first.
      most = aim.id === 'garden' && aim.at[1] - s.ride.at[1] < 6 ? 4 : 6.5
      queue.length = 0
      // Down a slide and up a winch he only holds on.
      return s.rail && w.rails.find((x) => x.id === s.rail!.id)?.kind !== 'wire' ? { drive: 1 } : climbs(s)
    }
    if (s.tick % 90 === 0) { stuck = !s.fall && !s.rail && flat(was, s.ride.at) < 0.8 ? stuck + 1 : 0; was = s.ride.at; if (stuck > 1) [back, stuck] = [s.tick + 70, 0] }
    // To and fro on one spot for five seconds: the net of ways leads up a bank there that is too steep from this side (the western way into the wood). A person sees that, and goes on along the round.
    if (s.tick % 300 === 0) {
      if (!s.fall && !s.rail && !s.held && goes.up < 0 && flat(round, s.ride.at) < 6 && s.tick > 300) {
        const [a, b] = ([1, -1] as const).map((way) => { const on = alongRound(w, s.ride.at, way, 30); return on ? metresTo(w, on, aim.at) : Infinity }) as [number, number]
        Object.assign(goes, { till: s.tick + 1000, way: a < b ? 1 : -1 } satisfies Partial<Goes>)
      }
      round = s.ride.at
    }
    if (s.tick % 40 === 0) drift = (dice() - 0.5) * 2 * k.off
    if (away <= 0 && dice() < k.away) away = 40 + dice() * 60
    away--
    // Twice down the same ride and up again is enough.
    for (const m of s.moments) if (m.tick === s.tick && m.kind === 'off') { laps = m.what === ridden.at(-2) ? laps + 1 : 0; ridden.push(m.what ?? ''); if (laps > 1) [laps, leavesTill] = [0, s.tick + 60 * 120] }
    const ride = s.ride as Wheel, falls = !s.rail && !!ride.trouble && dice() < k.saves + 0.4
    const keys = s.tick < back ? { drive: -1, lean: 0.4 } : falls ? { drive: 1, lean: -Math.sign(ride.lean) } : (s.tick < leavesTill && !s.rail && leavesIt(s, w)) || towards(aim, s, w, goes)
    queue.push({ ...keys, lean: Math.max(-1, Math.min(1, (keys.lean ?? 0) + (s.rail ? drift * 0.5 : drift))) })
    while (queue.length > k.late + 1) queue.shift()
    return away > 0 ? { ...queue[0], lean: 0 } : queue[0]!
  }) as Hands
  me.aim = null
  me.gave = []
  return me
}
