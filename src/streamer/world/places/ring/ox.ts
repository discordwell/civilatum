import { turned } from '../../../deadwatch/ending/mesh'
import { ox } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { beats, quiet, type Beat } from '../../isle/beat'
import { say, throwHim } from '../../ride'
import type { Actor, Body, Site, V3 } from '../../types'
import { DAISY } from './last/ox'
import { along } from './road'

// An ox lies across the road. He jumped off before the river, and he stays there. One goes round him, or over him.

interface OxMe { toss: number; look: number; chew: number; beat?: Beat }

export function lazy(site: Site): void {
  const { x, z, yaw } = along(246, 1.6)
  const o: V3 = [x, site.land(x, z) - 0.62, z]
  const f = turned(o, yaw + Math.PI / 2 + 0.12)
  const me: Actor<OxMe> = {
    id: DAISY, at: o, wakes: 110, seen: 150,
    begin: () => ({ toss: 0, look: 0, chew: 0 }),
    step(m, s) {
      m.toss = Math.max(0, m.toss - 1 / 34)
      m.chew += 1 / 60
      const r = s.ride
      const far = Math.hypot(r.at[0] - x, r.at[2] - z)
      const to = far < 20 ? Math.atan2(z - r.at[2], r.at[0] - x) - (yaw + Math.PI / 2 + 0.12) : 0
      const want = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(to), Math.cos(to))))
      m.look += (want - m.look) * 0.06
    },
    // While he tosses there is nothing in the way of whoever flies.
    body: (m) => (m.toss > 0.45 ? [] : [
      { shape: 'box', f: { ...f, o: [o[0], o[1] + 1.35, o[2]] }, half: [1.85, 1.1, 0.95], floor: 'cloth', bounce: 0.4 },
    ] as Body[]),
    hit(m, _i, hard, s) {
      const r = s.ride
      // From above he is a cushion; from the side he tosses his head, once, and one flies over him, eight metres on.
      if (r.kind !== 'wheel' || r.at[1] > o[1] + 2 || (hard < 2.5 && r.stuck < 40) || m.toss > 0) return
      m.toss = 1
      const on = Math.cos(yaw) * (o[0] - r.at[0]) - Math.sin(yaw) * (o[2] - r.at[2]) < 0 ? -1 : 1
      throwHim(s, [Math.cos(yaw) * 7.5 * on, 9.8, -Math.sin(yaw) * 7.5 * on], true)
      r.help = 60
      say(s, 'toss', 4, o, 1, 'ox')
      beats((m.beat ??= quiet()), s)
    },
    heard(m, s) {
      m.look = -m.look || 0.9
      say(s, 'moo', 1, o, 0.4, 'ox')
    },
    draw(m, sink, s) {
      ox(sink, f, { graze: 0, chew: Math.sin(m.chew * 5) * 0.5 + 0.5, toss: Math.sin(m.toss * Math.PI), look: m.look, refuse: 1, live: lives(s, m, 30) })
    },
  }
  site.actor(me)
}
