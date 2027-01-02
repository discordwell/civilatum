import { chance } from '../hero/faces'
import type { Input, Mind, Moment, State, Muse, V3, Wheel } from '../types'
import { poise } from './body'
import { edgeOf } from './wheel'

// What goes on in his head between two accidents, on the alp. His laugh was wonderful and his fright was better, and in between he was an ornament: the same round eyes, looking at us, in 34 pictures of 44 (two art directors, 2027-01-01).
// So he has three ordinary states. It goes well, and he looks where he is going. It begins to tip, and his eyes are down at the low side before his head is. He has just about saved it, and then he finds us and grins. And while it goes well
// something comes to his mind every three or four seconds, and it is always something that is there: somebody near him, the peaks, the wind, the hill, whoever sits on his head.
// Which of them it is, is settled here, once a tick; how one sees it, in hero/mind.ts. The ride never reads it.

/** Ticks, from and to. Between two things he watches the road. */
const LASTS: Record<Muse, readonly [number, number]> = { road: [34, 70], grins: [28, 42], sighs: [30, 40], laughs: [120, 120], glad: [46, 62], whee: [56, 78], sees: [56, 74], far: [56, 72], basks: [58, 74], hums: [66, 84], wind: [44, 60], huffs: [54, 70], rider: [54, 70], you: [50, 66] }
/** So far over (of 1) it begins to be on his mind, and has been near enough for a grin when he is upright again; and that is upright. */
const TIPS = { from: 0.16, near: 0.32, right: 0.12, /** From there on he has nothing to laugh at either; and saved with the other key he swings so far past the middle, and may grin all the same. */ stops: 0.6, swings: 0.4 } as const
/** He grins at us no more often than that, in ticks: weaving along he had done it every other second, and that is a doll (a stranger, 2027-01-01). In between he only lets out his breath, and only if it was near enough. */
const GRINS = { apart: 250, sighs: 0.42 } as const
/** A thought that somebody has taken from him sooner than that was none. */
const BRIEF = 20
/** Off the ground for so many ticks it was a long jump; and for so many it was one at all. */
const JUMP = { long: 48, some: 14 } as const
/** Metres a second from which on he feels the wind, and from which on it is fun by itself; and how steep a hill is one, as a part of the way. */
const WIND = 7.4, RUNS = 3.2, HILL = 0.07
/** What somebody has to be for him to look after him: so far off, in metres, and no farther round than that. */
const SIGHT = { from: 3.5, to: 26, ahead: -0.25 } as const
/** His head is so much later than his eyes: twice a twentieth of a second. */
const LATE = 0.25

export const newMind = (): Mind => ({ is: 'road', at: 0, lasts: 60, nth: 0, over: 0, mid: 0, head: 0, most: 0, air: 0, was: [], since: 600 })
const ticks = (is: Muse, nth: number): number => { const [from, to] = LASTS[is]; return Math.round(from + (to - from) * chance(nth * 1.7 + 0.3)) }
function comes(m: Mind, is: Muse, who?: string): void {
  if (m.is !== 'road' && m.at >= BRIEF) m.was = [m.is, ...m.was].slice(0, 3)
  if (is === 'grins' || is === 'laughs') m.since = 0
  Object.assign(m, { is, at: 0, nth: m.nth + 1, lasts: ticks(is, m.nth + 1), who })
}
/** Somebody is there whom he should see now: he looks after him, unless something has him that is more than a thought (games/alp/shots.ts). */
export function notices(r: Wheel, who: string): void {
  const m = poise(r).mind
  if (m && !r.danger && m.is !== 'laughs' && m.is !== 'glad') comes(m, 'sees', who)
}
/** Where whoever he looks after is now. */
export const whereIs = (s: State, who: string | undefined): V3 | null => {
  const at = who === undefined ? null : (s.cast[who] as { at?: unknown } | undefined)?.at
  return Array.isArray(at) && at.length === 3 ? (at as unknown as V3) : null
}

