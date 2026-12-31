import { atIn, Sink, stamp, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, blue, ink, line, orange, puff } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { mrHenderson, mrsHenderson } from '../../things'
import type { Actor, Site } from '../../types'
import { beside, LOO_AT } from './desert'
import { table } from './roadside'
import { speech, tell, type Line } from './speak'
import { looDoor } from './station'

// Who else is here: somebody in the loo, and the Hendersons, who always get everywhere first.

interface LooMe { asked: number; last: number; open: number; until: number; line: Line | null }
const OCCUPIED = ['Occupied.', 'Occupied.', 'OCCUPIED.'] as const
const looMouth = atIn(LOO_AT, [1.9, 2.9, 0])
const somebody: Actor<LooMe> = {
  id: 'loo', at: LOO_AT.o, wakes: 60, seen: 160,
  begin: () => ({ asked: 0, last: -1e6, open: 0, until: 0, line: null }),
  step(me, s) {
    const want = s.tick < me.until ? 1.75 : 0
    me.open += (want - me.open) * (want ? 0.05 : 0.09)
    if (me.asked && s.tick - me.last > 1800 && s.tick > me.until) me.asked = 0
  },
  heard(me, s) { if (Math.hypot(s.ride.at[0] - LOO_AT.o[0], s.ride.at[2] - LOO_AT.o[2]) < 11) knock(me, s) },
  hit(me, _i, hard, s) { if (hard > 0.6) knock(me, s) },
  body: (me) => (me.open > 0.2 ? [] : [{ shape: 'box', f: at(LOO_AT, [1.46, 1.62, 0]), half: [0.08, 1.6, 1], floor: 'wood' }]),
  draw(me, s, st, shot, w) {
    // The door shakes a little when somebody in there shouts.
    const loud = me.line && st.tick - me.line.tick < 26 && me.asked >= 3 ? Math.sin(st.tick * 2.4) * 0.03 : 0
    looDoor(s, { ...LOO_AT, o: [LOO_AT.o[0] + loud, LOO_AT.o[1], LOO_AT.o[2]] }, Math.max(0, me.open + loud))
    speech(s, looMouth, shot, me.line, st, ink, -1, w)
  },
}
function knock(me: LooMe, s: Parameters<NonNullable<Actor['hit']>>[3]) {
  if (s.tick - me.last < 75 || s.tick < me.until) return
  me.last = s.tick
  if (me.asked < OCCUPIED.length) {
    me.line = tell('man', null, s, looMouth, OCCUPIED[me.asked]!, true)
    me.asked++
    return
  }
  // It opens by itself. There is nobody in it.
  me.asked = 0
  me.line = null
  me.until = s.tick + 330
  say(s, 'opens', 2, looMouth, 1)
}

// ---- lovely spot

/** `met`: somebody has been with them since they came to this side. */
interface HendersonsMe { side: 1 | -1; met: boolean; waved: number; line: Line | null; second: Line | null }
const SPOTS: Record<'1' | '-1', Frame> = { '1': beside(125.6, 6.3, -0.15), '-1': beside(124.2, -7.4, 0.2) }
const seats = (f: Frame): [Frame, Frame] => [at(f, [0, 0, -1.25], 0.16), at(f, [0, 0, 1.25], -0.16)]
const hendersons: Actor<HendersonsMe> = {
  id: 'hendersons', at: beside(125, 2).o, wakes: 1e4, seen: 190,
  begin: () => ({ side: 1, met: false, waved: -1e6, line: null, second: null }),
  step(me, s) {
    const { at: [x, , z], yaw } = s.ride
    const [dx, dz] = [this.at[0] - x, this.at[2] - z]
    const far = Math.hypot(dx, dz)
    // Whoever comes back finds them on the other side of the road, and it is a lovely spot. They go there behind his back, or while he is so far away
    // that he cannot see it, however far that is.
    const looks = Math.cos(yaw) * dx - Math.sin(yaw) * dz > 0
    if (far < 26 && !me.met) {
      me.met = true
      me.line = tell('grandma', me.line, s, SPOTS[me.side].o, 'Lovely spot.')
    } else if (me.met && far > (looks ? 120 : 45)) Object.assign(me, { met: false, side: -me.side })
  },
  heard(me, s) { me.waved = s.tick },
  hit(me, _i, hard, s) {
    if (hard > 0.8) me.second = tell('man', me.second, s, SPOTS[me.side].o, 'No harm done!')
  },
  body: (me) => seats(SPOTS[me.side]).map((f) => ({ shape: 'box' as const, f: at(f, [0, 0.8, 0]), half: [0.9, 0.9, 0.8] as V3, floor: 'cloth' as const })),
  draw(me, s, st, shot, w) {
    const f = SPOTS[me.side]
    const far = Math.hypot(shot.at[0] - f.o[0], shot.at[2] - f.o[2]) > 48
    if (!far) sitting(s, f, st.tick, st.tick - me.waved)
    else {
      if (!still.n) sitting(still, WORLD, 0, 1e6)
      stamp(s, still, f)
    }
    const [him, her] = seats(f)
    speech(s, atIn(her, [0.3, 3, 0]), shot, me.line, st, undefined, 1, w)
    speech(s, atIn(him, [0.3, 3, 0]), shot, me.second, st, ink, -1, w)
  },
}
/** The two of them from far away. */
const still = new Sink()
/** `waved`: the ticks since somebody squeaked at them. */
function sitting(s: Sink, f: Frame, tick: number, waved: number) {
  const t = tick / 60
  const [him, her] = seats(f)
  table(s, f)
  const waves = waved < 110 ? 0.8 + 0.2 * Math.sin(waved * 0.35) : 0
  mrHenderson.pose(s, him, { wave: waves })
  mrsHenderson.pose(s, her, { wave: waves })
  if (waves) return
  // The pot between them pours by itself, and has for years.
  const pot = at(f, [0.16, 1.95, -0.32], 0.9, 0, -0.5 - 0.1 * Math.sin(t * 1.3))
  puff(s, pot, [0.24, 0.2, 0.24], blue, 9, 1)
  line(s, pot, [0.16, 0, 0], [0.42, 0.14, 0], 0.045, blue, 5)
  line(s, WORLD, atIn(pot, [0.42, 0.14, 0]), atIn(f, [-0.3, 1.12, -0.16]), 0.022, orange, 4)
}

export function folk(site: Site): void {
  site.actor(somebody)
  site.actor(hendersons)
}
