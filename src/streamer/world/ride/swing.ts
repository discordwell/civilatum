import type { Eye, State, V3, World } from '../types'
import { tight } from './narrow'
import { lineAt, type Where } from './poles'
import { past, sightOf } from './sight'
import { DT, clamp } from './tuning'

// An upright line right before his nose or over his helmet, and there still a moment later: whatever eye it is then goes a few degrees round him, once, and stays there. Never while he steers hard. When
// nothing has been there for a while it goes back, so slowly that nobody sees it.

/** So far round him, in radians, and farther before anybody has seen it; in so many seconds; and not again before so many have gone by. */
const SWINGS = { by: [0.09, 0.14], first: [0.09, 0.14, 0.2, 0.28], takes: 0.5, rests: 3, home: 0.012, leaves: 0.12, steers: 0.26 } as const
/** What is gone again by itself in so many seconds does not count; and where it goes nothing may be in so many. */
const PASSES = 0.35, THERE = 0.6
/** Ticks between two looks, one time at his nose and one time over his helmet; and so often in a row it has to be there. */
const LOOKS = 6, STAYS = 2
interface Swing { tick: number; gone: number; now: number; from: number; to: number; since: number; seen: Record<Where, number>; /** Where else it could stand: it looks at one of them a tick. */ tries: number[] | null }
const all = new WeakMap<State, Swing>()
const smooth = (u: number): number => { const v = clamp(u); return v * v * (3 - 2 * v) }

/** Round him by so much, as far off and as high as before. */
export function orbit(e: Eye, him: V3, by: number): Eye {
  if (!by) return e
  const [c, n] = [Math.cos(by), Math.sin(by)], turn = ([x, y, z]: V3): V3 => { const [dx, dz] = [x - him[0], z - him[2]]; return [him[0] + dx * c - dz * n, y, him[2] + dx * n + dz * c] }
  const [ux, uy, uz] = e.up
  return { ...e, at: turn(e.at), aim: turn(e.aim), up: [ux * c - uz * n, uy, ux * n + uz * c] }
}
const lined = (w: World, s: State, e: Eye, by?: V3, fine?: number): boolean => lineAt(w, s, e, 'nose', by, fine) || lineAt(w, s, e, 'helmet', by, fine)

/** The same eye, clear of what would grow out of his head. `rides`: he only rides; else it goes back to where it was. */
export function clear(w: World, s: State, e: Eye, rides: boolean, calm: boolean): Eye {
  let me = all.get(s)
  const gone = me ? s.tick - me.tick : 0, him = s.fall ? s.fall.him.at : s.ride.at, fresh = !me || gone < 0 || gone > 90
  if (!me || fresh) all.set(s, (me = { tick: s.tick, gone: 0, now: 0, from: 0, to: 0, since: -1e6, seen: { nose: 0, helmet: 0 }, tries: null }))
  const r = s.ride, still = !calm && rides && r.kind === 'wheel' && !r.air && !r.trouble, free = still && Math.abs(r.lean) < SWINGS.steers && tight(w, r.at).u < 0.3
  const ahead = (t: number): V3 => [Math.cos(r.yaw) * r.v * t, 0, -Math.sin(r.yaw) * r.v * t]
  /** As little farther round as it takes. */
  const ways = (now: number, by: readonly number[] = SWINGS.by): number[] => by.flatMap((by) => [by, -by]).concat(0).filter((by) => Math.abs(by - now) > 0.05).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))
  const good = (by: number, t: number, fine?: number): boolean => { const to = orbit(e, him, by); return past(sightOf(w, s), [him[0], him[1] + 2.3, him[2]], to.at) === 1 && !w.solid.touch(to.at, 0.5).length && !lined(w, s, to, ahead(t), fine) }
  if (fresh) {
    // Nobody has seen it anywhere else: it is there already.
    if (still && lined(w, s, e, undefined, 2)) me.now = me.to = ways(0, SWINGS.first).find((by) => good(by, 0, 2)) ?? 0
    return orbit(e, him, me.now)
  }
  const was = me.gone, dt = gone * DT
  Object.assign(me, { tick: s.tick, gone: was + gone })
  const t = (me.gone - me.since) * DT, { seen } = me
  if (t < SWINGS.takes) me.now = me.from + (me.to - me.from) * smooth(t / SWINGS.takes)
  else if (!free || (t > SWINGS.rests && !seen.nose && !seen.helmet)) { const back = (free ? SWINGS.home : SWINGS.leaves) * dt; me.now = me.to = me.now - clamp(me.now, -back, back) }
  else me.now = me.to
  if (free && t > SWINGS.rests - 0.5) {
    const turn = Math.floor(me.gone / LOOKS)
    if (gone && turn !== Math.floor(was / LOOKS)) {
      const where: Where = turn % 2 ? 'nose' : 'helmet'
      seen[where] = lineAt(w, s, orbit(e, him, me.now), where) ? seen[where] + 1 : 0
      if (seen[where] >= STAYS && t > SWINGS.rests && !me.tries && lineAt(w, s, orbit(e, him, me.now), where, ahead(PASSES))) me.tries = ways(me.now)
    }
    // Where nothing helps it does not ask again at once.
    const to = me.tries?.shift()
    if (to !== undefined && good(to, THERE)) Object.assign(me, { from: me.now, to, since: me.gone, seen: { nose: 0, helmet: 0 }, tries: null })
    else if (me.tries?.length === 0) Object.assign(me, { from: me.now, to: me.now, since: me.gone - (SWINGS.rests - 1) / DT, seen: { nose: 0, helmet: 0 }, tries: null })
  } else {
    me.tries = null
    Object.assign(seen, { nose: 0, helmet: 0 })
  }
  return orbit(e, him, me.now)
}