/** What has just happened, and what he makes of it. */
function answers(m: Mind, e: Moment): Muse | null {
  switch (e.kind) {
    case 'save': case 'bell': case 'haul': case 'twirled': return 'laughs'
    case 'land': return e.what !== undefined ? null : Math.abs(m.air) >= JUMP.long ? 'laughs' : Math.abs(m.air) >= JUMP.some ? 'glad' : null
    default: return null
  }
}
const rides = (s: State, id: string): boolean => (s.cast[id] as { does?: unknown } | undefined)?.does === 'rides'
/** The nearest of those who are about and have a place of their own, if he can see them from where he is. */
function near(s: State, r: Wheel): string | undefined {
  const x = Math.cos(r.yaw), z = -Math.sin(r.yaw)
  let best: string | undefined, least: number = SIGHT.to
  for (const id in s.cast) {
    const at = whereIs(s, id)
    if (!at || rides(s, id)) continue
    const d = [at[0] - r.at[0], at[1] - r.at[1], at[2] - r.at[2]] as const, far = Math.hypot(...d)
    if (far < SIGHT.from || far > least || d[0] * x + d[2] * z < SIGHT.ahead * far) continue
    best = id
    least = far
  }
  return best
}
/** What comes to his mind now: what is there comes before what he makes up, and none of the last three things again, or he only laughs: so all of them have their turn. */
function next(s: State, r: Wheel, { was, nth }: Mind): readonly [Muse, string?] {
  const climbs = -(r.up[0] * Math.cos(r.yaw) - r.up[2] * Math.sin(r.yaw)), who = near(s, r), carries = Object.keys(s.cast).some((id) => rides(s, id))
  const all: (readonly [Muse, boolean, number])[] = [['huffs', climbs > HILL, 3], ['whee', Math.abs(r.v) > RUNS && climbs < HILL / 2, 7], ['wind', Math.abs(r.v) > WIND, 2.5], ['rider', carries, 2], ['sees', !!who, 2.5], ['far', true, 1], ['basks', climbs < HILL, 1.6], ['hums', climbs < HILL, 1.4], ['you', true, 3.5]]
  // Where there is little to choose from, at least two are left.
  const may = all.filter((a) => a[1]), old = was.slice(0, Math.max(1, may.length - 2)), can = may.filter(([is]) => !old.includes(is))
  let left = chance(nth * 3.1 + 0.9) * can.reduce((sum, a) => sum + a[2], 0)
  for (const [is, , much] of can) if ((left -= much) <= 0) return is === 'sees' ? [is, who] : [is]
  return ['far']
}

/** Once a tick, after `regards`. */
export function minds(s: State, r: Wheel, key: Required<Input>): void {
  const b = poise(r), m = (b.mind ??= newMind()), lean = r.lean / edgeOf(s, r)
  m.over = lean + 0.3 * b.over * (1 - Math.min(1, Math.abs(lean)))
  m.mid += (m.over - m.mid) * LATE
  m.head += (m.mid - m.head) * LATE
  const far = Math.abs(m.over)
  m.most = Math.max(m.most, far)
  m.at++
  m.since++
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick >= s.tick - 1; i--) {
    const to = s.moments[i]!.tick === s.tick - 1 ? answers(m, s.moments[i]!) : null
    if (to && (m.is !== 'laughs' || to === 'laughs')) comes(m, to)
  }
  // He is down in one tick, and asked about it in the next: set back at once he never laughed at a jump (2027-01-01).
  m.air = r.air ? Math.max(0, m.air) + 1 : m.air > 0 ? -m.air : 0
  // All but over, and everything else is gone.
  if (r.danger || s.act) { if (m.is !== 'road') comes(m, 'road') }
  const laughs = m.is === 'laughs' || m.is === 'glad'
  if (far < TIPS.right && !r.danger) {
    if (m.most > TIPS.near && !laughs && !r.air && !s.act) {
      if (m.since > GRINS.apart) comes(m, 'grins')
      else if (m.most > GRINS.sighs && m.is !== 'grins') comes(m, 'sighs')
    }
    m.most = 0
  } else if (m.is !== 'road' && far > (laughs ? TIPS.stops : m.is === 'grins' || m.is === 'sighs' ? TIPS.swings : TIPS.from + 0.1)) comes(m, 'road')
  if (m.at < m.lasts) return
  if (m.is !== 'road') return comes(m, 'road')
  // Who winds up for a jump or has to steer has no time for it, and comes back to it as soon as he has.
  if (far < TIPS.from && m.most <= TIPS.near && !r.air && !key.jump && !s.act && Math.abs(r.v) > 0.8) comes(m, ...next(s, r, m))
}
