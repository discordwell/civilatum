import type { Sink } from '../../../../deadwatch/ending/mesh'
import { wakes } from '../../../isle/first'
import { say } from '../../../ride'
import { lineOf } from '../../../ride/rails'
import type { Shot, State, V3, World } from '../../../types'
import { SPEED } from '../belt'
import { LONG, TOP } from '../line'
import { RAIL } from '../ways'
import { drawCard, drawStick } from './card'
import { begins, clock } from './clock'
import { haltOf, stays } from './eyes'
import { decode } from './link'
import { lump } from './lump'
import { bows, footOf, frameOf, moves, other, paceOf } from './other'
import { duckFor } from './puts'
import { meOf, RIVAL, type Me, type Over } from './state'
import { takes } from './took'
import { wash } from './wash'
import { hereOf, tenths } from './way'
import { line } from './words'

// All that is fetched once the island is there (index.ts): the clock, the line with the washing, the cardboard.

export { eye } from './eyes'
export { decode, encode } from './link'

export function step(me: Me, s: State): void {
  if (!me.rows) Object.assign(me, begins())
  if (s.ride.kind !== 'wheel') return
  const o = me.other
  if (o?.does === 'meets' && !starts(me, s)) return duckFor(o, s)
  const now = clock(me, s)
  if (now === 'begins') {
    Object.assign(me, { last: null, over: null, took: null })
    if (o) o.hung = 0
  }
  if (now === 'ends' && o && me.last && o.does !== 'waits') {
    const [his, its] = [tenths(me.last.ticks), tenths(o.ticks)]
    me.over = { tick: s.tick, how: !his || his > its ? 'lost' : his < its ? 'won' : 'tied' }
    o.won = me.over.how === 'lost' ? o.won + 1 : 0
    o.hung ||= s.tick + 8
  }
  takes(me, s)
  if (o) moves(o, me, s, me.from >= 0 ? hereOf(s) : null)
  duckFor(o, s)
  if (me.over) {
    stops(me, s)
    minds(me.over, s)
  }
  // Whoever has come by an address has seen nothing of the island yet: its first minutes begin when this is over, and not in the middle of it.
  if (o?.opened && (me.over ? !stays(me, s) : me.from < 0 && !s.rail && s.place !== 'runner' && s.tick - o.opened > 120)) {
    wakes(s)
    o.opened = 0
  }
}

/** Both stand at the top on the belt, and it stands still. The first key, whichever it is, and it gives him the push that it gives everybody there. */
function starts(me: Me, s: State): boolean {
  const { drive, lean, jump } = s.input, o = me.other!
  // Out of the pause he has gone somewhere else.
  const gone = s.held !== RIVAL
  if (!gone && !drive && !lean && !jump) return false
  if (!gone) Object.assign(s, { held: null, act: null, rail: onBelt(s, SPEED) })
  Object.assign(o, { does: 'waits', since: s.tick })
  if (!gone) me.belt = s.tick
  return true
}
const onBelt = (s: State, v: number): State['rail'] => ({ id: RAIL.id, along: lineOf(RAIL).long - 0.12, v, back: false, since: s.tick, off: [0, 0, 0], aside: 0 })
/** He brakes, and looks at what hangs there. Whoever has lost and only holds his key is on the way up again after that, twice; whoever has won rolls on. */
function stops(me: Me, s: State): void {
  const t = s.tick - me.over!.tick, r = s.ride
  if (r.kind !== 'wheel' || s.fall || t > haltOf(me)) return
  r.v -= r.v * 0.035 * Math.min(1, t / 6)
  r.help = Math.max(r.help, 8)
  const rides = s.cast.runner as { again: number } | undefined
  if (t === haltOf(me) - 6 && rides && me.over!.how !== 'won' && me.other!.won < 3) rides.again = s.tick
}

/** It is not all the same to him: he is beside himself when the cardboard falls, and when it bows there is nothing one can do about it. */
const MINDS = 100
function minds(over: Over, s: State): void {
  const t = s.tick - over.tick, free = s.ride.kind === 'wheel' && !s.fall && !s.held
  const falls = s.moments.some((m) => m.tick === s.tick && m.kind === 'clack' && m.what === 'beaten')
  if (free && (falls || (over.how !== 'won' && t === 62))) {
    s.act = { kind: falls ? 'cheer' : 'shrug', tick: s.tick }
    say(s, falls ? 'runner-won' : 'runner-lost', 3, s.ride.at)
  }
  if ((s.act?.kind === 'cheer' || s.act?.kind === 'shrug') && s.act.tick >= over.tick && s.tick - s.act.tick > MINDS) s.act = null
}

export function draw(me: Me, sink: Sink, s: State, shot: Shot, w: World): void {
  if (!me.rows) return
  const o = me.other, far = (x: number, z: number): number => Math.hypot(x - shot.at[0], z - shot.at[2])
  if (far(-155, 149) < 170) wash(sink, me, s, w)
  if (!o) return
  const { at } = footOf(o), pace = paceOf(o, s.tick), d = far(at[0], at[2])
  if (d > 160) return
  // Once he is past it nobody wants it before the lens: there it ducks.
  const [x, , z] = s.ride.at, eye = Math.hypot(at[0] - shot.at[0], at[1] + 1.5 - shot.at[1], at[2] - shot.at[2]), ducks = Math.hypot(x - shot.at[0], z - shot.at[2]) > d ? Math.min(1, Math.max(0, (7 - eye) / 2.5)) : 0
  const f = frameOf(ducks > o.flat ? { ...o, flat: ducks, falls: 1 } : o), u = o.u + o.aside, k = pace / 15
  drawCard(sink, w, f, o.hats, o.ticks, { sides: 0.03 + 0.07 * k * k, top: 0.05 + 0.3 * k * k * (1 - o.flat), waves: o.waves, at: s.tick * 0.55, fold: bows(me.over, s.tick) })
  // Whoever pushes him goes before him, and backwards: he has the stick in his hands. Once he lies there it has slipped out of them.
  const hand: V3 = o.s < LONG - 1 ? lump(sink, o.s + 1.05, u, s.tick, pace) : [at[0], at[1] - o.h - 0.6, at[2]]
  drawStick(sink, f, o.flat < 0.3 ? hand : null)
}

/** Somebody has opened an address: he stands at the top of the road, and beside him the one who has sent it. */
export function meets(s: State, code: string, best = 0): boolean {
  const way = decode(code)
  if (!way || s.ride.kind !== 'wheel') return false
  const me = begins()
  Object.assign(me, { best, other: { ...other(code, way, s.tick), does: 'meets', opened: Math.max(1, s.tick) } })
  s.cast[RIVAL] = me
  Object.assign(s, { held: RIVAL, rail: onBelt(s, 0), place: 'runner', act: { kind: 'look', tick: s.tick } })
  Object.assign(s.ride, { at: [TOP.x, TOP.y + 0.12, TOP.z], yaw: TOP.yaw, v: 0, vy: 0, lean: 0, leanV: 0, turn: Math.PI, air: 0 })
  return true
}

/** While the time hangs there, and until he rides again: what there is to send, or null. `back`: to him who has sent him one. */
export function hangs(s: State): { back: boolean; code: string; words: string } | null {
  const me = meOf(s)
  if (!me?.last?.code || me.from >= 0 || s.auto || s.tick - me.last.tick > 60 * 60) return null
  if (s.rail?.id !== RAIL.id && Math.hypot(s.ride.at[0] + 155, s.ride.at[2] - 149) > 90) return null
  return { back: !!me.other, code: me.last.code, words: line(me) }
}
