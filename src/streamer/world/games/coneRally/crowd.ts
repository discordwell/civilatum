import { headAt } from '../../cast/craft/alive'
import { drawCrowd } from '../../places/rally/crowd'
import { trackAt } from '../../places/rally/line'
import { say } from '../../ride/moments'
import type { Actor, State, V3 } from '../../types'
import { pointAt } from './course'
import { CUPS, type Track } from './cups'
import { fieldOf } from './field'
import type { Rally } from './state'

// Ninety-six cones with eyes. Whoever passes is their favourite; whoever flies takes all of them with him.

interface Watch {
  look: V3
  /** The tick they last jumped all together, and how high they stand on their toes: up while he is in the air. */
  hop: number
  toes: number
  lean: number
  /** He was in the air a tick ago. */
  up: boolean
}
const HOPS = ['go', 'popped', 'hopOver', 'finish', 'gold', 'walksOff', 'launch']

export const crowd = (seats: readonly V3[], t: Track): Actor<Watch> => {
  const mid = trackAt(2, 14).at
  const placed = (s: number) => (t.way > 0 ? s : t.long - s)
  return {
    id: 'race.crowd', at: mid, wakes: 1e4, seen: 200,
    begin: () => ({ look: pointAt(t, 0), hop: -999, toes: 0, lean: 0, up: false }),
    step(me, s) {
      const r = s.game as Rally | null
      if (!r) return
      const him = s.fall?.him.at ?? s.ride.at, up = !!r.flew || (s.ride.kind === 'car' && s.ride.air > 40)
      // Before the start they look at the duck on the beam; then at whoever is nearest; at him sooner than at others.
      let best: V3 = pointAt(t, t.lip), score = 95
      const see = (at: V3, k: number) => {
        const d = Math.hypot(at[0] - mid[0], at[2] - mid[2]) * k
        if (d < score) [best, score] = [at, d]
      }
      for (const d of fieldOf(s).ducks) see(d.car.at, 1)
      see(him, up ? 0 : 0.5)
      if (!r.go) {
        const p = pointAt(t, 0)
        best = [p[0], p[1] + 9, p[2]]
      }
      me.look = me.look.map((v, k) => v + (best[k] - v) * 0.12) as unknown as V3
      me.toes += ((up ? 1 : 0) - me.toes) * (up ? 0.06 : 0.4)
      if (up && !me.up) say(s, 'oooh', 2, mid, 1, 'ooh')
      if (!up && me.up) {
        me.hop = s.tick
        say(s, 'tup', 2, mid, 1, 'paddle')
      }
      me.up = up
      me.lean += ((r.wrong ? -1 : s.bugs.includes('steerInverted') ? -s.input.lean : 0) - me.lean) * 0.08
      if (s.moments.some((m) => m.tick === s.tick - 1 && HOPS.includes(m.kind))) {
        me.hop = s.tick
        say(s, 'cheer', 2, mid)
      }
    },
    heard(me, s) { me.hop = s.tick },
    draw(me, sink, s, shot) {
      const r = s.game as Rally, h = (s.tick - me.hop) / 60
      const pass = fieldOf(s).ducks.filter((d) => d.car.v > 3 && !d.held).map((d) => ({ s: placed(d.s), big: 0.8 }))
      if (s.ride.v > 3 && !s.held) pass.push({ s: placed(r.s), big: 1 })
      // At the end they cannot stop.
      const end = r.done ? 0.55 * Math.abs(Math.sin(s.tick * 0.11)) : 0
      drawCrowd(sink, seats, { look: me.look, him: headAt(s), pass, hop: Math.max(end, 0.45 * me.toes, h < 0.6 ? Math.sin((h / 0.6) * Math.PI) : 0), lean: me.lean, t: s.tick / 60, wet: !!CUPS[r.cup].wet }, shot)
    },
  }
}
export type { State }
