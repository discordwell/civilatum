import { atIn, hex, Sink, stamp, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { deckChair } from '../../../roll/props/family'
import { at, blue, ink, line, orange, puff, red, sides, wheat, white } from '../../../roll/props/kit'
import { doll } from '../../cast/doll'
import { say } from '../../ride/moments'
import type { Actor, Site } from '../../types'
import { beside, LOO_AT } from './desert'
import { onRoad } from './ground'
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
  draw(me, s, st, shot) {
    // The door shakes a little when somebody in there shouts.
    const loud = me.line && st.tick - me.line.tick < 26 && me.asked >= 3 ? Math.sin(st.tick * 2.4) * 0.03 : 0
    looDoor(s, { ...LOO_AT, o: [LOO_AT.o[0] + loud, LOO_AT.o[1], LOO_AT.o[2]] }, Math.max(0, me.open + loud))
    speech(s, looMouth, shot, me.line, st, ink, -1)
  },
}
function knock(me: LooMe, s: Parameters<NonNullable<Actor['hit']>>[3]) {
  if (s.tick - me.last < 75 || s.tick < me.until) return
  me.last = s.tick
  if (me.asked < OCCUPIED.length) {
    me.line = tell(null, s, looMouth, OCCUPIED[me.asked]!, true)
    me.asked++
    return
  }
  // It opens by itself. There is nobody in it.
  me.asked = 0
  me.line = null
  me.until = s.tick + 330
  say(s, 'door', 2, looMouth, 1)
}

// ---- lovely spot

interface HendersonsMe { side: 1 | -1; away: number; waved: number; line: Line | null; second: Line | null }
const SPOTS: Record<'1' | '-1', Frame> = { '1': beside(125.6, 6.3, -0.15), '-1': beside(124.2, -7.4, 0.2) }
const seats = (f: Frame): [Frame, Frame] => [at(f, [0, 0, -1.25], 0.16), at(f, [0, 0, 1.25], -0.16)]
const hendersons: Actor<HendersonsMe> = {
  id: 'hendersons', at: beside(125, 2).o, wakes: 90, seen: 190,
  begin: () => ({ side: 1, away: 0, waved: -1e6, line: null, second: null }),
  step(me, s) {
    const [along] = onRoad(s.ride.at[0], s.ride.at[2])
    const far = Math.hypot(s.ride.at[0] - this.at[0], s.ride.at[2] - this.at[2])
    if (far > 55 || along < 40) me.away++
    else {
      // Whoever comes back finds them on the other side of the road.
      if (me.away > 900) me.side = me.side === 1 ? -1 : 1
      if (me.away > 0 && far < 26) me.line = tell(me.line, s, SPOTS[me.side].o, 'Lovely spot.')
      if (far < 26) me.away = 0
    }
  },
  heard(me, s) { me.waved = s.tick },
  hit(me, _i, hard, s) {
    if (hard > 0.8) me.second = tell(me.second, s, SPOTS[me.side].o, 'No harm done!')
  },
  body: (me) => seats(SPOTS[me.side]).map((f) => ({ shape: 'box' as const, f: at(f, [0, 0.8, 0]), half: [0.9, 0.9, 0.8] as V3, floor: 'cloth' as const })),
  draw(me, s, st, shot) {
    const f = SPOTS[me.side]
    const far = Math.hypot(shot.at[0] - f.o[0], shot.at[2] - f.o[2]) > 48
    if (!far) sitting(s, f, st.tick, st.tick - me.waved)
    else {
      if (!still.n) sitting(still, WORLD, 0, 1e6)
      stamp(s, still, f)
    }
    const [him, her] = seats(f)
    speech(s, atIn(her, [0.3, 3, 0]), shot, me.line, st)
    speech(s, atIn(him, [0.3, 3, 0]), shot, me.second, st, ink, -1)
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
  ;[him, her].forEach((g, i) => {
    deckChair(s, g, i)
    const seat = at(g, [0.3, 0.95, 0], 0, 0, 0.16)
    const pours = !i && !waves
    const { head } = doll(s, seat, { sit: 1, sleep: 0, look: i ? 0.35 * Math.max(0, Math.sin(t * 0.4)) : -0.35, point: pours ? 0.55 + 0.05 * Math.sin(t * 1.3) : waves, wave: waves }, i ? hex(0xf2a33c) : hex(0x3f7fc1), i ? hex(0xe9e4f5) : hex(0x5a4334))
    if (i) {
      puff(s, at(head, [0, 0.42, 0]), [0.72, 0.08, 0.72], wheat, 12, 0, 4)
      puff(s, at(head, [0, 0.52, 0]), [0.4, 0.24, 0.4], wheat, 10, 0, 4)
      puff(s, at(head, [0, 0.48, 0]), [0.42, 0.07, 0.42], red, 10, 0, 3)
    } else {
      // A cap, and a moustache he is proud of.
      puff(s, at(head, [0, 0.36, 0]), [0.6, 0.3, 0.62], white, 10, 0, 4)
      puff(s, at(head, [0.5, 0.3, 0]), [0.34, 0.05, 0.42], blue, 8)
      for (const k of sides) puff(s, at(head, [0.55, -0.2, 0.12 * k], 0, k * 0.4), [0.06, 0.06, 0.16], hex(0x5a4334), 6)
    }
    const cup = atIn(g, [0.95, 1.5, i ? -0.5 : 0.52])
    if (i && !waves) puff(s, { ...WORLD, o: cup }, [0.1, 0.1, 0.1], white, 7)
    if (!pours) return
    // The pot in his hand, over the cup that is never full.
    const pot = at(f, [0.16, 1.95, -0.32], 0.9, 0, -0.5 - 0.1 * Math.sin(t * 1.3))
    puff(s, pot, [0.24, 0.2, 0.24], blue, 9, 1)
    line(s, pot, [0.16, 0, 0], [0.42, 0.14, 0], 0.045, blue, 5)
    const from = atIn(pot, [0.42, 0.14, 0])
    line(s, WORLD, from, atIn(f, [-0.3, 1.12, -0.16]), 0.022, orange, 4)
  })
}

export function folk(site: Site): void {
  site.actor(somebody)
  site.actor(hendersons)
}
